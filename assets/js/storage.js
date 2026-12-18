// Sauvegarde de la progression dans le localStorage, sous une seule clé.

import { estJourValide } from "./dates.js";
import { INTERVALLES } from "./review.js";

export const CLE = "devdeck:v2";
const CLE_V1 = "devdeck:v1";
const VERSION = 2;

export const etatVide = () => ({
  version: VERSION,
  collection: {},                       // id de carte -> { vue, etape, prochaine }
  langages: {},                         // id de langage -> { vue, explore }
  tirage: null,                         // { date, id, revelee }
  tirageLangage: null,                  // { date, id }
  jours: [],                            // jours où l'on a retourné une carte ou exploré un langage
  revision: { date: null, faites: 0 },  // quota de questions du jour
  quiz: { total: 0, justes: 0 },        // depuis le début
});

const estObjet = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const estId = (v) => typeof v === "string" && /^[a-z0-9-]+$/.test(v);
const estCompte = (v) => Number.isInteger(v) && v >= 0;
const joursValides = (v) => (Array.isArray(v) ? [...new Set(v.filter(estJourValide))].sort() : []);

/**
 * Reprend une sauvegarde de la v1 : la série et ses dates. Les cartes ont
 * toutes été réécrites, elles sont donc à redécouvrir.
 */
function migrerV1(brut) {
  return { ...etatVide(), jours: joursValides(brut.jours) };
}

/**
 * Reconstruit un état sain à partir de données inconnues (stockage ou import) :
 * seuls les champs attendus et valides sont recopiés.
 * Renvoie null si les données ne sont pas une sauvegarde DevDeck.
 */
export function nettoyer(brut) {
  if (!estObjet(brut) || !estObjet(brut.collection)) return null;
  if (brut.version === 1) return migrerV1(brut);
  if (brut.version !== VERSION) return null;
  const etat = etatVide();

  for (const [id, carte] of Object.entries(brut.collection)) {
    if (!estId(id) || !estObjet(carte)) continue;
    if (!estJourValide(carte.vue) || !estJourValide(carte.prochaine)) continue;
    const etapeValide = Number.isInteger(carte.etape) && carte.etape in INTERVALLES;
    etat.collection[id] = {
      vue: carte.vue,
      etape: etapeValide ? carte.etape : 0,
      prochaine: carte.prochaine,
    };
  }
  for (const [id, langage] of Object.entries(estObjet(brut.langages) ? brut.langages : {})) {
    if (!estId(id) || !estObjet(langage) || !estJourValide(langage.vue)) continue;
    etat.langages[id] = {
      vue: langage.vue,
      explore: estJourValide(langage.explore) ? langage.explore : null,
    };
  }

  const { tirage, tirageLangage, revision, quiz } = brut;
  if (estObjet(tirage) && estJourValide(tirage.date) && estId(tirage.id)) {
    // Une carte retournée est forcément dans la collection
    const revelee = tirage.revelee === true && Object.hasOwn(etat.collection, tirage.id);
    etat.tirage = { date: tirage.date, id: tirage.id, revelee };
  }
  if (estObjet(tirageLangage) && estJourValide(tirageLangage.date) && estId(tirageLangage.id)) {
    etat.tirageLangage = { date: tirageLangage.date, id: tirageLangage.id };
  }
  etat.jours = joursValides(brut.jours);
  if (estObjet(revision) && estJourValide(revision.date) && estCompte(revision.faites)) {
    etat.revision = { date: revision.date, faites: revision.faites };
  }
  if (estObjet(quiz) && estCompte(quiz.total) && estCompte(quiz.justes)) {
    etat.quiz = { total: quiz.total, justes: Math.min(quiz.justes, quiz.total) };
  }
  return etat;
}

/** Lit un texte JSON (stockage ou fichier). Renvoie null s'il est invalide. */
export function lireSauvegarde(texte) {
  try {
    return nettoyer(JSON.parse(texte));
  } catch {
    return null;
  }
}

/** Lit la progression, au besoin depuis la v1. Repart de zéro si rien n'est lisible. */
export function charger() {
  try {
    return lireSauvegarde(localStorage.getItem(CLE))
      ?? lireSauvegarde(localStorage.getItem(CLE_V1))
      ?? etatVide();
  } catch {
    return etatVide(); // stockage interdit par le navigateur
  }
}

/** Enregistre la progression. Renvoie false si le navigateur refuse. */
export function sauver(etat) {
  try {
    localStorage.setItem(CLE, JSON.stringify(etat));
    return true;
  } catch {
    return false;
  }
}
