// Tirage du jour : déterministe, avec la date (heure de Paris) comme graine.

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
 * Choisit la carte d'une date. Chaque carte reçoit un score pseudo-aléatoire
 * pondéré par sa rareté ; le plus petit gagne. Contrairement à un index dans
 * la liste, ce choix ne dépend pas de l'ordre des cartes dans le fichier.
 */
export function choisirCarte(cartes, collection, date) {
  const jamaisTirees = cartes.filter((c) => !Object.hasOwn(collection, c.id));
  const candidates = jamaisTirees.length ? jamaisTirees : cartes;
  const score = (c) => -Math.log(hasard(`${date}:${c.id}`)) / POIDS[c.rarete];
  return candidates.reduce((a, b) => (score(b) < score(a) ? b : a));
}

/** Renvoie le tirage du jour, en le créant s'il n'existe pas encore. */
export function tirageDuJour(etat, cartes, date) {
  const existant = etat.tirage;
  if (existant?.date === date && cartes.some((c) => c.id === existant.id)) return existant;
  etat.tirage = { date, id: choisirCarte(cartes, etat.collection, date).id, revelee: false };
  return etat.tirage;
}

/** Retourne la carte du jour : elle rejoint la collection. */
export function reveler(etat) {
  const { tirage } = etat;
  tirage.revelee = true;
  etat.collection[tirage.id] ??= { vue: tirage.date, ...planifierPremiere(tirage.date) };
  if (!etat.jours.includes(tirage.date)) etat.jours = [...etat.jours, tirage.date].sort();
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
