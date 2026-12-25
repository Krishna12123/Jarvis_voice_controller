import { useCallback, useEffect, useRef, useState } from 'react';
import type { PermissionIssue } from '../types/jarvis';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
  webkitAudioContext?: typeof AudioContext;
}

const DEFAULT_WAKE_REGEX = /(?:\bjarvis\b|जार्विस|जर्विस|जारविस|जरविस)/i;
const SILENCE_SUBMIT_MS = 2000;
const EMPTY_CAPTURE_TIMEOUT_MS = 10000;
const BAR_COUNT = 28;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as WindowWithSpeech;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function getPlatformHint(): string {
  if (typeof navigator === 'undefined') return 'your OS';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('mac')) return 'macos';
  return 'other';
}

function classifyMicError(err: unknown): PermissionIssue {
  const name = err instanceof Error ? err.name : '';
  const rawMessage = err instanceof Error ? err.message : String(err || 'Microphone access failed.');
  const lower = rawMessage.toLowerCase();
  const platform = getPlatformHint();

  const osInstructions =
    platform === 'windows'
      ? [
          'Open Windows Settings → Privacy & security → Microphone.',
          'Turn ON "Microphone access" and "Let desktop apps access your microphone".',
          'Make sure your browser (Chrome/Edge) is allowed, then click Retry Microphone.',
        ]
      : platform === 'macos'
        ? [
            'Open System Settings → Privacy & Security → Microphone.',
            'Enable your browser (Chrome/Edge/Safari).',
            'Restart the browser if prompted, then click Retry Microphone.',
          ]
        : [
            'Open your operating system microphone privacy settings.',
            'Grant microphone access to your browser, then click Retry Microphone.',
          ];

  if (
    (name === 'NotAllowedError' || name === 'PermissionDeniedError') &&
    lower.includes('system')
  ) {
    return {
      kind: 'system_mic',
      title: 'Microphone Blocked by System',
      message: rawMessage,
      instructions: osInstructions,
    };
  }

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      kind: 'browser_mic',
      title: 'Microphone Permission Denied',
      message: rawMessage,
      instructions: [
        'Click the lock / site-settings icon to the left of the browser address bar.',
        'Change Microphone from "Block" to "Allow".',
        'Click Retry Microphone below.',
      ],
    };
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      kind: 'no_mic_device',
      title: 'No Microphone Found',
      message: rawMessage,
      instructions: [
        'Connect or enable an audio input device in your system sound settings.',
        'Click Retry Microphone once a microphone is detected.',
      ],
    };
  }

  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      kind: 'mic_in_use',
      title: 'Microphone Unavailable',
      message: rawMessage,
      instructions: [
        'Close other apps that may be using your microphone (calls, recorders, tabs).',
        'Check OS audio input settings, then click Retry Microphone.',
      ],
    };
  }

  return {
    kind: 'other',
    title: 'Microphone Error',
    message: rawMessage,
    instructions: ['Check your browser and system microphone settings, then retry.'],
  };
}

