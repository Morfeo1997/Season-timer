import { useState } from "react";
import Countdown from "./features/countdown/Countdown";
import { getNextSeason } from "./features/countdown/season";
import Snow from "./effects/backgrounds/Snow";
import Autumn from "./effects/backgrounds/Snow";

export default function App() {
  const [next] = useState(() => getNextSeason("south"));

  return (
  	<div>
  		<Snow />
  		<Autumn />
    	<main className="grid min-h-screen place-items-center">
      	<Countdown target={next.date} />
    	</main>
    </div>
  );
}
