// Sauvegarde de la progression dans le localStorage, sous une seule clé.

import { estJourValide } from "./dates.js";
import { INTERVALLES } from "./review.js";

export const CLE = "devdeck:v1";
const VERSION = 1;

export const etatVide = () => ({
  version: VERSION,
  collection: {},                       // id -> { vue, etape, prochaine }
  tirage: null,                         // { date, id, revelee }
  jours: [],                            // jours où une carte a été retournée
  revision: { date: null, faites: 0 },  // quota de questions du jour
});

const estObjet = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const estId = (v) => typeof v === "string" && /^[a-z0-9-]+$/.test(v);

/**
 * Reconstruit un état sain à partir de données inconnues (stockage ou import) :
 * seuls les champs attendus et valides sont recopiés.
 * Renvoie null si les données ne sont pas une sauvegarde DevDeck.
 */
export function nettoyer(brut) {
  if (!estObjet(brut) || brut.version !== VERSION || !estObjet(brut.collection)) return null;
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

  const { tirage, jours, revision } = brut;
  if (estObjet(tirage) && estJourValide(tirage.date) && estId(tirage.id)) {
    // Une carte retournée est forcément dans la collection
    const revelee = tirage.revelee === true && tirage.id in etat.collection;
    etat.tirage = { date: tirage.date, id: tirage.id, revelee };
  }
  if (Array.isArray(jours)) {
    etat.jours = [...new Set(jours.filter(estJourValide))].sort();
  }
  if (estObjet(revision) && estJourValide(revision.date) && Number.isInteger(revision.faites)) {
    etat.revision = { date: revision.date, faites: Math.max(0, revision.faites) };
  }
  return etat;
}

/** Lit la progression. Repart de zéro si elle est absente ou illisible. */
export function charger() {
  try {
    return nettoyer(JSON.parse(localStorage.getItem(CLE))) ?? etatVide();
  } catch {
    return etatVide();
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

/** Lit un fichier de sauvegarde. Renvoie null s'il est invalide. */
export function lireSauvegarde(texte) {
  try {
    return nettoyer(JSON.parse(texte));
  } catch {
    return null;
  }
}
