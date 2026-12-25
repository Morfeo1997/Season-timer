import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

// Luego se puede mover a lib/gsap.ts
gsap.registerPlugin(useGSAP);

function Digit({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.fromTo(
        ref.current,
        { yPercent: -100, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.4,
          ease: "back.out(1.7)",
          overwrite: "auto",
        }
      );
    },
    { dependencies: [value] } // solo se anima si este dígito cambia
  );

  return (
    <span className="inline-block overflow-hidden">
      <span ref={ref} className="inline-block">
        {value}
      </span>
    </span>
  );
}

export function AnimatedNumber({ value }: { value: number }) {
  const digits = String(value).padStart(2, "0").split("");

  return (
    <span className="inline-flex tabular-nums leading-none">
      {digits.map((digit, i) => (
        // La clave cuenta desde la derecha (unidades, decenas...)
        <Digit key={digits.length - i} value={digit} />
      ))}
    </span>
  );
}
