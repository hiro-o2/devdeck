// Onglet « Collection » : grille, filtres, recherche et progression par type.

import { rarete } from "./carte.js";
import { h } from "./dom.js";
import { icone } from "./icones.js";
import { RARETES, simplifier, TYPES } from "./libelles.js";
import { motif } from "./motif.js";

// Les filtres restent en place quand on change d'onglet
const filtres = { type: null, rarete: null, texte: "" };

const proportion = (n, total) => String(total ? n / total : 0);

function correspond(carte, possedee) {
  if (filtres.type && carte.type !== filtres.type) return false;
  if (filtres.rarete && carte.rarete !== filtres.rarete) return false;
  if (!filtres.texte) return true;
  // Chercher ne doit pas révéler le nom des cartes verrouillées
  return possedee && simplifier(`${carte.titre} ${carte.accroche}`).includes(simplifier(filtres.texte));
}

function vignette(carte, ctx) {
  if (!ctx.possede(carte.id)) {
    return h("li", {}, h("div", { class: "vignette verrouillee", "data-type": carte.type },
      h("div", { class: "vignette-motif" }, icone("cadenas")),
      h("p", { class: "vignette-titre" }, h("span", { "aria-hidden": "true" }, "???"),
        h("span", { class: "invisible" }, `Carte verrouillée, ${TYPES[carte.type]}`)),
      rarete(carte.rarete)));
  }
  return h("li", {}, h("button", { class: "vignette", type: "button",
    "data-type": carte.type, "data-rarete": carte.rarete,
    onclick: () => ctx.ouvrirFiche(carte.id) },
    h("span", { class: "vignette-motif" }, motif(carte.titre)),
    h("span", { class: "vignette-titre" }, carte.titre),
    rarete(carte.rarete)));
}

/** Rangée de boutons dont un seul peut être actif ; le retoucher l'annule. */
function rangee(cle, titre, options, surChangement) {
  const groupe = h("div", { class: `rangee rangee-${cle}`, role: "group", "aria-label": titre });
  const boutons = options.map(({ valeur, attributs, contenu }) =>
    h("button", { type: "button", ...attributs, "aria-pressed": String(filtres[cle] === valeur),
      onclick: (e) => {
        filtres[cle] = filtres[cle] === valeur ? null : valeur;
        for (const b of boutons) {
          b.setAttribute("aria-pressed", String(b === e.currentTarget && filtres[cle] !== null));
        }
        surChangement();
      } }, contenu));
  groupe.append(...boutons);
  return groupe;
}

export function afficher(racine, ctx) {
  const possedees = ctx.cartes.filter((c) => ctx.possede(c.id));
  // Les cartes possédées d'abord, de la plus récente à la plus ancienne
  const vueLe = (c) => ctx.etat.collection[c.id].vue;
  const triees = [
    ...[...possedees].sort((a, b) => vueLe(b).localeCompare(vueLe(a))),
    ...ctx.cartes.filter((c) => !ctx.possede(c.id)),
  ];

  const grille = h("ul", { class: "grille" });
  const resultat = h("p", { class: "resultat", role: "status" });

  function rafraichirGrille() {
    const visibles = triees.filter((c) => correspond(c, ctx.possede(c.id)));
    const trouvees = visibles.filter((c) => ctx.possede(c.id)).length;
    const filtre = filtres.type || filtres.rarete || filtres.texte;
    grille.replaceChildren(...visibles.map((c) => vignette(c, ctx)));
    if (visibles.length) {
      resultat.textContent = filtres.texte
        ? `${trouvees} dans votre collection`
        : filtre ? `${trouvees} sur ${visibles.length} avec ces filtres` : "";
    } else {
      resultat.textContent = "Aucune carte trouvée parmi celles que vous possédez.";
    }
  }

  const types = Object.entries(TYPES).map(([type, nom]) => {
    const total = ctx.cartes.filter((c) => c.type === type).length;
    const n = possedees.filter((c) => c.type === type).length;
    return { valeur: type, attributs: { class: "filtre-type", "data-type": type }, contenu: [
      h("span", { class: "filtre-nom" }, icone(type), nom),
      h("span", { class: "filtre-compte" }, `${n}/${total}`),
      h("span", { class: "jauge", "--part": proportion(n, total) }),
    ] };
  });
  const raretes = Object.keys(RARETES).map((r) =>
    ({ valeur: r, attributs: { class: "filtre-rarete" }, contenu: rarete(r) }));

  const champ = h("input", { type: "search", id: "recherche", placeholder: "Chercher une carte",
    "aria-label": "Chercher dans vos cartes", autocomplete: "off", enterkeyhint: "search",
    value: filtres.texte,
    oninput: (e) => { filtres.texte = e.target.value.trim(); rafraichirGrille(); } });

  racine.replaceChildren(
    h("header", { class: "entete" }, h("h1", {}, "Collection"),
      h("p", { class: "total" }, h("strong", {}, possedees.length), `/${ctx.cartes.length}`)),
    h("div", { class: "recherche" }, icone("recherche"), champ),
    rangee("type", "Filtrer par type", types, rafraichirGrille),
    rangee("rarete", "Filtrer par rareté", raretes, rafraichirGrille),
    resultat, grille);
  rafraichirGrille();
}
