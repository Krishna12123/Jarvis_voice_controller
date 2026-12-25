import { BatteryCharging, Laptop, ShieldCheck, Smartphone, Wifi, WifiOff } from 'lucide-react';
import type { DeviceInfo } from '../types/jarvis';

interface DevicesViewProps {
  devices: DeviceInfo[];
  onToggleConnection: (deviceId: string) => void;
  onTogglePermission: (deviceId: string, permission: keyof DeviceInfo['permissions']) => void;
}

const PERMISSION_LABELS: Record<keyof DeviceInfo['permissions'], string> = {
  screenControl: 'Screen & App Control',
  fileAccess: 'File & Document Access',
  callsAndSms: 'Calls & Messages',
  notifications: 'Notifications Sync',
};

export function DevicesView({
  devices,
  onToggleConnection,
  onTogglePermission,
}: DevicesViewProps) {
  return (
    <section className="hud-panel section-view">
      <div className="section-header">
        <div>
          <h2 className="section-title">DEVICE DASHBOARD</h2>
          <p className="section-subtitle">
            Monitor Laptop and Android agent connectivity, latency, battery, and permissions.
          </p>
        </div>
      </div>

      <div className="grid-2">
        {devices.map((device) => {
          const Icon = device.type === 'laptop' ? Laptop : Smartphone;
          return (
            <div key={device.id} className="sub-card" style={{ gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      display: 'grid',
                      placeItems: 'center',
                      border: '1px solid var(--border-strong)',
                      background: 'rgba(14, 165, 233, 0.14)',
                      color: 'var(--cyan-bright)',
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{device.name}</h3>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{device.os}</p>
                  </div>
                </div>

                <button
                  type="button"
                  className={device.connected ? 'btn-hud danger' : 'btn-hud'}
                  onClick={() => onToggleConnection(device.id)}
                >
                  {device.connected ? <WifiOff size={14} /> : <Wifi size={14} />}
                  <span>{device.connected ? 'Disconnect' : 'Connect'}</span>
                </button>
              </div>

              <div className="grid-3">
                <div className="sub-card" style={{ padding: 10, gap: 3 }}>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Status</span>
                  <span
                    style={{
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: device.connected ? 'var(--emerald)' : 'var(--text-muted)',
                    }}
                  >
                    {device.connected ? 'Connected' : 'Offline'}
                  </span>
                </div>
                <div className="sub-card" style={{ padding: 10, gap: 3 }}>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Battery</span>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <BatteryCharging size={14} color="var(--cyan)" />
                    {device.battery}%
                  </span>
                </div>
                <div className="sub-card" style={{ padding: 10, gap: 3 }}>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Latency</span>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                    {device.connected ? `${device.latencyMs}ms` : '--'}
                  </span>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                  Capabilities
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {device.capabilities.map((cap) => (
                    <span key={cap} className="pill-tag main">
                      {cap}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)',
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <ShieldCheck size={14} color="var(--cyan)" />
                  <span>Agent Permissions</span>
                </div>
                {(Object.keys(device.permissions) as Array<keyof DeviceInfo['permissions']>).map(
                  (key) => {
                    const enabled = device.permissions[key];
                    return (
                      <div key={key} className="toggle-row">
                        <span style={{ fontSize: '0.82rem' }}>{PERMISSION_LABELS[key]}</span>
                        <button
                          type="button"
                          className={`toggle-switch ${enabled ? 'on' : ''}`}
                          onClick={() => onTogglePermission(device.id, key)}
                          aria-label={`Toggle ${PERMISSION_LABELS[key]}`}
                        >
                          <span className="toggle-thumb" />
                        </button>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
