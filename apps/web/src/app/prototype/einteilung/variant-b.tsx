// PROTOTYP (Ticket #17), Wegwerfcode. Variante B: Besetzungsliste, pro Veranstaltung eine Zeile mit Plätzen je Rolle,
// rechts eine feste Spalte mit Rücklauf und Einsatzzahlen.
"use client";

import {
  ABFRAGE,
  MUSIKER,
  NACHRICHTEN_GESENDET,
  ROLLEN,
  SOLL,
  VERANSTALTUNGEN,
  VERFUEGBARKEIT_FARBE,
  VERFUEGBARKEIT_LABEL,
  datumKurz,
  hatGeantwortet,
  kommentar,
  verfuegbarkeit,
  type Rolle,
} from "./data";
import type { EinteilungenApi } from "./state";

const REIHENFOLGE = { ja: 0, wenn_noetig: 1, offen: 2, nein: 3 } as const;

export function VariantB({ api }: { api: EinteilungenApi }) {
  return (
    <main className="flex gap-6 p-6 pb-24 text-sm">
      <div className="flex-1">
        <h1 className="mb-4 text-xl font-semibold">Besetzung · {ABFRAGE.titel}</h1>
        <div className="divide-y rounded border">
          {VERANSTALTUNGEN.map((v) => {
            const warnungen = api.warnungenFuer(v.id);
            const genutzteRollen = new Set(api.besetzung(v.id).map((e) => e.rolle));
            const rollenZeilen = ROLLEN.filter((r) => SOLL.includes(r) || genutzteRollen.has(r));
            const weitereRollen = ROLLEN.filter((r) => !rollenZeilen.includes(r));
            return (
              <section key={v.id} className="grid grid-cols-[9rem_1fr] gap-4 p-3">
                <div>
                  <div className="font-semibold">{datumKurz(v.datum)}</div>
                  <div className="text-zinc-500">{v.titel}</div>
                </div>
                <div className="space-y-1">
                  {rollenZeilen.map((rolle) => (
                    <RollenPlatz key={rolle} api={api} veranstaltungId={v.id} rolle={rolle} />
                  ))}
                  {weitereRollen.length > 0 && (
                    <div className="text-xs text-zinc-500">
                      + Rolle:{" "}
                      {weitereRollen.map((r) => (
                        <RollenHinzufuegen key={r} api={api} veranstaltungId={v.id} rolle={r} />
                      ))}
                    </div>
                  )}
                  {warnungen.length > 0 && (
                    <ul className="mt-1 text-xs">
                      {warnungen.map((w) => (
                        <li key={w.text} className={w.schwere === "fehler" ? "text-rose-700" : "text-amber-700"}>
                          {w.schwere === "fehler" ? "⚠" : "!"} {w.text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <aside className="sticky top-6 w-72 self-start space-y-6">
        <Ruecklauf />
        <section>
          <h2 className="mb-2 font-semibold">Einsätze</h2>
          <ul className="space-y-0.5">
            {[...MUSIKER]
              .sort((a, b) => api.einsaetze(b.id) - api.einsaetze(a.id))
              .map((m) => {
                const zahl = api.einsaetze(m.id);
                return (
                  <li key={m.id} className="flex items-center gap-2">
                    <span className="w-32 truncate">{m.name}</span>
                    <span className="h-2 rounded bg-sky-600" style={{ width: `${zahl * 14}px` }} />
                    <span className="text-xs text-zinc-500">{zahl}</span>
                  </li>
                );
              })}
          </ul>
        </section>
      </aside>
    </main>
  );
}

function RollenPlatz({ api, veranstaltungId, rolle }: { api: EinteilungenApi; veranstaltungId: string; rolle: Rolle }) {
  const eingeteilt = api.besetzung(veranstaltungId).filter((e) => e.rolle === rolle);
  const kandidaten = MUSIKER.filter((m) => !eingeteilt.some((e) => e.musikerId === m.id))
    .map((m) => ({ m, antwort: verfuegbarkeit(m.id, veranstaltungId) ?? ("offen" as const) }))
    .sort(
      (a, b) =>
        Number(!a.m.rollen.includes(rolle)) - Number(!b.m.rollen.includes(rolle)) ||
        REIHENFOLGE[a.antwort] - REIHENFOLGE[b.antwort] ||
        api.einsaetze(a.m.id) - api.einsaetze(b.m.id),
    );
  const fehlt = SOLL.includes(rolle) && eingeteilt.length === 0;

  return (
    <div className="flex items-center gap-2">
      <span className={`w-24 ${fehlt ? "font-semibold text-rose-700" : "text-zinc-600"}`}>{rolle}</span>
      {eingeteilt.map((e) => {
        const m = MUSIKER.find((x) => x.id === e.musikerId)!;
        const antwort = verfuegbarkeit(m.id, veranstaltungId) ?? "offen";
        return (
          <button
            key={m.id}
            onClick={() => api.umschalten(m.id, veranstaltungId, rolle)}
            title={`${VERFUEGBARKEIT_LABEL[antwort]} · klicken zum Entfernen`}
            className={`rounded-full px-2 py-0.5 ${VERFUEGBARKEIT_FARBE[antwort]}`}
          >
            {m.name} ×
          </button>
        );
      })}
      <select
        value=""
        onChange={(e) => e.target.value && api.umschalten(e.target.value, veranstaltungId, rolle)}
        className="rounded border px-1 py-0.5 text-xs text-zinc-600"
      >
        <option value="">{eingeteilt.length ? "+ weitere" : "+ einteilen"}</option>
        {kandidaten.map(({ m, antwort }) => (
          <option key={m.id} value={m.id}>
            {m.rollen.includes(rolle) ? "" : "(ohne Rolle) "}
            {m.name} · {VERFUEGBARKEIT_LABEL[antwort]} · {api.einsaetze(m.id)}×
            {kommentar(m.id, veranstaltungId) ? ` · „${kommentar(m.id, veranstaltungId)}“` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}

function RollenHinzufuegen({ api, veranstaltungId, rolle }: { api: EinteilungenApi; veranstaltungId: string; rolle: Rolle }) {
  return (
    <select
      value=""
      onChange={(e) => e.target.value && api.umschalten(e.target.value, veranstaltungId, rolle)}
      className="mr-1 rounded border px-1 text-xs"
    >
      <option value="">{rolle}</option>
      {MUSIKER.filter((m) => m.rollen.includes(rolle)).map((m) => (
        <option key={m.id} value={m.id}>
          {m.name} · {VERFUEGBARKEIT_LABEL[verfuegbarkeit(m.id, veranstaltungId) ?? "offen"]}
        </option>
      ))}
    </select>
  );
}

function Ruecklauf() {
  const fehlend = MUSIKER.filter((m) => hatGeantwortet(m.id) !== "ja");
  const vollstaendig = MUSIKER.length - fehlend.length;
  return (
    <section>
      <h2 className="mb-1 font-semibold">Rücklauf</h2>
      <div className="mb-1 h-2 overflow-hidden rounded bg-zinc-200">
        <div className="h-full bg-emerald-600" style={{ width: `${(vollstaendig / MUSIKER.length) * 100}%` }} />
      </div>
      <div className="mb-2 text-xs text-zinc-500">
        {vollstaendig} von {MUSIKER.length} vollständig · Frist {datumKurz(ABFRAGE.frist)}
      </div>
      <ul className="space-y-1">
        {fehlend.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-2">
            <span>
              {m.name}
              <span className="ml-1 text-xs text-zinc-500">
                {hatGeantwortet(m.id) === "teilweise" ? "unvollständig" : "keine Antwort"}
              </span>
            </span>
            <button className="text-xs text-sky-700 underline" title={`Zuletzt erinnert ${NACHRICHTEN_GESENDET[m.id] ?? "nie"}`}>
              erinnern
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
