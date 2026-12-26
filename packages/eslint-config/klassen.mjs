export function ohneVariantenUndImportant(klasse) {
  let tiefe = 0;
  let start = 0;
  for (let i = 0; i < klasse.length; i++) {
    if (klasse[i] === "[" || klasse[i] === "(") tiefe++;
    else if (klasse[i] === "]" || klasse[i] === ")") tiefe--;
    else if (klasse[i] === ":" && tiefe === 0) start = i + 1;
  }
  return klasse.slice(start).replace(/^!/, "").replace(/!$/, "");
}

export function schluesselName(property) {
  if (property.type !== "Property") return undefined;
  if (property.key.type === "Identifier" && !property.computed) return property.key.name;
  if (property.key.type === "Literal") return String(property.key.value);
  return undefined;
}
