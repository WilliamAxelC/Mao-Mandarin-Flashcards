import React, { useEffect, useRef, useState } from 'react';
import {
  XiangyunRuyi,
  XiangyunTwin,
  XiangyunRibbon,
  XiangyunCluster,
  XiangyunMist,
  XiangyunLingzhi,
  XiangyunSpiral,
  XiangyunTrefoil,
  XiangyunCascade,
} from './XiangyunClouds';

interface Petal {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
}

export const TempleAtmosphere: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enablePetals, setEnablePetals] = useState<boolean>(true);

  useEffect(() => {
    if (!enablePetals) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Calmer, gentle petal drift count and speeds
    const petalCount = Math.min(18, Math.floor(window.innerWidth / 70));
    const petals: Petal[] = Array.from({ length: petalCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height - height,
      size: Math.random() * 7 + 5,
      speedX: Math.random() * 0.3 + 0.1, // Slower horizontal drift
      speedY: Math.random() * 0.4 + 0.25, // Gentle, meditative downward fall
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 0.6,
      opacity: Math.random() * 0.35 + 0.2,
    }));

    const drawPetal = (x: number, y: number, size: number, rotation: number, opacity: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(size / 2, -size / 2, size, -size / 4, size, size / 2);
      ctx.bezierCurveTo(size, size, size / 2, size * 1.2, 0, size * 1.5);
      ctx.bezierCurveTo(-size / 2, size * 1.2, -size, size, -size, size / 2);
      ctx.bezierCurveTo(-size, -size / 4, -size / 2, -size / 2, 0, 0);
      ctx.fillStyle = `rgba(235, 120, 140, ${opacity})`;
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of petals) {
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;

        if (p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        if (p.x > width + 20) {
          p.x = -20;
        }

        drawPetal(p.x, p.y, p.size, p.rotation, p.opacity);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [enablePetals]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {/* ========================================================================= */}
      {/* 1. SEAMLESS UNIFORM TEMPLE CANVAS GRADIENT                                */}
      {/* ========================================================================= */}
      <div className="absolute inset-0 bg-gradient-to-b from-temple-paper-50 via-temple-paper-100/30 to-temple-paper-50 dark:from-temple-night-950 dark:via-temple-night-900/50 dark:to-temple-night-950 transition-colors duration-500 pointer-events-none" />

      {/* ========================================================================= */}
      {/* 2. AUTHENTIC TRADITIONAL CHINESE XIANGYUN CLOUDS (9 VARIATIONS)           */}
      {/* Scattered with tasteful low opacity & gentle meditative drifting motions   */}
      {/* ========================================================================= */}

      {/* Cloud 1: Top Right Upper Sky (Classical Auspicious Ruyi Cloud) */}
      <div className="absolute top-2 sm:top-5 -right-8 sm:-right-4 w-64 sm:w-80 lg:w-96 text-temple-gold-600 dark:text-temple-gold-400 opacity-6 dark:opacity-3 pointer-events-none animate-cloud-drift" style={{ opacity: 0.06 }}>
        <XiangyunRuyi id="cloud-tr-1" className="w-full h-auto" />
      </div>

      {/* Cloud 2: Top Left Upper Sky (Double Ruyi Auspicious Cloud) */}
      <div className="absolute top-4 sm:top-8 -left-10 sm:-left-6 w-56 sm:w-72 lg:w-88 text-temple-red-500 dark:text-temple-red-400 opacity-5 dark:opacity-3 pointer-events-none animate-cloud-drift-slow" style={{ opacity: 0.05 }}>
        <XiangyunTwin id="cloud-tl-2" className="w-full h-auto" />
      </div>

      {/* Cloud 3: Upper Right Horizon (Flowing Wind Ribbon Cloud) */}
      <div className="absolute top-20 sm:top-28 right-1/4 sm:right-1/3 w-64 sm:w-84 lg:w-[26rem] text-temple-gold-500 dark:text-temple-gold-300 opacity-5 dark:opacity-2 pointer-events-none animate-float -scale-x-100" style={{ opacity: 0.05 }}>
        <XiangyunRibbon id="cloud-ur-3" className="w-full h-auto" />
      </div>

      {/* Cloud 4: Upper Left Mid Horizon (Wispy High Mountain Mist Cloud) */}
      <div className="absolute top-32 sm:top-44 left-6 sm:left-16 lg:left-24 w-52 sm:w-68 lg:w-80 text-temple-jade-600 dark:text-temple-jade-400 opacity-5 dark:opacity-2 pointer-events-none animate-pulse-glow" style={{ opacity: 0.05 }}>
        <XiangyunMist id="cloud-ul-4" className="w-full h-auto" />
      </div>

      {/* Cloud 5: Mid Viewport Right (Sacred Lingzhi Longevity Cloud) */}
      <div className="absolute top-[42%] -right-12 sm:-right-6 w-60 sm:w-80 lg:w-92 text-temple-gold-600 dark:text-temple-gold-400 opacity-5 dark:opacity-3 pointer-events-none animate-cloud-float-reverse" style={{ opacity: 0.05 }}>
        <XiangyunLingzhi id="cloud-mr-5" className="w-full h-auto" />
      </div>

      {/* Cloud 6: Mid-Lower Sky Left (Dynamic Double Vortex Swirl Cloud) */}
      <div className="absolute top-[54%] -left-14 sm:-left-8 w-64 sm:w-88 lg:w-[26rem] text-temple-red-400 dark:text-temple-red-300 opacity-5 dark:opacity-2 pointer-events-none animate-cloud-drift" style={{ opacity: 0.05 }}>
        <XiangyunSpiral id="cloud-ml-6" className="w-full h-auto" />
      </div>

      {/* Cloud 7: Mid Center Ethereal Drift (Cascading Horizontal Stream) */}
      <div className="absolute top-[65%] left-1/5 sm:left-1/4 w-72 sm:w-96 lg:w-[32rem] text-temple-gold-500 dark:text-temple-gold-400 opacity-4 dark:opacity-2 pointer-events-none animate-float -scale-x-100" style={{ opacity: 0.04 }}>
        <XiangyunCascade id="cloud-mc-7" className="w-full h-auto" />
      </div>

      {/* Cloud 8: Lower Sky Right (Triple Tiered Trefoil Auspicious Cloud) */}
      <div className="absolute bottom-28 -right-8 sm:-right-4 w-52 sm:w-72 lg:w-84 text-temple-gold-600 dark:text-temple-gold-400 opacity-5 dark:opacity-2 pointer-events-none animate-pulse-glow" style={{ opacity: 0.05 }}>
        <XiangyunTrefoil id="cloud-br-8" className="w-full h-auto" />
      </div>

      {/* Cloud 9: Bottom Left Horizon (Auspicious Tri-Lobe Cloudlet) */}
      <div className="absolute bottom-16 left-6 sm:left-14 w-40 sm:w-56 lg:w-68 text-temple-jade-600 dark:text-temple-jade-400 opacity-4 dark:opacity-2 pointer-events-none animate-cloud-drift-slow" style={{ opacity: 0.04 }}>
        <XiangyunCluster id="cloud-bl-9" className="w-full h-auto" />
      </div>

      {/* ========================================================================= */}
      {/* 3. GENTLE FALLING SAKURA PETALS CANVAS                                    */}
      {/* ========================================================================= */}
      {enablePetals && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      )}

      {/* Interactive Petal Toggle Button */}
      <button
        type="button"
        onClick={() => setEnablePetals((p) => !p)}
        className="fixed bottom-20 lg:bottom-4 left-4 z-30 min-h-[36px] px-3 py-1.5 rounded-full bg-temple-paper-100/90 dark:bg-temple-night-900/90 text-xs font-medium text-temple-paper-700 dark:text-temple-night-300 hover:text-temple-gold-600 dark:hover:text-temple-gold-400 border border-temple-paper-300 dark:border-temple-night-700 pointer-events-auto backdrop-blur-md transition-all opacity-70 hover:opacity-100 shadow-sm active:scale-95 flex items-center gap-1.5"
        title="Toggle Falling Sakura Petals Animation"
        aria-label="Toggle Falling Sakura Petals Animation"
      >
        <span>🌸</span>
        <span className="font-chinese font-semibold">{enablePetals ? '落樱: 启' : '落樱: 闭'}</span>
      </button>
    </div>
  );
};