function buildWakeRegex(wakeWord: string): RegExp {
  const cleaned = wakeWord.trim();
  if (!cleaned || cleaned.toLowerCase() === 'jarvis') {
    return DEFAULT_WAKE_REGEX;
  }
  const escaped = cleaned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:\\b${escaped}\\b|जार्विस|जर्विस|जारविस|जरविस)`, 'i');
}

function extractAfterWakeWord(text: string, wakeRegex: RegExp): string | null {
  const match = wakeRegex.exec(text);
  if (!match) return null;
  return text
    .slice(match.index + match[0].length)
    .replace(/^[\s,.:;!?-]+/, '')
    .trim();
}

interface UseVoiceEngineOptions {
  lang: 'en-IN' | 'hi-IN';
  wakeWordEnabled: boolean;
  wakeWord: string;
  onCommandCaptured: (commandText: string) => void;
  onPermissionIssue?: (issue: PermissionIssue) => void;
}

export function useVoiceEngine({
  lang,
  wakeWordEnabled,
  wakeWord,
  onCommandCaptured,
  onPermissionIssue,
}: UseVoiceEngineOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isWakeActive, setIsWakeActive] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [frequencyData, setFrequencyData] = useState<number[]>(() => Array(BAR_COUNT).fill(0));
  const [liveTranscript, setLiveTranscript] = useState('');
  const [capturedTranscript, setCapturedTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [permissionIssue, setPermissionIssue] = useState<PermissionIssue | null>(null);
  const [micPermissionState, setMicPermissionState] = useState<string>('unknown');

  const onCommandRef = useRef(onCommandCaptured);
  const onIssueRef = useRef(onPermissionIssue);
  const wakeRegexRef = useRef(buildWakeRegex(wakeWord));
  const wakeEnabledRef = useRef(wakeWordEnabled);
  const isListeningRef = useRef(false);
  const isWakeActiveRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const emptyTimeoutRef = useRef<number | null>(null);
  const wakeFinalRef = useRef('');
  const wakeInterimRef = useRef('');
  const lastFinalIndexRef = useRef(0);

  useEffect(() => {
    onCommandRef.current = onCommandCaptured;
  }, [onCommandCaptured]);

  useEffect(() => {
    onIssueRef.current = onPermissionIssue;
  }, [onPermissionIssue]);

  useEffect(() => {
    wakeRegexRef.current = buildWakeRegex(wakeWord);
  }, [wakeWord]);

  useEffect(() => {
    wakeEnabledRef.current = wakeWordEnabled;
  }, [wakeWordEnabled]);

  // Monitor browser microphone permission status (read-only) so UI updates once granted.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    let statusObj: PermissionStatus | null = null;
    let cancelled = false;

    navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((res) => {
        if (cancelled) return;
        statusObj = res;
        setMicPermissionState(res.state);
        res.onchange = () => {
          setMicPermissionState(res.state);
          if (res.state === 'granted') {
            setPermissionIssue((prev) =>
              prev && (prev.kind === 'browser_mic' || prev.kind === 'system_mic') ? null : prev
            );
            setError(null);
          }
        };
      })
      .catch(() => {
        // Permissions API unavailable for microphone on some browsers
      });

    return () => {
      cancelled = true;
      if (statusObj) statusObj.onchange = null;
    };
  }, []);

  const speechSupported = Boolean(getSpeechCtor());

  const clearTimers = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (emptyTimeoutRef.current !== null) {
      window.clearTimeout(emptyTimeoutRef.current);
      emptyTimeoutRef.current = null;
    }
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const resetToStandby = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (emptyTimeoutRef.current !== null) {
      window.clearTimeout(emptyTimeoutRef.current);
      emptyTimeoutRef.current = null;
    }
    isWakeActiveRef.current = false;
    wakeFinalRef.current = '';
    wakeInterimRef.current = '';
    setIsWakeActive(false);
    setCapturedTranscript('');
  }, []);

  const commitCapturedCommand = useCallback(() => {
    const raw = `${wakeFinalRef.current} ${wakeInterimRef.current}`.trim();
    const cleaned = raw
      .replace(new RegExp(wakeRegexRef.current.source, 'gi'), '')
      .replace(/^[\s,.:;!?-]+/, '')
      .trim();
    resetToStandby();
    if (cleaned) {
      onCommandRef.current(cleaned);
    }
  }, [resetToStandby]);

  const scheduleSilenceSubmit = useCallback(
    (hasText: boolean) => {
      if (silenceTimerRef.current !== null) window.clearTimeout(silenceTimerRef.current);
      if (emptyTimeoutRef.current !== null) window.clearTimeout(emptyTimeoutRef.current);

      if (hasText) {
        silenceTimerRef.current = window.setTimeout(() => {
          commitCapturedCommand();
        }, SILENCE_SUBMIT_MS);
      } else {
        emptyTimeoutRef.current = window.setTimeout(() => {
          resetToStandby();
        }, EMPTY_CAPTURE_TIMEOUT_MS);
      }
    },
    [commitCapturedCommand, resetToStandby]
  );

  const cleanupAudio = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setAudioLevel(0);
    setFrequencyData(Array(BAR_COUNT).fill(0));
  }, []);

  const reportIssue = useCallback((issue: PermissionIssue) => {
    setPermissionIssue(issue);
    setError(issue.message);
    onIssueRef.current?.(issue);
  }, []);

  const startRecognitionLoop = useCallback(() => {
    const Ctor = getSpeechCtor();
    if (!Ctor || !isListeningRef.current) return;

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    lastFinalIndexRef.current = 0;

    recognition.onresult = (event) => {
      let newestFinal = '';
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          if (i >= lastFinalIndexRef.current) {
            newestFinal += `${piece} `;
            lastFinalIndexRef.current = i + 1;
          }
        } else {
          interim += piece;
        }
      }

      const trimmedFinal = newestFinal.trim();
      const trimmedInterim = interim.trim();
      const combined = `${trimmedFinal} ${trimmedInterim}`.trim();
      if (!combined) return;

      setLiveTranscript(combined);

      const wakeRegex = wakeRegexRef.current;

      if (!wakeEnabledRef.current && !isWakeActiveRef.current) {
        isWakeActiveRef.current = true;
        setIsWakeActive(true);
        wakeFinalRef.current = trimmedFinal;
        wakeInterimRef.current = trimmedInterim;
        setCapturedTranscript(combined);
        scheduleSilenceSubmit(Boolean(combined));
        return;
      }

      if (!isWakeActiveRef.current) {
        const finalAfterWake = trimmedFinal ? extractAfterWakeWord(trimmedFinal, wakeRegex) : null;
        const interimAfterWake = trimmedInterim
          ? extractAfterWakeWord(trimmedInterim, wakeRegex)
          : null;
        const combinedAfterWake = extractAfterWakeWord(combined, wakeRegex);

        if (combinedAfterWake !== null) {
          isWakeActiveRef.current = true;
          setIsWakeActive(true);

          if (finalAfterWake !== null) {
            wakeFinalRef.current = finalAfterWake;
            wakeInterimRef.current = trimmedInterim;
          } else if (interimAfterWake !== null) {
            wakeFinalRef.current = '';
            wakeInterimRef.current = interimAfterWake;
          } else {
            wakeFinalRef.current = '';
            wakeInterimRef.current = combinedAfterWake;
          }

          const display = `${wakeFinalRef.current} ${wakeInterimRef.current}`.trim();
          setCapturedTranscript(display);
          scheduleSilenceSubmit(Boolean(display));
        }
        return;
      }

      if (trimmedFinal) {
        const finalAfterWake = extractAfterWakeWord(trimmedFinal, wakeRegex);
        if (finalAfterWake !== null) {
          wakeFinalRef.current = finalAfterWake;
        } else {
          wakeFinalRef.current = `${wakeFinalRef.current} ${trimmedFinal}`.trim();
        }
      }

      const interimAfterWake = trimmedInterim
        ? extractAfterWakeWord(trimmedInterim, wakeRegex)
        : null;
      if (interimAfterWake !== null) {
        wakeFinalRef.current = '';
        wakeInterimRef.current = interimAfterWake;
      } else {
        wakeInterimRef.current = trimmedInterim;
      }

      const display = `${wakeFinalRef.current} ${wakeInterimRef.current}`.trim();
      setCapturedTranscript(display);
      scheduleSilenceSubmit(Boolean(display));
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        isListeningRef.current = false;
        setIsListening(false);
        const issue: PermissionIssue = {
          kind: 'browser_mic',
          title: 'Speech Recognition Permission Denied',
          message: `Speech recognition blocked (${event.error}).`,
          instructions: [
            'Allow Microphone access for this site in your browser address bar.',
            'Ensure your OS microphone privacy setting allows your browser.',
            'Click Retry Microphone below.',
          ],
        };
        reportIssue(issue);
        return;
      }
      setError(`Speech recognition error: ${event.error}`);
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      if (isListeningRef.current) {
        restartTimerRef.current = window.setTimeout(() => {
          startRecognitionLoop();
        }, 250);
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      if (isListeningRef.current) {
        restartTimerRef.current = window.setTimeout(() => {
          startRecognitionLoop();
        }, 400);
      }
    }
  }, [lang, reportIssue, scheduleSilenceSubmit]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    clearTimers();
    resetToStandby();
    setIsListening(false);
    setLiveTranscript('');

    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        // ignore abort failures
      }
    }
    cleanupAudio();
  }, [cleanupAudio, clearTimers, resetToStandby]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  const startListening = useCallback(async (): Promise<boolean> => {
    setError(null);
    setPermissionIssue(null);
    setLiveTranscript('');
    resetToStandby();

    if (!navigator.mediaDevices?.getUserMedia) {
      reportIssue({
        kind: 'other',
        title: 'Microphone Unsupported',
        message: 'Microphone capture is not supported in this browser.',
        instructions: ['Open JARVIS in Chrome or Edge on localhost or HTTPS.'],
      });
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicPermissionState('granted');

      const AudioCtx = window.AudioContext || (window as WindowWithSpeech).webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('Web Audio API is not supported in this browser.');
      }
      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const rawBins = new Uint8Array(analyser.frequencyBinCount);
      let frameTick = 0;

      const updateAudio = () => {
        analyser.getByteFrequencyData(rawBins);
        const avg = rawBins.reduce((acc, v) => acc + v, 0) / rawBins.length;
        setAudioLevel(Math.min(1, avg / 110));

        frameTick += 1;
        if (frameTick % 2 === 0) {
          const bars: number[] = [];
          const usableBins = Math.floor(rawBins.length * 0.72);
          for (let i = 0; i < BAR_COUNT; i += 1) {
            const idx = Math.min(usableBins - 1, Math.floor((i / BAR_COUNT) * usableBins));
            bars.push(Math.min(1, rawBins[idx] / 210));
          }
          setFrequencyData(bars);
        }

        rafRef.current = requestAnimationFrame(updateAudio);
      };
      updateAudio();

      isListeningRef.current = true;
      setIsListening(true);

      if (getSpeechCtor()) {
        startRecognitionLoop();
      } else {
        setError('Live waveform active. Wake-word recognition requires Chrome or Edge.');
      }
      return true;
    } catch (err) {
      cleanupAudio();
      const issue = classifyMicError(err);
      if (issue.kind === 'system_mic' || issue.kind === 'browser_mic') {
        setMicPermissionState('denied');
      }
      reportIssue(issue);
      return false;
    }
  }, [cleanupAudio, reportIssue, resetToStandby, startRecognitionLoop]);

  return {
    isListening,
    isWakeActive,
    audioLevel,
    frequencyData,
    liveTranscript,
    capturedTranscript,
    speechSupported,
    micPermissionState,
    permissionIssue,
    error,
    startListening,
    stopListening,
  };
}
