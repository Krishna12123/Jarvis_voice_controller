import { useState, type FormEvent } from 'react';
import { Calendar, Download, History, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { MemoryItem, SystemEvent, TranslationHistoryItem } from '../types/jarvis';

interface MemoryViewProps {
  history: TranslationHistoryItem[];
  loadingHistory: boolean;
  onRefreshHistory: () => void;
  onDeleteHistory: (id: number) => void;
  memories: MemoryItem[];
  events: SystemEvent[];
  onAddMemory: (title: string, value: string, category: MemoryItem['category']) => void;
  onDeleteMemory: (id: string) => void;
}

export function MemoryView({
  history,
  loadingHistory,
  onRefreshHistory,
  onDeleteHistory,
  memories,
  events,
  onAddMemory,
  onDeleteMemory,
}: MemoryViewProps) {
  const [tab, setTab] = useState<'conversations' | 'memory'>('conversations');
  const [title, setTitle] = useState('');
  const [value, setValue] = useState('');
  const [category, setCategory] = useState<MemoryItem['category']>('note');

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ history, memories }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jarvis-memory-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !value.trim()) return;
    onAddMemory(title.trim(), value.trim(), category);
    setTitle('');
    setValue('');
  };

  return (
    <section className="hud-panel section-view">
      <div className="section-header">
        <div>
          <h2 className="section-title">MEMORY & CONVERSATION</h2>
          <p className="section-subtitle">
            Browse saved Hindi → English voice history, long-term facts, and upcoming events.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`tab-btn ${tab === 'conversations' ? 'active' : ''}`}
            onClick={() => setTab('conversations')}
          >
            <History size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
            Conversations ({history.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'memory' ? 'active' : ''}`}
            onClick={() => setTab('memory')}
          >
            Saved Facts ({memories.length})
          </button>
          <button type="button" className="btn-hud subtle" onClick={handleExport}>
            <Download size={14} />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {tab === 'conversations' ? (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="sub-card" style={{ gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '0.9rem' }}>Voice Translation History</strong>
              <button
                type="button"
                className="btn-hud subtle"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                onClick={onRefreshHistory}
                disabled={loadingHistory}
              >
                <RefreshCw size={13} className={loadingHistory ? 'spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>

            {history.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                No saved conversations yet. Say “Jarvis …” or submit a command on Home.
              </p>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: 11,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    background: 'rgba(4, 16, 36, 0.65)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{item.original_text}</div>
                    <div style={{ fontSize: '0.83rem', color: 'var(--cyan-bright)', marginTop: 2 }}>
                      {item.translated_text}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      #{item.id} · {item.source_language} → {item.target_language} ·{' '}
                      {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-hud danger"
                    style={{ padding: '5px 8px', height: 'fit-content' }}
                    onClick={() => onDeleteHistory(item.id)}
                    aria-label={`Delete record ${item.id}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="sub-card" style={{ gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.9rem', fontWeight: 600 }}>
              <Calendar size={16} color="var(--cyan)" />
              <span>Today&apos;s Events & Reminders</span>
            </div>
            {events.map((ev) => (
              <div
                key={ev.id}
                style={{
                  padding: 11,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  background: 'rgba(4, 16, 36, 0.65)',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: '0.84rem' }}>{ev.title}</span>
                <span style={{ fontSize: '0.76rem', color: 'var(--cyan)', fontFamily: 'var(--font-mono)' }}>
                  {ev.time}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <form
            className="sub-card"
            onSubmit={handleSubmit}
            style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}
          >
            <div className="field-group" style={{ flex: 1, minWidth: 160 }}>
              <label className="field-label" htmlFor="mem-title">
                Label
              </label>
              <input
                id="mem-title"
                className="hud-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Mom's Number"
              />
            </div>
            <div className="field-group" style={{ flex: 2, minWidth: 220 }}>
              <label className="field-label" htmlFor="mem-val">
                Information
              </label>
              <input
                id="mem-val"
                className="hud-input"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="What should JARVIS remember?"
              />
            </div>
            <div className="field-group" style={{ minWidth: 130 }}>
              <label className="field-label" htmlFor="mem-cat">
                Category
              </label>
              <select
                id="mem-cat"
                className="hud-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as MemoryItem['category'])}
              >
                <option value="note">Note</option>
                <option value="contact">Contact</option>
                <option value="preference">Preference</option>
                <option value="fact">Fact</option>
              </select>
            </div>
            <button type="submit" className="btn-hud" style={{ height: 39 }}>
              <Plus size={14} />
              <span>Save</span>
            </button>
          </form>

          <div className="grid-2">
            {memories.map((mem) => (
              <div key={mem.id} className="sub-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="pill-tag main">{mem.category}</span>
                  <button
                    type="button"
                    className="btn-hud danger"
                    style={{ padding: '4px 8px' }}
                    onClick={() => onDeleteMemory(mem.id)}
                    aria-label={`Remove memory ${mem.title}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <h3 style={{ fontSize: '0.96rem', fontWeight: 600 }}>{mem.title}</h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{mem.value}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
