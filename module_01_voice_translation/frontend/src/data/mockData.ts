import type { DeviceInfo, JarvisSettings, JarvisTask, MemoryItem, SystemEvent } from '../types/jarvis';

export const INITIAL_SETTINGS: JarvisSettings = {
  micLanguage: 'en-IN',
  wakeWordEnabled: true,
  wakeWord: 'Jarvis',
  voiceReplyEnabled: true,
  voiceGender: 'male',
  aiEngine: 'groq',
  autoTranslateHindi: true,
  allowPhoneCalls: true,
  allowLaptopControl: true,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  wsUrl: import.meta.env.VITE_WS_URL || 'ws://localhost:8000/api/v1/ws',
};

export const INITIAL_TASKS: JarvisTask[] = [
  {
    id: 'task-1',
    title: 'Calling Bhavna',
    description: 'Initiate voice call via connected Android Phone Agent.',
    priority: 'main',
    status: 'running',
    device: 'phone',
    progress: 68,
    createdAt: 'Just now',
  },
  {
    id: 'task-2',
    title: 'Summarizing Notes',
    description: 'Background document summary for project architecture notes.',
    priority: 'background',
    status: 'running',
    device: 'cloud',
    progress: 42,
    createdAt: '1 min ago',
  },
  {
    id: 'task-3',
    title: 'Open VS Code Workspace',
    description: 'Launch coding workspace on Laptop Agent.',
    priority: 'main',
    status: 'completed',
    device: 'laptop',
    progress: 100,
    createdAt: '6 min ago',
    result: 'Workspace opened successfully.',
  },
  {
    id: 'task-4',
    title: 'Translate Voice History',
    description: 'Batch verify Hindi → English transcriptions stored in SQLite.',
    priority: 'background',
    status: 'queued',
    device: 'cloud',
    progress: 0,
    createdAt: '10 min ago',
  },
];

export const INITIAL_DEVICES: DeviceInfo[] = [
  {
    id: 'dev-laptop',
    name: 'Laptop Agent',
    type: 'laptop',
    os: 'macOS / Windows',
    connected: true,
    battery: 82,
    latencyMs: 14,
    lastSeen: 'Active now',
    capabilities: ['App Launcher', 'Terminal & Coding', 'File Search', 'Screen Read'],
    permissions: {
      screenControl: true,
      fileAccess: true,
      callsAndSms: false,
      notifications: true,
    },
  },
  {
    id: 'dev-phone',
    name: 'Android Phone',
    type: 'phone',
    os: 'Android 14',
    connected: true,
    battery: 64,
    latencyMs: 28,
    lastSeen: 'Active now',
    capabilities: ['Voice Calls', 'SMS & WhatsApp', 'Contacts Lookup', 'Notifications'],
    permissions: {
      screenControl: false,
      fileAccess: false,
      callsAndSms: true,
      notifications: true,
    },
  },
];

export const INITIAL_MEMORY: MemoryItem[] = [
  {
    id: 'mem-1',
    category: 'contact',
    title: 'Bhavna',
    value: 'Primary contact — frequently called via Android Phone Agent.',
    createdAt: 'Saved memory',
  },
  {
    id: 'mem-2',
    category: 'preference',
    title: 'Preferred Voice Language',
    value: 'Speak commands in Hindi or Hinglish; translate internally to English.',
    createdAt: 'Saved memory',
  },
  {
    id: 'mem-3',
    category: 'fact',
    title: 'JARVIS Pipeline',
    value: 'Voice → Translation → AI Brain → Task Manager → Device Agents.',
    createdAt: 'Saved memory',
  },
  {
    id: 'mem-4',
    category: 'note',
    title: 'Module 01 Endpoint',
    value: 'FastAPI backend runs at http://localhost:8000 with SQLite persistence.',
    createdAt: 'Saved memory',
  },
];

export const INITIAL_EVENTS: SystemEvent[] = [
  { id: 'ev-1', title: 'Team Sync & Architecture Review', time: '2:00 PM' },
  { id: 'ev-2', title: 'Test Hindi Wake Word Pipeline', time: '5:30 PM' },
  { id: 'ev-3', title: 'Connect AI Brain & Task Queue', time: '8:00 PM' },
];
