// Onglet « Aujourd'hui » : le tirage du jour et sa fiche.

import { avantMinuit, enToutesLettres } from "../dates.js";
import { reveler, serieEnCours, tirageDuJour } from "../draw.js";
import { details, dos, recto } from "./carte.js";
import { animationsReduites, focaliser, h, pluriel } from "./dom.js";
import { icone } from "./icones.js";

export const texteCompteARebours = () => `Prochaine carte dans ${avantMinuit()}`;

const pastilleSerie = (serie) =>
  h("p", { class: "serie-mini" }, icone("serie"),
    h("span", { "aria-hidden": "true" }, serie),
    h("span", { class: "invisible" }, `Série en cours : ${pluriel(serie, "jour")}`));

export function afficher(racine, ctx) {
  const date = ctx.date();
  const tirage = tirageDuJour(ctx.etat, ctx.cartes, date);
  const carte = ctx.parId.get(tirage.id);
  if (!tirage.revelee) ctx.sauver();

  const face = recto(carte);
  const verso = dos(date, retourner);
  const scene = h("div", { class: "scene" }, h("div", { class: "pivot" }, verso, face));
  const action = h("button", { class: "bouton principal", type: "button" });
  const entete = h("header", { class: "entete" },
    h("h1", {}, enToutesLettres(date)), h("div", {}));
  const ecran = h("div", { class: "ecran-tirage" }, entete, scene, action);
  const vue = h("div", { class: "vue-tirage" }, ecran);

  const majSerie = () =>
    entete.lastChild.replaceChildren(pastilleSerie(serieEnCours(ctx.etat.jours, date)));

  function montrerFiche() {
    const fiche = h("div", { class: "fiche-du-jour" }, details(carte, ctx),
      h("p", { class: "compte-a-rebours", "data-compte-a-rebours": true }, texteCompteARebours()));
    vue.append(fiche);
    vue.classList.add("revelee");
    action.textContent = "Lire la fiche";
    action.onclick = () => fiche.scrollIntoView(
      { behavior: animationsReduites() ? "auto" : "smooth", block: "start" });
  }

  function retourner() {
    if (tirage.revelee) return;
    reveler(ctx.etat);
    ctx.sauver();
    verso.inert = true;
    face.inert = false;
    scene.classList.add("retournee", "vient-de-sortir");
    majSerie();
    montrerFiche();
    focaliser(face.querySelector("h2"));
  }

  majSerie();
  verso.inert = tirage.revelee;
  face.inert = !tirage.revelee;
  if (tirage.revelee) {
    scene.classList.add("retournee");
    montrerFiche();
  } else {
    action.textContent = "Retourner la carte";
    action.onclick = retourner;
  }
  racine.replaceChildren(vue);
}
