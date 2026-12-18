// Révision espacée : une carte revient après 1, 3, 7, 14 puis 30 jours.

import { ajouterJours } from "./dates.js";

export const INTERVALLES = [1, 3, 7, 14, 30];
export const QUESTIONS_PAR_JOUR = 3;

const planifier = (etape, date) => ({
  etape,
  prochaine: ajouterJours(date, INTERVALLES[etape]),
});

export const planifierPremiere = (date) => planifier(0, date);

/** Nombre de questions encore permises aujourd'hui. */
export function questionsRestantes(etat, date) {
  const faites = etat.revision.date === date ? etat.revision.faites : 0;
  return Math.max(0, QUESTIONS_PAR_JOUR - faites);
}

/** Cartes à réviser maintenant, les plus en retard d'abord, dans la limite du jour. */
export function cartesARevoir(etat, parId, date) {
  return Object.entries(etat.collection)
    .filter(([id, suivi]) => parId.has(id) && suivi.prochaine <= date)
    .sort(([idA, a], [idB, b]) =>
      a.prochaine.localeCompare(b.prochaine) || idA.localeCompare(idB))
    .slice(0, questionsRestantes(etat, date))
    .map(([id]) => parId.get(id));
}

/** Date de la prochaine révision prévue, ou null si la collection est vide. */
export function prochaineRevision(etat, parId) {
  const dates = Object.entries(etat.collection)
    .filter(([id]) => parId.has(id))
    .map(([, suivi]) => suivi.prochaine);
  return dates.sort()[0] ?? null;
}

/** Enregistre une réponse : on avance d'un intervalle, ou on revient au premier. */
export function noterReponse(etat, id, juste, date) {
  const suivi = etat.collection[id];
  const etape = juste ? Math.min(suivi.etape + 1, INTERVALLES.length - 1) : 0;
  Object.assign(suivi, planifier(etape, date));
  etat.revision = {
    date,
    faites: QUESTIONS_PAR_JOUR - questionsRestantes(etat, date) + 1,
  };
  etat.quiz.total++;
  if (juste) etat.quiz.justes++;
}
