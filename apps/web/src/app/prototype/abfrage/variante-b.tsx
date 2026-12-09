"use client";

import { useState } from "react";
import { abfrage, antwortTexte, veranstaltungen, type Antwort } from "./daten";
import type { VarianteProps } from "./prototyp";

export function Liste({ zustand, setZustand }: VarianteProps) {
  const [kommentarOffen, setKommentarOffen] = useState<Record<string, boolean>>({});
  const [nachfrage, setNachfrage] = useState(false);
  const beantwortet = veranstaltungen.filter((v) => zustand.antworten[v.id]).length;
  const offen = veranstaltungen.length - beantwortet;

  if (zustand.abgeschickt) {
    return (
      <div className="flex flex-col gap-4 p-5">
        <div className="rounded-xl bg-green-100 p-4 text-green-900">
          <b>Gespeichert.</b> Danke, {abfrage.person}! Du kannst bis {abfrage.frist} hier noch etwas ändern.
        </div>
        <button onClick={() => setZustand({ ...zustand, abgeschickt: false })} className="rounded-xl border-2 border-stone-900 py-3">
          Antworten ändern
        </button>
      </div>
    );
  }

  function senden() {
    if (offen > 0 && !nachfrage) return setNachfrage(true);
    setNachfrage(false);
    setZustand({ ...zustand, abgeschickt: true });
  }

  return (
    <div className="flex flex-col">
      <header className="bg-stone-900 p-5 text-white">
        <h1 className="text-2xl font-bold">Hallo {abfrage.person}</h1>
        <p className="mt-1 text-stone-300">
          Wann kannst du bei der Musik dabei sein? Frage von {abfrage.planer}, bitte bis <b className="text-white">{abfrage.frist}</b>.
        </p>
      </header>
      <ul className="flex flex-col gap-3 p-3">
        {veranstaltungen.map((v) => {
          const gewaehlt = zustand.antworten[v.id];
          return (
            <li key={v.id} className={`rounded-xl border-2 bg-white p-3 ${gewaehlt ? "border-stone-200" : "border-stone-400"}`}>
              <div className="mb-2 flex items-baseline justify-between">
                <div>
                  <span className="font-bold">{v.wochentag}, {v.datum}</span>
                  <span className="block text-base text-stone-600">
                    {v.titel} · {v.uhrzeit} Uhr{v.hinweis && <> · <b className="text-sky-800">{v.hinweis}</b></>}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(antwortTexte) as Antwort[]).map((a) => (
                  <button
                    key={a}
                    onClick={() => setZustand({ ...zustand, antworten: { ...zustand.antworten, [v.id]: a } })}
                    className={`flex flex-col items-center rounded-lg border-2 py-2 text-base font-semibold ${gewaehlt === a ? antwortTexte[a].aktiv : antwortTexte[a].farbe}`}
                  >
                    <span className="text-xl leading-none">{antwortTexte[a].zeichen}</span>
                    {antwortTexte[a].text}
                  </button>
                ))}
              </div>
              {kommentarOffen[v.id] || zustand.kommentare[v.id] ? (
                <input
                  autoFocus={kommentarOffen[v.id]}
                  value={zustand.kommentare[v.id] ?? ""}
                  onChange={(e) => setZustand({ ...zustand, kommentare: { ...zustand.kommentare, [v.id]: e.target.value } })}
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
              onChange={(e) => setZustand({ ...zustand, allgemeinerKommentar: e.target.value })}
              className="min-h-20 rounded border p-2 text-base"
            />
          </label>
        </li>
      </ul>
      <div className="fixed inset-x-0 bottom-14 mx-auto max-w-md px-3">
        {nachfrage && (
          <div className="mb-2 rounded-lg bg-amber-100 p-3 text-base">
            {offen} {offen === 1 ? "Termin ist" : "Termine sind"} noch ohne Antwort. Trotzdem senden? Du kannst sie später ergänzen.
          </div>
        )}
        <button onClick={senden} className="flex w-full items-center justify-between rounded-xl bg-stone-900 px-4 py-4 text-white shadow-lg">
          <span className="text-base text-stone-300">{beantwortet} von {veranstaltungen.length}</span>
          <span className="text-xl font-semibold">{nachfrage ? "Ja, senden" : "Speichern"}</span>
        </button>
      </div>
    </div>
  );
}
