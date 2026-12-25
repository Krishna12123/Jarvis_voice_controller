import { useCallback, useEffect, useRef, useState } from 'react';

const WAKE_WORD_REGEX = /(?:\bjarvis\b|जार्विस|जर्विस|जारविस|जरविस)/i;
const SILENCE_SUBMIT_MS = 2200;
const EMPTY_CAPTURE_TIMEOUT_MS = 10000;

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function extractAfterWakeWord(text) {
  const match = WAKE_WORD_REGEX.exec(text);
  if (!match) return null;
  return text.slice(match.index + match[0].length).replace(/^[\s,.:;!?-]+/, '').trim();
}

export function useMicrophone({ onCommandCaptured, lang = 'en-IN' } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isWakeActive, setIsWakeActive] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [capturedTranscript, setCapturedTranscript] = useState('');
  const [error, setError] = useState(null);

  const onCommandCapturedRef = useRef(onCommandCaptured);
  const isListeningRef = useRef(false);
  const isWakeActiveRef = useRef(false);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const rafRef = useRef(null);
  const recognitionRef = useRef(null);
  const restartTimerRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const emptyTimeoutRef = useRef(null);

  // Separate finalized vs interim text so words are never dropped or duplicated
  const wakeFinalRef = useRef('');
  const wakeInterimRef = useRef('');
  const lastFinalIndexRef = useRef(0);

  useEffect(() => {
    onCommandCapturedRef.current = onCommandCaptured;
  }, [onCommandCaptured]);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  const clearTimers = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (emptyTimeoutRef.current) {
      clearTimeout(emptyTimeoutRef.current);
      emptyTimeoutRef.current = null;
    }
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const resetToStandby = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (emptyTimeoutRef.current) {
      clearTimeout(emptyTimeoutRef.current);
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
    const cleaned = raw.replace(new RegExp(WAKE_WORD_REGEX.source, 'gi'), '').replace(/^[\s,.:;!?-]+/, '').trim();
    resetToStandby();
    if (cleaned && onCommandCapturedRef.current) {
      onCommandCapturedRef.current(cleaned);
    }
  }, [resetToStandby]);

  const scheduleSilenceSubmit = useCallback(
    (hasText) => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (emptyTimeoutRef.current) clearTimeout(emptyTimeoutRef.current);

      if (hasText) {
        silenceTimerRef.current = setTimeout(() => {
          commitCapturedCommand();
        }, SILENCE_SUBMIT_MS);
      } else {
        emptyTimeoutRef.current = setTimeout(() => {
          resetToStandby();
        }, EMPTY_CAPTURE_TIMEOUT_MS);
      }
    },
    [commitCapturedCommand, resetToStandby]
  );

  const cleanupAudio = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startRecognitionLoop = useCallback(() => {
    const SpeechRecognitionCtor = getSpeechRecognitionCtor();
    if (!SpeechRecognitionCtor || !isListeningRef.current) return;

    const recognition = new SpeechRecognitionCtor();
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

      if (!isWakeActiveRef.current) {
        const finalAfterWake = trimmedFinal ? extractAfterWakeWord(trimmedFinal) : null;
        const interimAfterWake = trimmedInterim ? extractAfterWakeWord(trimmedInterim) : null;
        const combinedAfterWake = extractAfterWakeWord(combined);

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
            // Wake word split across final and interim boundary
            wakeFinalRef.current = '';
            wakeInterimRef.current = combinedAfterWake;
          }

          const display = `${wakeFinalRef.current} ${wakeInterimRef.current}`.trim();
          setCapturedTranscript(display);
          scheduleSilenceSubmit(Boolean(display));
        }
        return;
      }

      // Already capturing after wake word
      if (trimmedFinal) {
        const finalAfterWake = extractAfterWakeWord(trimmedFinal);
        if (finalAfterWake !== null) {
          wakeFinalRef.current = finalAfterWake;
        } else {
          wakeFinalRef.current = `${wakeFinalRef.current} ${trimmedFinal}`.trim();
        }
      }

      const interimAfterWake = trimmedInterim ? extractAfterWakeWord(trimmedInterim) : null;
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
        setError('Microphone permission denied.');
        return;
      }
      setError(`Speech recognition error: ${event.error}`);
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      if (isListeningRef.current) {
        restartTimerRef.current = setTimeout(() => {
          startRecognitionLoop();
        }, 250);
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      if (isListeningRef.current) {
        restartTimerRef.current = setTimeout(() => {
          startRecognitionLoop();
        }, 400);
      }
    }
  }, [lang, scheduleSilenceSubmit]);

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
        // ignore
      }
    }
    cleanupAudio();
  }, [cleanupAudio, clearTimers, resetToStandby]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  const startListening = useCallback(async () => {
    setError(null);
    setLiveTranscript('');
    resetToStandby();

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone capture is not supported in this browser.');
      return false;
    }

    if (!getSpeechRecognitionCtor()) {
      setError('Always-on wake-word listening requires Chrome or Edge (Web Speech API).');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
        setAudioLevel(Math.min(1, average / 110));
        rafRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();

      isListeningRef.current = true;
      setIsListening(true);
      startRecognitionLoop();
      return true;
    } catch (err) {
      cleanupAudio();
      setError(err.message || 'Microphone permission denied.');
      return false;
    }
  }, [cleanupAudio, resetToStandby, startRecognitionLoop]);

  return {
    isListening,
    isWakeActive,
    audioLevel,
    liveTranscript,
    capturedTranscript,
    speechSupported,
    error,
    startListening,
    stopListening,
  };
}
