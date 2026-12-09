// PROTOTYP (Ticket #17), Wegwerfcode. Variante C: links die Veranstaltungen als Navigation, rechts genau eine
// Veranstaltung im Fokus, Musiker nach Verfügbarkeit in Spalten. Rücklauf als eigener Reiter.
"use client";

import { useState } from "react";
import {
  ABFRAGE,
  MUSIKER,
  SOLL,
  VERANSTALTUNGEN,
  VERFUEGBARKEIT_FARBE,
  VERFUEGBARKEIT_LABEL,
  datumKurz,
  hatGeantwortet,
  kommentar,
  verfuegbarkeit,
  type Verfuegbarkeit,
} from "./data";
import type { EinteilungenApi } from "./state";

const SPALTEN: (Verfuegbarkeit | "offen")[] = ["ja", "wenn_noetig", "offen", "nein"];

export function VariantC({ api }: { api: EinteilungenApi }) {
  const [reiter, setReiter] = useState<"einteilung" | "ruecklauf">("einteilung");
  const [ausgewaehlt, setAusgewaehlt] = useState(VERANSTALTUNGEN[0]!.id);

  return (
    <main className="flex min-h-screen flex-col pb-20 text-sm">
      <nav className="flex items-center gap-4 border-b px-6 py-3">
        <h1 className="font-semibold">{ABFRAGE.titel}</h1>
        {(["einteilung", "ruecklauf"] as const).map((r) => (
          <button
            key={r}
            onClick={() => setReiter(r)}
            className={`rounded px-3 py-1 ${reiter === r ? "bg-zinc-900 text-white" : "hover:bg-zinc-100"}`}
          >
            {r === "einteilung" ? "Einteilung" : `Rücklauf (${MUSIKER.filter((m) => hatGeantwortet(m.id) !== "ja").length} fehlen)`}
          </button>
        ))}
      </nav>
      {reiter === "einteilung" ? (
        <div className="flex flex-1">
          <ul className="w-56 border-r">
            {VERANSTALTUNGEN.map((v) => {
              const warnungen = api.warnungenFuer(v.id);
              const fehler = warnungen.some((w) => w.schwere === "fehler");
              return (
                <li key={v.id}>
                  <button
                    onClick={() => setAusgewaehlt(v.id)}
                    className={`flex w-full items-center gap-2 px-4 py-2 text-left ${ausgewaehlt === v.id ? "bg-sky-50 font-semibold" : "hover:bg-zinc-50"}`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${fehler ? "bg-rose-600" : warnungen.length ? "bg-amber-400" : "bg-emerald-600"}`} />
                    <span className="flex-1">
                      {datumKurz(v.datum)} <span className="text-zinc-500">{v.titel}</span>
                    </span>
                    <span className="text-xs text-zinc-500">{new Set(api.besetzung(v.id).map((e) => e.musikerId)).size}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Fokus api={api} veranstaltungId={ausgewaehlt} />
        </div>
      ) : (
        <RuecklaufTabelle />
      )}
    </main>
  );
}

function Fokus({ api, veranstaltungId }: { api: EinteilungenApi; veranstaltungId: string }) {
  const v = VERANSTALTUNGEN.find((x) => x.id === veranstaltungId)!;
  const index = VERANSTALTUNGEN.indexOf(v);
  const nachbarn = [VERANSTALTUNGEN[index - 1], VERANSTALTUNGEN[index + 1]].filter(Boolean);
  const besetzung = api.besetzung(v.id);

  return (
    <div className="flex-1 p-6">
      <h2 className="text-lg font-semibold">
        {datumKurz(v.datum)} · {v.titel}
      </h2>
      <div className="my-3 flex flex-wrap gap-2">
        {SOLL.map((rolle) => {
          const personen = besetzung.filter((e) => e.rolle === rolle).map((e) => MUSIKER.find((m) => m.id === e.musikerId)!.name);
          return (
            <div key={rolle} className={`rounded border px-3 py-1 ${personen.length ? "" : "border-rose-400 bg-rose-50"}`}>
              <div className="text-xs text-zinc-500">{rolle}</div>
              <div>{personen.join(", ") || "—"}</div>
            </div>
          );
        })}
        {besetzung
          .filter((e) => !SOLL.includes(e.rolle))
          .map((e) => (
            <div key={e.musikerId + e.rolle} className="rounded border px-3 py-1">
              <div className="text-xs text-zinc-500">{e.rolle}</div>
              <div>{MUSIKER.find((m) => m.id === e.musikerId)!.name}</div>
            </div>
          ))}
      </div>
      <ul className="mb-4 text-xs">
        {api.warnungenFuer(v.id).map((w) => (
          <li key={w.text} className={w.schwere === "fehler" ? "text-rose-700" : "text-amber-700"}>
            {w.schwere === "fehler" ? "⚠" : "!"} {w.text}
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-4 gap-3">
        {SPALTEN.map((spalte) => (
          <div key={spalte}>
            <h3 className={`mb-2 rounded px-2 py-1 font-medium ${VERFUEGBARKEIT_FARBE[spalte]}`}>{VERFUEGBARKEIT_LABEL[spalte]}</h3>
            <div className="space-y-2">
              {MUSIKER.filter((m) => (verfuegbarkeit(m.id, v.id) ?? "offen") === spalte)
                .sort((a, b) => api.einsaetze(a.id) - api.einsaetze(b.id))
                .map((m) => {
                  const imUmfeld = nachbarn.filter((n) => api.besetzung(n!.id).some((e) => e.musikerId === m.id));
                  return (
                    <div key={m.id} className={`rounded border p-2 ${spalte === "nein" ? "opacity-60" : ""}`}>
                      <div className="flex justify-between">
                        <span className="font-medium">{m.name}</span>
                        <span className="text-xs text-zinc-500" title="Einsätze in dieser Abfrage">
                          {api.einsaetze(m.id)}×
                        </span>
                      </div>
                      {kommentar(m.id, v.id) && <div className="text-xs italic">„{kommentar(m.id, v.id)}“</div>}
                      {imUmfeld.length > 0 && (
                        <div className="text-xs text-zinc-500">
                          auch {imUmfeld.map((n) => datumKurz(n!.datum)).join(", ")}
                        </div>
                      )}
                      <div className="mt-1 flex flex-wrap gap-1">
                        {m.rollen.map((rolle) => (
                          <button
                            key={rolle}
                            onClick={() => api.umschalten(m.id, v.id, rolle)}
                            className={`rounded px-2 py-0.5 text-xs ${api.istEingeteilt(m.id, v.id, rolle) ? "bg-sky-700 text-white" : "bg-zinc-100 hover:bg-zinc-200"}`}
                          >
                            {rolle}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RuecklaufTabelle() {
  return (
    <div className="p-6">
      <p className="mb-3 text-zinc-600">
        Frist {datumKurz(ABFRAGE.frist)}, heute {datumKurz(ABFRAGE.heute)}. Unten pro Veranstaltung, wie viele bisher
        können.
      </p>
      <table className="text-left">
        <thead>
          <tr className="border-b">
            <th className="py-1 pr-6">Musiker</th>
            <th className="pr-6">Stand</th>
            <th className="pr-6">offene Veranstaltungen</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {[...MUSIKER]
            .sort((a, b) => Number(hatGeantwortet(a.id) === "ja") - Number(hatGeantwortet(b.id) === "ja"))
            .map((m) => {
              const stand = hatGeantwortet(m.id);
              const offen = VERANSTALTUNGEN.filter((v) => !verfuegbarkeit(m.id, v.id));
              return (
                <tr key={m.id} className="border-b">
                  <td className="py-1 pr-6">{m.name}</td>
                  <td className={`pr-6 ${stand === "ja" ? "text-emerald-700" : stand === "teilweise" ? "text-amber-700" : "text-rose-700"}`}>
                    {stand === "ja" ? "vollständig" : stand === "teilweise" ? "unvollständig" : "keine Antwort"}
                  </td>
                  <td className="pr-6 text-zinc-500">{stand === "nein" ? "alle" : offen.map((v) => datumKurz(v.datum)).join(", ")}</td>
                  <td>{stand !== "ja" && <button className="text-xs text-sky-700 underline">erinnern</button>}</td>
                </tr>
              );
            })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4} className="pt-4">
              <div className="flex gap-2">
                {VERANSTALTUNGEN.map((v) => {
                  const ja = MUSIKER.filter((m) => verfuegbarkeit(m.id, v.id) === "ja").length;
                  return (
                    <div key={v.id} className="w-20 rounded border p-1 text-center">
                      <div className="text-xs">{datumKurz(v.datum)}</div>
                      <div className="font-semibold">{ja}</div>
                      <div className="text-[10px] text-zinc-500">mit ja</div>
                    </div>
                  );
                })}
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
