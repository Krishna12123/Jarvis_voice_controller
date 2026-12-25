import {
  Activity,
  Cpu,
  Grid2x2,
  Laptop,
  Loader2,
  Mic,
  Phone,
  Play,
  Search,
  Smartphone,
  Zap,
} from 'lucide-react';
import type { DeviceInfo, JarvisTask, NavSection, VoiceState } from '../types/jarvis';

interface RightStatusRailProps {
  apiOnline: boolean;
  voiceState: VoiceState;
  devices: DeviceInfo[];
  tasks: JarvisTask[];
  onNavigate: (section: NavSection) => void;
  onQuickAction: (command: string) => void;
}

export function RightStatusRail({
  apiOnline,
  voiceState,
  devices,
  tasks,
  onNavigate,
  onQuickAction,
}: RightStatusRailProps) {
  const laptop = devices.find((d) => d.type === 'laptop');
  const phone = devices.find((d) => d.type === 'phone');
  const activeTasks = tasks.filter((t) => t.status === 'running' || t.status === 'queued').slice(0, 3);

  const micLabel =
    voiceState === 'listening'
      ? 'Active'
      : voiceState === 'standby'
        ? 'Standby'
        : voiceState === 'error'
          ? 'Error'
          : 'Idle';

  return (
    <aside className="right-rail" aria-label="System status rail">
      {/* Online Card */}
      <section className="hud-panel rail-card">
        <div className="online-hero">
          <span className={`online-orb ${apiOnline ? '' : 'offline'}`} />
          <div>
            <div className="online-label">{apiOnline ? 'Online' : 'Local Preview'}</div>
            <div className="online-sub">
              {apiOnline ? 'Ready to assist' : 'Connect Python API on :8000'}
            </div>
          </div>
        </div>
      </section>

      {/* System Status */}
      <section className="hud-panel rail-card">
        <div className="rail-card-header">
          <div className="rail-card-title">
            <Activity size={16} color="var(--cyan)" />
            <span>System Status</span>
          </div>
        </div>
        <div className="status-list">
          <div className="status-item">
            <span className="status-item-label">
              <Mic size={15} color="var(--cyan)" />
              Mic
            </span>
            <span
              className={`status-value ${
                voiceState === 'listening'
                  ? 'ok'
                  : voiceState === 'standby'
                    ? 'info'
                    : voiceState === 'error'
                      ? 'warn'
                      : 'muted'
              }`}
            >
              {micLabel}
            </span>
          </div>
          <div className="status-item">
            <span className="status-item-label">
              <Laptop size={15} color="var(--cyan)" />
              Laptop
            </span>
            <span className={`status-value ${laptop?.connected ? 'ok' : 'muted'}`}>
              {laptop?.connected ? 'Connected' : 'Offline'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-item-label">
              <Smartphone size={15} color="var(--cyan)" />
              Phone
            </span>
            <span className={`status-value ${phone?.connected ? 'ok' : 'muted'}`}>
              {phone?.connected ? 'Connected' : 'Offline'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-item-label">
              <Cpu size={15} color="var(--cyan)" />
              AI Engine
            </span>
            <span className={`status-value ${apiOnline ? 'ok' : 'info'}`}>
              {apiOnline ? 'Ready' : 'Preview'}
            </span>
          </div>
        </div>
      </section>

      {/* Active Tasks */}
      <section className="hud-panel rail-card">
        <div className="rail-card-header">
          <div className="rail-card-title">
            <Zap size={16} color="var(--cyan)" />
            <span>Active Tasks</span>
          </div>
          <button
            type="button"
            style={{ fontSize: '0.72rem', color: 'var(--cyan)' }}
            onClick={() => onNavigate('tasks')}
          >
            View all
          </button>
        </div>

        <div className="mini-task-list">
          {activeTasks.length === 0 ? (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              No active tasks running.
            </p>
          ) : (
            activeTasks.map((task) => (
              <div key={task.id} className="mini-task-item">
                {task.status === 'running' ? (
                  <Loader2 size={15} className="spin" color="var(--cyan-bright)" />
                ) : (
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: 'var(--amber)',
                      margin: '0 3px',
                    }}
                  />
                )}
                <div className="mini-task-body">
                  <div className="mini-task-title">{task.title}</div>
                  <div className="mini-task-meta">
                    {task.priority === 'main' ? 'Main Task' : 'Background'} · {task.device}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Quick Actions */}
      <section className="hud-panel rail-card">
        <div className="rail-card-header">
          <div className="rail-card-title">
            <Zap size={16} color="var(--cyan)" />
            <span>Quick Actions</span>
          </div>
        </div>
        <div className="quick-actions-grid">
          <button
            type="button"
            className="quick-action-btn"
            onClick={() => onQuickAction('Bhavna ko call karo')}
          >
            <Phone size={16} />
            <span>Call</span>
          </button>
          <button
            type="button"
            className="quick-action-btn"
            onClick={() => onQuickAction('Search latest AI news')}
          >
            <Search size={16} />
            <span>Search</span>
          </button>
          <button
            type="button"
            className="quick-action-btn"
            onClick={() => onQuickAction('Open VS Code on laptop')}
          >
            <Play size={16} />
            <span>Open</span>
          </button>
          <button type="button" className="quick-action-btn" onClick={() => onNavigate('devices')}>
            <Grid2x2 size={16} />
            <span>Devices</span>
          </button>
        </div>
      </section>
    </aside>
  );
}
