import { ohneVariantenUndImportant, schluesselName } from "./klassen.mjs";

const MELDUNG =
  "Nur die Schriftskala verwenden (text-sm, text-base, text-xl, text-3xl, lg:text-4xl, text-logo), text-xs nur in der Einteilungsübersicht und in den kleinen Größen von Button und Chip, siehe packages/design-tokens/DESIGN.md";

const STUFE_AUSSERHALB_DER_SKALA = /^text-(?:xs|lg|2xl|[5-9]xl)$/;
const EIGENE_GROESSE =
  /^(?:text-\[(?:length:|absolute-size:|relative-size:|\.?\d|(?:clamp|calc|min|max|round)\(|(?:(?:x{1,3}-)?(?:small|large)|medium|larger|smaller)\])|text-\(length:|\[font(?:-size)?:)/;

const EINTEILUNGSUEBERSICHT = "/app/(planer)/abfragen/[id]/";
const BAUSTEINE_MIT_KLEINEN_GROESSEN = ["/components/ui/button.tsx", "/components/Chip.tsx"];
const KLEINE_GROESSEN = ["xs", "sm", "icon-xs"];

function ohneZeilenhoehe(utility) {
  return utility.replace(/\/(?:[\w.]+|\[[^\]]*\]|\([^)]*\))$/, "");
}

function stehtInKleinerGroesse(node) {
  for (let vorfahre = node; vorfahre; vorfahre = vorfahre.parent) {
    if (KLEINE_GROESSEN.includes(schluesselName(vorfahre))) return true;
  }
  return false;
}

export const schriftskala = {
  meta: {
    type: "problem",
    schema: [],
    messages: { ausserhalb: MELDUNG },
  },
  create(context) {
    const datei = context.filename.replaceAll("\\", "/");

    function istTextXsErlaubt(node) {
      if (datei.includes(EINTEILUNGSUEBERSICHT)) return true;
      return BAUSTEINE_MIT_KLEINEN_GROESSEN.some((baustein) => datei.endsWith(baustein)) && stehtInKleinerGroesse(node);
    }

    function istVerstoss(node, klasse) {
      const utility = ohneZeilenhoehe(ohneVariantenUndImportant(klasse));
      if (utility === "text-xs") return !istTextXsErlaubt(node);
      return STUFE_AUSSERHALB_DER_SKALA.test(utility) || EIGENE_GROESSE.test(utility);
    }

    function pruefeText(node, text) {
      if (text.split(/\s+/).some((klasse) => istVerstoss(node, klasse))) {
        context.report({ node, messageId: "ausserhalb" });
      }
    }

    return {
      Literal(node) {
        if (typeof node.value === "string") pruefeText(node, node.value);
      },
      TemplateElement(node) {
        pruefeText(node, node.value.cooked ?? node.value.raw);
      },
      JSXAttribute(node) {
        if (node.name.name === "fontSize") context.report({ node, messageId: "ausserhalb" });
        if (node.name.name !== "style") return;
        const ausdruck = node.value?.type === "JSXExpressionContainer" ? node.value.expression : undefined;
        if (ausdruck?.type !== "ObjectExpression") return;
        for (const property of ausdruck.properties) {
          if (schluesselName(property) === "fontSize") context.report({ node: property, messageId: "ausserhalb" });
        }
      },
    };
  },
};
