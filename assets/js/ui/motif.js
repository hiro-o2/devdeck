// Le motif d'une carte est une carte perforée : chaque colonne est un
// caractère, chaque ligne un bit. Les trous pleins épellent donc le texte.

import { svg } from "./dom.js";

const COLONNES = 16;
const BITS = 8;

const trou = (colonne, ligne) =>
  `M${colonne * 10 + 2.5} ${ligne * 12 + 1.5}h5v9h-5z`;

export function motif(texte, colonnes = COLONNES) {
  // Le texte est répété pour remplir toute la largeur
  const boucle = `${texte} `.repeat(Math.ceil(colonnes / (texte.length + 1)));
  let pleins = "";
  let vides = "";
  for (let c = 0; c < colonnes; c++) {
    const code = boucle.charCodeAt(c) & 0xff;
    for (let b = 0; b < BITS; b++) {
      if ((code >> (BITS - 1 - b)) & 1) pleins += trou(c, b);
      else vides += trou(c, b);
    }
  }
  return svg("svg",
    { viewBox: `0 0 ${colonnes * 10} ${BITS * 12}`, class: "motif", "aria-hidden": "true" },
    svg("path", { d: vides, class: "motif-vide" }),
    svg("path", { d: pleins, class: "motif-plein" }));
}
