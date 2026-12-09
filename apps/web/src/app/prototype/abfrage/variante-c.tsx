"use client";

import { useState } from "react";
import { abfrage, antwortTexte, veranstaltungen, zeile, type Antwort } from "./daten";
import type { VarianteProps } from "./prototyp";

type Grundhaltung = "meistens" | "selten" | "gemischt";

export function NurAusnahmen({ zustand, setZustand }: VarianteProps) {
  const [grundhaltung, setGrundhaltung] = useState<Grundhaltung | null>(null);

  function alleAuf(a: Antwort) {
    setZustand({ ...zustand, antworten: Object.fromEntries(veranstaltungen.map((v) => [v.id, a])) });
  }

  if (zustand.abgeschickt) {
    return (
      <div className="flex flex-col gap-4 p-6 text-center">
        <h1 className="text-3xl font-bold">Danke!</h1>
        <p>{abfrage.planer} sieht jetzt, wann du kannst. Ändern geht bis {abfrage.frist} über denselben Link.</p>
        <button onClick={() => setZustand({ ...zustand, abgeschickt: false })} className="rounded-xl border-2 border-stone-900 py-3">Ändern</button>
      </div>
    );
  }

  if (!grundhaltung) {
    return (
      <div className="flex min-h-dvh flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-bold">Hallo {abfrage.person}!</h1>
        <p>
          {abfrage.planer} plant die Musik für {veranstaltungen.length} Termine ({abfrage.titel}). Bitte bis <b>{abfrage.frist}</b>.
        </p>
        <p className="mt-2 font-semibold">Wie sieht es bei dir aus?</p>
        <button onClick={() => { alleAuf("ja"); setGrundhaltung("meistens"); }} className="rounded-xl border-2 border-green-600 bg-white p-4 text-left">
          <b>Ich kann meistens</b>
          <span className="block text-base text-stone-600">Du tippst nur die Termine an, an denen du nicht kannst.</span>
        </button>
        <button onClick={() => { alleAuf("nein"); setGrundhaltung("selten"); }} className="rounded-xl border-2 border-red-600 bg-white p-4 text-left">
          <b>Ich kann diesmal kaum</b>
          <span className="block text-base text-stone-600">Du tippst nur die Termine an, an denen du kannst.</span>
        </button>
        <button onClick={() => { setZustand({ ...zustand, antworten: {} }); setGrundhaltung("gemischt"); }} className="rounded-xl border-2 border-stone-400 bg-white p-4 text-left">
          <b>Ganz unterschiedlich</b>
          <span className="block text-base text-stone-600">Du gehst alle Termine einzeln durch.</span>
        </button>
      </div>
    );
  }

  const ausnahme: Antwort = grundhaltung === "meistens" ? "nein" : "ja";
  const standard: Antwort = grundhaltung === "meistens" ? "ja" : "nein";

  return (
    <div className="flex flex-col gap-3 p-4">
      <button onClick={() => setGrundhaltung(null)} className="self-start text-base text-stone-600">‹ Zurück</button>
      {grundhaltung === "gemischt" ? (
        <>
          <h1 className="text-xl font-bold">Wann kannst du?</h1>
          <table className="w-full border-collapse bg-white text-base">
            <thead>
              <tr className="text-sm text-stone-600">
                <th className="p-1 text-left font-normal">Termin</th>
                {(Object.keys(antwortTexte) as Antwort[]).map((a) => (
                  <th key={a} className="w-16 p-1 font-normal">{antwortTexte[a].text}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {veranstaltungen.map((v) => (
                <tr key={v.id} className="border-t">
                  <td className="p-2">
                    {v.wochentag.slice(0, 2)}, {v.datum}
                    {(v.hinweis || v.titel !== "Gottesdienst") && <span className="block text-xs text-sky-800">{v.hinweis ?? `${v.titel} ${v.uhrzeit}`}</span>}
                  </td>
                  {(Object.keys(antwortTexte) as Antwort[]).map((a) => (
                    <td key={a} className="p-1 text-center">
                      <button
                        aria-label={`${zeile(v)}: ${antwortTexte[a].text}`}
                        onClick={() => setZustand({ ...zustand, antworten: { ...zustand.antworten, [v.id]: a } })}
                        className={`h-11 w-11 rounded-full border-2 text-lg ${zustand.antworten[v.id] === a ? antwortTexte[a].aktiv : antwortTexte[a].farbe}`}
                      >
                        {antwortTexte[a].zeichen}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <>
          <h1 className="text-xl font-bold">
            {grundhaltung === "meistens" ? "An welchen Terminen kannst du nicht?" : "An welchen Terminen kannst du?"}
          </h1>
          <p className="text-base text-stone-600">
            Alle anderen zählen als „{antwortTexte[standard].text}“.
          </p>
          <ul className="flex flex-col gap-2">
            {veranstaltungen.map((v) => {
              const a = zustand.antworten[v.id] ?? standard;
              const markiert = a !== standard;
              return (
                <li key={v.id} className={`rounded-xl border-2 bg-white ${markiert ? antwortTexte[a].farbe : "border-stone-200"}`}>
                  <button
                    onClick={() => setZustand({ ...zustand, antworten: { ...zustand.antworten, [v.id]: markiert ? standard : ausnahme } })}
                    className="flex w-full items-center gap-3 p-3 text-left"
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border-2 ${markiert ? antwortTexte[a].aktiv : "border-stone-300"}`}>
                      {markiert && antwortTexte[a].zeichen}
                    </span>
                    <span>
                      {zeile(v)}
                      <span className="block text-sm text-stone-500">{v.titel} · {v.uhrzeit} Uhr{v.hinweis && ` · ${v.hinweis}`}</span>
                    </span>
                  </button>
                  {markiert && (
                    <label className="flex items-center gap-2 border-t px-3 py-2 text-base">
                      <input
                        type="checkbox"
                        className="h-5 w-5"
                        checked={a === "wenn-noetig"}
                        onChange={(e) => setZustand({ ...zustand, antworten: { ...zustand.antworten, [v.id]: e.target.checked ? "wenn-noetig" : ausnahme } })}
                      />
                      {grundhaltung === "meistens" ? "Notfalls ginge es doch" : "Nur wenn nötig"}
                    </label>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <label className="mt-2 flex flex-col gap-1">
        Anmerkungen für {abfrage.planer} (freiwillig)
        <textarea
          value={zustand.allgemeinerKommentar}
          onChange={(e) => setZustand({ ...zustand, allgemeinerKommentar: e.target.value })}
          className="min-h-20 rounded-lg border bg-white p-2 text-base"
          placeholder="z. B. 9. Mai nur ohne Probe am Samstag"
        />
      </label>
      <button
        onClick={() => {
          if (grundhaltung !== "gemischt") setZustand({ ...zustand, antworten: Object.fromEntries(veranstaltungen.map((v) => [v.id, zustand.antworten[v.id] ?? standard])), abgeschickt: true });
          else setZustand({ ...zustand, abgeschickt: true });
        }}
        className="rounded-xl bg-stone-900 py-4 text-xl font-semibold text-white"
      >
        Fertig, senden
      </button>
    </div>
  );
}
