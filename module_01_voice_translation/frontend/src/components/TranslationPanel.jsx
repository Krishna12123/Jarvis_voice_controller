export default function TranslationPanel({
  transcript,
  translatedText,
  sourceLanguage,
  targetLanguage,
  provider,
  durationSeconds,
}) {
  return (
    <section className="translation-grid" aria-label="Transcription and translation results">
      <article className="panel-card">
        <div className="panel-header">
          <span>Transcript</span>
          <span>{sourceLanguage || 'auto'}</span>
        </div>
        <div className="panel-body">
          {transcript || (
            <span className="panel-placeholder">
              Speak into your microphone to capture speech...
            </span>
          )}
        </div>
        {typeof durationSeconds === 'number' && durationSeconds > 0 && (
          <div className="panel-meta">Duration: {durationSeconds.toFixed(1)}s</div>
        )}
      </article>

      <article className="panel-card">
        <div className="panel-header">
          <span>Translation</span>
          <span>{targetLanguage || 'en'}</span>
        </div>
        <div className="panel-body">
          {translatedText || (
            <span className="panel-placeholder">
              Translated output will appear here...
            </span>
          )}
        </div>
        {provider && <div className="panel-meta">Provider: {provider}</div>}
      </article>
    </section>
  );
}
