// Onglet « Langage » : le langage du jour.

import { langageDuJour } from "../draw.js";
import { h } from "../ui/dom.js";
import { detailsLangage, enteteLangage } from "../ui/langage.js";
import { taper } from "../ui/texte.js";
import { texteCompteARebours } from "./carte.js";

let dejaPresente = null; // l'entrée n'est animée qu'une fois par langage

export function afficher(racine, ctx) {
  const { id } = langageDuJour(ctx.etat, ctx.langages, ctx.date());
  ctx.sauver();
  const langage = ctx.langagesParId.get(id);
  const nouveau = dejaPresente !== id;
  dejaPresente = id;

  const entete = enteteLangage(langage);
  racine.replaceChildren(
    h("header", { class: "entete" }, h("h1", {}, "Langage du jour")),
    h("div", { class: `vue-langage ${nouveau ? "cascade" : ""}` }, entete, detailsLangage(langage, ctx)),
    h("p", { class: "compte-a-rebours", "data-compte-a-rebours": true }, texteCompteARebours()));
  if (nouveau) taper(entete.querySelector(".langage-accroche"), 350);
}
