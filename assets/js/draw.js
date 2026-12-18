// Tirages du jour : déterministes, avec la date (heure de Paris) comme graine.

import { ajouterJours } from "./dates.js";
import { planifierPremiere } from "./review.js";

// Chance relative de chaque carte : les plus rares sortent moins souvent
const POIDS = { commune: 4, rare: 3, epique: 2, legendaire: 1 };

/** Hache un texte en un nombre de l'intervalle ]0, 1[ (FNV-1a, puis mélange). */
export function hasard(texte) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h = Math.imul(h ^ texte.charCodeAt(i), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return ((h >>> 0) + 0.5) / 2 ** 32;
}

/**
 * Choisit un élément jamais tiré. Chacun reçoit un score pseudo-aléatoire
 * pondéré par sa rareté ; le plus petit gagne. Contrairement à un index dans
 * la liste, ce choix ne dépend pas de l'ordre des éléments dans le fichier.
 */
export function choisir(elements, dejaTires, graine) {
  const jamaisTires = elements.filter((e) => !Object.hasOwn(dejaTires, e.id));
  const candidats = jamaisTires.length ? jamaisTires : elements;
  const score = (e) => -Math.log(hasard(`${graine}:${e.id}`)) / (POIDS[e.rarete] ?? 1);
  return candidats.reduce((a, b) => (score(b) < score(a) ? b : a));
}

const convient = (tirage, elements, date) =>
  tirage?.date === date && elements.some((e) => e.id === tirage.id);

/** Renvoie la carte du jour, en la tirant si ce n'est pas encore fait. */
export function tirageDuJour(etat, cartes, date) {
  if (!convient(etat.tirage, cartes, date)) {
    etat.tirage = { date, id: choisir(cartes, etat.collection, date).id, revelee: false };
  }
  return etat.tirage;
}

/** Même principe pour le langage, avec une autre graine. Il est aussitôt « vu ». */
export function langageDuJour(etat, langages, date) {
  if (!convient(etat.tirageLangage, langages, date)) {
    const { id } = choisir(langages, etat.langages, `langage:${date}`);
    etat.tirageLangage = { date, id };
  }
  etat.langages[etat.tirageLangage.id] ??= { vue: date, explore: null };
  return etat.tirageLangage;
}

/** Compte ce jour dans la série. */
function noterJour(etat, date) {
  if (!etat.jours.includes(date)) etat.jours = [...etat.jours, date].sort();
}

/** Retourne la carte du jour : elle rejoint la collection. */
export function reveler(etat) {
  const { tirage } = etat;
  tirage.revelee = true;
  etat.collection[tirage.id] ??= { vue: tirage.date, ...planifierPremiere(tirage.date) };
  noterJour(etat, tirage.date);
}

/** Marque un langage comme exploré. */
export function explorer(etat, id, date) {
  etat.langages[id].explore = date;
  noterJour(etat, date);
}

/** Série de jours consécutifs en cours. Elle tient encore si aujourd'hui reste à faire. */
export function serieEnCours(jours, date) {
  const faits = new Set(jours);
  let jour = faits.has(date) ? date : ajouterJours(date, -1);
  let serie = 0;
  while (faits.has(jour)) {
    serie++;
    jour = ajouterJours(jour, -1);
  }
  return serie;
}

/** Plus longue série jamais atteinte. */
export function meilleureSerie(jours) {
  return jours.reduce((record, jour) => Math.max(record, serieEnCours(jours, jour)), 0);
}
