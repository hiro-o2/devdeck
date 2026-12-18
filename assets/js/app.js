// Point d'entrée : charge les données, gère les onglets et l'historique.

import { aujourdhui } from "./dates.js";
import { cartesARevoir } from "./review.js";
import { charger, CLE, sauver } from "./storage.js";
import { annoncer } from "./ui/annonce.js";
import * as vueAujourdhui from "./ui/aujourdhui.js";
import * as vueCollection from "./ui/collection.js";
import { animationsReduites, h } from "./ui/dom.js";
import { creerFiche } from "./ui/fiche.js";
import { suivreGlissement } from "./ui/gestes.js";
import { icone } from "./ui/icones.js";
import * as vueProfil from "./ui/profil.js";
import * as vueRevision from "./ui/revision.js";

const VUES = {
  aujourdhui: vueAujourdhui,
  collection: vueCollection,
  revision: vueRevision,
  profil: vueProfil,
};
const ONGLETS = Object.keys(VUES);

const racine = document.querySelector("main");
const navigation = document.querySelector("nav");
const defilements = {}; // position de défilement de chaque onglet
let ongletAffiche = null;
let dateAffichee = null;
let stockageSignale = false;

/** Tout ce dont les vues ont besoin. */
const ctx = {
  cartes: [],
  parId: new Map(),
  etat: charger(),
  date: aujourdhui,
  annoncer,
  possede: (id) => Object.hasOwn(ctx.etat.collection, id),
  aller: allerVers,
  rafraichir: afficherOnglet,
  ouvrirFiche(id) {
    const profondeur = (history.state?.profondeur ?? 0) + 1;
    history.pushState({ fiche: id, profondeur }, "");
    synchroniser();
  },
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

/* ---------- Onglets ---------- */

function ongletCourant() {
  const nom = location.hash.slice(1);
  return ONGLETS.includes(nom) ? nom : ONGLETS[0];
}

/** Signale sur l'onglet Révision le nombre de questions en attente. */
function majPastille() {
  const nombre = cartesARevoir(ctx.etat, ctx.parId, ctx.date()).length;
  const pastille = navigation.querySelector(".nombre");
  pastille.hidden = nombre === 0;
  pastille.textContent = nombre;
}

function afficherOnglet() {
  dateAffichee = ctx.date();
  VUES[ongletCourant()].afficher(racine, ctx);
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
    for (const lien of navigation.querySelectorAll("a")) {
      if (lien.hash === `#${onglet}`) lien.setAttribute("aria-current", "page");
      else lien.removeAttribute("aria-current");
    }
    afficherOnglet();
    scrollTo(0, defilements[onglet] ?? 0);
    if (!premier) animerEntree(sens);
  }
  const { fiche: id, profondeur } = history.state ?? {};
  if (id && ctx.possede(id) && ctx.parId.has(id)) fiche.ouvrir(ctx.parId.get(id), ctx, profondeur);
  else fiche.fermer();
}

function animerEntree(sens) {
  racine.style.transform = "";
  if (animationsReduites()) return;
  racine.animate(
    [{ transform: `translateX(${Math.sign(sens) * 48}px)`, opacity: 0 }, { transform: "none", opacity: 1 }],
    { duration: 220, easing: "cubic-bezier(.2,.8,.3,1)" });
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
    finir: (_, d, valide) => {
      const cible = voisin(d);
      if (valide && cible) return allerVers(cible);
      const depart = racine.style.transform;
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
  if (compte) compte.textContent = vueAujourdhui.texteCompteARebours();
}

async function chargerCartes() {
  const reponse = await fetch("./data/cards.json", { cache: "no-cache" });
  if (!reponse.ok) throw new Error(`Erreur HTTP ${reponse.status}`);
  return reponse.json();
}

async function demarrer() {
  try {
    ctx.cartes = await chargerCartes();
  } catch (erreur) {
    console.error(erreur);
    racine.replaceChildren(h("div", { class: "repos" },
      h("h1", {}, "Les cartes n'ont pas pu être chargées"),
      h("p", {}, "Vérifiez votre connexion, puis réessayez."),
      h("button", { class: "bouton principal", type: "button", onclick: () => location.reload() }, "Réessayer")));
    return;
  }
  ctx.parId = new Map(ctx.cartes.map((c) => [c.id, c]));
  history.scrollRestoration = "manual";
  construireNavigation();
  navigation.hidden = false;
  activerGlissement();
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
