// PROTOTYP (#16), nicht für main. Drei Varianten der Abfrageseite für Musiker, umschaltbar per ?variant=A|B|C|D.
import { Prototyp } from "./prototyp";

export default async function Page({ searchParams }: PageProps<"/prototype/abfrage">) {
  const { variant } = await searchParams;
  return <Prototyp variant={typeof variant === "string" ? variant : "D"} />;
}
