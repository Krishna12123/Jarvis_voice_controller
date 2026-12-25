import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import type { WsConnectionState } from '../services/websocket';

interface TopBarProps {
  apiOnline: boolean;
  wsState: WsConnectionState;
}

export function TopBar({ apiOnline, wsState }: TopBarProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateStr = now.toLocaleDateString([], {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <header className="hud-panel topbar">
      <div className="brand-group">
        <div className="brand-emblem" aria-hidden="true">
          <Shield size={22} />
        </div>
        <div>
          <h1 className="brand-title">JARVIS</h1>
          <p className="brand-subtitle">Your Personal AI Assistant</p>
        </div>
        <div className="topbar-divider" />
        <div className="topbar-tagline">
          <span>Think</span>
          <span>•</span>
          <span>Understand</span>
          <span>•</span>
          <span>Act</span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="topbar-clock">
          <span>{timeStr}</span>
          <span style={{ color: 'var(--text-secondary)' }}>{dateStr}</span>
        </div>
        <div className="live-badge" title="Python FastAPI backend status">
          <span className={`live-dot ${apiOnline ? 'online' : ''}`} />
          <span>{apiOnline ? 'API Connected' : 'Standalone Mode'}</span>
        </div>
        <div className="live-badge" title="WebSocket live stream status">
          <span
            className={`live-dot ${
              wsState === 'connected'
                ? 'online'
                : wsState === 'connecting'
                  ? 'connecting'
                  : ''
            }`}
          />
          <span>{wsState === 'connected' ? 'WS Live' : 'WS Standby'}</span>
        </div>
      </div>
    </header>
  );
}
