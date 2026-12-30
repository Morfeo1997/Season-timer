import { useState } from "react";
import Countdown from "./features/countdown/Countdown";
import SeasonPicker from "./features/controls/SeasonPicker";
import {
  getCurrentSeason,
  getNextSeason,
  getNextStartOf,
  SEASON_NAMES,
  type Season,
} from "./features/countdown/season";
import Snow from "./effects/backgrounds/Snow";
import Autumn from "./effects/backgrounds/Autumn";
import Spring from "./effects/backgrounds/Spring";
import Summer from "./effects/backgrounds/Summer";

export default function App() {
  const [current] = useState(() => getCurrentSeason("south").season);
  const [selected, setSelected] = useState<Season>(current);

  // En la estación actual cuenta hacia la siguiente;
  // en las demás, hacia su próximo inicio
  const target =
    selected === current
      ? getNextSeason("south")
      : getNextStartOf(selected, "south");

  return (
    <>
      {selected === "winter" && <Snow />}
      {selected === "autumn" && <Autumn />}
      {selected === "spring" && <Spring />}
      {selected === "summer" && <Summer />}

      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 text-white">
        <h1 className="text-2xl">Falta para {SEASON_NAMES[target.season]}</h1>
        <Countdown target={target.date} />
      </main>

      <SeasonPicker value={selected} onChange={setSelected} />
    </>
  );
}
