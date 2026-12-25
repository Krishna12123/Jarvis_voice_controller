import {
  Brain,
  CheckSquare,
  Home,
  Info,
  MonitorSmartphone,
  Settings,
} from 'lucide-react';
import { motion } from 'framer-motion';
import type { NavSection } from '../types/jarvis';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  runningTaskCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'devices', label: 'Devices', icon: MonitorSmartphone },
  { id: 'memory', label: 'Memory', icon: Brain },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About', icon: Info },
];

export function Sidebar({ activeSection, onSelect, runningTaskCount }: SidebarProps) {
  return (
    <aside className="hud-panel sidebar" aria-label="Main navigation">
      <nav className="nav-list">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${active ? 'active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-bar"
                  className="nav-active-bar"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <Icon size={18} />
              <span>{item.label}</span>
              {item.id === 'tasks' && runningTaskCount > 0 && (
                <span className="sidebar-badge">{runningTaskCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <motion.div
          className="reactor-mini"
          animate={{ rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        >
          <div className="reactor-mini-core" />
        </motion.div>
        <span className="version-label">JARVIS v1.0</span>
      </div>
    </aside>
  );
}
