const BAR_WEIGHTS = [0.35, 0.55, 0.78, 0.95, 1, 0.88, 0.98, 0.82, 0.65, 0.9, 0.72, 0.5, 0.35];

export default function VoiceWave({ active = false, level = 0 }) {
  return (
    <div className={`wave-container ${active ? 'active' : ''}`} aria-hidden="true">
      {BAR_WEIGHTS.map((weight, index) => {
        const height = active ? Math.max(10, Math.round(10 + level * 52 * weight)) : 8;
        return (
          <span
            key={index}
            className="wave-bar"
            style={{ height: `${height}px` }}
          />
        );
      })}
    </div>
  );
}
