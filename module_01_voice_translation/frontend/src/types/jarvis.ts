export type NavSection = 'home' | 'tasks' | 'devices' | 'memory' | 'settings' | 'about';

export type VoiceState = 'idle' | 'standby' | 'listening' | 'processing' | 'speaking' | 'error';

export type PermissionKind =
  | 'system_mic'
  | 'browser_mic'
  | 'no_mic_device'
  | 'mic_in_use'
  | 'call_permission'
  | 'phone_disconnected'
  | 'agent_unavailable'
  | 'other';

export interface PermissionIssue {
  kind: PermissionKind;
  title: string;
  message: string;
  instructions: string[];
  canGrantInApp?: boolean;
  retryCommand?: string;
}

export type TaskPriority = 'main' | 'background';
export type TaskStatus = 'queued' | 'running' | 'completed' | 'failed';
export type DeviceTarget = 'laptop' | 'phone' | 'cloud';

export interface StructuredCommand {
  intent: string;
  entities: Record<string, string>;
  status: 'ready' | 'needs_clarification' | 'unknown';
  question?: string | null;
}

export interface TranslationResult {
  status: string;
  translation_id: number;
  original_text: string;
  translated_text: string;
  source_language: string;
  target_language: string;
  command?: StructuredCommand | null;
}

export interface TranslationHistoryItem {
  id: number;
  original_text: string;
  translated_text: string;
  source_language: string;
  target_language: string;
  status: string;
  created_at: string;
}

export interface TranslationHistoryResponse {
  items: TranslationHistoryItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface HealthResponse {
  status: string;
  service: string;
  stt_provider: string;
  translation_provider: string;
}

export interface JarvisTask {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  device: DeviceTarget;
  progress: number;
  createdAt: string;
  result?: string;
  error?: string;
}

export interface DeviceInfo {
  id: string;
  name: string;
  type: 'laptop' | 'phone';
  os: string;
  connected: boolean;
  battery: number;
  latencyMs: number;
  lastSeen: string;
  capabilities: string[];
  permissions: {
    screenControl: boolean;
    fileAccess: boolean;
    callsAndSms: boolean;
    notifications: boolean;
  };
}

export interface MemoryItem {
  id: string;
  category: 'preference' | 'contact' | 'fact' | 'note';
  title: string;
  value: string;
  createdAt: string;
}

export interface SystemEvent {
  id: string;
  title: string;
  time: string;
}

export interface JarvisSettings {
  micLanguage: 'en-IN' | 'hi-IN';
  wakeWordEnabled: boolean;
  wakeWord: string;
  voiceReplyEnabled: boolean;
  voiceGender: 'male' | 'female';
  aiEngine: 'groq' | 'openai' | 'gemini' | 'local';
  autoTranslateHindi: boolean;
  allowPhoneCalls: boolean;
  allowLaptopControl: boolean;
  apiBaseUrl: string;
  wsUrl: string;
}

export interface WebSocketMessage {
  type:
    | 'status'
    | 'task_update'
    | 'device_status'
    | 'transcript'
    | 'ai_response'
    | 'ping';
  payload: Record<string, unknown>;
}
