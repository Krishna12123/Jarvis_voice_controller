export default function TranslationPanel({
  originalText,
  translatedText,
  sourceLanguage = 'hi',
  targetLanguage = 'en',
  translationId,
  command,
}) {
  return (
    <section className="results-stack" aria-label="Transcription and translation results">
      <div className="translation-grid">
        <article className="panel-card">
          <div className="panel-header">
            <span>Hindi Transcript</span>
            <span>{sourceLanguage}</span>
          </div>
          <div className="panel-body">
            {originalText || (
              <span className="panel-placeholder">
                Speak in Hindi to capture your transcript...
              </span>
            )}
          </div>
          {translationId && <div className="panel-meta">Record ID: #{translationId}</div>}
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <span>English Translation</span>
            <span>{targetLanguage}</span>
          </div>
          <div className="panel-body">
            {translatedText || (
              <span className="panel-placeholder">
                Translated English text will appear here...
              </span>
            )}
          </div>
          {translationId && <div className="panel-meta">Saved to SQLite</div>}
        </article>
      </div>

      {command && (
        <article className="panel-card command-card">
          <div className="panel-header">
            <span>AI Command Understanding (Preview — No Execution)</span>
            <span className={`command-status ${command.status}`}>{command.status}</span>
          </div>
          <pre className="command-json">{JSON.stringify(command, null, 2)}</pre>
        </article>
      )}
    </section>
  );
}
