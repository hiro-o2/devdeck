// Contenu d'un langage : en-tête, sections repliables, comparaison et tampon.

import { enToutesLettres } from "../dates.js";
import { explorer } from "../draw.js";
import { paragraphes } from "./carte.js";
import { blocCode } from "./code.js";
import { animationsReduites, focaliser, h } from "./dom.js";
import { icone } from "./icones.js";
import { motif } from "./motif.js";

const liste = (elements) => h("ul", { class: "etiquettes" }, elements.map((e) => h("li", {}, e)));

export function enteteLangage(l) {
  return h("header", { class: "langage-entete" },
    h("div", { class: "langage-motif" }, motif(l.nom, 14)),
    h("h2", { class: "langage-nom" }, l.nom),
    h("p", { class: "langage-origine" }, `${l.annee}, ${l.createurs}`),
    h("p", { class: "langage-accroche" }, l.accroche));
}

export function vignetteLangage(l, ctx) {
  const suivi = ctx.etat.langages[l.id];
  if (!suivi) {
    return h("div", { class: "vignette langage verrouillee" },
      h("div", { class: "vignette-motif" }, icone("cadenas")),
      h("p", { class: "vignette-type" }, "À découvrir"));
  }
  return h("button", { class: "vignette langage", type: "button", "data-relief": "leger",
    onclick: () => ctx.ouvrirLangage(l.id) },
    h("span", { class: "vignette-motif" }, motif(l.nom, 12)),
    h("span", { class: "vignette-titre" }, l.nom),
    h("span", { class: "vignette-type" }, suivi.explore ? [icone("juste"), "Exploré"] : String(l.annee)));
}

/** Section repliable. */
const repli = (titre, contenu, ouvert = false) =>
  h("details", { class: "repli", open: ouvert },
    h("summary", {}, h("h3", {}, titre), icone("deplier")),
    h("div", { class: "repli-contenu" }, contenu));

const extrait = (l) => (e) =>
  h("div", { class: "extrait" }, h("h4", {}, e.titre),
    blocCode({ langage: l.id, titre: l.nom, code: e.code, etiquette: e.titre }), h("p", {}, e.explication));

/** FizzBuzz dans ce langage, seul ou à côté d'un autre déjà vu. */
function comparaison(l, ctx) {
  const fizzbuzz = (x) => blocCode({ langage: x.id, titre: x.nom, code: x.comparaison.code,
    etiquette: `FizzBuzz en ${x.nom}` });
  const autres = ctx.langages
    .filter((x) => x.id !== l.id && ctx.vu(x.id))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const zone = h("div", { class: "cote-a-cote" }, fizzbuzz(l));
  const choix = h("select", { class: "bouton", "aria-label": "Comparer avec un autre langage",
    disabled: autres.length === 0,
    onchange: () => {
      const autre = ctx.langagesParId.get(choix.value);
      zone.replaceChildren(fizzbuzz(l), ...(autre ? [fizzbuzz(autre)] : []));
      zone.classList.toggle("double", Boolean(autre));
    } },
    h("option", { value: "" }, "Comparer avec…"),
    autres.map((x) => h("option", { value: x.id }, x.nom)));
  return [
    h("p", {}, "Compter jusqu'à 100 en remplaçant les multiples de 3 et de 5 : le même problème dans tous les langages."),
    zone, choix,
    autres.length === 0 && h("p", { class: "discret" },
      "La comparaison s'ouvrira quand vous aurez découvert un deuxième langage."),
  ];
}

function pastille(id, ctx) {
  const l = ctx.langagesParId.get(id);
  if (!l) return null;
  const vu = ctx.vu(id);
  return h("li", {}, h("button", { class: `pastille ${vu ? "" : "verrouillee"}`, type: "button",
    "aria-label": vu ? null : `${l.nom}, pas encore découvert`,
    onclick: () => (vu ? ctx.ouvrirLangage(id)
      : ctx.annoncer(`${l.nom} n'est pas encore sorti : il viendra un de ces jours.`)) },
    !vu && icone("cadenas"), l.nom));
}

const tampon = (date) =>
  h("p", { class: "tampon" }, h("strong", {}, "Exploré"),
    h("span", {}, enToutesLettres(date, { day: "numeric", month: "short", year: "numeric" })));

/** Bouton « Marquer comme exploré », remplacé par un coup de tampon. */
function exploration(l, ctx) {
  const zone = h("div", { class: "exploration", role: "status" });
  const { explore } = ctx.etat.langages[l.id];
  if (explore) {
    zone.append(tampon(explore));
  } else {
    zone.append(h("button", { class: "bouton principal", type: "button", onclick: () => {
      explorer(ctx.etat, l.id, ctx.date());
      ctx.sauver();
      const marque = tampon(ctx.date());
      zone.replaceChildren(marque);
      focaliser(marque); // le bouton qui avait le focus n'existe plus
      if (!animationsReduites()) {
        marque.classList.add("frappe");
        navigator.vibrate?.(30);
      }
      // Dans une fiche, la page du dessous doit aussi montrer le langage exploré
      if (zone.closest("dialog")) ctx.rafraichir();
    } }, "Marquer comme exploré"));
  }
  return zone;
}

export const detailsLangage = (l, ctx) =>
  h("div", { class: "details langage" },
    h("dl", { class: "fiche-technique" },
      h("div", {}, h("dt", {}, "Paradigmes"), h("dd", {}, l.paradigmes.join(", "))),
      h("div", {}, h("dt", {}, "Typage"), h("dd", {}, l.typage)),
      h("div", {}, h("dt", {}, "Exécution"), h("dd", {}, l.execution))),
    h("div", { class: "replis" },
      repli("Histoire", paragraphes(l.histoire), true),
      repli("Philosophie", h("p", {}, l.philosophie)),
      repli("Extraits", l.extraits.map(extrait(l)), true),
      repli("FizzBuzz comparé", comparaison(l, ctx)),
      repli("Écosystème", [
        h("h4", {}, "Sert à"), liste(l.utilise_pour),
        h("h4", {}, "Utilisé par"), liste(l.qui_l_utilise),
        h("h4", {}, "Outils et bibliothèques"), liste(l.ecosysteme)]),
      repli("À savoir", h("ul", { class: "puces" }, l.a_savoir.map((a) => h("li", {}, a))))),
    h("section", { class: "bloc" }, h("h3", {}, "Langages proches"),
      h("ul", { class: "pastilles" }, l.langages_proches.map((id) => pastille(id, ctx)))),
    exploration(l, ctx));
