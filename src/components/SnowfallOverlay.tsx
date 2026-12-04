import React, { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  rotation: number;
  rotationSpeed: number;
  isCrystal: boolean;
}

export default function SnowfallOverlay(): React.JSX.Element | null {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const getFlakeCount = (w: number): number => {
      if (w < 640) return 32;
      if (w < 1024) return 48;
      return 64;
    };

    const createFlake = (randomY: boolean): Flake => {
      const isCrystal = Math.random() < 0.28;
      const radius = isCrystal
        ? 4.2 + Math.random() * 3.8
        : 1.6 + Math.random() * 2.8;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -16 - Math.random() * 40,
        radius,
        speedY: isCrystal
          ? 24 + Math.random() * 22
          : 18 + Math.random() * 28,
        speedX: (Math.random() - 0.5) * 10,
        swayAmp: 10 + Math.random() * 18,
        swayFreq: 0.45 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        opacity: isCrystal
          ? 0.68 + Math.random() * 0.25
          : 0.55 + Math.random() * 0.35,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.65,
        isCrystal,
      };
    };

    let flakes: Flake[] = [];

    const setupCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = getFlakeCount(width);
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(true));
        }
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    };

    const drawCrystal = (f: Flake, drawX: number) => {
      ctx.save();
      ctx.translate(drawX, f.y);
      ctx.rotate(f.rotation);
      ctx.globalAlpha = f.opacity;

      // Subtle cool-frost halo so crystals remain crisp on both cream and dark-pine surfaces
      ctx.shadowColor = "rgba(110, 148, 178, 0.55)";
      ctx.shadowBlur = 4;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
      ctx.lineWidth = 1.15;
      ctx.lineCap = "round";

      const r = f.radius;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        // Tiny crystalline side branches
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(-r * 0.24, -r * 0.78);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(r * 0.24, -r * 0.78);
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(0, 0, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.98)";
      ctx.fill();
      ctx.restore();
    };

    const drawOrb = (f: Flake, drawX: number) => {
      ctx.save();
      ctx.globalAlpha = f.opacity;
      ctx.shadowColor = "rgba(120, 158, 188, 0.45)";
      ctx.shadowBlur = 4;

      const grad = ctx.createRadialGradient(drawX, f.y, 0, drawX, f.y, f.radius * 1.45);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      grad.addColorStop(0.6, "rgba(244, 249, 255, 0.85)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(drawX, f.y, f.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    setupCanvas();

    let lastTime = performance.now();
    let elapsedTotal = 0;

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsedTotal += dt;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * dt;
        f.x += f.speedX * dt;
        f.rotation += f.rotationSpeed * dt;

        const swayX = Math.sin(elapsedTotal * f.swayFreq + f.phase) * f.swayAmp;
        const drawX = f.x + swayX;

        if (f.y > height + 20) {
          flakes[i] = createFlake(false);
          continue;
        }
        if (f.x < -30) f.x = width + 25;
        if (f.x > width + 30) f.x = -25;

        if (f.isCrystal) {
          drawCrystal(f, drawX);
        } else {
          drawOrb(f, drawX);
        }
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (animationFrameId) return;
      lastTime = performance.now();
      animationFrameId = window.requestAnimationFrame(render);
    };

    const stopLoop = () => {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        stopLoop();
        ctx.clearRect(0, 0, width, height);
      } else {
        startLoop();
      }
    };

    window.addEventListener("resize", setupCanvas);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionQuery.addEventListener("change", handleMotionChange);

    if (!document.hidden) {
      startLoop();
    }

    return () => {
      stopLoop();
      window.removeEventListener("resize", setupCanvas);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[45] select-none"
    />
  );
}
