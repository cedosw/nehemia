// PROTOTYP (Ticket #17), Wegwerfcode: Testdaten für die Einteilungsübersicht, keine API.

export type Rolle = "Leitung" | "Piano" | "Gesang" | "Schlagzeug" | "Gitarre" | "Bass";
export const ROLLEN: Rolle[] = ["Leitung", "Piano", "Gesang", "Schlagzeug", "Gitarre", "Bass"];

// Annahme des Prototyps: Soll-Besetzung pro Veranstaltung, daraus entsteht die Warnung „fehlende Rolle“.
export const SOLL: Rolle[] = ["Leitung", "Piano", "Gesang", "Schlagzeug"];

export type Verfuegbarkeit = "ja" | "wenn_noetig" | "nein";

export type Musiker = { id: string; name: string; rollen: Rolle[] };
export type Veranstaltung = { id: string; titel: string; datum: string; art: string };

export const MUSIKER: Musiker[] = [
  { id: "anna", name: "Anna Becker", rollen: ["Leitung", "Gesang"] },
  { id: "ben", name: "Ben Schäfer", rollen: ["Piano", "Leitung"] },
  { id: "clara", name: "Clara Wolf", rollen: ["Gesang"] },
  { id: "david", name: "David Klein", rollen: ["Schlagzeug"] },
  { id: "eva", name: "Eva Hoffmann", rollen: ["Gesang", "Piano"] },
  { id: "felix", name: "Felix Braun", rollen: ["Gitarre", "Gesang", "Leitung"] },
  { id: "greta", name: "Greta Neumann", rollen: ["Gesang"] },
  { id: "hannes", name: "Hannes Zimmer", rollen: ["Schlagzeug", "Bass"] },
  { id: "ida", name: "Ida Krüger", rollen: ["Piano"] },
  { id: "jonas", name: "Jonas Hartmann", rollen: ["Leitung", "Gitarre"] },
  { id: "katrin", name: "Katrin Lange", rollen: ["Gesang"] },
  { id: "lukas", name: "Lukas Schmitt", rollen: ["Bass", "Gitarre"] },
  { id: "mia", name: "Mia Werner", rollen: ["Gesang", "Leitung"] },
  { id: "noah", name: "Noah Peters", rollen: ["Schlagzeug"] },
  { id: "olga", name: "Olga Fischer", rollen: ["Piano", "Gesang"] },
  { id: "paul", name: "Paul Meyer", rollen: ["Gitarre"] },
];

export const VERANSTALTUNGEN: Veranstaltung[] = [
  { id: "v1", titel: "Ostersonntag", datum: "2027-03-28", art: "Gottesdienst" },
  { id: "v2", titel: "Gottesdienst", datum: "2027-04-04", art: "Gottesdienst" },
  { id: "v3", titel: "Gottesdienst", datum: "2027-04-11", art: "Gottesdienst" },
  { id: "v4", titel: "Gottesdienst", datum: "2027-04-18", art: "Gottesdienst" },
  { id: "v5", titel: "Gottesdienst", datum: "2027-04-25", art: "Gottesdienst" },
  { id: "v6", titel: "Gottesdienst", datum: "2027-05-02", art: "Gottesdienst" },
  { id: "v7", titel: "Himmelfahrt", datum: "2027-05-06", art: "Gottesdienst" },
  { id: "v8", titel: "Gottesdienst", datum: "2027-05-09", art: "Gottesdienst" },
  { id: "v9", titel: "Lobpreisabend", datum: "2027-05-14", art: "Konzert" },
  { id: "v10", titel: "Pfingstsonntag", datum: "2027-05-16", art: "Gottesdienst" },
];

export const ABFRAGE = {
  titel: "Musik April/Mai 2027",
  frist: "2027-03-07",
  heute: "2027-03-04",
};

