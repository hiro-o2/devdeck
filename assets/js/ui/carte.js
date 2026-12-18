// Les différentes faces d'une carte : recto, dos et contenu détaillé.

import { blocCode } from "./code.js";
import { h } from "./dom.js";
import { icone } from "./icones.js";
import { RARETES, TYPES } from "./libelles.js";
import { motif } from "./motif.js";

/** Rareté en losanges (1 à 4) accompagnés de son nom. */
export function rarete(nom) {
  const niveau = Object.keys(RARETES).indexOf(nom) + 1;
  return h("span", { class: "rarete", "data-rarete": nom },
    h("span", { class: "losanges", "aria-hidden": "true" },
      Array.from({ length: niveau }, () => h("i"))),
    RARETES[nom]);
}

const typeDeCarte = (carte) =>
  h("span", { class: "type" }, icone(carte.type), TYPES[carte.type]);

/** Recto : ce que l'on voit une fois la carte retournée. */
export function recto(carte, niveauTitre = "h2") {
  return h("article", { class: "carte", "data-type": carte.type, "data-rarete": carte.rarete },
    h("div", { class: "carte-interieur" },
      h("div", { class: "carte-haut" }, typeDeCarte(carte), h("span", {}, carte.annee)),
      motif(carte.titre),
      h(niveauTitre, { class: "carte-titre" }, carte.titre),
      h("p", { class: "carte-accroche" }, carte.accroche),
      h("div", { class: "carte-bas" }, rarete(carte.rarete)),
      h("div", { class: "lustre", "aria-hidden": "true" })));
}

/** Dos : identique pour toutes les cartes, la date du jour y est perforée. */
export function dos(date, surClic) {
  return h("button", { class: "carte dos", type: "button", onclick: surClic },
    h("span", { class: "carte-interieur" },
      motif(date, 11),
      h("span", { class: "dos-nom" }, "DevDeck"),
      h("span", { class: "dos-aide" }, "Touchez pour retourner")));
}

/** Pastille vers une carte liée : ouverte si possédée, verrouillée sinon. */
function pastille(id, ctx) {
  const carte = ctx.parId.get(id);
  if (!carte) return null;
  if (!ctx.possede(id)) {
    return h("li", {}, h("button", { class: "pastille verrouillee", type: "button",
      "aria-label": "Carte liée verrouillée",
      onclick: () => ctx.annoncer("Carte verrouillée : elle sortira lors d'un prochain tirage.") },
      icone("cadenas"), "???"));
  }
  return h("li", {}, h("button", { class: "pastille", type: "button",
    "data-type": carte.type, onclick: () => ctx.ouvrirFiche(id) },
    icone(carte.type), carte.titre));
}

const section = (titre, ...contenu) =>
  h("section", { class: "bloc" }, h("h3", {}, titre), ...contenu);

/** Contenu complet d'une carte, à lire sous le recto. */
export function details(carte, ctx) {
  return h("div", { class: "details", "data-type": carte.type },
    h("p", { class: "definition" }, carte.definition),
    section("À quoi ça sert", h("p", {}, carte.utilite)),
    carte.exemple && section("En pratique", blocCode(carte.exemple)),
    section("La petite histoire", h("p", {}, carte.anecdote)),
    section("Cartes liées",
      h("ul", { class: "pastilles" }, carte.liens.map((id) => pastille(id, ctx)))));
}
