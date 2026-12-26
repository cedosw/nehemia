import { schriftskala } from "./schriftskala.mjs";
import { ohneVariantenUndImportant, schluesselName } from "./klassen.mjs";

const MELDUNG =
  "Nur Farb-Tokens aus @repo/design-tokens verwenden (bg-primary, text-muted-foreground …), siehe packages/design-tokens/DESIGN.md";

const STANDARDPALETTE =
  "white|black|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const FARBUTILITIES =
  "bg|text|border|border-[xylrtbse]|ring|ring-offset|outline|fill|stroke|from|via|to|divide|decoration|accent|caret|shadow|inset-shadow|placeholder";

const FESTER_FARBWERT_IN_KLAMMERN = new RegExp(
  `^(?:${FARBUTILITIES})-\\[(?:color:)?(?:[^\\]]*#|rgba?\\(|hsla?\\(|hwb\\(|lab\\(|lch\\(|oklab\\(|oklch\\(|color\\()`,
);
const STANDARDPALETTE_KLASSE = new RegExp(
  `^(?:${FARBUTILITIES})-(?:${STANDARDPALETTE})(?:-\\d{2,3})?(?:/(?:\\d+|\\[[^\\]]*\\]))?$`,
);
const FARBEIGENSCHAFT_IN_STYLE =
  /^(?:color|background|fill|stroke|.*Color)$/;

function istFesteFarbklasse(klasse) {
  const utility = ohneVariantenUndImportant(klasse);
  return FESTER_FARBWERT_IN_KLAMMERN.test(utility) || STANDARDPALETTE_KLASSE.test(utility);
}

function enthaeltFesteFarbklasse(text) {
  return text.split(/\s+/).some((klasse) => klasse !== "" && istFesteFarbklasse(klasse));
}

export const nurFarbTokens = {
  meta: {
    type: "problem",
    schema: [],
    messages: { feste_farbe: MELDUNG },
  },
  create(context) {
    function pruefeText(node, text) {
      if (enthaeltFesteFarbklasse(text)) {
        context.report({ node, messageId: "feste_farbe" });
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
        if (node.name.name !== "style") return;
        const ausdruck = node.value?.type === "JSXExpressionContainer" ? node.value.expression : undefined;
        if (ausdruck?.type !== "ObjectExpression") return;
        for (const property of ausdruck.properties) {
          const name = schluesselName(property);
          if (name !== undefined && FARBEIGENSCHAFT_IN_STYLE.test(name)) {
            context.report({ node: property, messageId: "feste_farbe" });
          }
        }
      },
    };
  },
};

const designTokens = {
  rules: { "nur-farb-tokens": nurFarbTokens, schriftskala },
};

export default designTokens;