// Musiker ohne Eintrag hier haben noch nicht geantwortet (alles offen).
const ANTWORTEN: Record<string, string> = {
  // je Veranstaltung ein Zeichen: j = ja, w = wenn nötig, n = nein, . = offen
  anna: "jjnjjwjjjj",
  ben: "jwjjnjjnjj",
  clara: "jjjjjjnnjj",
  david: "nwjjjjjnjj",
  eva: "jjjnnjjjwj",
  felix: "wjjjjjnjjn",
  hannes: "jnjwjjjjjj",
  ida: "jjjjjjjj..",
  jonas: "nnjjwjjjjj",
  katrin: "jjnjjjjjjw",
  mia: "jjjjjnjjjj",
  noah: "jjnnjjjjwj",
};

export const KOMMENTARE: Record<string, string> = {
  "anna:v3": "Bin auf Familienfeier",
  "ben:v6": "Urlaub",
  "eva:v9": "Nur wenn ich früher wegkomme",
  "ida:*": "Ab Mai weiß ich es noch nicht",
};

export const NACHRICHTEN_GESENDET: Record<string, string> = {
  greta: "2027-02-14",
  lukas: "2027-02-14",
  olga: "2027-02-14",
  paul: "2027-02-14",
};

export function verfuegbarkeit(musikerId: string, veranstaltungId: string): Verfuegbarkeit | undefined {
  const zeile = ANTWORTEN[musikerId];
  if (!zeile) return undefined;
  const index = VERANSTALTUNGEN.findIndex((v) => v.id === veranstaltungId);
  const zeichen = zeile[index];
  if (zeichen === "j") return "ja";
  if (zeichen === "w") return "wenn_noetig";
  if (zeichen === "n") return "nein";
  return undefined;
}

export function hatGeantwortet(musikerId: string): "ja" | "teilweise" | "nein" {
  const zeile = ANTWORTEN[musikerId];
  if (!zeile) return "nein";
  return zeile.includes(".") ? "teilweise" : "ja";
}

export function kommentar(musikerId: string, veranstaltungId: string) {
  return KOMMENTARE[`${musikerId}:${veranstaltungId}`];
}

export function datumKurz(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
}

export const VERFUEGBARKEIT_LABEL: Record<Verfuegbarkeit | "offen", string> = {
  ja: "ja",
  wenn_noetig: "wenn nötig",
  nein: "nein",
  offen: "offen",
};

export const VERFUEGBARKEIT_FARBE: Record<Verfuegbarkeit | "offen", string> = {
  ja: "bg-emerald-100 text-emerald-900",
  wenn_noetig: "bg-amber-100 text-amber-900",
  nein: "bg-rose-100 text-rose-900",
  offen: "bg-zinc-100 text-zinc-500",
};

// Letzte Veranstaltung vor Beginn der Abfrage, nur zur Anzeige.
export const VORHER = {
  veranstaltung: { id: "v0", titel: "Gottesdienst", datum: "2027-03-21", art: "Gottesdienst" } as Veranstaltung,
  einteilungen: [
    { musikerId: "anna", rolle: "Leitung" as Rolle },
    { musikerId: "ida", rolle: "Piano" as Rolle },
    { musikerId: "greta", rolle: "Gesang" as Rolle },
    { musikerId: "noah", rolle: "Schlagzeug" as Rolle },
  ],
};

// Variante D: Pflichtrollen des Bereichs Musik (am Bereich gepflegt), fehlt eine, warnt Nehemia.
export const PFLICHTROLLEN: Rolle[] = ["Leitung"];

export type Kanal = "push" | "email" | "manuell";
// Abgeleiteter Kanal: Push, wenn ein Gerät beim letzten App-Start die Erlaubnis gemeldet hat, sonst E-Mail, sonst manuell.
const KANAELE: Record<string, Kanal> = { clara: "email", greta: "email", katrin: "email", olga: "manuell", paul: "email" };
export function kanal(musikerId: string): Kanal {
  return KANAELE[musikerId] ?? "push";
}
export const KANAL_ANZEIGE: Record<Kanal, { zeichen: string; text: string }> = {
  push: { zeichen: "📱", text: "Push (App, Erlaubnis beim letzten Start)" },
  email: { zeichen: "✉", text: "E-Mail" },
  manuell: { zeichen: "✋", text: "manuell: weder App noch E-Mail, Link selbst weitergeben" },
};

export function allgemeinerKommentar(musikerId: string) {
  return KOMMENTARE[`${musikerId}:*`];
}
