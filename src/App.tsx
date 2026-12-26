import { useState } from "react";
import Countdown from "./features/countdown/Countdown";
import { getNextSeason } from "./features/countdown/season";

export default function App() {
  const [next] = useState(() => getNextSeason("south"));

  return (
    <main className="grid min-h-screen place-items-center">
      <Countdown target={next.date} />
    </main>
  );
}
