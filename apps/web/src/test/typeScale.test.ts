// @vitest-environment node
/* eslint-disable design/schriftskala -- Testdaten enthalten absichtlich Größen außerhalb der Skala */
import { ESLint } from "eslint";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ASSIGNMENT_OVERVIEW = "src/app/(planer)/abfragen/[id]/Beispiel.tsx";
const BUTTON = "../../packages/ui/src/components/ui/button.tsx";

async function messages(code: string, filePath = "src/components/Beispiel.tsx") {
  const cwd = resolve(filePath.startsWith("../../packages/ui/") ? "../../packages/ui" : ".");
  const eslint = new ESLint({ cwd });
  const [result] = await eslint.lintText(code, { filePath: filePath.replace("../../packages/ui/", "") });
  return result.messages.filter((message) => message.ruleId === "design/schriftskala");
}

function component(className: string) {
  return `export const A = () => <div className="${className}" />;`;
}

describe("Lint-Regel schriftskala", () => {
  it.each([
    "text-[15px]",
    "text-[clamp(1.5rem,7.2vw,2.25rem)]",
    "text-[0.8rem]",
    "text-[length:12px]",
    "md:text-[15px]/6",
    "text-[larger]",
    "[font-size:15px]",
    "text-(length:--x)",
    "md:text-(length:--x)",
  ])("meldet die eigene Größe %s als Fehler", async (className) => {
    const matches = await messages(component(className));

    expect(matches).toHaveLength(1);
    expect(matches[0].severity).toBe(2);
  });

  it.each(["text-lg", "text-2xl", "text-5xl", "md:hover:text-lg", "text-lg/7", "!text-2xl"])(
    "meldet die Stufe %s außerhalb der Skala",
    async (className) => {
      expect(await messages(component(className))).toHaveLength(1);
    },
  );

  it("meldet eine Schriftgröße in style", async () => {
    expect(await messages(`export const A = () => <div style={{ fontSize: 15 }} />;`)).toHaveLength(1);
  });

  it("meldet eine Schriftgröße als SVG-Attribut", async () => {
    expect(await messages(`export const A = () => <text fontSize="12" />;`)).toHaveLength(1);
  });

  it.each([
    "text-sm",
    "text-base",
    "text-xl",
    "text-3xl lg:text-4xl",
    "text-logo lg:text-logo-lg",
    "text-sm/6",
    "text-primary text-center",
    "text-[var(--card)]",
  ])("meldet die erlaubte Stufe nicht: %s", async (className) => {
    expect(await messages(component(className))).toStrictEqual([]);
  });

  describe("Ausnahme für text-xs", () => {
    it("meldet text-xs außerhalb der Ausnahmen", async () => {
      expect(await messages(component("text-xs"))).toHaveLength(1);
    });

    it("erlaubt text-xs in der Einteilungsübersicht", async () => {
      expect(await messages(component("text-xs"), ASSIGNMENT_OVERVIEW)).toStrictEqual([]);
    });

    it("erlaubt text-xs in den kleinen Größen von Button", async () => {
      expect(await messages(`export const groessen = { size: { xs: "h-6 text-xs" } };`, BUTTON)).toStrictEqual([]);
    });

    it("meldet text-xs in den übrigen Größen von Button", async () => {
      expect(await messages(`export const groessen = { size: { default: "h-11 text-xs" } };`, BUTTON)).toHaveLength(1);
    });
  });

  it("gilt auch in packages/ui/src/components/ui", async () => {
    expect(await messages(component("text-lg"), "../../packages/ui/src/components/ui/beispiel.tsx")).toHaveLength(1);
  });
});
