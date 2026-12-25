import { useEffect, useState } from "react";

const secondsUntil = (targetMs: number) =>
  Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));

export function useCountdown(target: Date) {
  const targetMs = target.getTime();
  const [total, setTotal] = useState(() => secondsUntil(targetMs));

  useEffect(() => {
    const tick = () => setTotal(secondsUntil(targetMs));
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [targetMs]);

  return {
    days: Math.floor(total / 86400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
    isFinished: total === 0,
  };
}
