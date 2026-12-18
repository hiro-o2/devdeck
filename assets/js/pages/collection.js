// Onglet « Collection » : cartes et langages, avec filtres et recherche.

import { rarete, vignette } from "../ui/carte.js";
import { h, pluriel } from "../ui/dom.js";
import { icone } from "../ui/icones.js";
import { vignetteLangage } from "../ui/langage.js";
import { RARETES, simplifier, TYPES } from "../ui/libelles.js";

// Les réglages restent en place quand on change d'onglet
const reglages = { vue: "cartes", type: null, rarete: null, etat: null, texte: "" };

const ETATS = { vu: "Découverts", explore: "Explorés" };

/** Les éléments possédés d'abord, du plus récent au plus ancien. */
function trier(elements, suivis) {
  const possedes = elements.filter((e) => suivis[e.id]);
  possedes.sort((a, b) => suivis[b.id].vue.localeCompare(suivis[a.id].vue));
  return [...possedes, ...elements.filter((e) => !suivis[e.id])];
}

/** Chercher ne doit pas révéler le nom des éléments verrouillés. */
const contient = (possede, ...textes) =>
  !reglages.texte || (possede && simplifier(textes.join(" ")).includes(simplifier(reglages.texte)));

// Ce qui distingue les deux sous-onglets
const VUES = {
  cartes: {
    titre: "Cartes",
    chercher: "Chercher une carte",
    vide: "Aucune de vos cartes ne correspond.",
    elements: (ctx) => ctx.cartes,
    suivis: (ctx) => ctx.etat.collection,
    vignette,
    correspond: (c, suivi) =>
      (!reglages.type || c.type === reglages.type)
      && (!reglages.rarete || c.rarete === reglages.rarete)
      && contient(suivi, c.titre, c.accroche),
    filtres: (surChangement) => [
      rangee("type", "Filtrer par type", Object.entries(TYPES).map(([valeur, nom]) =>
        ({ valeur, attributs: { "data-type": valeur }, contenu: [icone(valeur), nom] })), surChangement),
      rangee("rarete", "Filtrer par rareté", Object.keys(RARETES).map((valeur) =>
        ({ valeur, contenu: rarete(valeur) })), surChangement),
    ],
  },
  langages: {
    titre: "Langages",
    chercher: "Chercher un langage",
    vide: "Aucun de vos langages ne correspond.",
    elements: (ctx) => ctx.langages,
    suivis: (ctx) => ctx.etat.langages,
    vignette: vignetteLangage,
    correspond: (l, suivi) =>
      (!reglages.etat || (reglages.etat === "vu" ? suivi : suivi?.explore))
      && contient(suivi, l.nom, l.accroche, l.createurs, ...l.paradigmes),
    filtres: (surChangement) => [
      rangee("etat", "Filtrer par avancement", Object.entries(ETATS).map(([valeur, nom]) =>
        ({ valeur, contenu: nom })), surChangement),
    ],
  },
};

/** Rangée de boutons dont un seul peut être actif ; le retoucher l'annule. */
function rangee(cle, titre, options, surChangement) {
  const boutons = options.map(({ valeur, attributs, contenu }) =>
    h("button", { class: "filtre", type: "button", ...attributs,
      "aria-pressed": String(reglages[cle] === valeur),
      onclick: (e) => {
        reglages[cle] = reglages[cle] === valeur ? null : valeur;
        for (const b of boutons) {
          b.setAttribute("aria-pressed", String(b === e.currentTarget && reglages[cle] !== null));
        }
        surChangement();
      } }, contenu));
  return h("div", { class: "rangee", role: "group", "aria-label": titre }, boutons);
}

function afficherVue(zone, ctx) {
  const vue = VUES[reglages.vue];
  const suivis = vue.suivis(ctx);
  const tries = trier(vue.elements(ctx), suivis);
  const possedes = tries.filter((e) => suivis[e.id]).length;
  const grille = h("ul", { class: "grille" });
  const resultat = h("p", { class: "resultat", role: "status" });

  function rafraichir() {
    const visibles = tries.filter((e) => vue.correspond(e, suivis[e.id]));
    const trouves = visibles.filter((e) => suivis[e.id]).length;
    const filtre = reglages.texte || reglages.type || reglages.rarete || reglages.etat;
    grille.replaceChildren(...visibles.map((e) => h("li", {}, vue.vignette(e, ctx))));
    if (!visibles.length) resultat.textContent = vue.vide;
    else if (filtre) resultat.textContent = `${trouves} sur ${visibles.length} avec ces réglages`;
    else resultat.textContent = `${pluriel(possedes, "découverte")} sur ${tries.length}`;
  }

  zone.replaceChildren(
    h("span", { class: "jauge", "--part": String(possedes / tries.length) }),
    resultat,
    h("div", { class: "recherche" }, icone("recherche"),
      h("input", { type: "search", id: "recherche", placeholder: vue.chercher, "aria-label": vue.chercher,
        autocomplete: "off", enterkeyhint: "search", value: reglages.texte,
        oninput: (e) => { reglages.texte = e.target.value.trim(); rafraichir(); } })),
    ...vue.filtres(rafraichir), grille);
  rafraichir();
}

export function afficher(racine, ctx) {
  const zone = h("div", { class: "vue-collection" });
  const boutons = Object.entries(VUES).map(([nom, { titre }]) =>
    h("button", { type: "button", "aria-pressed": String(reglages.vue === nom), onclick: () => {
      if (reglages.vue === nom) return;
      Object.assign(reglages, { vue: nom, type: null, rarete: null, etat: null, texte: "" });
      majSegments();
      afficherVue(zone, ctx);
    } }, titre));
  const segments = h("div", { class: "segments", role: "group", "aria-label": "Afficher" }, boutons);

  function majSegments() {
    const actif = Object.keys(VUES).indexOf(reglages.vue);
    segments.style.setProperty("--actif", actif);
    boutons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === actif)));
  }

  majSegments();
  afficherVue(zone, ctx);
  racine.replaceChildren(h("header", { class: "entete" }, h("h1", {}, "Collection")), segments, zone);
}
