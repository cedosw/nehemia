// @vitest-environment node
/* eslint-disable design/nur-farb-tokens, design/schriftskala -- Testdaten enthalten absichtlich feste Farbklassen und Größen */
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const MESSAGE =
  "Nur Farb-Tokens aus @repo/design-tokens verwenden (bg-primary, text-muted-foreground …), siehe packages/design-tokens/DESIGN.md";

async function messages(code: string, filePath = "src/components/Beispiel.tsx") {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.ruleId === "design/nur-farb-tokens");
}

function component(className: string) {
  return `export const A = () => <div className="${className}" />;`;
}

describe("Lint-Regel nur-farb-tokens", () => {
  it.each([
    ["fester Farbwert", component("bg-[#ff0000]")],
    ["fester Farbwert mit Typ", component("text-[color:rgb(1,2,3)]")],
    ["hsl", component("border-[hsl(10,20%,30%)]")],
    ["Standardpalette", component("text-blue-600")],
    ["Standardpalette mit Präfixen", component("md:hover:bg-gray-100")],
    ["Standardpalette mit Deckkraft", component("bg-red-500/50")],
    ["Schatten mit Farbwert", component("shadow-[0_0_4px_#f00]")],
    ["Deckkraft in Klammern", component("bg-red-500/[0.5]")],
    ["weiß", component("bg-white")],
    ["cn-Aufruf", `export const k = cn("p-2", cond && "text-red-500");`],
    ["cva-Aufruf", `export const v = cva("p-2", { variants: { a: { b: "border-green-300" } } });`],
    ["Template-String", "export const A = () => <div className={`p-2 ${x} bg-slate-50`} />;"],
    ["Konstante mit Objekt-Literal", `const FARBE_JE_ANTWORT = { YES: "bg-green-500", NO: "bg-success" };`],
    ["Konstante ohne cn", `const FARBE = "text-blue-600";`],
    ["Klasse in Array", `const FARBEN = ["p-2", "border-red-500"];`],
    ["style-Farbe", `export const A = () => <div style={{ color: "red" }} />;`],
    ["style-Hintergrundfarbe", `export const A = () => <div style={{ backgroundColor: "#fff" }} />;`],
  ])("meldet %s mit Verweis auf DESIGN.md", async (_name, code) => {
    const matches = await messages(code);
    expect(matches).toHaveLength(1);
    expect(matches[0].message).toBe(MESSAGE);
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
    expect(await messages(component(className))).toStrictEqual([]);
  });

  it("meldet style ohne Farbeigenschaft nicht", async () => {
    const code = `export const A = () => <div style={{ width: 10, gridColumn: 2 }} />;`;
    expect(await messages(code)).toStrictEqual([]);
  });
});
