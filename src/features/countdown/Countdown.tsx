import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

// Luego se puede mover a lib/gsap.ts
gsap.registerPlugin(useGSAP);

interface CountdownProps {
  /** Momento exacto en que empieza la estación */
  target: Date;
}

// Luego se puede mover a useCountdown.ts
function useCountdown(targetMs: number) {
  const getSeconds = () =>
    Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));

  const [total, setTotal] = useState(getSeconds);

  useEffect(() => {
    const tick = () => setTotal(getSeconds());
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [targetMs]);

  return {
    days: Math.floor(total / 86400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  };
}

// Luego se puede mover a Digit.tsx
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

function AnimatedNumber({ value }: { value: number }) {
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

export default function Countdown({ target }: CountdownProps) {
  const { days, hours, minutes, seconds } = useCountdown(target.getTime());

  const time = [
    { label: "horas", value: hours },
    { label: "minutos", value: minutes },
    { label: "segundos", value: seconds },
  ];

  return (
    <div
      role="timer"
      aria-label={`Faltan ${days} días, ${hours} horas y ${minutes} minutos`}
      className="flex flex-col items-center gap-8"
    >
      <div aria-hidden="true" className="flex flex-col items-center gap-2">
        <span className="text-[9rem] font-black sm:text-[14rem]">
          <AnimatedNumber value={days} />
        </span>
        <span className="text-xl">{days === 1 ? "día" : "días"}</span>
      </div>

      <div aria-hidden="true" className="flex gap-5 sm:gap-10">
        {time.map(({ label, value }) => (
          <div key={label} className="flex flex-col items-center gap-2">
            <span className="text-5xl font-bold sm:text-7xl">
              <AnimatedNumber value={value} />
            </span>
            <span className="text-sm opacity-70">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
