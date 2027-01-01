import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

// ─── HOJAS (hasta 4 tipos) ──────────────────────────────────
// Guarda cada SVG en src/assets/, descomenta su import
// y súmalo al array LEAF_SPRITES.
import leaf1 from "../../assets/leaf.svg";
import leaf2 from "../../assets/leaf-2.svg";
import leaf3 from "../../assets/leaf-3.svg";
import leaf4 from "../../assets/leaf-4.svg";

const LEAF_SPRITES = [leaf1, leaf2, leaf3, leaf4 ];

// ─── ÁRBOLES (3 tipos según la distancia) ───────────────────
// 1. Guarda los dibujos en src/assets/ y descomenta los imports.
// 2. En TREE_LAYERS reemplaza cada `null` por su import.
// Mientras una capa tenga `null`, simplemente no se dibuja.
// import treeFar from "../../assets/tree-far.svg";
// import treeMid from "../../assets/tree-mid.svg";
// import treeNear from "../../assets/tree-near.svg";

interface TreeLayer {
  src: string | null;
  height: string; // alto del árbol respecto a la pantalla
  bottom: string; // dónde apoya el tronco
  positions: number[]; // posición horizontal de cada árbol, en %
  style: string; // los lejanos se ven más apagados
}

const TREE_LAYERS: Record<"far" | "mid" | "near", TreeLayer> = {
  far: {
    src: null, // treeFar
    height: "14vh",
    bottom: "13%",
    positions: [8, 22, 37, 55, 68, 82, 94],
    style: "opacity-50 brightness-75",
  },
  mid: {
    src: null, // treeMid
    height: "24vh",
    bottom: "6%",
    positions: [4, 30, 72, 90],
    style: "opacity-80 brightness-90",
  },
  near: {
    src: null, // treeNear
    height: "42vh",
    bottom: "0%",
    positions: [7, 93], // a los lados para no tapar el contador
    style: "",
  },
};
// ────────────────────────────────────────────────────────────

function Trees({ layer }: { layer: keyof typeof TREE_LAYERS }) {
  const { src, height, bottom, positions, style } = TREE_LAYERS[layer];
  if (!src) return null;

  return positions.map((left) => (
    <img
      key={left}
      src={src}
      alt=""
      // "tree" y data-layer servirán para animar el cambio de estación
      data-layer={layer}
      className={`tree absolute w-auto max-w-none origin-bottom -translate-x-1/2 [image-rendering:pixelated] ${style}`}
      style={{ left: `${left}%`, bottom, height }}
    />
  ));
}

gsap.registerPlugin(useGSAP);

const AREA_PER_LEAF = 45000; // px² por hoja: menos = más hojas
const MAX_LEAVES = 35;
const AVOID_RADIUS = 130;
const AVOID_FORCE = 80;

interface Leaf {
  sprite: number;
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

function createLeaf(width: number, height: number, index: number): Leaf {
  // Escalas enteras para conservar el pixel art
  const scale = Math.random() < 0.7 ? 2 : 3;

  return {
    sprite: index % LEAF_SPRITES.length,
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
    const images = LEAF_SPRITES.map((src) => {
      const image = new Image();
      image.src = src;
      return image;
    });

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
        const image = images[l.sprite];
        if (!image.naturalWidth) continue; // todavía cargando

        const { x, y } = position(l);
        const w = image.naturalWidth * l.scale;
        const h = image.naturalHeight * l.scale;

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
      leaves = Array.from({ length: count }, (_, i) => createLeaf(width, height, i));
      if (reduced) draw();
    };

    const update = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      const ease = 1 - Math.pow(0.01, dt);

      for (const l of leaves) {
        l.y += l.speed * dt;
        l.phase += l.rhythm * dt;

        // Margen para que no aparezcan ni desaparezcan de golpe
        const margin = (images[l.sprite].naturalHeight || 32) * l.scale;
        if (l.y > height + margin) {
          l.y = -margin;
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
      className="pointer-events-none fixed inset-0 bg-gradient-to-b from-stone-900 via-amber-950 to-orange-800"
    >
      {/* De atrás hacia adelante */}
      <Trees layer="far" />
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        className="absolute bottom-0 h-1/5 w-full"
      >
        <path d="M0 8 Q25 0 50 10 T100 7 V20 H0Z" className="fill-orange-950/90" />
      </svg>
      <Trees layer="mid" />
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        className="absolute bottom-0 h-1/5 w-full"
      >
        <path d="M0 15 Q30 8 60 14 T100 11 V20 H0Z" className="fill-stone-950" />
      </svg>
      <Trees layer="near" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
