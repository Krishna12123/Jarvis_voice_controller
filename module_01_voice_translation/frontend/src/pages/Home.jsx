import { useEffect, useState } from 'react';
import ListeningStatus from '../components/ListeningStatus.jsx';
import Microphone from '../components/Microphone.jsx';
import TranslationPanel from '../components/TranslationPanel.jsx';
import VoiceWave from '../components/VoiceWave.jsx';
import { useMicrophone } from '../hooks/useMicrophone.js';
import { checkHealth, processVoice } from '../services/voiceService.js';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'ja', label: 'Japanese' },
];

export default function Home() {
  const { isRecording, audioLevel, error: micError, startRecording, stopRecording } =
    useMicrophone();

  const [sourceLanguage, setSourceLanguage] = useState('auto');
  const [targetLanguage, setTargetLanguage] = useState('hi');
  const [status, setStatus] = useState('idle');
  const [apiError, setApiError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [result, setResult] = useState({
    transcript: '',
    translated_text: '',
    source_language: 'auto',
    target_language: 'hi',
    duration_seconds: 0,
    provider: '',
  });

  useEffect(() => {
    checkHealth()
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false));
  }, []);

  const handleToggleRecording = async () => {
    setApiError(null);

    if (!isRecording) {
      const started = await startRecording();
      setStatus(started ? 'listening' : 'error');
      return;
    }

    setStatus('processing');
    const audioBlob = await stopRecording();
    if (!audioBlob || audioBlob.size === 0) {
      setStatus('error');
      setApiError('No audio was captured. Please try again.');
      return;
    }

    try {
      const data = await processVoice(audioBlob, sourceLanguage, targetLanguage);
      setResult(data);
      setStatus('ready');
    } catch (err) {
      setApiError(err.message || 'Failed to process voice input.');
      setStatus('error');
    }
  };

  const displayError = micError || apiError;

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand">
          <h1>JARVIS</h1>
          <p>Module 01 · Voice Translation</p>
        </div>

        <div className="lang-controls">
          <select
            value={sourceLanguage}
            onChange={(e) => setSourceLanguage(e.target.value)}
            aria-label="Source language"
          >
            <option value="auto">Auto Detect</option>
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
          <span className="lang-arrow">→</span>
          <select
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            aria-label="Target language"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      <section className="recorder-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <ListeningStatus status={status} />
          <span className={`backend-pill ${backendOnline ? 'online' : ''}`}>
            {backendOnline ? 'API Connected' : 'API Offline'}
          </span>
        </div>

        <VoiceWave active={isRecording} level={audioLevel} />

        <Microphone
          isRecording={isRecording}
          disabled={status === 'processing'}
          onToggle={handleToggleRecording}
        />

        <p className="hint-text">
          {isRecording
            ? 'Tap the button again to stop and translate.'
            : 'Tap the microphone to start speaking.'}
        </p>
      </section>

      {displayError && (
        <div className="error-banner" role="alert">
          {displayError}
        </div>
      )}

      <TranslationPanel
        transcript={result.transcript}
        translatedText={result.translated_text}
        sourceLanguage={result.source_language || sourceLanguage}
        targetLanguage={result.target_language || targetLanguage}
        provider={result.provider}
        durationSeconds={result.duration_seconds}
      />
    </main>
  );
}
