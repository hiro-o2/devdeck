// Point d'entrée : charge les données, gère les onglets et l'historique.

import { aujourdhui } from "./dates.js";
import * as pageCarte from "./pages/carte.js";
import * as pageCollection from "./pages/collection.js";
import * as pageLangage from "./pages/langage.js";
import * as pageProfil from "./pages/profil.js";
import * as pageRevision from "./pages/revision.js";
import { cartesARevoir } from "./review.js";
import { charger, CLE, sauver } from "./storage.js";
import { annoncer } from "./ui/annonce.js";
import { details, recto } from "./ui/carte.js";
import { animationsReduites, h } from "./ui/dom.js";
import { creerFiche } from "./ui/fiche.js";
import { suivreGlissement } from "./ui/gestes.js";
import { icone } from "./ui/icones.js";
import { detailsLangage, enteteLangage } from "./ui/langage.js";
import { activerRelief } from "./ui/relief.js";

// Dans l'ordre de la barre de navigation
const PAGES = {
  carte: pageCarte,
  langage: pageLangage,
  collection: pageCollection,
  revision: pageRevision,
  profil: pageProfil,
};
const ONGLETS = Object.keys(PAGES);

const racine = document.querySelector("main");
const navigation = document.querySelector("nav");
const defilements = {}; // position de défilement de chaque onglet
let ongletAffiche = null;
let dateAffichee = null;
let stockageSignale = false;

/** Tout ce dont les pages ont besoin. */
const ctx = {
  cartes: [],
  cartesParId: new Map(),
  langages: [],
  langagesParId: new Map(),
  etat: charger(),
  date: aujourdhui,
  annoncer,
  possede: (id) => Object.hasOwn(ctx.etat.collection, id),
  vu: (id) => Object.hasOwn(ctx.etat.langages, id),
  aller: allerVers,
  rafraichir: afficherOnglet,
  ouvrirCarte: (id) => empiler({ carte: id }),
  ouvrirLangage: (id) => empiler({ langage: id }),
  sauver() {
    if (!sauver(ctx.etat) && !stockageSignale) {
      stockageSignale = true;
      annoncer("Ce navigateur bloque le stockage : votre progression ne sera pas gardée.");
    }
    majPastille();
  },
  remplacerEtat(etat) {
    ctx.etat = etat;
    ctx.sauver();
    afficherOnglet();
  },
};

const fiche = creerFiche({
  surFermer: () => history.go(-(history.state?.profondeur ?? 1)),
  surRetour: () => history.back(),
});

/** Ouvre une fiche par-dessus la page, avec une entrée dans l'historique. */
function empiler(cible) {
  const profondeur = (history.state?.profondeur ?? 0) + 1;
  history.pushState({ ...cible, profondeur }, "");
  synchroniser();
}

/** Met la fiche en accord avec l'historique. */
function synchroniserFiche() {
  const { carte: idCarte, langage: idLangage, profondeur } = history.state ?? {};
  const carte = ctx.possede(idCarte) && ctx.cartesParId.get(idCarte);
  const langage = ctx.vu(idLangage) && ctx.langagesParId.get(idLangage);
  if (carte) {
    fiche.ouvrir({ titre: carte.titre, profondeur, elements: [recto(carte), details(carte, ctx)] });
  } else if (langage) {
    fiche.ouvrir({ titre: langage.nom, profondeur,
      elements: [enteteLangage(langage), detailsLangage(langage, ctx)] });
  } else {
    fiche.fermer();
  }
}

/* ---------- Onglets ---------- */

function ongletCourant() {
  const nom = location.hash.slice(1);
  return ONGLETS.includes(nom) ? nom : ONGLETS[0];
}

/** Signale sur l'onglet Révision le nombre de questions en attente. */
function majPastille() {
  const nombre = cartesARevoir(ctx.etat, ctx.cartesParId, ctx.date()).length;
  const pastille = navigation.querySelector(".nombre");
  pastille.hidden = nombre === 0;
  pastille.textContent = nombre;
}

function afficherOnglet() {
  dateAffichee = ctx.date();
  PAGES[ongletCourant()].afficher(racine, ctx);
  majPastille();
}

