// PROTOTYP (Ticket #17), Wegwerfcode. Variante D: Raster aus A plus Fokus-Seitenleiste aus C (Klick auf den
// Spaltenkopf), Spalte mit der letzten Veranstaltung vor der Abfrage, Warnung bei fehlender Pflichtrolle, Erinnern und Abschließen.
"use client";

import { useState } from "react";
import {
  ABFRAGE,
  MUSIKER,
  PFLICHTROLLEN,
  KANAL_ANZEIGE,
  allgemeinerKommentar,
  kanal,
  ROLLEN,
  VERANSTALTUNGEN,
  VERFUEGBARKEIT_FARBE,
  VERFUEGBARKEIT_LABEL,
  VORHER,
  datumKurz,
  hatGeantwortet,
  kommentar,
  verfuegbarkeit,
  type Verfuegbarkeit,
} from "./data";
import type { EinteilungenApi } from "./state";

const KUERZEL: Record<string, string> = { Leitung: "L", Piano: "P", Gesang: "G", Schlagzeug: "S", Gitarre: "Gi", Bass: "B" };
const SPALTEN: (Verfuegbarkeit | "offen")[] = ["ja", "wenn_noetig", "offen", "nein"];

function fehlendePflicht(api: EinteilungenApi, veranstaltungId: string) {
  const rollen = api.besetzung(veranstaltungId).map((e) => e.rolle);
  return PFLICHTROLLEN.filter((r) => !rollen.includes(r));
}

