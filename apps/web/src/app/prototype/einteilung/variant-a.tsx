// PROTOTYP (Ticket #17), Wegwerfcode. Variante A: ein Raster Musiker × Veranstaltungen, wie eine Tabellenkalkulation.
"use client";

import { useState } from "react";
import {
  ABFRAGE,
  MUSIKER,
  ROLLEN,
  VERANSTALTUNGEN,
  VERFUEGBARKEIT_FARBE,
  VERFUEGBARKEIT_LABEL,
  datumKurz,
  hatGeantwortet,
  kommentar,
  verfuegbarkeit,
} from "./data";
import type { EinteilungenApi } from "./state";

const KUERZEL: Record<string, string> = {
  Leitung: "L",
  Piano: "P",
  Gesang: "G",
  Schlagzeug: "S",
  Gitarre: "Gi",
  Bass: "B",
};

export function VariantA({ api }: { api: EinteilungenApi }) {
  const [offeneZelle, setOffeneZelle] = useState<string | null>(null);
  const [nurOhneAntwort, setNurOhneAntwort] = useState(false);
  const geantwortet = MUSIKER.filter((m) => hatGeantwortet(m.id) === "ja").length;
  const zeilen = nurOhneAntwort ? MUSIKER.filter((m) => hatGeantwortet(m.id) !== "ja") : MUSIKER;

  return (
    <main className="p-6 pb-24 text-sm">
      <header className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h1 className="text-xl font-semibold">{ABFRAGE.titel}</h1>
        <span>
          Rücklauf <b>{geantwortet}</b> von {MUSIKER.length} vollständig · Frist {datumKurz(ABFRAGE.frist)}
        </span>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={nurOhneAntwort} onChange={(e) => setNurOhneAntwort(e.target.checked)} />
          nur Musiker mit fehlenden Antworten
        </label>
        <span className="ml-auto flex gap-2 text-xs">
          {(["ja", "wenn_noetig", "nein", "offen"] as const).map((k) => (
            <span key={k} className={`rounded px-2 py-0.5 ${VERFUEGBARKEIT_FARBE[k]}`}>
              {VERFUEGBARKEIT_LABEL[k]}
            </span>
          ))}
          <span className="text-zinc-500">· L P G S Gi B = eingeteilte Rolle</span>
        </span>
      </header>

      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-0.5">
          <thead>
            <tr>
              <th className="sticky left-0 bg-white" />
              {VERANSTALTUNGEN.map((v) => {
                const warnungen = api.warnungenFuer(v.id);
                const fehler = warnungen.filter((w) => w.schwere === "fehler").length;
                return (
                  <th key={v.id} className="w-24 align-bottom font-normal">
                    <div className="font-medium">{datumKurz(v.datum)}</div>
                    <div className="truncate text-xs text-zinc-500">{v.titel}</div>
                    <div
                      title={warnungen.map((w) => w.text).join("\n")}
                      className={`mt-1 rounded text-xs ${fehler ? "bg-rose-600 text-white" : warnungen.length ? "bg-amber-400" : "bg-emerald-600 text-white"}`}
                    >
                      {fehler ? `⚠ ${fehler}` : warnungen.length ? `! ${warnungen.length}` : "✓"}
                    </div>
                  </th>
                );
              })}
              <th className="px-2 text-left font-medium">Einsätze</th>
            </tr>
          </thead>
          <tbody>
            {zeilen.map((m) => {
              const status = hatGeantwortet(m.id);
              return (
                <tr key={m.id}>
                  <th className="sticky left-0 bg-white pr-3 text-left font-normal whitespace-nowrap">
                    <div className="font-medium">{m.name}</div>
                    <div className="text-xs text-zinc-500">
                      {m.rollen.join(", ")}
                      {status === "nein" && <span className="ml-1 text-rose-700">· keine Antwort</span>}
                      {status === "teilweise" && <span className="ml-1 text-amber-700">· unvollständig</span>}
                    </div>
                  </th>
                  {VERANSTALTUNGEN.map((v) => {
                    const antwort = verfuegbarkeit(m.id, v.id) ?? "offen";
                    const rollen = api.rollenVon(m.id, v.id);
                    const zelle = `${m.id}:${v.id}`;
                    const notiz = kommentar(m.id, v.id);
                    const konflikt = rollen.length > 0 && (antwort === "nein" || rollen.some((r) => !m.rollen.includes(r)));
                    return (
                      <td key={v.id} className="relative p-0">
                        <button
                          onClick={() => setOffeneZelle(offeneZelle === zelle ? null : zelle)}
                          title={notiz ?? VERFUEGBARKEIT_LABEL[antwort]}
                          className={`h-11 w-24 rounded ${VERFUEGBARKEIT_FARBE[antwort]} ${konflikt ? "ring-2 ring-rose-600" : ""} ${rollen.length ? "font-bold" : ""}`}
                        >
                          {rollen.length ? rollen.map((r) => KUERZEL[r]).join(" ") : ""}
                          {notiz && <span className="absolute top-0.5 right-1 text-[10px]">💬</span>}
                        </button>
                        {offeneZelle === zelle && (
                          <div className="absolute top-12 left-0 z-20 w-48 rounded border bg-white p-2 shadow-lg">
                            <div className="mb-1 text-xs text-zinc-500">
                              {m.name}, {datumKurz(v.datum)}: {VERFUEGBARKEIT_LABEL[antwort]}
                            </div>
                            {notiz && <div className="mb-1 text-xs italic">„{notiz}“</div>}
                            {[...m.rollen, ...ROLLEN.filter((r) => !m.rollen.includes(r))].map((r) => (
                              <label
                                key={r}
                                className={`flex items-center gap-2 py-0.5 ${m.rollen.includes(r) ? "" : "text-zinc-400"}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={api.istEingeteilt(m.id, v.id, r)}
                                  onChange={() => api.umschalten(m.id, v.id, r)}
                                />
                                {r}
                                {!m.rollen.includes(r) && <span className="text-xs">(keine eigene Rolle)</span>}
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

      <section className="mt-6">
        <h2 className="mb-2 font-semibold">Warnungen</h2>
        <ul className="columns-2 gap-8">
          {api.warnungen().map((w) => (
            <li key={`${w.veranstaltungId}|${w.text}`} className={w.schwere === "fehler" ? "text-rose-700" : "text-amber-700"}>
              {datumKurz(VERANSTALTUNGEN.find((v) => v.id === w.veranstaltungId)!.datum)}: {w.text}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
