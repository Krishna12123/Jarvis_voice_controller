import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RightStatusRail } from './components/RightStatusRail';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  INITIAL_DEVICES,
  INITIAL_EVENTS,
  INITIAL_MEMORY,
  INITIAL_SETTINGS,
  INITIAL_TASKS,
} from './data/mockData';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import {
  checkBackendHealth,
  deleteTranslationRecord,
  fetchTranslationHistory,
  reportPermissionEvent,
  translateSpokenText,
} from './services/api';
import { JarvisWebSocketClient, type WsConnectionState } from './services/websocket';
import type {
  DeviceInfo,
  DeviceTarget,
  JarvisSettings,
  JarvisTask,
  MemoryItem,
  NavSection,
  PermissionIssue,
  TaskPriority,
  TranslationHistoryItem,
  TranslationResult,
  VoiceState,
  WebSocketMessage,
} from './types/jarvis';
import { AboutView } from './views/AboutView';
import { DevicesView } from './views/DevicesView';
import { HomeView } from './views/HomeView';
import { MemoryView } from './views/MemoryView';
import { SettingsView } from './views/SettingsView';
import { TasksView } from './views/TasksView';

const SETTINGS_STORAGE_KEY = 'jarvis_frontend_settings_v1';

function loadInitialSettings(): JarvisSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return INITIAL_SETTINGS;
    return { ...INITIAL_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return INITIAL_SETTINGS;
  }
}

function inferDevice(text: string): DeviceTarget {
  const lower = text.toLowerCase();
  if (/(call|phone|sms|message|whatsapp|ring|bhavna)/.test(lower)) return 'phone';
  if (/(laptop|mac|windows|code|vs code|terminal|open|file)/.test(lower)) return 'laptop';
  return 'cloud';
}

function inferPriority(text: string): TaskPriority {
  const lower = text.toLowerCase();
  if (/(summary|summarize|background|batch|report|notes)/.test(lower)) return 'background';
  return 'main';
}

