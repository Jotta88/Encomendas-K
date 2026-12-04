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

export default function SnowfallOverlay(): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let width = Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0, 320);
    let height = Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0, 480);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const getFlakeCount = (w: number): number => {
      if (w < 640) return 46;
      if (w < 1024) return 56;
      return 70;
    };

    const createFlake = (randomY: boolean): Flake => {
      const isMobile = width < 640;
      const isCrystal = Math.random() < 0.34;
      const radius = isCrystal
        ? (isMobile ? 5.2 + Math.random() * 4.2 : 4.8 + Math.random() * 4.2)
        : (isMobile ? 2.2 + Math.random() * 3.0 : 2.0 + Math.random() * 3.0);

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -18 - Math.random() * 40,
        radius,
        speedY: isCrystal
          ? 24 + Math.random() * 22
          : 20 + Math.random() * 28,
        speedX: (Math.random() - 0.5) * 10,
        swayAmp: 10 + Math.random() * 18,
        swayFreq: 0.45 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        opacity: isCrystal
          ? 0.78 + Math.random() * 0.2
          : 0.68 + Math.random() * 0.28,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.65,
        isCrystal,
      };
    };

    let flakes: Flake[] = [];

    const setupCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(
        Math.round(rect.width) || 0,
        window.innerWidth || 0,
        document.documentElement.clientWidth || 0,
        320
      );
      height = Math.max(
        Math.round(rect.height) || 0,
        window.innerHeight || 0,
        document.documentElement.clientHeight || 0,
        480
      );
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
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
      ctx.lineCap = "round";

      const r = f.radius;

      // Soft icy outline stroke first so crystal stands out clearly on white/cream mobile cards too
      ctx.strokeStyle = "rgba(115, 158, 198, 0.45)";
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(-r * 0.25, -r * 0.78);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(r * 0.25, -r * 0.78);
        ctx.stroke();
        ctx.restore();
      }

      // Crisp snow-white inner crystal
      ctx.strokeStyle = "rgba(255, 255, 255, 0.98)";
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(-r * 0.25, -r * 0.78);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(r * 0.25, -r * 0.78);
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(0, 0, 1.25, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.98)";
      ctx.fill();
      ctx.restore();
    };

    const drawOrb = (f: Flake, drawX: number) => {
      ctx.save();
      ctx.globalAlpha = f.opacity;

      // Subtle cool-frost ring for legibility against white/cream surfaces
      const outerR = f.radius * 1.55;
      const grad = ctx.createRadialGradient(drawX, f.y, 0, drawX, f.y, outerR);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      grad.addColorStop(0.55, "rgba(232, 244, 255, 0.92)");
      grad.addColorStop(0.82, "rgba(132, 174, 212, 0.34)");
      grad.addColorStop(1, "rgba(132, 174, 212, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(drawX, f.y, outerR, 0, Math.PI * 2);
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

        if (f.y > height + 24) {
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
        setupCanvas();
        startLoop();
      }
    };

    window.addEventListener("resize", setupCanvas);
    window.addEventListener("orientationchange", setupCanvas);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", setupCanvas);
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (!document.hidden) {
      startLoop();
    }

    return () => {
      stopLoop();
      window.removeEventListener("resize", setupCanvas);
      window.removeEventListener("orientationchange", setupCanvas);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", setupCanvas);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[45] select-none"
    />
  );
}
