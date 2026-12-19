"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { leererZustand, type Zustand } from "./daten";
import { SchrittFuerSchritt } from "./variante-a";
import { Liste } from "./variante-b";
import { NurAusnahmen } from "./variante-c";
import { ListeMitVorauswahl } from "./variante-d";

const varianten = [
  { key: "A", name: "Schritt für Schritt" },
  { key: "B", name: "Liste mit großen Knöpfen" },
  { key: "C", name: "Erst alle, dann Ausnahmen" },
  { key: "D", name: "B mit Einstieg aus C, Autospeichern (gewählt)" },
];

export function Prototyp({ variant }: { variant: string }) {
  const router = useRouter();
  const [zustand, setZustand] = useState<Zustand>(leererZustand);
  const [zeigeZustand, setZeigeZustand] = useState(false);
  const index = Math.max(0, varianten.findIndex((v) => v.key === variant));

  function wechsle(schritt: number) {
    const ziel = varianten[(index + schritt + varianten.length) % varianten.length];
    setZustand(leererZustand);
    router.replace(`?variant=${ziel.key}`);
  }

  useEffect(() => {
    function taste(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") wechsle(-1);
      if (e.key === "ArrowRight") wechsle(1);
    }
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });

  const props = { zustand, setZustand };
  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900 text-lg pb-28">
      <div className="mx-auto max-w-md">
        {varianten[index].key === "A" && <SchrittFuerSchritt {...props} />}
        {varianten[index].key === "B" && <Liste {...props} />}
        {varianten[index].key === "C" && <NurAusnahmen {...props} />}
        {varianten[index].key === "D" && <ListeMitVorauswahl {...props} />}
      </div>
      {process.env.NODE_ENV !== "production" && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2">
          {zeigeZustand && (
            <pre className="max-h-64 w-80 overflow-auto rounded-lg bg-black/85 p-2 text-[10px] text-lime-300">
              {JSON.stringify(zustand, null, 1)}
            </pre>
          )}
          <div className="flex items-center gap-2 rounded-full bg-fuchsia-700 px-3 py-1.5 text-sm text-white shadow-xl">
            <button onClick={() => wechsle(-1)} aria-label="Vorige Variante">◀</button>
            <span className="whitespace-nowrap">
              {varianten[index].key} ({varianten[index].name})
            </span>
            <button onClick={() => wechsle(1)} aria-label="Nächste Variante">▶</button>
            <button onClick={() => setZeigeZustand(!zeigeZustand)} className="ml-1 rounded bg-white/20 px-1.5 text-xs">
              Zustand
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export type VarianteProps = {
  zustand: Zustand;
  setZustand: (z: Zustand | ((z: Zustand) => Zustand)) => void;
};