export function VariantD({ api }: { api: EinteilungenApi }) {
  const [fokus, setFokus] = useState<string | null>(null);
  const [offeneZelle, setOffeneZelle] = useState<string | null>(null);
  const [nurOhneAntwort, setNurOhneAntwort] = useState(false);
  const [abgeschlossen, setAbgeschlossen] = useState(false);
  const [erinnert, setErinnert] = useState<string | null>(null);
  const offeneMusiker = MUSIKER.filter((m) => hatGeantwortet(m.id) !== "ja");
  const offenNachKanal = (k: string) => offeneMusiker.filter((m) => kanal(m.id) === k).length;
  const geantwortet = MUSIKER.filter((m) => hatGeantwortet(m.id) === "ja").length;
  const zeilen = nurOhneAntwort ? MUSIKER.filter((m) => hatGeantwortet(m.id) !== "ja") : MUSIKER;

  return (
    <main className="flex pb-24 text-sm">
      <div className="min-w-0 flex-1 p-6">
        <header className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="text-xl font-semibold">{ABFRAGE.titel}</h1>
          <span>
            Rücklauf <b>{geantwortet}</b> von {MUSIKER.length} vollständig · Frist {datumKurz(ABFRAGE.frist)}
          </span>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={nurOhneAntwort} onChange={(e) => setNurOhneAntwort(e.target.checked)} />
            nur Musiker mit fehlenden Antworten
          </label>
          <span className="text-xs text-zinc-500">Spaltenkopf anklicken: Veranstaltung im Fokus</span>
          {!abgeschlossen && (
            <span className="ml-auto flex gap-2">
              <button
                onClick={() =>
                  setErinnert(
                    `Erinnerung an ${offeneMusiker.length - offenNachKanal("manuell")} offene Musiker gesendet (${offenNachKanal("push")} Push, ${offenNachKanal("email")} E-Mail). ${offenNachKanal("manuell")} ohne Kanal: selbst Bescheid geben.`,
                  )
                }
                className="rounded border px-3 py-1 hover:bg-zinc-100"
              >
                Jetzt erinnern ({offeneMusiker.length} offen)
              </button>
              <button
                onClick={() => {
                  if (confirm("Abfrage abschließen? Musiker können danach keine Verfügbarkeiten mehr ändern, die Abfrage verschwindet bei ihnen.")) setAbgeschlossen(true);
                }}
                className="rounded bg-zinc-900 px-3 py-1 text-white"
              >
                Abfrage abschließen
              </button>
            </span>
          )}
        </header>
        {erinnert && !abgeschlossen && <p className="mb-3 rounded bg-sky-50 p-2 text-sky-900">{erinnert}</p>}
        {abgeschlossen && (
          <p className="mb-3 rounded bg-zinc-800 p-2 text-white">
            Abgeschlossen. Verfügbarkeiten sind eingefroren, Diensteinteilungen bleiben änderbar. Spätere Absagen laufen über Worshiptools.
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-0.5">
            <thead>
              <tr>
                <th className="sticky left-0 bg-white" />
                <th className="w-16 align-bottom font-normal text-zinc-400">
                  <div>{datumKurz(VORHER.veranstaltung.datum)}</div>
                  <div className="text-xs">vorher</div>
                </th>
                {VERANSTALTUNGEN.map((v) => {
                  const fehlend = fehlendePflicht(api, v.id);
                  return (
                    <th key={v.id} className="w-24 align-bottom font-normal">
                      <button
                        onClick={() => setFokus(fokus === v.id ? null : v.id)}
                        className={`w-full rounded px-1 ${fokus === v.id ? "bg-sky-100 ring-2 ring-sky-600" : "hover:bg-zinc-100"}`}
                      >
                        <div className="font-medium">{datumKurz(v.datum)}</div>
                        <div className="truncate text-xs text-zinc-500">{v.titel}</div>
                        <div
                          className={`mt-1 mb-1 rounded text-xs ${fehlend.length ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"}`}
                        >
                          {fehlend.length ? `ohne ${fehlend.join(", ")}` : "✓"}
                        </div>
                      </button>
                    </th>
                  );
                })}
                <th className="px-2 text-left font-medium">Einsätze</th>
              </tr>
            </thead>
            <tbody>
              {zeilen.map((m) => {
                const status = hatGeantwortet(m.id);
                const allgemein = allgemeinerKommentar(m.id);
                const vorher = VORHER.einteilungen.filter((e) => e.musikerId === m.id).map((e) => KUERZEL[e.rolle]);
                return (
                  <tr key={m.id}>
                    <th className="sticky left-0 bg-white pr-3 text-left font-normal whitespace-nowrap">
                      <div className="font-medium">
                        <span title={KANAL_ANZEIGE[kanal(m.id)].text} className="mr-1">{KANAL_ANZEIGE[kanal(m.id)].zeichen}</span>
                        {m.name}
                        {allgemein && <span title={allgemein} className="ml-1">💬</span>}
                      </div>
                      {allgemein && <div className="max-w-48 truncate text-xs italic text-zinc-600">„{allgemein}“</div>}
                      <div className="text-xs text-zinc-500">
                        {m.rollen.join(", ")}
                        {status === "nein" && <span className="ml-1 text-rose-700">· keine Antwort</span>}
                        {status === "teilweise" && <span className="ml-1 text-amber-700">· unvollständig</span>}
                      </div>
                    </th>
                    <td className="h-11 w-16 rounded bg-zinc-50 text-center font-bold text-zinc-400">{vorher.join(" ")}</td>
                    {VERANSTALTUNGEN.map((v) => {
                      const antwort = verfuegbarkeit(m.id, v.id) ?? "offen";
                      const rollen = api.rollenVon(m.id, v.id);
                      const zelle = `${m.id}:${v.id}`;
                      const notiz = kommentar(m.id, v.id);
                      return (
                        <td key={v.id} className={`relative p-0 ${fokus === v.id ? "bg-sky-100" : ""}`}>
                          <button
                            onClick={() => setOffeneZelle(offeneZelle === zelle ? null : zelle)}
                            title={notiz ?? VERFUEGBARKEIT_LABEL[antwort]}
                            className={`h-11 w-24 rounded ${VERFUEGBARKEIT_FARBE[antwort]} ${rollen.length ? "font-bold ring-2 ring-zinc-800" : ""}`}
                          >
                            {rollen.map((r) => KUERZEL[r]).join(" ")}
                            {notiz && <span className="absolute top-0.5 right-1 text-[10px]">💬</span>}
                          </button>
                          {offeneZelle === zelle && (
                            <div className="absolute top-12 left-0 z-20 w-48 rounded border bg-white p-2 shadow-lg">
                              <div className="mb-1 text-xs text-zinc-500">
                                {m.name}, {datumKurz(v.datum)}: {VERFUEGBARKEIT_LABEL[antwort]}
                              </div>
                              {notiz && <div className="mb-1 text-xs italic">„{notiz}“</div>}
                              {[...m.rollen, ...ROLLEN.filter((r) => !m.rollen.includes(r))].map((r) => (
                                <label key={r} className={`flex items-center gap-2 py-0.5 ${m.rollen.includes(r) ? "" : "text-zinc-400"}`}>
                                  <input
                                    type="checkbox"
                                    checked={api.istEingeteilt(m.id, v.id, r)}
                                    onChange={() => api.umschalten(m.id, v.id, r)}
                                  />
                                  {r}
                                </label>
                              ))}
                            </div>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-2 text-center font-medium">{api.einsaetze(m.id)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {fokus && <Fokus api={api} veranstaltungId={fokus} schliessen={() => setFokus(null)} />}
    </main>
  );
}

function Fokus({ api, veranstaltungId, schliessen }: { api: EinteilungenApi; veranstaltungId: string; schliessen: () => void }) {
  const v = VERANSTALTUNGEN.find((x) => x.id === veranstaltungId)!;
  const besetzung = api.besetzung(v.id);
  return (
    <aside className="sticky top-0 h-screen w-96 shrink-0 overflow-y-auto border-l bg-white p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">
          {datumKurz(v.datum)} · {v.titel}
        </h2>
        <button onClick={schliessen} className="text-zinc-500" aria-label="Schließen">
          ✕
        </button>
      </div>
      <div className="mb-4 flex flex-wrap gap-1">
        {besetzung.length === 0 && <span className="text-zinc-400">noch niemand eingeteilt</span>}
        {besetzung.map((e) => (
          <span key={e.musikerId + e.rolle} className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-white">
            {e.rolle}: {MUSIKER.find((m) => m.id === e.musikerId)!.name}
          </span>
        ))}
      </div>
      {SPALTEN.map((spalte) => {
        const musiker = MUSIKER.filter((m) => (verfuegbarkeit(m.id, v.id) ?? "offen") === spalte).sort(
          (a, b) => api.einsaetze(a.id) - api.einsaetze(b.id),
        );
        if (musiker.length === 0) return null;
        return (
          <section key={spalte} className="mb-3">
            <h3 className={`mb-1 rounded px-2 py-0.5 text-xs font-medium ${VERFUEGBARKEIT_FARBE[spalte]}`}>
              {VERFUEGBARKEIT_LABEL[spalte]} ({musiker.length})
            </h3>
            <ul>
              {musiker.map((m) => (
                <li key={m.id} className={`flex flex-wrap items-center gap-1 py-1 ${spalte === "nein" ? "opacity-60" : ""}`}>
                  <span className="w-28 truncate" title={kommentar(m.id, v.id)}>
                    {m.name}
                    {kommentar(m.id, v.id) && " 💬"}
                  </span>
                  <span className="w-6 text-xs text-zinc-500">{api.einsaetze(m.id)}×</span>
                  {m.rollen.map((rolle) => (
                    <button
                      key={rolle}
                      onClick={() => api.umschalten(m.id, v.id, rolle)}
                      className={`rounded px-2 py-0.5 text-xs ${api.istEingeteilt(m.id, v.id, rolle) ? "bg-sky-700 text-white" : "bg-zinc-100 hover:bg-zinc-200"}`}
                    >
                      {rolle}
                    </button>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </aside>
  );
}
