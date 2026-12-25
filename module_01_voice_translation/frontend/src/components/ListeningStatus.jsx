const STATUS_LABELS = {
  idle: 'Off — tap mic for always-on listening',
  standby: 'Always listening — say "Jarvis"',
  capturing: 'Jarvis detected — capturing command...',
  processing: 'Translating & saving...',
  success: 'Saved! Listening for "Jarvis"...',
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
