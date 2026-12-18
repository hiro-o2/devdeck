// Noms affichés des types et des raretés (les données sont sans accent).

export const TYPES = {
  langage: "Langage",
  framework: "Framework",
  api: "API",
  concept: "Concept",
  outil: "Outil",
  protocole: "Protocole",
  culture: "Culture",
};

export const RARETES = {
  commune: "Commune",
  rare: "Rare",
  epique: "Épique",
  legendaire: "Légendaire",
};

/** Minuscules et sans accents, pour comparer des textes. */
export const simplifier = (texte) =>
  texte.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
