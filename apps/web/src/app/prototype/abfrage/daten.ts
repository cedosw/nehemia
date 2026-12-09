export type Antwort = "ja" | "wenn-noetig" | "nein";

export type Veranstaltung = {
  id: string;
  wochentag: string;
  datum: string;
  uhrzeit: string;
  titel: string;
  hinweis?: string;
};

export const abfrage = {
  person: "Maria",
  planer: "Jonas",
  bereich: "Musik",
  titel: "Gottesdienste April und Mai",
  frist: "Sonntag, 14. März",
};

export const veranstaltungen: Veranstaltung[] = [
  { id: "1", wochentag: "Sonntag", datum: "4. April", uhrzeit: "10:00", titel: "Gottesdienst" },
  { id: "2", wochentag: "Sonntag", datum: "11. April", uhrzeit: "10:00", titel: "Gottesdienst" },
  { id: "3", wochentag: "Sonntag", datum: "18. April", uhrzeit: "10:00", titel: "Gottesdienst" },
  { id: "4", wochentag: "Sonntag", datum: "25. April", uhrzeit: "10:00", titel: "Gottesdienst" },
  { id: "5", wochentag: "Sonntag", datum: "2. Mai", uhrzeit: "10:00", titel: "Gottesdienst" },
  { id: "6", wochentag: "Donnerstag", datum: "6. Mai", uhrzeit: "10:00", titel: "Gottesdienst", hinweis: "Christi Himmelfahrt" },
  { id: "7", wochentag: "Sonntag", datum: "9. Mai", uhrzeit: "10:00", titel: "Gottesdienst" },
  { id: "8", wochentag: "Sonntag", datum: "16. Mai", uhrzeit: "10:00", titel: "Gottesdienst", hinweis: "Pfingsten" },
  { id: "9", wochentag: "Freitag", datum: "21. Mai", uhrzeit: "19:30", titel: "Lobpreisabend" },
  { id: "10", wochentag: "Sonntag", datum: "23. Mai", uhrzeit: "10:00", titel: "Gottesdienst" },
  { id: "11", wochentag: "Sonntag", datum: "30. Mai", uhrzeit: "10:00", titel: "Gottesdienst" },
];

export const antwortTexte: Record<Antwort, { text: string; zeichen: string; farbe: string; aktiv: string }> = {
  ja: { text: "Ja", zeichen: "✓", farbe: "border-green-600 text-green-800", aktiv: "bg-green-600 text-white border-green-600" },
  "wenn-noetig": { text: "Wenn nötig", zeichen: "~", farbe: "border-amber-500 text-amber-800", aktiv: "bg-amber-500 text-white border-amber-500" },
  nein: { text: "Nein", zeichen: "✕", farbe: "border-red-600 text-red-800", aktiv: "bg-red-600 text-white border-red-600" },
};

export type Zustand = {
  antworten: Record<string, Antwort | undefined>;
  kommentare: Record<string, string>;
  allgemeinerKommentar: string;
  abgeschickt: boolean;
};

export const leererZustand: Zustand = { antworten: {}, kommentare: {}, allgemeinerKommentar: "", abgeschickt: false };

export function zeile(v: Veranstaltung) {
  return `${v.wochentag}, ${v.datum}`;
}
