const MELDUNG =
  "Nur Farb-Tokens aus globals.css verwenden (bg-primary, text-muted-foreground …), siehe apps/web/DESIGN.md";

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

const KLASSENFUNKTIONEN = new Set(["cn", "cva", "clsx", "twMerge"]);

function ohneVariantenUndImportant(klasse) {
  let tiefe = 0;
  let start = 0;
  for (let i = 0; i < klasse.length; i++) {
    if (klasse[i] === "[") tiefe++;
    else if (klasse[i] === "]") tiefe--;
    else if (klasse[i] === ":" && tiefe === 0) start = i + 1;
  }
  return klasse.slice(start).replace(/^!/, "").replace(/!$/, "");
}

function istFesteFarbklasse(klasse) {
  const utility = ohneVariantenUndImportant(klasse);
  return FESTER_FARBWERT_IN_KLAMMERN.test(utility) || STANDARDPALETTE_KLASSE.test(utility);
}

function enthaeltFesteFarbklasse(text) {
  return text.split(/\s+/).some((klasse) => klasse !== "" && istFesteFarbklasse(klasse));
}

function istInKlassenkontext(node) {
  for (let aktuell = node.parent; aktuell; aktuell = aktuell.parent) {
    if (aktuell.type === "JSXAttribute" && /(?:^className|ClassName)$/.test(aktuell.name.name)) return true;
    if (
      aktuell.type === "CallExpression" &&
      aktuell.callee.type === "Identifier" &&
      KLASSENFUNKTIONEN.has(aktuell.callee.name)
    ) {
      return true;
    }
    if (aktuell.type === "JSXAttribute" || aktuell.type === "FunctionDeclaration") return false;
  }
  return false;
}

function schluesselName(property) {
  if (property.type !== "Property") return undefined;
  if (property.key.type === "Identifier" && !property.computed) return property.key.name;
  if (property.key.type === "Literal") return String(property.key.value);
  return undefined;
}

export const nurFarbTokens = {
  meta: {
    type: "problem",
    schema: [],
    messages: { feste_farbe: MELDUNG },
  },
  create(context) {
    function pruefeText(node, text) {
      if (enthaeltFesteFarbklasse(text) && istInKlassenkontext(node)) {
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
  rules: { "nur-farb-tokens": nurFarbTokens },
};

export default designTokens;
