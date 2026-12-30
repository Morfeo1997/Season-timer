import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import birdGif from "../../assets/bird.gif";

gsap.registerPlugin(useGSAP);

const BIRD_W = 16;
const BIRD_H = 14;

/** size: aves por bandada (3 o 5) · scale: entero · duration: segundos en cruzar */
const FLOCKS = [
  { size: 5, scale: 3, duration: 18 },
  { size: 3, scale: 2, duration: 26 },
  { size: 3, scale: 3, duration: 21 },
  { size: 5, scale: 2, duration: 30 },
];

/** Posiciones en "V" con la punta a la derecha (hacia donde vuelan) */
function formation(size: number, scale: number) {
  const gapX = BIRD_W * scale * 1.1;
  const gapY = BIRD_H * scale * 0.8;

  return Array.from({ length: size }, (_, i) => {
    const row = Math.ceil(i / 2); // 0, 1, 1, 2, 2
    const side = i % 2 === 0 ? 1 : -1; // arriba / abajo
    return { x: -row * gapX, y: row * side * gapY };
  });
}

export default function Summer() {
  const root = useRef<HTMLDivElement>(null);
  // En pantallas angostas, solo dos bandadas
  const [flocks] = useState(() =>
    window.innerWidth < 640 ? FLOCKS.slice(0, 2) : FLOCKS
  );

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      gsap.utils.toArray<HTMLElement>(".flock").forEach((flock, i) => {
        // Cada bandada vuela a su propia altura
        const band = () =>
          window.innerHeight * ((i + gsap.utils.random(0.2, 0.8)) / flocks.length);

        if (reduced) {
          gsap.set(flock, { x: window.innerWidth * (0.2 + i * 0.22), y: band });
          return;
        }

        gsap
          .fromTo(
            flock,
            { x: -60, y: band },
            {
              // Sale por completo, incluida la cola de la V
              x: () => window.innerWidth + 200,
              y: "-=40",
              duration: flocks[i].duration,
              ease: "none",
              repeat: -1,
              repeatRefresh: true, // nueva altura en cada pasada
            }
          )
          .progress(i / flocks.length); // ya hay aves al entrar

        // Cada ave sube y baja un poco a destiempo
        gsap.to(flock.querySelectorAll(".bird"), {
          yPercent: 18,
          duration: 0.9,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          stagger: { each: 0.15, from: "start" },
        });
      });
    },
    { scope: root }
  );

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-gradient-to-b from-blue-900 via-orange-700 to-amber-500"
    >
      {/* Sol y mar */}
      <div className="absolute bottom-[14%] right-[12%] size-28 rounded-full bg-yellow-200 shadow-[0_0_80px_30px_rgba(253,224,71,0.5)]" />
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        className="absolute bottom-0 h-1/5 w-full"
      >
        <path d="M0 6 Q12 3 25 6 T50 6 T75 6 T100 6 V20 H0Z" className="fill-cyan-800" />
        <path d="M0 13 Q12 10 25 13 T50 13 T75 13 T100 13 V20 H0Z" className="fill-cyan-950" />
      </svg>

      {flocks.map(({ size, scale }, i) => (
        <div key={i} className="flock absolute left-0 top-0">
          {formation(size, scale).map((pos, j) => (
            <img
              key={j}
              src={birdGif}
              alt=""
              width={BIRD_W * scale}
              height={BIRD_H * scale}
              className="bird absolute max-w-none [image-rendering:pixelated]"
              style={{ left: pos.x, top: pos.y }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
