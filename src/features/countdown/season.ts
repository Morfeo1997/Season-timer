import { Seasons } from "astronomy-engine";

export type Season = "spring" | "summer" | "autumn" | "winter";
export type Hemisphere = "north" | "south";

export interface SeasonStart {
  season: Season;
  date: Date;
}

export const SEASON_NAMES: Record<Season, string> = {
  spring: "Primavera",
  summer: "Verano",
  autumn: "Otoño",
  winter: "Invierno",
};

/** Inicios de estación de un año, en orden cronológico */
function startsOfYear(year: number, hemisphere: Hemisphere): SeasonStart[] {
  const s = Seasons(year);
  const north = hemisphere === "north";

  return [
    { season: north ? "spring" : "autumn", date: s.mar_equinox.date },
    { season: north ? "summer" : "winter", date: s.jun_solstice.date },
    { season: north ? "autumn" : "spring", date: s.sep_equinox.date },
    { season: north ? "winter" : "summer", date: s.dec_solstice.date },
  ];
}

/** Incluye el año anterior y el siguiente para cubrir los cambios de año */
function startsAround(now: Date, hemisphere: Hemisphere): SeasonStart[] {
  const year = now.getUTCFullYear();
  return [year - 1, year, year + 1].flatMap((y) =>
    startsOfYear(y, hemisphere)
  );
}

export function getCurrentSeason(
  hemisphere: Hemisphere,
  now = new Date()
): SeasonStart {
  const past = startsAround(now, hemisphere).filter((s) => s.date <= now);
  return past[past.length - 1];
}

export function getNextSeason(
  hemisphere: Hemisphere,
  now = new Date()
): SeasonStart {
  return startsAround(now, hemisphere).find((s) => s.date > now)!;
}

/** Próximo inicio de una estación elegida (para los botones) */
export function getNextStartOf(
  season: Season,
  hemisphere: Hemisphere,
  now = new Date()
): SeasonStart {
  return startsAround(now, hemisphere).find(
    (s) => s.season === season && s.date > now
  )!;
}
