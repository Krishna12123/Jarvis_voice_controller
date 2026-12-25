const STATUS_LABELS = {
  idle: 'Ready to listen',
  listening: 'Listening...',
  processing: 'Transcribing & translating...',
  ready: 'Translation complete',
  error: 'Something went wrong',
};

export default function ListeningStatus({ status = 'idle' }) {
  const label = STATUS_LABELS[status] || STATUS_LABELS.idle;
  return (
    <div className={`status-badge ${status}`} role="status" aria-live="polite">
      <span className="status-dot" />
      <span>{label}</span>
    </div>
  );
}
