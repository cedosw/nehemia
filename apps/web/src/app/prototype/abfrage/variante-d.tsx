"use client";

import { useState } from "react";
import { abfrage, veranstaltungen, type Antwort } from "./daten";
import type { VarianteProps } from "./prototyp";

const knoepfe: Record<Antwort, { text: string; zeichen: string; farbe: string; aktiv: string }> = {
  ja: { text: "Ja", zeichen: "✓", farbe: "border-green-600 text-green-800", aktiv: "bg-green-600 text-white border-green-600" },
  "wenn-noetig": { text: "Wenn nötig", zeichen: "~", farbe: "border-amber-500 text-amber-800", aktiv: "bg-amber-500 text-white border-amber-500" },
  nein: { text: "Nein", zeichen: "✕", farbe: "border-red-600 text-red-800", aktiv: "bg-red-600 text-white border-red-600" },
};

export function ListeMitVorauswahl(props: VarianteProps) {
  const [ansicht, setAnsicht] = useState<"uebersicht" | "abfrage" | "keine">("uebersicht");
  const beantwortet = veranstaltungen.filter((v) => props.zustand.antworten[v.id]).length;

  if (ansicht === "abfrage") return <Abfrage {...props} zurueck={() => setAnsicht("uebersicht")} />;

  return (
    <div className="flex flex-col">
      <header className="bg-stone-900 p-5 text-white">
        <h1 className="text-2xl font-bold">Hallo {abfrage.person}</h1>
        <p className="mt-1 text-stone-300">Hier fragt {abfrage.planer} ab, wann du bei der Musik dabei sein kannst.</p>
      </header>
      <div className="flex flex-col gap-3 p-4">
        {ansicht === "keine" ? (
          <p className="rounded-xl bg-white p-4 text-stone-600">Gerade keine offene Abfrage. Du bekommst Bescheid, sobald es eine neue gibt.</p>
        ) : (
          <button onClick={() => setAnsicht("abfrage")} className="rounded-xl border-2 border-stone-300 bg-white p-4 text-left">
            <b>{abfrage.titel}</b>
            <span className="block text-base text-stone-600">bitte bis {abfrage.frist}</span>
            <span className={`mt-1 block text-base font-semibold ${beantwortet === veranstaltungen.length ? "text-green-800" : "text-amber-800"}`}>
              {beantwortet} von {veranstaltungen.length} beantwortet
            </span>
          </button>
        )}
        <button onClick={() => setAnsicht(ansicht === "keine" ? "uebersicht" : "keine")} className="self-start text-xs text-fuchsia-700 underline">
          Prototyp: {ansicht === "keine" ? "laufende Abfrage zeigen" : "Zustand ohne laufende Abfrage zeigen"}
        </button>
        <AppHinweis />
      </div>
    </div>
  );
}

function AppHinweis() {
  return (
    <p className="mt-4 rounded-xl border border-stone-200 p-3 text-base text-stone-600">
      Lieber als App mit Erinnerung aufs Handy? <a className="underline">App Store</a> · <a className="underline">Google Play</a>
      <span className="block text-sm">Danach diesen Link einmal in der App öffnen.</span>
    </p>
  );
}

