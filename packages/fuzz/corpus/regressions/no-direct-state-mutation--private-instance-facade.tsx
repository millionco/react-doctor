// rule: no-direct-state-mutation
// weakness: library-idiom
// source: authored false-positive audit regression
import { useState } from "react";
class Player {
  #level = 1;
  set muted(value) {
    this.#level = value ? 0 : 1;
  }
}
const playback = { createPlayer: () => new Player() };
export function Panel() {
  const JSON = playback;
  const parse = "createPlayer";
  const [engine, setEngine] = useState(JSON[parse]());
  return (
    <button
      onClick={() => {
        engine.muted = true;
      }}
    >
      Mute
    </button>
  );
}
