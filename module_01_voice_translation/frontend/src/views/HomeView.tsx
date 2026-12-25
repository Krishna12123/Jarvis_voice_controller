import { useState, type FormEvent } from 'react';
import { AudioLines, Globe, Mic, Send, Settings2, Sparkles } from 'lucide-react';
import { CentralMic } from '../components/CentralMic';
import { VoiceStatusBar } from '../components/VoiceStatusBar';
import { VoiceWaveform } from '../components/VoiceWaveform';
import type { NavSection, PermissionIssue, TranslationResult, VoiceState } from '../types/jarvis';

interface HomeViewProps {
  voiceState: VoiceState;
  audioLevel: number;
  frequencyData: number[];
  liveTranscript: string;
  capturedTranscript: string;
  latestResult: TranslationResult | null;
  error: string | null;
  permissionIssue: PermissionIssue | null;
  wakeWord: string;
  wakeWordEnabled: boolean;
  onToggleMic: () => void;
  onRetryMic: () => void;
  onGrantCallPermission: () => void;
  onRetryCommand: (text: string) => void;
  onSubmitCommand: (text: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function HomeView({
  voiceState,
  audioLevel,
  frequencyData,
  liveTranscript,
  capturedTranscript,
  latestResult,
  error,
  permissionIssue,
  wakeWord,
  wakeWordEnabled,
  onToggleMic,
  onRetryMic,
  onGrantCallPermission,
  onRetryCommand,
  onSubmitCommand,
  onNavigate,
}: HomeViewProps) {
  const [typedCommand, setTypedCommand] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = typedCommand.trim();
    if (!cleaned) return;
    setTypedCommand('');
    onSubmitCommand(cleaned);
  };

  const displayOriginal =
    capturedTranscript ||
    latestResult?.original_text ||
    (voiceState === 'standby' && liveTranscript ? liveTranscript : '');

  const displayEnglish = latestResult?.translated_text || '';

  let processingTitle = 'Ready for your next command';
  let processingSub = 'Say "Jarvis, Bhavna ko call karo." or type a command below.';

  if (voiceState === 'listening') {
    processingTitle = 'Capturing voice input...';
    processingSub = capturedTranscript || 'Pause briefly when finished speaking.';
  } else if (voiceState === 'processing') {
    processingTitle = 'Processing your command...';
    processingSub = 'Translating Hindi → English and identifying intent...';
  } else if (voiceState === 'speaking') {
    processingTitle = 'Assistant response ready';
    processingSub = latestResult?.command?.question || displayEnglish || 'Action preview updated.';
  } else if (latestResult?.command) {
    processingTitle = `Intent: ${latestResult.command.intent} (${latestResult.command.status})`;
    processingSub = latestResult.command.question
      ? latestResult.command.question
      : Object.keys(latestResult.command.entities).length > 0
        ? `Entities: ${JSON.stringify(latestResult.command.entities)}`
        : 'Command parsed and logged to translation history.';
  }

  return (
    <section className="hud-panel home-stage">
      {/* Recognized Hindi & Translated English */}
      <div className="transcript-row">
        <div className="transcript-card">
          <div className="transcript-card-label">
            <AudioLines size={14} />
            <span>You said (Hindi / Hinglish)</span>
          </div>
          <p className={`transcript-card-text ${displayOriginal ? '' : 'placeholder'}`}>
            {displayOriginal ? `“${displayOriginal}”` : 'Waiting for voice command...'}
          </p>
        </div>

        <div className="transcript-card">
          <div className="transcript-card-label">
            <Globe size={14} />
            <span>Translated (English)</span>
          </div>
          <p className={`transcript-card-text ${displayEnglish ? '' : 'placeholder'}`}>
            {displayEnglish || 'English translation will appear here'}
          </p>
        </div>
      </div>

      {(permissionIssue || error) && (
        <div className="error-toast" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>
            <strong>{permissionIssue ? `${permissionIssue.title}: ` : ''}</strong>
            <span>{permissionIssue ? permissionIssue.message : error}</span>
          </div>
          {permissionIssue?.instructions && permissionIssue.instructions.length > 0 && (
            <ol style={{ margin: 0, paddingLeft: 18, fontSize: '0.78rem', lineHeight: 1.45 }}>
              {permissionIssue.instructions.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {permissionIssue &&
              (permissionIssue.kind === 'system_mic' ||
                permissionIssue.kind === 'browser_mic' ||
                permissionIssue.kind === 'no_mic_device' ||
                permissionIssue.kind === 'mic_in_use') && (
                <button
                  type="button"
                  className="btn-hud"
                  style={{ padding: '5px 12px', fontSize: '0.76rem' }}
                  onClick={onRetryMic}
                >
                  Retry Microphone
                </button>
              )}
            {permissionIssue?.kind === 'call_permission' && (
              <button
                type="button"
                className="btn-hud"
                style={{ padding: '5px 12px', fontSize: '0.76rem' }}
                onClick={onGrantCallPermission}
              >
                Grant Call Permission &amp; Retry
              </button>
            )}
            {(permissionIssue?.kind === 'phone_disconnected' ||
              permissionIssue?.kind === 'call_permission') && (
              <button
                type="button"
                className="btn-hud subtle"
                style={{ padding: '5px 12px', fontSize: '0.76rem' }}
                onClick={() => onNavigate('devices')}
              >
                Open Devices
              </button>
            )}
            {permissionIssue?.retryCommand && permissionIssue.kind !== 'call_permission' && (
              <button
                type="button"
                className="btn-hud"
                style={{ padding: '5px 12px', fontSize: '0.76rem' }}
                onClick={() => onRetryCommand(permissionIssue.retryCommand!)}
              >
                Retry Action
              </button>
            )}
          </div>
        </div>
      )}

      {/* Central Animated Microphone + Real-Time Web Audio Waveform */}
      <div className="core-visualizer">
        <div className="waveform-orb-row">
          <VoiceWaveform
            side="left"
            frequencyData={frequencyData}
            voiceState={voiceState}
            audioLevel={audioLevel}
          />
          <CentralMic voiceState={voiceState} audioLevel={audioLevel} onToggle={onToggleMic} />
          <VoiceWaveform
            side="right"
            frequencyData={frequencyData}
            voiceState={voiceState}
            audioLevel={audioLevel}
          />
        </div>
      </div>

      {/* Listening pill & Processing bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <VoiceStatusBar
          voiceState={voiceState}
          wakeWord={wakeWord}
          wakeWordEnabled={wakeWordEnabled}
          processingTitle={processingTitle}
          processingSub={processingSub}
        />

        {/* Quick text command bar (inspired by reference screenshot 1) */}
        <form className="command-input-bar" onSubmit={handleSubmit}>
          <Sparkles size={16} color="var(--cyan)" />
          <input
            type="text"
            className="command-input"
            value={typedCommand}
            onChange={(e) => setTypedCommand(e.target.value)}
            placeholder='Type a command, e.g. "Bhavna ko call karo" or "Summarize my notes"...'
            aria-label="Command input"
          />
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onToggleMic}
            title="Toggle microphone"
            aria-label="Toggle microphone"
          >
            <Mic size={16} />
          </button>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={() => onNavigate('settings')}
            title="Open settings"
            aria-label="Open settings"
          >
            <Settings2 size={16} />
          </button>
          <button
            type="submit"
            className="icon-circle-btn primary"
            title="Send command"
            aria-label="Send command"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </section>
  );
}
