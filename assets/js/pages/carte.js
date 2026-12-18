// Onglet « Carte » : le tirage du jour et son contenu.

import { avantMinuit, enToutesLettres } from "../dates.js";
import { reveler, serieEnCours, tirageDuJour } from "../draw.js";
import { details, dos, recto } from "../ui/carte.js";
import { animationsReduites, focaliser, h, pluriel } from "../ui/dom.js";
import { icone } from "../ui/icones.js";
import { gerbe } from "../ui/particules.js";
import { taper } from "../ui/texte.js";

const MI_ROTATION = 300; // ms : la face devient visible (voir animations.css)

export const texteCompteARebours = () => `Prochain tirage dans ${avantMinuit()}`;

const pastilleSerie = (serie) =>
  h("p", { class: "serie-mini" }, icone("serie"),
    h("span", { "aria-hidden": "true" }, serie),
    h("span", { class: "invisible" }, `Série en cours : ${pluriel(serie, "jour")}`));

export function afficher(racine, ctx) {
  const date = ctx.date();
  const tirage = tirageDuJour(ctx.etat, ctx.cartes, date);
  const carte = ctx.cartesParId.get(tirage.id);
  if (!tirage.revelee) ctx.sauver();

  const face = h("div", { class: "face" }, recto(carte));
  const verso = h("div", { class: "face verso" }, dos(date, retourner));
  const scene = h("div", { class: "scene", "data-rarete": carte.rarete },
    h("div", { class: "pivot" }, verso, face));
  const action = h("button", { class: "bouton principal", type: "button" });
  const entete = h("header", { class: "entete" },
    h("h1", {}, enToutesLettres(date)), h("div", {}));
  const ecran = h("div", { class: "ecran-tirage" }, entete, scene, action);
  const vue = h("div", { class: "vue-tirage" }, ecran);

  const majSerie = () =>
    entete.lastChild.replaceChildren(pastilleSerie(serieEnCours(ctx.etat.jours, date)));

  function montrerContenu(classe = "") {
    const contenu = h("div", { class: `contenu-du-jour ${classe}` }, details(carte, ctx),
      h("p", { class: "compte-a-rebours", "data-compte-a-rebours": true }, texteCompteARebours()));
    vue.append(contenu);
    vue.classList.add("revelee");
    action.textContent = "Lire la carte";
    action.onclick = () => contenu.scrollIntoView(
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
    montrerContenu("cascade");
    taper(face.querySelector(".carte-accroche"), MI_ROTATION + 250);
    if (carte.rarete === "legendaire") setTimeout(() => gerbe(scene), MI_ROTATION);
    focaliser(face.querySelector("h2"));
  }

  majSerie();
  verso.inert = tirage.revelee;
  face.inert = !tirage.revelee;
  if (tirage.revelee) {
    scene.classList.add("retournee");
    montrerContenu();
  } else {
    action.textContent = "Retourner la carte";
    action.onclick = retourner;
  }
  racine.replaceChildren(vue);
}
