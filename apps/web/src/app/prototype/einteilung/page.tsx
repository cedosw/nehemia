// PROTOTYP (Ticket #17), Wegwerfcode: drei Varianten der Einteilungsübersicht für den Planer, umschaltbar per
// ?variant=D|A|B|C auf /prototype/einteilung. Die Einteilungen bleiben beim Umschalten erhalten (nur im Speicher).
"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PrototypeSwitcher } from "@/components/prototype-switcher";
import { useEinteilungen } from "./state";
import { VariantA } from "./variant-a";
import { VariantB } from "./variant-b";
import { VariantC } from "./variant-c";
import { VariantD } from "./variant-d";

const VARIANTEN = [
  { key: "D", name: "Raster mit Fokus-Leiste (A + C), gewählt" },
  { key: "A", name: "Raster Musiker × Veranstaltungen" },
  { key: "B", name: "Besetzungsliste pro Veranstaltung" },
  { key: "C", name: "Eine Veranstaltung im Fokus" },
];

function Prototyp() {
  const variant = useSearchParams().get("variant") ?? "D";
  const api = useEinteilungen();
  return (
    <>
      {variant === "A" && <VariantA api={api} />}
      {variant === "B" && <VariantB api={api} />}
      {variant === "C" && <VariantC api={api} />}
      {variant === "D" && <VariantD api={api} />}
      <PrototypeSwitcher variants={VARIANTEN} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Prototyp />
    </Suspense>
  );
}
