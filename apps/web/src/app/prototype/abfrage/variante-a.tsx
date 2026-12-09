"use client";

import { useState } from "react";
import { abfrage, antwortTexte, veranstaltungen, zeile, type Antwort } from "./daten";
import type { VarianteProps } from "./prototyp";

export function SchrittFuerSchritt({ zustand, setZustand }: VarianteProps) {
  const [schritt, setSchritt] = useState(-1);
  const [kommentarOffen, setKommentarOffen] = useState(false);
  const ende = veranstaltungen.length;

  if (zustand.abgeschickt) return <Danke onAendern={() => { setZustand({ ...zustand, abgeschickt: false }); setSchritt(ende); }} />;

  if (schritt === -1) {
    return (
      <div className="flex min-h-dvh flex-col justify-center gap-6 p-6">
        <h1 className="text-3xl font-bold">Hallo {abfrage.person}!</h1>
        <p>
          {abfrage.planer} plant die Musik für die <b>{abfrage.titel}</b> und möchte wissen, wann du kannst.
        </p>
        <p className="rounded-lg bg-amber-100 p-3">Bitte antworte bis <b>{abfrage.frist}</b>.</p>
        <p className="text-stone-600">Es sind {ende} Termine. Das dauert etwa 2 Minuten.</p>
        <button onClick={() => setSchritt(0)} className="rounded-xl bg-stone-900 py-5 text-xl font-semibold text-white">
          Los geht&apos;s
        </button>
      </div>
    );
  }

  if (schritt === ende) {
    return (
      <div className="flex flex-col gap-4 p-5">
        <h1 className="text-2xl font-bold">Deine Antworten</h1>
        <p className="text-stone-600">Tippe einen Termin an, um ihn zu ändern.</p>
        <ul className="divide-y rounded-xl border bg-white">
          {veranstaltungen.map((v, i) => {
            const a = zustand.antworten[v.id];
            return (
              <li key={v.id}>
                <button onClick={() => setSchritt(i)} className="flex w-full items-center justify-between p-3 text-left">
                  <span>
                    {zeile(v)}
                    {zustand.kommentare[v.id] && <span className="block text-sm text-stone-500">„{zustand.kommentare[v.id]}“</span>}
                  </span>
                  <span className={`rounded-full border-2 px-3 py-0.5 text-base ${a ? antwortTexte[a].aktiv : "border-stone-300 text-stone-400"}`}>
                    {a ? antwortTexte[a].text : "offen"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <label className="flex flex-col gap-1">
          Möchtest du {abfrage.planer} noch etwas sagen? (freiwillig)
          <textarea
            value={zustand.allgemeinerKommentar}
            onChange={(e) => setZustand({ ...zustand, allgemeinerKommentar: e.target.value })}
            className="min-h-24 rounded-lg border bg-white p-2"
            placeholder="z. B. Im Mai lieber nicht zweimal hintereinander"
          />
        </label>
        <button onClick={() => setZustand({ ...zustand, abgeschickt: true })} className="rounded-xl bg-stone-900 py-5 text-xl font-semibold text-white">
          Antworten senden
        </button>
      </div>
    );
  }

  const v = veranstaltungen[schritt];
  const gewaehlt = zustand.antworten[v.id];

  function waehle(a: Antwort) {
    setZustand((z) => ({ ...z, antworten: { ...z.antworten, [v.id]: a } }));
    if (!kommentarOffen) setTimeout(() => setSchritt((s) => s + 1), 350);
  }

  return (
    <div className="flex min-h-dvh flex-col gap-5 p-5">
      <div>
        <div className="mb-1 flex justify-between text-base text-stone-600">
          <button onClick={() => { setKommentarOffen(false); setSchritt(schritt - 1); }}>‹ Zurück</button>
          <span>Termin {schritt + 1} von {ende}</span>
        </div>
        <div className="h-2 rounded bg-stone-200">
          <div className="h-2 rounded bg-stone-900" style={{ width: `${(schritt / ende) * 100}%` }} />
        </div>
      </div>
      <div className="py-4 text-center">
        <div className="text-xl text-stone-600">{v.wochentag}</div>
        <div className="text-4xl font-bold">{v.datum}</div>
        <div className="mt-1">{v.titel} · {v.uhrzeit} Uhr</div>
        {v.hinweis && <div className="mt-2 inline-block rounded bg-sky-100 px-2 text-sky-900">{v.hinweis}</div>}
      </div>
      <p className="text-center font-semibold">Kannst du da?</p>
      <div className="flex flex-col gap-3">
        {(Object.keys(antwortTexte) as Antwort[]).map((a) => (
          <button
            key={a}
            onClick={() => waehle(a)}
            className={`rounded-xl border-2 py-5 text-2xl font-semibold ${gewaehlt === a ? antwortTexte[a].aktiv : `bg-white ${antwortTexte[a].farbe}`}`}
          >
            {antwortTexte[a].zeichen} {antwortTexte[a].text}
          </button>
        ))}
      </div>
      {kommentarOffen ? (
        <div className="flex flex-col gap-2">
          <textarea
            autoFocus
            value={zustand.kommentare[v.id] ?? ""}
            onChange={(e) => setZustand({ ...zustand, kommentare: { ...zustand.kommentare, [v.id]: e.target.value } })}
            className="min-h-20 rounded-lg border bg-white p-2"
            placeholder="z. B. Erst ab 9:30 da"
          />
          <button onClick={() => { setKommentarOffen(false); setSchritt(schritt + 1); }} className="rounded-xl border-2 border-stone-900 py-3">
            Weiter
          </button>
        </div>
      ) : (
        <button onClick={() => setKommentarOffen(true)} className="text-base text-stone-600 underline">
          Anmerkung zu diesem Termin schreiben
        </button>
      )}
    </div>
  );
}

function Danke({ onAendern }: { onAendern: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col justify-center gap-5 p-6 text-center">
      <div className="text-6xl">🎉</div>
      <h1 className="text-3xl font-bold">Danke, {abfrage.person}!</h1>
      <p>Deine Antworten sind bei {abfrage.planer} angekommen.</p>
      <p className="text-stone-600">Bis {abfrage.frist} kannst du sie über denselben Link jederzeit ändern.</p>
      <button onClick={onAendern} className="rounded-xl border-2 border-stone-900 py-4">Antworten ändern</button>
    </div>
  );
}
