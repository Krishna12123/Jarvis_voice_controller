import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Loader2, Plus, Trash2, XCircle } from 'lucide-react';
import type { DeviceTarget, JarvisTask, TaskPriority } from '../types/jarvis';

interface TasksViewProps {
  tasks: JarvisTask[];
  onAddTask: (title: string, priority: TaskPriority, device: DeviceTarget) => void;
  onCompleteTask: (id: string) => void;
  onRemoveTask: (id: string) => void;
}

export function TasksView({ tasks, onAddTask, onCompleteTask, onRemoveTask }: TasksViewProps) {
  const [filter, setFilter] = useState<'all' | 'main' | 'background'>('all');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('background');
  const [device, setDevice] = useState<DeviceTarget>('cloud');

  const filtered = tasks.filter((t) => (filter === 'all' ? true : t.priority === filter));
  const mainCount = tasks.filter((t) => t.priority === 'main').length;
  const bgCount = tasks.filter((t) => t.priority === 'background').length;
  const runningCount = tasks.filter((t) => t.status === 'running').length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    onAddTask(cleaned, priority, device);
    setTitle('');
  };

  return (
    <section className="hud-panel section-view">
      <div className="section-header">
        <div>
          <h2 className="section-title">TASK DASHBOARD</h2>
          <p className="section-subtitle">
            Track parallel Main and Background jobs across Laptop, Phone, and Cloud agents.
          </p>
        </div>

        <div className="tab-row">
          <button
            type="button"
            className={`tab-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({tasks.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${filter === 'main' ? 'active' : ''}`}
            onClick={() => setFilter('main')}
          >
            Main ({mainCount})
          </button>
          <button
            type="button"
            className={`tab-btn ${filter === 'background' ? 'active' : ''}`}
            onClick={() => setFilter('background')}
          >
            Background ({bgCount})
          </button>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid-3">
        <div className="sub-card">
          <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Running Jobs</span>
          <strong style={{ fontSize: '1.5rem', fontFamily: 'var(--font-display)', color: 'var(--cyan-bright)' }}>
            {runningCount}
          </strong>
        </div>
        <div className="sub-card">
          <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Main Priority</span>
          <strong style={{ fontSize: '1.5rem', fontFamily: 'var(--font-display)' }}>{mainCount}</strong>
        </div>
        <div className="sub-card">
          <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Background Queue</span>
          <strong style={{ fontSize: '1.5rem', fontFamily: 'var(--font-display)', color: 'var(--violet)' }}>
            {bgCount}
          </strong>
        </div>
      </div>

      {/* Create Task form */}
      <form
        className="sub-card"
        onSubmit={handleSubmit}
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}
      >
        <div className="field-group" style={{ flex: 2, minWidth: 200 }}>
          <label className="field-label" htmlFor="new-task-title">
            New Task Description
          </label>
          <input
            id="new-task-title"
            className="hud-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Prepare summary of architecture notes"
          />
        </div>

        <div className="field-group" style={{ minWidth: 140 }}>
          <label className="field-label" htmlFor="new-task-priority">
            Lane
          </label>
          <select
            id="new-task-priority"
            className="hud-select"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
          >
            <option value="main">Main Task</option>
            <option value="background">Background</option>
          </select>
        </div>

        <div className="field-group" style={{ minWidth: 130 }}>
          <label className="field-label" htmlFor="new-task-device">
            Target Agent
          </label>
          <select
            id="new-task-device"
            className="hud-select"
            value={device}
            onChange={(e) => setDevice(e.target.value as DeviceTarget)}
          >
            <option value="laptop">Laptop</option>
            <option value="phone">Phone</option>
            <option value="cloud">Cloud / AI</option>
          </select>
        </div>

        <button type="submit" className="btn-hud" style={{ height: 39 }}>
          <Plus size={15} />
          <span>Queue Task</span>
        </button>
      </form>

      {/* Task Cards */}
      <div className="grid-2">
        {filtered.map((task) => (
          <div key={task.id} className="sub-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className={`pill-tag ${task.priority}`}>
                  {task.priority === 'main' ? 'Main' : 'Background'}
                </span>
                <span className={`pill-tag ${task.status}`}>
                  {task.status === 'running' && <Loader2 size={11} className="spin" />}
                  {task.status === 'completed' && <CheckCircle2 size={11} />}
                  {task.status === 'queued' && <Clock size={11} />}
                  {task.status === 'failed' && <XCircle size={11} />}
                  {task.status}
                </span>
              </div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {task.device}
              </span>
            </div>

            <div>
              <h3 style={{ fontSize: '0.98rem', fontWeight: 600 }}>{task.title}</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {task.description}
              </p>
              {task.error && (
                <p style={{ fontSize: '0.76rem', color: '#fda4af', marginTop: 4 }}>
                  {task.error}
                </p>
              )}
            </div>

            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${task.progress}%` }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                {task.createdAt} · {task.progress}%
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                {task.status !== 'completed' && (
                  <button
                    type="button"
                    className="btn-hud subtle"
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                    onClick={() => onCompleteTask(task.id)}
                  >
                    Mark Done
                  </button>
                )}
                <button
                  type="button"
                  className="btn-hud danger"
                  style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                  onClick={() => onRemoveTask(task.id)}
                  aria-label={`Delete task ${task.title}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
