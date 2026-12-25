import { Mic, Square } from 'lucide-react';

export default function Microphone({ isRecording, disabled, onToggle }) {
  return (
    <button
      type="button"
      className={`mic-button ${isRecording ? 'recording' : ''}`}
      onClick={onToggle}
      disabled={disabled}
      aria-label={isRecording ? 'Stop recording' : 'Start recording'}
    >
      {isRecording ? <Square size={28} fill="currentColor" /> : <Mic size={32} />}
    </button>
  );
}
