import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const FLAKE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" shape-rendering="crispEdges">
<path fill="#425252" d="M2 0h4v1H2zM1 1h1v1H1zM6 1h1v1H6zM0 2h1v4H0zM7 2h1v4H7zM1 6h1v1H1zM6 6h1v1H6zM2 7h4v1H2z"/>
<path fill="#FFFFFF" d="M2 1h4v6H2zM1 2h1v4H1zM6 2h1v4H6z"/>
</svg>`;

const AREA_PER_FLAKE = 7000; // px² por copo: menos = más nieve
const MAX_FLAKES = 350;
const AVOID_RADIUS = 110; // distancia a la que huyen del cursor
const AVOID_FORCE = 70; // cuánto se apartan

interface Flake {
  x: number;
  y: number;
  size: number;
  speed: number; // px por segundo
  swing: number;
  phase: number;
  offsetX: number; // desvío provocado por el cursor
  offsetY: number;
}

function createFlake(width: number, height: number): Flake {
  // Múltiplos de 8 para que el pixel art se vea nítido
  const r = Math.random();
  const size = r < 0.6 ? 8 : r < 0.9 ? 16 : 24;

  return {
    x: Math.random() * width,
    y: Math.random() * height,
    size,
    speed: size * 2.5 + gsap.utils.random(10, 25), // grandes = más cerca
    swing: gsap.utils.random(5, 25),
    phase: Math.random() * Math.PI * 2,
    offsetX: 0,
    offsetY: 0,
  };
}

export default function Snow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(FLAKE_SVG)}`;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    const pointer = { x: -9999, y: -9999 };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        const x = f.x + Math.sin(f.phase) * f.swing + f.offsetX;
        ctx.drawImage(image, x, f.y + f.offsetY, f.size, f.size);
      }
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const count = Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE));
      flakes = Array.from({ length: count }, () => createFlake(width, height));
      if (reduced) draw();
    };

    const update = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      const ease = 1 - Math.pow(0.001, dt); // suavizado igual a cualquier FPS

      for (const f of flakes) {
        f.y += f.speed * dt;
        f.phase += dt;

        if (f.y > height) {
          f.y = -f.size;
          f.x = Math.random() * width;
        }

        const dx = f.x + Math.sin(f.phase) * f.swing + f.size / 2 - pointer.x;
        const dy = f.y + f.size / 2 - pointer.y;
        const dist = Math.hypot(dx, dy) || 1;
        const push = Math.max(0, 1 - dist / AVOID_RADIUS) * AVOID_FORCE;

        // Se aleja con suavidad y luego vuelve a su trayectoria
        f.offsetX += ((dx / dist) * push - f.offsetX) * ease;
        f.offsetY += ((dy / dist) * push - f.offsetY) * ease;
      }

      draw();
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") onLeave();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    image.onload = draw;

    if (!reduced) {
      gsap.ticker.add(update);
      gsap.from(canvas, { opacity: 0, duration: 1.5 });
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onLeave);
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      gsap.ticker.remove(update);
      observer.disconnect();
      image.onload = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 bg-gradient-to-b from-slate-950 via-slate-800 to-sky-700"
    >
      {/* Colinas nevadas */}
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        className="absolute bottom-0 h-1/5 w-full"
      >
        <path d="M0 9 Q20 0 45 9 T100 6 V20 H0Z" className="fill-sky-200/60" />
        <path d="M0 15 Q30 7 60 14 T100 12 V20 H0Z" className="fill-slate-100" />
      </svg>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
