import { Shield } from 'lucide-react';
import type { VoiceState } from '../types/jarvis';

interface VoiceStatusBarProps {
  voiceState: VoiceState;
  wakeWord: string;
  wakeWordEnabled: boolean;
  processingTitle: string;
  processingSub: string;
}

const STATE_COPY: Record<VoiceState, { title: string; sub: string }> = {
  idle: {
    title: 'Standby',
    sub: 'Tap the microphone to wake JARVIS',
  },
  standby: {
    title: 'Armed & Ready',
    sub: 'Listening for your wake word...',
  },
  listening: {
    title: 'Listening...',
    sub: "Speak now, I'm here!",
  },
  processing: {
    title: 'Thinking...',
    sub: 'Translating & analyzing your command',
  },
  speaking: {
    title: 'Responding...',
    sub: 'Delivering assistant feedback',
  },
  error: {
    title: 'Attention Needed',
    sub: 'Check microphone or backend status',
  },
};

export function VoiceStatusBar({
  voiceState,
  wakeWord,
  wakeWordEnabled,
  processingTitle,
  processingSub,
}: VoiceStatusBarProps) {
  const copy = STATE_COPY[voiceState];
  const dynamicSub =
    voiceState === 'standby' && wakeWordEnabled
      ? `Say "${wakeWord}" followed by your Hindi or English command`
      : copy.sub;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="voice-status-pill" role="status" aria-live="polite">
          <span
            className={`status-ring-spinner ${
              voiceState === 'idle'
                ? 'idle'
                : voiceState === 'speaking'
                  ? 'speaking'
                  : voiceState === 'error'
                    ? 'error'
                    : ''
            }`}
          />
          <div>
            <div className="voice-status-title">{copy.title}</div>
            <div className="voice-status-sub">{dynamicSub}</div>
          </div>
        </div>
      </div>

      <div className="processing-bar">
        <div className="processing-emblem">
          <Shield size={18} />
        </div>
        <div className="processing-body">
          <div className="processing-title">{processingTitle}</div>
          <div className="processing-sub">{processingSub}</div>
        </div>
        {voiceState === 'processing' && (
          <div className="typing-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        )}
      </div>
    </>
  );
}
