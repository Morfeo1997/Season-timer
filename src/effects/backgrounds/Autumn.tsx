import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import leafUrl from "../../assets/leaf.svg";

gsap.registerPlugin(useGSAP);

const LEAF_W = 16;
const LEAF_H = 16;
const AREA_PER_LEAF = 45000; // px² por hoja: menos = más hojas
const MAX_LEAVES = 35;
const AVOID_RADIUS = 130;
const AVOID_FORCE = 80;

interface Leaf {
  x: number;
  y: number;
  scale: number;
  speed: number; // px por segundo
  swing: number; // amplitud del vaivén
  tilt: number; // inclinación máxima en radianes
  phase: number;
  rhythm: number; // velocidad del balanceo
  offsetX: number;
  offsetY: number;
}

function createLeaf(width: number, height: number): Leaf {
  // Escalas enteras para conservar el pixel art
  const scale = Math.random() < 0.7 ? 2 : 3;

  return {
    x: Math.random() * width,
    y: Math.random() * height,
    scale,
    speed: scale * 10 + gsap.utils.random(8, 20), // 28 a 50 px/s
    swing: gsap.utils.random(25, 60),
    tilt: gsap.utils.random(0.25, 0.55),
    phase: Math.random() * Math.PI * 2,
    rhythm: gsap.utils.random(0.9, 1.6),
    offsetX: 0,
    offsetY: 0,
  };
}

export default function Autumn() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const image = new Image();
    image.src = leafUrl;

    let width = 0;
    let height = 0;
    let leaves: Leaf[] = [];
    const pointer = { x: -9999, y: -9999 };

    // Posición visible: vaivén lateral más un leve rebote vertical
    const position = (l: Leaf) => ({
      x: l.x + Math.sin(l.phase) * l.swing,
      y: l.y + Math.cos(l.phase * 2) * 6,
    });

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const l of leaves) {
        const { x, y } = position(l);
        const w = LEAF_W * l.scale;
        const h = LEAF_H * l.scale;

        ctx.save();
        ctx.translate(x + l.offsetX, y + l.offsetY);
        ctx.rotate(Math.cos(l.phase) * l.tilt); // balanceo de péndulo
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

      const count = Math.min(MAX_LEAVES, Math.round((width * height) / AREA_PER_LEAF));
      leaves = Array.from({ length: count }, () => createLeaf(width, height));
      if (reduced) draw();
    };

    const update = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      const ease = 1 - Math.pow(0.01, dt);

      for (const l of leaves) {
        l.y += l.speed * dt;
        l.phase += l.rhythm * dt;

        // Margen para que no aparezcan ni desaparezcan de golpe
        if (l.y > height + LEAF_H * l.scale) {
          l.y = -LEAF_H * l.scale;
          l.x = Math.random() * width;
        }

        const { x, y } = position(l);
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const dist = Math.hypot(dx, dy) || 1;
        const push = Math.max(0, 1 - dist / AVOID_RADIUS) * AVOID_FORCE;

        l.offsetX += ((dx / dist) * push - l.offsetX) * ease;
        l.offsetY += ((dy / dist) * push - l.offsetY) * ease;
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
      className="pointer-events-none fixed inset-0 bg-gradient-to-b from-stone-900 via-amber-950 to-orange-800"
    >
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        className="absolute bottom-0 h-1/5 w-full"
      >
        <path d="M0 8 Q25 0 50 10 T100 7 V20 H0Z" className="fill-orange-950/60" />
        <path d="M0 15 Q30 8 60 14 T100 11 V20 H0Z" className="fill-stone-950" />
      </svg>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
