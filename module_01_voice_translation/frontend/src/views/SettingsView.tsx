import { Cpu, Globe, Mic, Shield } from 'lucide-react';
import type { JarvisSettings } from '../types/jarvis';

interface SettingsViewProps {
  settings: JarvisSettings;
  onChange: (next: JarvisSettings) => void;
  onReconnect: () => void;
}

export function SettingsView({ settings, onChange, onReconnect }: SettingsViewProps) {
  const update = <K extends keyof JarvisSettings>(key: K, value: JarvisSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <section className="hud-panel section-view">
      <div className="section-header">
        <div>
          <h2 className="section-title">SETTINGS</h2>
          <p className="section-subtitle">
            Configure voice recognition, language, AI engine preferences, permissions, and backend URLs.
          </p>
        </div>
        <button type="button" className="btn-hud" onClick={onReconnect}>
          Reconnect Backend
        </button>
      </div>

      <div className="grid-2">
        {/* Voice & Language */}
        <div className="sub-card" style={{ gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <Mic size={16} color="var(--cyan)" />
            <span>Voice & Language</span>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="mic-lang">
              Microphone Language
            </label>
            <select
              id="mic-lang"
              className="hud-select"
              value={settings.micLanguage}
              onChange={(e) => update('micLanguage', e.target.value as 'en-IN' | 'hi-IN')}
            >
              <option value="en-IN">English / Hinglish (en-IN)</option>
              <option value="hi-IN">Hindi (hi-IN)</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="wake-word">
              Wake Word
            </label>
            <input
              id="wake-word"
              className="hud-input"
              value={settings.wakeWord}
              onChange={(e) => update('wakeWord', e.target.value)}
            />
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 500 }}>Wake Word Activation</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                Only capture commands after hearing “{settings.wakeWord}”
              </div>
            </div>
            <button
              type="button"
              className={`toggle-switch ${settings.wakeWordEnabled ? 'on' : ''}`}
              onClick={() => update('wakeWordEnabled', !settings.wakeWordEnabled)}
              aria-label="Toggle wake word activation"
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 500 }}>Auto-Translate Hindi → English</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                Send transcripts through Module 01 translation pipeline
              </div>
            </div>
            <button
              type="button"
              className={`toggle-switch ${settings.autoTranslateHindi ? 'on' : ''}`}
              onClick={() => update('autoTranslateHindi', !settings.autoTranslateHindi)}
              aria-label="Toggle auto translation"
            >
              <span className="toggle-thumb" />
            </button>
          </div>
        </div>

        {/* AI Configuration */}
        <div className="sub-card" style={{ gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <Cpu size={16} color="var(--cyan)" />
            <span>AI Configuration</span>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="ai-engine">
              AI Engine
            </label>
            <select
              id="ai-engine"
              className="hud-select"
              value={settings.aiEngine}
              onChange={(e) =>
                update('aiEngine', e.target.value as JarvisSettings['aiEngine'])
              }
            >
              <option value="groq">GROQ (Fast Inference)</option>
              <option value="gemini">Gemini</option>
              <option value="openai">OpenAI</option>
              <option value="local">Local LLM</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="voice-gender">
              Assistant Voice
            </label>
            <select
              id="voice-gender"
              className="hud-select"
              value={settings.voiceGender}
              onChange={(e) => update('voiceGender', e.target.value as 'male' | 'female')}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 500 }}>Spoken Replies</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                Play voice status feedback when tasks complete
              </div>
            </div>
            <button
              type="button"
              className={`toggle-switch ${settings.voiceReplyEnabled ? 'on' : ''}`}
              onClick={() => update('voiceReplyEnabled', !settings.voiceReplyEnabled)}
              aria-label="Toggle spoken replies"
            >
              <span className="toggle-thumb" />
            </button>
          </div>
        </div>

        {/* Permissions */}
        <div className="sub-card" style={{ gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <Shield size={16} color="var(--cyan)" />
            <span>Action Permissions</span>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 500 }}>Allow Phone Calls</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                Permit Android agent to place calls after confirmation
              </div>
            </div>
            <button
              type="button"
              className={`toggle-switch ${settings.allowPhoneCalls ? 'on' : ''}`}
              onClick={() => update('allowPhoneCalls', !settings.allowPhoneCalls)}
              aria-label="Toggle phone calls permission"
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 500 }}>Allow Laptop Control</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                Permit Laptop agent to launch apps & run tasks
              </div>
            </div>
            <button
              type="button"
              className={`toggle-switch ${settings.allowLaptopControl ? 'on' : ''}`}
              onClick={() => update('allowLaptopControl', !settings.allowLaptopControl)}
              aria-label="Toggle laptop control permission"
            >
              <span className="toggle-thumb" />
            </button>
          </div>
        </div>

        {/* Backend Connection */}
        <div className="sub-card" style={{ gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <Globe size={16} color="var(--cyan)" />
            <span>Backend Endpoints</span>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="api-base">
              Python FastAPI Base URL
            </label>
            <input
              id="api-base"
              className="hud-input"
              value={settings.apiBaseUrl}
              onChange={(e) => update('apiBaseUrl', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="ws-url">
              WebSocket URL
            </label>
            <input
              id="ws-url"
              className="hud-input"
              value={settings.wsUrl}
              onChange={(e) => update('wsUrl', e.target.value)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
