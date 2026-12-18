// Noms affichés des types et des raretés (les données sont sans accent).

export const TYPES = {
  "algorithme": "Algorithme",
  "structure-de-donnees": "Structure de données",
  "systeme": "Système",
  "distribue": "Distribué",
  "base-de-donnees": "Base de données",
  "architecture": "Architecture",
  "securite": "Sécurité",
  "reseau": "Réseau",
  "compilation": "Compilation",
  "framework-api": "Framework et API",
};

export const RARETES = {
  commune: "Commune",
  rare: "Rare",
  epique: "Épique",
  legendaire: "Légendaire",
};

export const estHolographique = (carte) => ["epique", "legendaire"].includes(carte.rarete);

/** Minuscules et sans accents, pour comparer des textes. */
export const simplifier = (texte) =>
  texte.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
