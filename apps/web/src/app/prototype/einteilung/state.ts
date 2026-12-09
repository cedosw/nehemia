// PROTOTYP (Ticket #17), Wegwerfcode: Diensteinteilungen im Speicher und daraus abgeleitete Warnungen.
"use client";

import { useState } from "react";
import { MUSIKER, SOLL, VERANSTALTUNGEN, verfuegbarkeit, type Rolle } from "./data";

export type Einteilung = { musikerId: string; veranstaltungId: string; rolle: Rolle };

export type Warnung = {
  veranstaltungId: string;
  musikerId?: string;
  schwere: "fehler" | "hinweis";
  text: string;
};

const START: Einteilung[] = [
  { musikerId: "anna", veranstaltungId: "v1", rolle: "Leitung" },
  { musikerId: "ben", veranstaltungId: "v1", rolle: "Piano" },
  { musikerId: "clara", veranstaltungId: "v1", rolle: "Gesang" },
  { musikerId: "david", veranstaltungId: "v1", rolle: "Schlagzeug" },
  { musikerId: "felix", veranstaltungId: "v2", rolle: "Leitung" },
  { musikerId: "eva", veranstaltungId: "v2", rolle: "Piano" },
  { musikerId: "katrin", veranstaltungId: "v2", rolle: "Gesang" },
  { musikerId: "anna", veranstaltungId: "v3", rolle: "Leitung" },
  { musikerId: "anna", veranstaltungId: "v3", rolle: "Gesang" },
  { musikerId: "ida", veranstaltungId: "v3", rolle: "Piano" },
  { musikerId: "hannes", veranstaltungId: "v3", rolle: "Schlagzeug" },
  { musikerId: "clara", veranstaltungId: "v4", rolle: "Leitung" },
  { musikerId: "olga", veranstaltungId: "v4", rolle: "Piano" },
];

export function useEinteilungen() {
  const [einteilungen, setEinteilungen] = useState<Einteilung[]>(START);

  function istEingeteilt(musikerId: string, veranstaltungId: string, rolle: Rolle) {
    return einteilungen.some(
      (e) => e.musikerId === musikerId && e.veranstaltungId === veranstaltungId && e.rolle === rolle,
    );
  }

  function umschalten(musikerId: string, veranstaltungId: string, rolle: Rolle) {
    setEinteilungen((alle) =>
      istEingeteilt(musikerId, veranstaltungId, rolle)
        ? alle.filter(
            (e) => !(e.musikerId === musikerId && e.veranstaltungId === veranstaltungId && e.rolle === rolle),
          )
        : [...alle, { musikerId, veranstaltungId, rolle }],
    );
  }

  function rollenVon(musikerId: string, veranstaltungId: string) {
    return einteilungen.filter((e) => e.musikerId === musikerId && e.veranstaltungId === veranstaltungId).map((e) => e.rolle);
  }

  function besetzung(veranstaltungId: string) {
    return einteilungen.filter((e) => e.veranstaltungId === veranstaltungId);
  }

  function einsaetze(musikerId: string) {
    return new Set(einteilungen.filter((e) => e.musikerId === musikerId).map((e) => e.veranstaltungId)).size;
  }

  function warnungen(): Warnung[] {
    const liste: Warnung[] = [];
    for (const v of VERANSTALTUNGEN) {
      const rollen = besetzung(v.id).map((e) => e.rolle);
      for (const soll of SOLL) {
        if (!rollen.includes(soll)) liste.push({ veranstaltungId: v.id, schwere: "fehler", text: `${soll} fehlt` });
      }
    }
    for (const e of einteilungen) {
      const m = MUSIKER.find((x) => x.id === e.musikerId)!;
      const antwort = verfuegbarkeit(e.musikerId, e.veranstaltungId);
      if (antwort === "nein")
        liste.push({ veranstaltungId: e.veranstaltungId, musikerId: m.id, schwere: "fehler", text: `${m.name} hat „nein“ gesagt` });
      else if (antwort === undefined)
        liste.push({ veranstaltungId: e.veranstaltungId, musikerId: m.id, schwere: "hinweis", text: `${m.name} hat noch nicht geantwortet` });
      else if (antwort === "wenn_noetig")
        liste.push({ veranstaltungId: e.veranstaltungId, musikerId: m.id, schwere: "hinweis", text: `${m.name} nur „wenn nötig“` });
      if (!m.rollen.includes(e.rolle))
        liste.push({ veranstaltungId: e.veranstaltungId, musikerId: m.id, schwere: "fehler", text: `${m.name} hat die Rolle ${e.rolle} nicht` });
    }
    const unique = new Map(liste.map((w) => [`${w.veranstaltungId}|${w.text}`, w]));
    return [...unique.values()];
  }

  function warnungenFuer(veranstaltungId: string) {
    return warnungen().filter((w) => w.veranstaltungId === veranstaltungId);
  }

  return { einteilungen, umschalten, istEingeteilt, rollenVon, besetzung, einsaetze, warnungen, warnungenFuer };
}

export type EinteilungenApi = ReturnType<typeof useEinteilungen>;
