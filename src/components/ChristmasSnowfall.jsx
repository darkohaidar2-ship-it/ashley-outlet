import React, { useEffect, useRef } from 'react';

/**
 * Lightweight, GPU-friendly Canvas snowfall & golden bokeh particle overlay.
 * Automatically pauses when tab is hidden or prefers-reduced-motion is set.
 */
export default function ChristmasSnowfall({ theme = 'christmas_velvet' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize, { passive: true });

    const isVelvet = theme === 'christmas_velvet';
    const count = width < 640 ? 28 : 48;
    const flakes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * (isVelvet ? 3.2 : 3.8),
      vy: 0.45 + Math.random() * 0.95,
      vx: -0.35 + Math.random() * 0.7,
      alpha: 0.3 + Math.random() * 0.55,
      isGold: isVelvet && i % 4 === 0,
      phase: Math.random() * Math.PI * 2,
    }));

    // Magic stardust mouse cursor trail on desktop fine pointers
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    const sparkles = [];
    let lastTrailSpawn = 0;

    const handlePointerMove = (e) => {
      if (!isFinePointer || document.hidden) return;
      const now = performance.now();
      if (now - lastTrailSpawn < 24) return;
      lastTrailSpawn = now;
      if (sparkles.length > 32) sparkles.shift();
      sparkles.push({
        x: e.clientX + (Math.random() - 0.5) * 6,
        y: e.clientY + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 0.65,
        vy: 0.4 + Math.random() * 0.7,
        size: 2.2 + Math.random() * 2.4,
        life: 1,
        isRed: Math.random() < 0.25,
      });
    };

    if (isFinePointer) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }

    let rafId = null;
    const render = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        for (const f of flakes) {
          f.y += f.vy;
          f.phase += 0.015;
          f.x += f.vx + Math.sin(f.phase) * 0.25;

          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;

          ctx.globalAlpha = f.alpha;
          ctx.fillStyle = f.isGold ? '#fbbf24' : isVelvet ? '#fff7ed' : '#ffffff';
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Render and fade golden Christmas cursor stardust
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const s = sparkles[i];
          s.x += s.vx;
          s.y += s.vy;
          s.life -= 0.04;
          if (s.life <= 0) {
            sparkles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = s.life * 0.88;
          ctx.fillStyle = s.isRed ? '#f87171' : '#fde047';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      if (isFinePointer) {
        window.removeEventListener('pointermove', handlePointerMove);
      }
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[45] no-print"
    />
  );
}
