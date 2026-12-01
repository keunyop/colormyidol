"use client";

import { useId, useState } from "react";

const palettes = [
  {
    name: "Cherry pop",
    colors: ["#db2d77", "#ff8dbc", "#e2f570", "#5741d9"],
    labels: ["Cherry", "Blush", "Lime", "Cobalt"],
  },
  {
    name: "After hours",
    colors: ["#2e218d", "#5960e8", "#bf86e9", "#fcbe5c"],
    labels: ["Midnight", "Electric", "Lilac", "Gold"],
  },
  {
    name: "Match day",
    colors: ["#164e5b", "#35b7a7", "#efcf4e", "#ec676f"],
    labels: ["Forest", "Teal", "Gold", "Coral"],
  },
] as const;

export function PalettePicker() {
  const id = useId();
  const [selected, setSelected] = useState(0);
  const palette = palettes[selected];
  return (
    <div className="palette-picker">
      <fieldset>
        <legend>Find your color combo</legend>
        <div className="palette-options">
          {palettes.map((option, i) => (
            <label key={option.name}>
              <input
                type="radio"
                name={`palette-${id}`}
                checked={selected === i}
                onChange={() => setSelected(i)}
              />
              <span>{option.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="palette-swatches" aria-live="polite" aria-atomic="true">
        {palette.colors.map((color, i) => (
          <div key={color}>
            <span style={{ backgroundColor: color }} aria-hidden="true" />
            <span>{palette.labels[i]}</span>
          </div>
        ))}
      </div>
      <p>Color inspiration for your printed page</p>
    </div>
  );
}
