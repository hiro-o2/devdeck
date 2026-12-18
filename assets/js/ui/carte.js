// Les différentes faces d'une carte : recto, dos et contenu détaillé.

import { blocCode } from "./code.js";
import { h } from "./dom.js";
import { icone } from "./icones.js";
import { estHolographique, RARETES, TYPES } from "./libelles.js";
import { motif } from "./motif.js";

/** Rareté en points (1 à 4) accompagnés de son nom. */
export function rarete(nom) {
  const niveau = Object.keys(RARETES).indexOf(nom) + 1;
  return h("span", { class: "rarete", "data-rarete": nom },
    h("span", { class: "points", "aria-hidden": "true" },
      Array.from({ length: niveau }, () => h("i"))),
    RARETES[nom]);
}

/** Calques du reflet, posés sous le texte pour ne pas gêner la lecture. */
const holographie = () => [
  h("span", { class: "holo", "aria-hidden": "true" }),
  h("span", { class: "eclat", "aria-hidden": "true" }),
];

/** Recto : ce que l'on voit une fois la carte retournée. */
export function recto(carte) {
  const holo = estHolographique(carte);
  return h("article", { class: "carte", "data-type": carte.type, "data-rarete": carte.rarete,
    "data-relief": true, "data-sans-glisser": holo },
    h("div", { class: "carte-interieur" },
      holo && holographie(),
      h("div", { class: "carte-motif" }, motif(carte.titre)),
      h("p", { class: "type" }, icone(carte.type), TYPES[carte.type]),
      h("h2", { class: "carte-titre" }, carte.titre),
      h("p", { class: "carte-accroche" }, carte.accroche),
      rarete(carte.rarete)));
}

/** Dos : la date du jour y est perforée. */
export const dos = (date, surClic) =>
  h("button", { class: "carte dos", type: "button", onclick: surClic },
    h("span", { class: "carte-interieur" },
      motif(date, 10),
      h("span", { class: "dos-nom" }, "DevDeck"),
      h("span", { class: "dos-aide" }, "Touchez pour retourner")));

/** Vignette de la collection. */
export function vignette(carte, ctx) {
  if (!ctx.possede(carte.id)) {
    return h("div", { class: "vignette verrouillee", "data-type": carte.type },
      h("div", { class: "vignette-motif" }, icone("cadenas")),
      h("p", { class: "vignette-type" }, TYPES[carte.type],
        h("span", { class: "invisible" }, ", carte verrouillée")),
      rarete(carte.rarete));
  }
  const holo = estHolographique(carte);
  return h("button", { class: "vignette", type: "button", "data-relief": "leger",
    "data-type": carte.type, "data-rarete": carte.rarete, onclick: () => ctx.ouvrirCarte(carte.id) },
    holo && holographie(),
    h("span", { class: "vignette-motif" }, motif(carte.titre)),
    h("span", { class: "vignette-titre" }, carte.titre),
    rarete(carte.rarete));
}

/** Pastille vers une carte liée : ouverte si possédée, verrouillée sinon. */
function pastille(id, ctx) {
  const carte = ctx.cartesParId.get(id);
  if (!carte) return null;
  if (!ctx.possede(id)) {
    return h("li", {}, h("button", { class: "pastille verrouillee", type: "button",
      "aria-label": `Carte liée verrouillée, ${TYPES[carte.type]}`,
      onclick: () => ctx.annoncer("Carte verrouillée : elle sortira lors d'un prochain tirage.") },
      icone("cadenas"), TYPES[carte.type]));
  }
  return h("li", {}, h("button", { class: "pastille", type: "button",
    "data-type": carte.type, onclick: () => ctx.ouvrirCarte(id) },
    icone(carte.type), carte.titre));
}

/** Texte en plusieurs paragraphes, séparés par une ligne vide dans les données. */
export const paragraphes = (texte) => texte.split("\n\n").map((p) => h("p", {}, p));

const section = (titre, ...contenu) =>
  h("section", { class: "bloc" }, h("h3", {}, titre), ...contenu);

/** Contenu complet d'une carte, à lire sous le recto. */
export const details = (carte, ctx) =>
  h("div", { class: "details", "data-type": carte.type },
    h("p", { class: "definition" }, carte.definition),
    section("En profondeur", ...paragraphes(carte.en_profondeur)),
    section("Dans le code", blocCode({ ...carte.exemple,
      // SQL n'a pas de fiche de langage
      titre: ctx.langagesParId.get(carte.exemple.langage)?.nom ?? carte.exemple.langage.toUpperCase() })),
    h("section", { class: "bloc panneau" }, h("h3", {}, "Le compromis"), h("p", {}, carte.compromis)),
    h("section", { class: "bloc panneau pieges" }, h("h3", {}, "Les pièges"),
      h("ul", {}, carte.pieges.map((p) => h("li", {}, p)))),
    section("En vrai", h("p", {}, carte.en_vrai)),
    section("Cartes liées",
      h("ul", { class: "pastilles" }, carte.liens.map((id) => pastille(id, ctx)))));
