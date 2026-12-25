import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import ListeningStatus from '../components/ListeningStatus.jsx';
import Microphone from '../components/Microphone.jsx';
import TranslationPanel from '../components/TranslationPanel.jsx';
import VoiceWave from '../components/VoiceWave.jsx';
import { useMicrophone } from '../hooks/useMicrophone.js';
import {
  checkHealth,
  deleteTranslation,
  fetchHistory,
  translateSpokenText,
} from '../services/voiceService.js';

export default function Home() {
  const [status, setStatus] = useState('idle');
  const [micLang, setMicLang] = useState('en-IN');
  const [apiError, setApiError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const data = await fetchHistory(20, 0);
      setHistory(data.items || []);
      setHistoryTotal(data.total || 0);
    } catch {
      // leave existing history untouched on transient failure
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  const handleCommandCaptured = useCallback(
    async (commandText) => {
      setApiError(null);
      setStatus('processing');
      try {
        const data = await translateSpokenText(commandText);
        setResult(data);
        setStatus('success');
        await loadHistory();
      } catch (err) {
        setApiError(err.message || 'Voice translation failed.');
        setStatus('error');
      }
    },
    [loadHistory]
  );

  const {
    isListening,
    isWakeActive,
    audioLevel,
    liveTranscript,
    capturedTranscript,
    error: micError,
    startListening,
    stopListening,
  } = useMicrophone({ onCommandCaptured: handleCommandCaptured, lang: micLang });

  useEffect(() => {
    checkHealth()
      .then(() => {
        setBackendOnline(true);
        loadHistory();
      })
      .catch(() => setBackendOnline(false));
  }, [loadHistory]);

  const handleToggleListening = async () => {
    setApiError(null);
    if (!isListening) {
      const started = await startListening();
      setStatus(started ? 'standby' : 'error');
    } else {
      stopListening();
      setStatus('idle');
    }
  };

  const handleDeleteRecord = async (id) => {
    setApiError(null);
    try {
      await deleteTranslation(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      setHistoryTotal((prev) => Math.max(0, prev - 1));
      if (result?.translation_id === id) {
        setResult(null);
      }
    } catch (err) {
      setApiError(err.message || 'Failed to delete translation record.');
    }
  };

  const displayError = micError || apiError;

  let effectiveStatus = status;
  if (isListening && isWakeActive) {
    effectiveStatus = 'capturing';
  } else if (isListening && status !== 'processing' && status !== 'success') {
    effectiveStatus = 'standby';
  }

  const displayedOriginal = isWakeActive ? capturedTranscript : result?.original_text;

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand">
          <h1>JARVIS</h1>
          <p>Module 01 · Always-On Wake Word ("Jarvis") → English → SQLite</p>
        </div>

        <div className="pipeline-pill">
          <span>Mic:</span>
          <select
            className="mic-lang-select"
            value={micLang}
            onChange={(e) => setMicLang(e.target.value)}
            aria-label="Microphone recognition language"
            disabled={isListening}
          >
            <option value="en-IN">English / Hinglish (en-IN)</option>
            <option value="hi-IN">Hindi (hi-IN)</option>
          </select>
        </div>
      </header>

      <section className="recorder-card">
        <div className="status-row">
          <ListeningStatus status={effectiveStatus} />
          <span className={`backend-pill ${backendOnline ? 'online' : ''}`}>
            {backendOnline ? 'API Connected' : 'API Offline'}
          </span>
        </div>

        <VoiceWave active={isListening} level={audioLevel} />

        <Microphone
          isRecording={isWakeActive}
          disabled={false}
          onToggle={handleToggleListening}
        />

        <p className="hint-text">
          {!isListening
            ? 'Tap the microphone to enable always-on listening.'
            : isWakeActive
              ? capturedTranscript
                ? `Capturing: "${capturedTranscript}" (pause to save)`
                : 'Wake word heard — speak your command in Hindi...'
              : liveTranscript
                ? `Standby heard: "${liveTranscript}" (ignored until you say "Jarvis")`
                : 'Standby active — nothing is saved until you say "Jarvis".'}
        </p>
      </section>

      {displayError && (
        <div className="error-banner" role="alert">
          {displayError}
        </div>
      )}

      <TranslationPanel
        originalText={displayedOriginal}
        translatedText={result?.translated_text}
        sourceLanguage={result?.source_language || 'hi'}
        targetLanguage={result?.target_language || 'en'}
        translationId={result?.translation_id}
        command={result?.command}
      />

      <section className="panel-card history-card" aria-label="Translation history">
        <div className="panel-header">
          <span>Translation History ({historyTotal})</span>
          <button
            type="button"
            className="icon-btn"
            onClick={loadHistory}
            disabled={loadingHistory}
            aria-label="Refresh history"
          >
            <RefreshCw size={14} className={loadingHistory ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {history.length === 0 ? (
          <p className="panel-placeholder">
            No saved translations yet. Say "Jarvis ..." to store one.
          </p>
        ) : (
          <ul className="history-list">
            {history.map((item) => (
              <li key={item.id} className="history-item">
                <div className="history-texts">
                  <div className="history-original">{item.original_text}</div>
                  <div className="history-translated">{item.translated_text}</div>
                  <div className="history-meta">
                    #{item.id} · {item.source_language} → {item.target_language} ·{' '}
                    {new Date(item.created_at).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => handleDeleteRecord(item.id)}
                  aria-label={`Delete translation ${item.id}`}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
