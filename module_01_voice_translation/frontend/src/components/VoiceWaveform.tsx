import { useEffect, useRef } from 'react';
import type { VoiceState } from '../types/jarvis';

interface VoiceWaveformProps {
  side: 'left' | 'right';
  frequencyData: number[];
  voiceState: VoiceState;
  audioLevel: number;
}

export function VoiceWaveform({
  side,
  frequencyData,
  voiceState,
  audioLevel,
}: VoiceWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dataRef = useRef(frequencyData);
  const stateRef = useRef(voiceState);
  const levelRef = useRef(audioLevel);

  useEffect(() => {
    dataRef.current = frequencyData;
  }, [frequencyData]);

  useEffect(() => {
    stateRef.current = voiceState;
  }, [voiceState]);

  useEffect(() => {
    levelRef.current = audioLevel;
  }, [audioLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      const midY = h / 2;
      ctx.clearRect(0, 0, w, h);

      const bins = dataRef.current;
      const count = 24;
      const step = w / count;
      const barW = Math.max(2.5, step * 0.44);
      const state = stateRef.current;
      const level = levelRef.current;
      phase += state === 'processing' || state === 'speaking' ? 0.14 : 0.055;

      for (let i = 0; i < count; i += 1) {
        // Mirror so tallest bars sit closest to the central mic orb
        const normFromCenter = side === 'left' ? (count - 1 - i) / count : i / count;
        const envelope = Math.pow(1 - normFromCenter, 0.72);
        const binIndex = Math.min(bins.length - 1, Math.floor(normFromCenter * bins.length));
        const liveVal = bins[binIndex] || 0;

        let heightRatio = 0.08;
        if (state === 'listening' || state === 'standby') {
          const wave = Math.sin(phase + i * 0.48) * 0.12 + 0.16;
          heightRatio = Math.max(0.06, envelope * (wave + liveVal * 0.92 + level * 0.35));
        } else if (state === 'processing' || state === 'speaking') {
          const wave = Math.abs(Math.sin(phase * 1.4 - i * 0.42)) * 0.62 + 0.14;
          heightRatio = Math.max(0.08, envelope * wave);
        } else if (state === 'error') {
          heightRatio = Math.max(0.05, envelope * 0.14);
        } else {
          const idleWave = Math.sin(phase * 0.6 + i * 0.4) * 0.08 + 0.14;
          heightRatio = Math.max(0.05, envelope * idleWave);
        }

        const barH = Math.min(h * 0.88, Math.max(6, heightRatio * h));
        const x = i * step + (step - barW) / 2;
        const y = midY - barH / 2;

        const grad = ctx.createLinearGradient(0, y, 0, y + barH);
        if (state === 'error') {
          grad.addColorStop(0, '#fda4af');
          grad.addColorStop(0.5, '#fb7185');
          grad.addColorStop(1, '#fda4af');
        } else if (state === 'speaking') {
          grad.addColorStop(0, '#6ee7b7');
          grad.addColorStop(0.5, '#22d3ee');
          grad.addColorStop(1, '#6ee7b7');
        } else {
          grad.addColorStop(0, '#67e8f9');
          grad.addColorStop(0.5, '#0ea5e9');
          grad.addColorStop(1, '#67e8f9');
        }

        ctx.shadowColor = state === 'error' ? 'rgba(251, 113, 133, 0.7)' : 'rgba(34, 211, 238, 0.75)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, barW / 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [side]);

  return (
    <div className="waveform-canvas-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="waveform-canvas" />
    </div>
  );
}
