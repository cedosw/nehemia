// @vitest-environment node
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

async function meldungen(filePath: string) {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [ergebnis] = await eslint.lintText(`export const A = () => <div className="bg-[#ff0000]" />;`, { filePath });
  return ergebnis.messages.filter((meldung) => meldung.ruleId === "design/nur-farb-tokens");
}

describe("Lint-Regel nur-farb-tokens", () => {
  it("meldet eine feste Farbe in den eigenen Bausteinen als Fehler", async () => {
    const treffer = await meldungen("src/components/Beispiel.tsx");

    expect(treffer).toHaveLength(1);
    expect(treffer[0].severity).toBe(2);
  });

  it("nimmt src/components/ui aus", async () => {
    expect(await meldungen("src/components/ui/beispiel.tsx")).toStrictEqual([]);
  });
});
