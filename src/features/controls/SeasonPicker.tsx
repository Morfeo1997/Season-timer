import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Flower2, LeafyGreen, Parasol, Snowflake } from "lucide-react";
import { SEASON_NAMES, type Season } from "../countdown/season";

gsap.registerPlugin(useGSAP);

const ICONS = {
  spring: Flower2,
  summer: Parasol,
  autumn: LeafyGreen,
  winter: Snowflake,
} satisfies Record<Season, unknown>;

const SEASONS = Object.keys(ICONS) as Season[];

const BUTTON =
  "grid size-14 place-items-center rounded-full border border-white/30 " +
  "text-white shadow-lg backdrop-blur focus-visible:outline-2 " +
  "focus-visible:outline-offset-2 focus-visible:outline-white";

interface SeasonPickerProps {
  value: Season; // estación que se está mostrando
  onChange: (season: Season) => void;
}

export default function SeasonPicker({ value, onChange }: SeasonPickerProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const Current = ICONS[value];

  const { contextSafe } = useGSAP({ scope: root });

  // Despliega o recoge las opciones hacia arriba
  useGSAP(
    () => {
      gsap.to(".option", {
        y: (i) => (open ? -(i + 1) * 68 : 0),
        scale: open ? 1 : 0.4,
        autoAlpha: open ? 1 : 0, // oculto también para el teclado
        duration: open ? 0.5 : 0.25,
        ease: open ? "back.out(1.8)" : "power2.in",
        stagger: 0.05,
        overwrite: "auto",
      });
    },
    { dependencies: [open, value], scope: root }
  );

  const spin = contextSafe(() => {
    gsap.fromTo(
      ".current-icon",
      { rotate: -180, scale: 0.3 },
      { rotate: 0, scale: 1, duration: 0.6, ease: "back.out(2)", overwrite: "auto" }
    );
  });

  const select = (season: Season) => {
    onChange(season);
    setOpen(false);
    spin();
  };

  return (
    <div
      ref={root}
      className="fixed bottom-6 right-6 z-20 size-14"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      {SEASONS.filter((s) => s !== value).map((season) => {
        const Icon = ICONS[season];
        return (
          <button
            key={season}
            type="button"
            className={`option invisible absolute inset-0 bg-black/40 hover:bg-black/60 ${BUTTON}`}
            aria-label={`Ver ${SEASON_NAMES[season]}`}
            title={SEASON_NAMES[season]}
            onClick={() => select(season)}
          >
            <Icon aria-hidden="true" />
          </button>
        );
      })}

      <button
        type="button"
        className={`relative bg-black/50 ${BUTTON}`}
        aria-label={`Estación: ${SEASON_NAMES[value]}. Cambiar`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="current-icon">
          <Current aria-hidden="true" className="size-7" />
        </span>
      </button>
    </div>
  );
}