/** Met l'écran en accord avec l'URL et l'historique. */
function synchroniser() {
  const onglet = ongletCourant();
  if (onglet !== ongletAffiche) {
    if (ongletAffiche) defilements[ongletAffiche] = scrollY;
    const sens = ONGLETS.indexOf(onglet) - ONGLETS.indexOf(ongletAffiche);
    const premier = ongletAffiche === null;
    ongletAffiche = onglet;
    navigation.style.setProperty("--actif", ONGLETS.indexOf(onglet));
    for (const lien of navigation.querySelectorAll("a")) {
      if (lien.hash === `#${onglet}`) lien.setAttribute("aria-current", "page");
      else lien.removeAttribute("aria-current");
    }
    afficherOnglet();
    scrollTo(0, defilements[onglet] ?? 0);
    if (!premier) animerEntree(sens);
  }
  synchroniserFiche();
}

/** La nouvelle page arrive du côté où se trouve son onglet. */
function animerEntree(sens) {
  racine.style.transform = "";
  if (animationsReduites()) return;
  racine.animate(
    [{ transform: `translateX(${Math.sign(sens) * Math.min(innerWidth, 480) * 0.4}px)`, opacity: 0 },
      { transform: "none", opacity: 1 }],
    { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
}

/** Change d'onglet sans remplir l'historique : « retour » quitte l'application. */
function allerVers(onglet) {
  if (onglet === ongletAffiche) {
    scrollTo({ top: 0, behavior: animationsReduites() ? "auto" : "smooth" });
    return;
  }
  history.replaceState(null, "", `#${onglet}`);
  synchroniser();
}

function construireNavigation() {
  for (const lien of navigation.querySelectorAll("a")) {
    const onglet = lien.hash.slice(1);
    lien.prepend(icone(onglet));
    lien.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      allerVers(onglet);
    });
  }
}

const voisin = (distance) => ONGLETS[ONGLETS.indexOf(ongletAffiche) + (distance < 0 ? 1 : -1)];

function activerGlissement() {
  suivreGlissement(racine, {
    accepter: (axe) => axe === "x",
    bouger: (_, d) => {
      // Résistance quand il n'y a pas d'onglet de ce côté
      racine.style.transform = `translateX(${voisin(d) ? d : d / 5}px)`;
    },
    finir: async (_, d, valide) => {
      const cible = voisin(d);
      const depart = racine.style.transform;
      if (valide && cible) {
        if (!animationsReduites()) {
          await racine.animate(
            [{ transform: depart }, { transform: `translateX(${Math.sign(d) * innerWidth}px)` }],
            { duration: 140, easing: "ease-in" }).finished.catch(() => {});
        }
        return allerVers(cible);
      }
      racine.style.transform = "";
      if (!animationsReduites()) {
        racine.animate([{ transform: depart }, { transform: "none" }], { duration: 200, easing: "ease-out" });
      }
    },
  });
}

/* ---------- Vie de l'application ---------- */

/** Au changement de jour, on affiche le nouveau tirage sans recharger la page. */
function surveillerDate() {
  if (document.hidden) return;
  if (ctx.date() !== dateAffichee) return afficherOnglet();
  const compte = racine.querySelector("[data-compte-a-rebours]");
  if (compte) compte.textContent = pageCarte.texteCompteARebours();
}

async function chargerListe(nom) {
  const reponse = await fetch(`./data/${nom}.json`, { cache: "no-cache" });
  if (!reponse.ok) throw new Error(`Erreur HTTP ${reponse.status}`);
  const elements = await reponse.json();
  return [elements, new Map(elements.map((e) => [e.id, e]))];
}

async function demarrer() {
  try {
    const [cartes, langages] = await Promise.all([chargerListe("cards"), chargerListe("languages")]);
    [ctx.cartes, ctx.cartesParId] = cartes;
    [ctx.langages, ctx.langagesParId] = langages;
  } catch (erreur) {
    console.error(erreur);
    racine.replaceChildren(h("div", { class: "repos" },
      h("h1", {}, "Le contenu n'a pas pu être chargé"),
      h("p", {}, "Vérifiez votre connexion, puis réessayez."),
      h("button", { class: "bouton principal", type: "button", onclick: () => location.reload() }, "Réessayer")));
    return;
  }
  history.scrollRestoration = "manual";
  construireNavigation();
  navigation.hidden = false;
  activerGlissement();
  activerRelief();
  synchroniser();

  addEventListener("popstate", synchroniser);
  document.addEventListener("visibilitychange", surveillerDate);
  setInterval(surveillerDate, 30_000);
  // Progression modifiée dans une autre fenêtre
  addEventListener("storage", (e) => {
    if (e.key !== CLE && e.key !== null) return;
    ctx.etat = charger();
    afficherOnglet();
  });
}

demarrer();

// Le cache hors ligne exige HTTPS (ou localhost) ; le site marche sans lui
if (window.isSecureContext && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((e) => console.warn("Service worker :", e));
}