function Abfrage({ zustand, setZustand, zurueck }: VarianteProps & { zurueck: () => void }) {
  const [kommentarOffen, setKommentarOffen] = useState<Record<string, boolean>>({});
  const [gespeichert, setGespeichert] = useState(false);
  const hatAntworten = Object.keys(zustand.antworten).length > 0;
  const [einstiegGezeigt, setEinstiegGezeigt] = useState(hatAntworten);
  const offen = veranstaltungen.filter((v) => !zustand.antworten[v.id]).length;

  function speichere(neu: typeof zustand) {
    setZustand(neu);
    setGespeichert(true);
  }

  function alleAuf(a: Antwort) {
    speichere({ ...zustand, antworten: Object.fromEntries(veranstaltungen.map((v) => [v.id, a])) });
    setEinstiegGezeigt(true);
  }

  return (
    <div className="flex flex-col">
      <header className="bg-stone-900 p-5 text-white">
        <button onClick={zurueck} className="mb-2 text-base text-stone-300">‹ Alle Abfragen</button>
        <h1 className="text-2xl font-bold">{abfrage.titel}</h1>
        <p className="mt-1 text-stone-300">
          Wann kannst du bei der Musik dabei sein? Frage von {abfrage.planer}, bitte bis <b className="text-white">{abfrage.frist}</b>.
        </p>
      </header>

      {!einstiegGezeigt ? (
        <div className="flex flex-col gap-3 p-4">
          <p className="font-semibold">Es geht um {veranstaltungen.length} Termine. Wie sieht es bei dir aus?</p>
          <button onClick={() => alleAuf("ja")} className="rounded-xl border-2 border-green-600 bg-white p-4 text-left">
            <b>Ich kann meistens</b>
            <span className="block text-base text-stone-600">Alle Termine stehen auf „Ja“, du änderst nur die Ausnahmen.</span>
          </button>
          <button onClick={() => alleAuf("nein")} className="rounded-xl border-2 border-red-600 bg-white p-4 text-left">
            <b>Ich kann diesmal kaum</b>
            <span className="block text-base text-stone-600">Alle Termine stehen auf „Nein“, du änderst nur die Ausnahmen.</span>
          </button>
          <button onClick={() => setEinstiegGezeigt(true)} className="rounded-xl border-2 border-stone-400 bg-white p-4 text-left">
            <b>Ganz unterschiedlich</b>
            <span className="block text-base text-stone-600">Du gibst jeden Termin einzeln an.</span>
          </button>
        </div>
      ) : (
        <>
          <div className={`sticky top-0 z-10 px-4 py-3 text-base font-semibold ${offen === 0 ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900"}`}>
            {offen === 0 ? "Fertig, alles beantwortet ✓" : `Noch ${offen} ${offen === 1 ? "Termin" : "Termine"} offen`}
            <span className="block text-sm font-normal">
              Jede Antwort wird sofort gespeichert{gespeichert ? " ✓" : ""}. Ändern geht auch nach der Frist, bis {abfrage.planer} die Planung abschließt.
            </span>
          </div>
          <ul className="flex flex-col gap-3 p-3">
            {veranstaltungen.map((v) => {
              const gewaehlt = zustand.antworten[v.id];
              return (
                <li key={v.id} className={`rounded-xl border-2 bg-white p-3 ${gewaehlt ? "border-stone-200" : "border-amber-400"}`}>
                  <div className="mb-2">
                    <span className="font-bold">{v.wochentag}, {v.datum}</span>
                    <span className="block text-base text-stone-600">
                      {v.titel} · {v.uhrzeit} Uhr{v.hinweis && <> · <b className="text-sky-800">{v.hinweis}</b></>}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(knoepfe) as Antwort[]).map((a) => (
                      <button
                        key={a}
                        onClick={() => speichere({ ...zustand, antworten: { ...zustand.antworten, [v.id]: a } })}
                        className={`flex flex-col items-center rounded-lg border-2 py-2 text-base font-semibold ${gewaehlt === a ? knoepfe[a].aktiv : knoepfe[a].farbe}`}
                      >
                        <span className="text-xl leading-none">{knoepfe[a].zeichen}</span>
                        {knoepfe[a].text}
                      </button>
                    ))}
                  </div>
                  {kommentarOffen[v.id] || zustand.kommentare[v.id] ? (
                    <input
                      autoFocus={kommentarOffen[v.id]}
                      value={zustand.kommentare[v.id] ?? ""}
                      onChange={(e) => speichere({ ...zustand, kommentare: { ...zustand.kommentare, [v.id]: e.target.value } })}
                      className="mt-2 w-full rounded border p-2 text-base"
                      placeholder="Anmerkung, z. B. erst ab 9:30"
                    />
                  ) : (
                    <button onClick={() => setKommentarOffen({ ...kommentarOffen, [v.id]: true })} className="mt-2 text-sm text-stone-500">
                      ＋ Anmerkung
                    </button>
                  )}
                </li>
              );
            })}
            <li className="rounded-xl bg-white p-3">
              <label className="flex flex-col gap-1">
                Noch etwas für {abfrage.planer}? (freiwillig)
                <textarea
                  value={zustand.allgemeinerKommentar}
                  onChange={(e) => speichere({ ...zustand, allgemeinerKommentar: e.target.value })}
                  className="min-h-20 rounded border p-2 text-base"
                />
              </label>
            </li>
            <li><AppHinweis /></li>
          </ul>
        </>
      )}
    </div>
  );
}
