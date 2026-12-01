'use client';

import React, { useEffect, useRef } from 'react';
import { SkyMode } from '../types/index';

interface Hero3DCanvasProps {
  skyMode: SkyMode;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  spriteIdx: number;
  depth: number;
}

const PALETTES: Record<SkyMode, readonly string[]> = {
  night: ['226, 232, 240', '255, 250, 243', '147, 197, 253'],
  sunset: ['255, 241, 220', '252, 211, 154', '246, 184, 160'],
  day: ['255, 255, 255', '238, 246, 255', '221, 238, 255'],
};

function createSprite(rgb: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = 32;
  sprite.height = 32;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, `rgba(${rgb}, 1)`);
    grad.addColorStop(0.35, `rgba(${rgb}, 0.75)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
  }
  return sprite;
}

export const Hero3DCanvas: React.FC<Hero3DCanvasProps> = ({ skyMode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = canvas.parentElement?.clientWidth || window.innerWidth;
    let height = canvas.parentElement?.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const palette = PALETTES[skyMode];
    const sprites = palette.map(createSprite);
    const particleCount = skyMode === 'night' ? 240 : 110;
    const baseOpacity = skyMode === 'night' ? 0.72 : 0.55;
    const baseSize = skyMode === 'night' ? 7 : 9.5;

    const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      size: baseSize * (0.7 + Math.random() * 0.7),
      speed: (0.25 + Math.random() * 0.6) * 0.00025,
      alpha: baseOpacity * (0.55 + Math.random() * 0.45),
      spriteIdx: i % sprites.length,
      depth: 0.4 + Math.random() * 0.6,
    }));

    let targetX = 0;
    let targetY = 0;
    let camX = 0;
    let camY = 0;

    const handleMouseMove = (event: MouseEvent) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 28;
      targetY = (event.clientY / window.innerHeight - 0.5) * 18;
    };

    if (!prefersReducedMotion) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
    }
    window.addEventListener('resize', resize, { passive: true });

    let animationFrameId = 0;

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      camX += (targetX - camX) * 0.04;
      camY += (targetY - camY) * 0.04;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.y -= p.speed;
          if (p.y < -0.02) p.y = 1.02;
        }
        const px = p.x * width - camX * p.depth - p.size * 0.5;
        const py = p.y * height - camY * p.depth - p.size * 0.5;
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sprites[p.spriteIdx], px, py, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', resize);
    };
  }, [skyMode]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
      aria-hidden="true"
    />
  );
};
