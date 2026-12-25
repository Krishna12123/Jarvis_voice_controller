import { ArrowRight, Cpu, Globe, Mic, Smartphone, Layers } from 'lucide-react';

const STAGES = [
  { icon: Mic, title: '1. Voice Engine', desc: 'Web Audio waveform + wake-word speech capture' },
  { icon: Globe, title: '2. Translation', desc: 'Hindi / Hinglish → English via Python API' },
  { icon: Cpu, title: '3. AI Brain', desc: 'Intent parsing & task planning' },
  { icon: Layers, title: '4. Task Manager', desc: 'Parallel main & background execution queues' },
  { icon: Smartphone, title: '5. Device Agents', desc: 'Laptop & Android execution with permissions' },
];

export function AboutView() {
  return (
    <section className="hud-panel section-view">
      <div>
        <h2 className="section-title">ABOUT JARVIS</h2>
        <p className="section-subtitle">
          Standalone React + TypeScript frontend for the JARVIS Personal AI Assistant.
        </p>
      </div>

      <div className="sub-card" style={{ gap: 14 }}>
        <strong style={{ fontSize: '0.94rem' }}>Architecture Pipeline</strong>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.title}
                style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 160px' }}
              >
                <div
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-glow)',
                    background: 'rgba(5, 22, 48, 0.72)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--cyan-bright)', fontWeight: 600, fontSize: '0.84rem' }}>
                    <Icon size={15} />
                    <span>{stage.title}</span>
                  </div>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {stage.desc}
                  </p>
                </div>
                {idx < STAGES.length - 1 && (
                  <ArrowRight size={15} color="var(--cyan)" style={{ flexShrink: 0 }} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2">
        <div className="sub-card">
          <strong style={{ fontSize: '0.9rem' }}>Frontend Stack</strong>
          <ul style={{ paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.83rem', lineHeight: 1.7 }}>
            <li>React 19 + TypeScript + Vite</li>
            <li>Framer Motion smooth HUD animations</li>
            <li>Web Audio API real-time frequency waveform</li>
            <li>REST API + WebSocket client (graceful offline preview)</li>
          </ul>
        </div>

        <div className="sub-card">
          <strong style={{ fontSize: '0.9rem' }}>Backend Separation</strong>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.83rem', lineHeight: 1.6 }}>
            This project is cleanly decoupled from the Python backend (<code>Jarvis_voice_controller</code>).
            You can iterate freely on the UI while connecting to FastAPI endpoints at{' '}
            <code>/api/v1/voice/*</code> and <code>/api/v1/translations</code>, or a live WebSocket stream.
          </p>
        </div>
      </div>
    </section>
  );
}
