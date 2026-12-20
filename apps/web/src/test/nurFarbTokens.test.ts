// @vitest-environment node
/* eslint-disable design/nur-farb-tokens -- Testdaten enthalten absichtlich feste Farbklassen */
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const MELDUNG =
  "Nur Farb-Tokens aus @repo/design-tokens verwenden (bg-primary, text-muted-foreground …), siehe packages/design-tokens/DESIGN.md";

async function meldungen(code: string, filePath = "src/components/Beispiel.tsx") {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [ergebnis] = await eslint.lintText(code, { filePath });
  return ergebnis.messages.filter((m) => m.ruleId === "design/nur-farb-tokens");
}

function komponente(className: string) {
  return `export const A = () => <div className="${className}" />;`;
}

describe("Lint-Regel nur-farb-tokens", () => {
  it.each([
    ["fester Farbwert", komponente("bg-[#ff0000]")],
    ["fester Farbwert mit Typ", komponente("text-[color:rgb(1,2,3)]")],
    ["hsl", komponente("border-[hsl(10,20%,30%)]")],
    ["Standardpalette", komponente("text-blue-600")],
    ["Standardpalette mit Präfixen", komponente("md:hover:bg-gray-100")],
    ["Standardpalette mit Deckkraft", komponente("bg-red-500/50")],
    ["Schatten mit Farbwert", komponente("shadow-[0_0_4px_#f00]")],
    ["Deckkraft in Klammern", komponente("bg-red-500/[0.5]")],
    ["weiß", komponente("bg-white")],
    ["cn-Aufruf", `export const k = cn("p-2", cond && "text-red-500");`],
    ["cva-Aufruf", `export const v = cva("p-2", { variants: { a: { b: "border-green-300" } } });`],
    ["Template-String", "export const A = () => <div className={`p-2 ${x} bg-slate-50`} />;"],
    ["Konstante mit Objekt-Literal", `const FARBE_JE_ANTWORT = { YES: "bg-green-500", NO: "bg-success" };`],
    ["Konstante ohne cn", `const FARBE = "text-blue-600";`],
    ["Klasse in Array", `const FARBEN = ["p-2", "border-red-500"];`],
    ["style-Farbe", `export const A = () => <div style={{ color: "red" }} />;`],
    ["style-Hintergrundfarbe", `export const A = () => <div style={{ backgroundColor: "#fff" }} />;`],
  ])("meldet %s mit Verweis auf DESIGN.md", async (_name, code) => {
    const treffer = await meldungen(code);
    expect(treffer).toHaveLength(1);
    expect(treffer[0].message).toBe(MELDUNG);
  });

  it.each([
    "bg-primary",
    "text-muted-foreground",
    "bg-verfuegbar-ja text-verfuegbar-ja-foreground",
    "text-verfuegbar-nein-foreground",
    "hover:bg-accent md:border-border",
    "border-2 border-dashed text-sm",
    "bg-[var(--card)]",
    "text-[length:12px]",
    "bg-red-card",
    "stroke-width to-do",
  ])("meldet Token-Klassen nicht: %s", async (className) => {
    expect(await meldungen(komponente(className))).toStrictEqual([]);
  });

  it("meldet style ohne Farbeigenschaft nicht", async () => {
    const code = `export const A = () => <div style={{ width: 10, gridColumn: 2 }} />;`;
    expect(await meldungen(code)).toStrictEqual([]);
  });

  it("nimmt src/components/ui aus", async () => {
    expect(await meldungen(komponente("bg-[#ff0000] text-blue-600"), "src/components/ui/beispiel.tsx")).toStrictEqual([]);
  });
});