function quickOfflineTranslate(text: string): TranslationResult {
  const lower = text.toLowerCase();
  let translated = text;
  let intent = 'general_query';
  let entities: Record<string, string> = { text };

  if (/bhavna.*call|call.*bhavna|भावना.*फोन/.test(lower)) {
    translated = 'Call Bhavna.';
    intent = 'make_call';
    entities = { contact_name: 'Bhavna' };
  } else if (/call\s+(.+)/.test(lower)) {
    const match = lower.match(/call\s+([^.!?]+)/);
    const contact = match ? match[1].trim() : 'contact';
    translated = `Call ${contact}.`;
    intent = 'make_call';
    entities = { contact_name: contact };
  } else if (/summar/.test(lower)) {
    intent = 'summarize_document';
    entities = { target: 'notes' };
  } else if (/open\s+(.+)/.test(lower)) {
    intent = 'open_app';
    entities = { app: lower.replace(/^.*open\s+/, '').trim() };
  }

  return {
    status: 'preview',
    translation_id: Date.now(),
    original_text: text,
    translated_text: translated,
    source_language: /[\u0900-\u097F]/.test(text) || /(karo|batao|kholo|bhejo|lagao)/.test(lower) ? 'hi' : 'en',
    target_language: 'en',
    command: {
      intent,
      entities,
      status: 'ready',
      question: null,
    },
  };
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [settings, setSettings] = useState<JarvisSettings>(loadInitialSettings);
  const [apiOnline, setApiOnline] = useState(false);
  const [wsState, setWsState] = useState<WsConnectionState>('disconnected');
  const [pipelineState, setPipelineState] = useState<VoiceState>('idle');
  const [apiError, setApiError] = useState<string | null>(null);
  const [actionIssue, setActionIssue] = useState<PermissionIssue | null>(null);
  const [latestResult, setLatestResult] = useState<TranslationResult | null>(null);
  const [history, setHistory] = useState<TranslationHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [tasks, setTasks] = useState<JarvisTask[]>(INITIAL_TASKS);
  const [devices, setDevices] = useState<DeviceInfo[]>(INITIAL_DEVICES);
  const [memories, setMemories] = useState<MemoryItem[]>(INITIAL_MEMORY);

  const wsRef = useRef<JarvisWebSocketClient | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  const loadHistory = useCallback(
    async (baseUrl?: string) => {
      setLoadingHistory(true);
      try {
        const res = await fetchTranslationHistory(25, 0, baseUrl ?? settings.apiBaseUrl);
        setHistory(res.items || []);
      } catch {
        // leave current history untouched
      } finally {
        setLoadingHistory(false);
      }
    },
    [settings.apiBaseUrl]
  );

  const connectBackend = useCallback(
    async (nextSettings?: JarvisSettings) => {
      const target = nextSettings ?? settings;
      try {
        await checkBackendHealth(target.apiBaseUrl);
        setApiOnline(true);
        loadHistory(target.apiBaseUrl);
      } catch {
        setApiOnline(false);
      }

      if (wsRef.current) {
        wsRef.current.disconnect();
      }
      const wsClient = new JarvisWebSocketClient({
        url: target.wsUrl,
        onStateChange: setWsState,
        onMessage: (msg: WebSocketMessage) => {
          if (msg.type === 'task_update' && msg.payload.task) {
            const incoming = msg.payload.task as JarvisTask;
            setTasks((prev) => {
              const exists = prev.some((t) => t.id === incoming.id);
              if (exists) {
                return prev.map((t) => (t.id === incoming.id ? incoming : t));
              }
              return [incoming, ...prev];
            });
          } else if (msg.type === 'status' && typeof msg.payload.state === 'string') {
            setPipelineState(msg.payload.state as VoiceState);
          }
        },
      });
      wsRef.current = wsClient;
      wsClient.connect();
    },
    [loadHistory, settings]
  );

  useEffect(() => {
    void connectBackend();
    return () => {
      wsRef.current?.disconnect();
    };
    // Initial mount connection
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logIssueToBackend = useCallback(
    (issue: PermissionIssue, source: string) => {
      if (!apiOnline) return;
      const platform =
        typeof navigator !== 'undefined' && /win/i.test(navigator.userAgent)
          ? 'windows'
          : typeof navigator !== 'undefined' && /mac/i.test(navigator.userAgent)
            ? 'macos'
            : 'unknown';
      void reportPermissionEvent(
        {
          source,
          permission: issue.kind,
          status: 'denied',
          detail: `${issue.title}: ${issue.message}`.slice(0, 500),
          platform,
        },
        settings.apiBaseUrl
      );
    },
    [apiOnline, settings.apiBaseUrl]
  );

  const queueTaskFromCommand = useCallback(
    (result: TranslationResult, originalCommand: string): boolean => {
      const intent = result.command?.intent;
      const targetDevice = inferDevice(result.translated_text);
      const priority = inferPriority(result.translated_text);

      // Authorize phone calls strictly before claiming execution
      if (intent === 'make_call') {
        const contact = result.command?.entities?.contact_name || 'contact';
        const phoneDevice = devices.find((d) => d.type === 'phone');

        if (!settings.allowPhoneCalls || !phoneDevice?.permissions.callsAndSms) {
          const issue: PermissionIssue = {
            kind: 'call_permission',
            title: 'Call Permission Required',
            message: `Cannot call ${contact} because phone call authorization is disabled.`,
            instructions: [
              'Enable "Allow Phone Calls" in Settings and "Calls & Messages" on the Android Phone card in Devices.',
              'Or click "Grant Call Permission & Retry" to authorize explicitly.',
            ],
            canGrantInApp: true,
            retryCommand: originalCommand,
          };
          setActionIssue(issue);
          logIssueToBackend(issue, 'jarvis-frontend:phone-guard');
          setTasks((prev) => [
            {
              id: `task-${Date.now()}`,
              title: `Call ${contact}`,
              description: `Blocked: phone call permission not granted.`,
              priority: 'main',
              status: 'failed',
              device: 'phone',
              progress: 0,
              createdAt: 'Just now',
              error: issue.message,
            },
            ...prev,
          ]);
          return false;
        }

        if (!phoneDevice.connected) {
          const issue: PermissionIssue = {
            kind: 'phone_disconnected',
            title: 'Phone Agent Disconnected',
            message: `Cannot call ${contact} because the Android Phone Agent is offline.`,
            instructions: [
              'Open Devices and connect the Android Phone Agent.',
              'Click Retry Action once connected.',
            ],
            retryCommand: originalCommand,
          };
          setActionIssue(issue);
          logIssueToBackend(issue, 'jarvis-frontend:phone-guard');
          setTasks((prev) => [
            {
              id: `task-${Date.now()}`,
              title: `Call ${contact}`,
              description: `Failed: Android Phone Agent is disconnected.`,
              priority: 'main',
              status: 'failed',
              device: 'phone',
              progress: 0,
              createdAt: 'Just now',
              error: issue.message,
            },
            ...prev,
          ]);
          return false;
        }

        // Honest reporting: Module 01 backend parses make_call as preview-only (no executor yet)
        const issue: PermissionIssue = {
          kind: 'agent_unavailable',
          title: 'Call Authorized — Phone Agent Not Connected to Backend',
          message: `Parsed make_call for "${contact}" with permissions enabled, but no Android call executor is implemented in Module 01 backend yet. No call was placed.`,
          instructions: [
            'Connect an authorized Android Phone Agent service to execute make_call intents.',
          ],
          retryCommand: originalCommand,
        };
        setActionIssue(issue);
        logIssueToBackend(issue, 'jarvis-frontend:phone-executor');
        setTasks((prev) => [
          {
            id: `task-${Date.now()}`,
            title: `Call ${contact} (Awaiting Agent)`,
            description: issue.message,
            priority: 'main',
            status: 'queued',
            device: 'phone',
            progress: 0,
            createdAt: 'Just now',
          },
          ...prev,
        ]);
        return false;
      }

      setActionIssue(null);
      setTasks((prev) => [
        {
          id: `task-${Date.now()}`,
          title:
            result.translated_text.length > 48
              ? `${result.translated_text.slice(0, 48)}…`
              : result.translated_text,
          description: `Queued from voice/text command: "${result.translated_text}"`,
          priority,
          status: 'queued',
          device: targetDevice,
          progress: 0,
          createdAt: 'Just now',
        },
        ...prev,
      ]);
      return true;
    },
    [devices, logIssueToBackend, settings.allowPhoneCalls]
  );

  const handleCommand = useCallback(
    async (commandText: string) => {
      setApiError(null);
      setActionIssue(null);
      setPipelineState('processing');

      wsRef.current?.send({
        type: 'command',
        payload: { text: commandText, language: settings.micLanguage },
      });

      if (apiOnline) {
        try {
          const result = await translateSpokenText(commandText, settings.apiBaseUrl);
          setLatestResult(result);
          const ok = queueTaskFromCommand(result, commandText);
          await loadHistory(settings.apiBaseUrl);
          if (ok) {
            setPipelineState('speaking');
            window.setTimeout(() => setPipelineState('idle'), 1800);
          } else {
            setPipelineState('error');
          }
          return;
        } catch (err) {
          setApiError(
            err instanceof Error
              ? `${err.message} (Showing local preview result.)`
              : 'Backend call failed. Showing local preview result.'
          );
        }
      }

      // Graceful standalone preview fallback when Python backend isn't running
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      const preview = quickOfflineTranslate(commandText);
      setLatestResult(preview);
      const ok = queueTaskFromCommand(preview, commandText);
      setHistory((prev) => [
        {
          id: preview.translation_id,
          original_text: preview.original_text,
          translated_text: preview.translated_text,
          source_language: preview.source_language,
          target_language: 'en',
          status: 'preview',
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      if (ok) {
        setPipelineState('speaking');
        window.setTimeout(() => setPipelineState('idle'), 1600);
      } else {
        setPipelineState('error');
      }
    },
    [apiOnline, loadHistory, queueTaskFromCommand, settings.apiBaseUrl, settings.micLanguage]
  );

  const {
    isListening,
    isWakeActive,
    audioLevel,
    frequencyData,
    liveTranscript,
    capturedTranscript,
    permissionIssue: micPermissionIssue,
    error: micError,
    startListening,
    stopListening,
  } = useVoiceEngine({
    lang: settings.micLanguage,
    wakeWordEnabled: settings.wakeWordEnabled,
    wakeWord: settings.wakeWord,
    onCommandCaptured: handleCommand,
    onPermissionIssue: (issue) => logIssueToBackend(issue, 'jarvis-frontend:microphone'),
  });

  const handleToggleMic = async () => {
    setApiError(null);
    if (isListening) {
      stopListening();
      setPipelineState('idle');
    } else {
      const ok = await startListening();
      setPipelineState(ok ? 'standby' : 'error');
    }
  };

  const handleRetryMic = async () => {
    setApiError(null);
    stopListening();
    const ok = await startListening();
    setPipelineState(ok ? 'standby' : 'error');
  };

  const handleGrantCallPermission = () => {
    const retryCmd = actionIssue?.retryCommand;
    setSettings((prev) => ({ ...prev, allowPhoneCalls: true }));
    setDevices((prev) =>
      prev.map((d) =>
        d.type === 'phone'
          ? { ...d, permissions: { ...d.permissions, callsAndSms: true } }
          : d
      )
    );
    setActionIssue(null);
    if (retryCmd) {
      void handleCommand(retryCmd);
    }
  };

  let effectiveVoiceState: VoiceState = pipelineState;
  if (isListening && isWakeActive) {
    effectiveVoiceState = 'listening';
  } else if (isListening && pipelineState !== 'processing' && pipelineState !== 'speaking') {
    effectiveVoiceState = 'standby';
  }

  const handleDeleteHistory = async (id: number) => {
    if (apiOnline) {
      try {
        await deleteTranslationRecord(id, settings.apiBaseUrl);
      } catch (err) {
        setApiError(err instanceof Error ? err.message : 'Failed to delete record.');
        return;
      }
    }
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddTask = (title: string, priority: TaskPriority, device: DeviceTarget) => {
    setTasks((prev) => [
      {
        id: `task-${Date.now()}`,
        title,
        description: `Created manually for ${device} agent.`,
        priority,
        status: 'running',
        device,
        progress: 15,
        createdAt: 'Just now',
      },
      ...prev,
    ]);
  };

  const handleCompleteTask = (id: string) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, status: 'completed', progress: 100 } : task))
    );
  };

  const handleRemoveTask = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  const handleToggleDeviceConnection = (deviceId: string) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId ? { ...d, connected: !d.connected, lastSeen: !d.connected ? 'Active now' : 'Offline' } : d
      )
    );
  };

  const handleToggleDevicePermission = (
    deviceId: string,
    permission: keyof DeviceInfo['permissions']
  ) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? { ...d, permissions: { ...d.permissions, [permission]: !d.permissions[permission] } }
          : d
      )
    );
  };

  const handleAddMemory = (title: string, value: string, category: MemoryItem['category']) => {
    setMemories((prev) => [
      { id: `mem-${Date.now()}`, title, value, category, createdAt: 'Just now' },
      ...prev,
    ]);
  };

  const handleDeleteMemory = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  const runningTaskCount = tasks.filter((t) => t.status === 'running').length;
  const showRightRail = activeSection === 'home';

  return (
    <>
      <div className="hud-bg-radial" />
      <div className="hud-bg-grid" />

      <div className="jarvis-shell">
        <TopBar apiOnline={apiOnline} wsState={wsState} />

        <div className={`workspace-grid ${showRightRail ? '' : 'no-right-rail'}`}>
          <Sidebar
            activeSection={activeSection}
            onSelect={setActiveSection}
            runningTaskCount={runningTaskCount}
          />

          <main className="center-stage">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}
              >
                {activeSection === 'home' && (
                  <HomeView
                    voiceState={effectiveVoiceState}
                    audioLevel={audioLevel}
                    frequencyData={frequencyData}
                    liveTranscript={liveTranscript}
                    capturedTranscript={capturedTranscript}
                    latestResult={latestResult}
                    error={micError || apiError}
                    permissionIssue={micPermissionIssue || actionIssue}
                    wakeWord={settings.wakeWord}
                    wakeWordEnabled={settings.wakeWordEnabled}
                    onToggleMic={handleToggleMic}
                    onRetryMic={() => void handleRetryMic()}
                    onGrantCallPermission={handleGrantCallPermission}
                    onRetryCommand={(cmd) => void handleCommand(cmd)}
                    onSubmitCommand={handleCommand}
                    onNavigate={setActiveSection}
                  />
                )}

                {activeSection === 'tasks' && (
                  <TasksView
                    tasks={tasks}
                    onAddTask={handleAddTask}
                    onCompleteTask={handleCompleteTask}
                    onRemoveTask={handleRemoveTask}
                  />
                )}

                {activeSection === 'devices' && (
                  <DevicesView
                    devices={devices}
                    onToggleConnection={handleToggleDeviceConnection}
                    onTogglePermission={handleToggleDevicePermission}
                  />
                )}

                {activeSection === 'memory' && (
                  <MemoryView
                    history={history}
                    loadingHistory={loadingHistory}
                    onRefreshHistory={() => void loadHistory()}
                    onDeleteHistory={handleDeleteHistory}
                    memories={memories}
                    events={INITIAL_EVENTS}
                    onAddMemory={handleAddMemory}
                    onDeleteMemory={handleDeleteMemory}
                  />
                )}

                {activeSection === 'settings' && (
                  <SettingsView
                    settings={settings}
                    onChange={setSettings}
                    onReconnect={() => void connectBackend(settings)}
                  />
                )}

                {activeSection === 'about' && <AboutView />}
              </motion.div>
            </AnimatePresence>
          </main>

          {showRightRail && (
            <RightStatusRail
              apiOnline={apiOnline}
              voiceState={effectiveVoiceState}
              devices={devices}
              tasks={tasks}
              onNavigate={setActiveSection}
              onQuickAction={(cmd) => void handleCommand(cmd)}
            />
          )}
        </div>
      </div>
    </>
  );
}
