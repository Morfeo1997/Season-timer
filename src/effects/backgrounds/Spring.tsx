import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

// ─── SPRITES ────────────────────────────────────────────────
// Para agregar el 3.º y 4.º diente de león:
//   1. Guarda los SVG en src/assets/ (dandelion-3.svg, dandelion-4.svg)
//   2. Impórtalos aquí abajo:
//        import dandelion3 from "../../assets/dandelion-3.svg";
//        import dandelion4 from "../../assets/dandelion-4.svg";
//   3. Añádelos al array SPRITES:
//        const SPRITES = [dandelion1, dandelion2, dandelion3, dandelion4];
// No hay que tocar nada más: se reparten solos y cada uno
// conserva su propio tamaño.
import dandelion1 from "../../assets/dandelion-1.svg";
import dandelion2 from "../../assets/dandelion-2.svg";
import dandelion3 from "../../assets/dandelion-3.svg";

const SPRITES = [dandelion1, dandelion2, dandelion3];
// ────────────────────────────────────────────────────────────

gsap.registerPlugin(useGSAP);

const AREA_PER_SEED = 40000; // px² por diente de león: menos = más
const MAX_SEEDS = 40;
const SCALES = [2, 3]; // enteros para conservar el pixel art
const AVOID_RADIUS = 130;
const AVOID_FORCE = 80;
const MARGIN = 120; // zona fuera de pantalla para entrar y salir

interface Seed {
  sprite: number;
  x: number;
  y: number;
  scale: number;
  speed: number; // px por segundo, hacia la derecha
  wave: number; // cuánto sube y baja
  phase: number;
  rhythm: number;
  offsetX: number;
  offsetY: number;
}

function createSeed(width: number, height: number, index: number): Seed {
  const scale = gsap.utils.random(SCALES);

  return {
    sprite: index % SPRITES.length,
    x: Math.random() * width,
    y: Math.random() * height,
    scale,
    speed: scale * 12 + gsap.utils.random(10, 30),
    wave: gsap.utils.random(15, 45),
    phase: Math.random() * Math.PI * 2,
    rhythm: gsap.utils.random(0.6, 1.3),
    offsetX: 0,
    offsetY: 0,
  };
}

export default function Spring() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const images = SPRITES.map((src) => {
      const image = new Image();
      image.src = src;
      return image;
    });

    let width = 0;
    let height = 0;
    let seeds: Seed[] = [];
    const pointer = { x: -9999, y: -9999 };

    const position = (s: Seed) => ({
      x: s.x,
      y: s.y + Math.sin(s.phase) * s.wave,
    });

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of seeds) {
        const image = images[s.sprite];
        if (!image.naturalWidth) continue; // todavía cargando

        const { x, y } = position(s);
        const w = image.naturalWidth * s.scale;
        const h = image.naturalHeight * s.scale;

        ctx.save();
        ctx.translate(x + s.offsetX, y + s.offsetY);
        ctx.rotate(Math.sin(s.phase * 1.5) * 0.25);
        ctx.drawImage(image, -w / 2, -h / 2, w, h);
        ctx.restore();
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

      const count = Math.min(MAX_SEEDS, Math.round((width * height) / AREA_PER_SEED));
      seeds = Array.from({ length: count }, (_, i) => createSeed(width, height, i));
      if (reduced) draw();
    };

    const update = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      const ease = 1 - Math.pow(0.01, dt);

      for (const s of seeds) {
        s.x += s.speed * dt;
        s.phase += s.rhythm * dt;

        // Al salir por la derecha vuelve a entrar por la izquierda
        if (s.x > width + MARGIN) {
          s.x = -MARGIN;
          s.y = Math.random() * height;
        }

        const { x, y } = position(s);
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const dist = Math.hypot(dx, dy) || 1;
        const push = Math.max(0, 1 - dist / AVOID_RADIUS) * AVOID_FORCE;

        s.offsetX += ((dx / dist) * push - s.offsetX) * ease;
        s.offsetY += ((dy / dist) * push - s.offsetY) * ease;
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
    images.forEach((image) => (image.onload = draw));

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
      images.forEach((image) => (image.onload = null));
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
      className="pointer-events-none fixed inset-0 bg-gradient-to-b from-sky-900 via-sky-700 to-emerald-600"
    >
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        className="absolute bottom-0 h-1/5 w-full"
      >
        <path d="M0 10 Q20 1 48 9 T100 5 V20 H0Z" className="fill-emerald-700/70" />
        <path d="M0 15 Q30 8 62 14 T100 11 V20 H0Z" className="fill-emerald-900" />
      </svg>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
