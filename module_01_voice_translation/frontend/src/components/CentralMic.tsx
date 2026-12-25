import { motion } from 'framer-motion';
import { Mic, MicOff } from 'lucide-react';
import type { VoiceState } from '../types/jarvis';

interface CentralMicProps {
  voiceState: VoiceState;
  audioLevel: number;
  onToggle: () => void;
}

export function CentralMic({ voiceState, audioLevel, onToggle }: CentralMicProps) {
  const isActive =
    voiceState === 'listening' || voiceState === 'standby' || voiceState === 'speaking';
  const pulseScale =
    voiceState === 'listening'
      ? 1 + audioLevel * 0.28
      : voiceState === 'speaking'
        ? 1.12
        : 1.02;

  return (
    <div className="mic-core-wrap">
      <motion.div
        className="ring ring-outer"
        animate={{ rotate: 360 }}
        transition={{
          duration: voiceState === 'processing' ? 6 : isActive ? 14 : 28,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      <motion.div
        className="ring ring-mid"
        animate={{ rotate: -360 }}
        transition={{
          duration: voiceState === 'processing' ? 3.2 : isActive ? 8 : 18,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      <motion.div
        className="ring ring-inner"
        animate={{
          scale: isActive ? [1, 1.05 + audioLevel * 0.08, 1] : 1,
          opacity: isActive ? [0.7, 1, 0.7] : 0.55,
        }}
        transition={{
          duration: isActive ? 1.4 : 3.2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="ring ring-pulse"
        animate={{ scale: pulseScale, opacity: isActive ? 0.95 : 0.45 }}
        transition={{ duration: 0.14, ease: 'easeOut' }}
      />

      <motion.button
        type="button"
        onClick={onToggle}
        className={`mic-button ${isActive ? 'active' : ''} ${voiceState === 'error' ? 'error' : ''}`}
        whileTap={{ scale: 0.94 }}
        aria-label={isActive ? 'Stop listening' : 'Start listening'}
      >
        {voiceState === 'error' ? <MicOff size={42} /> : <Mic size={42} />}
      </motion.button>
    </div>
  );
}
