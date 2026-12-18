// Icônes au trait, dessinées sur une grille de 24 × 24.

import { svg } from "./dom.js";

const TRACES = {
  // Navigation
  aujourdhui: "M8 4h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9M5 7l4-3v16H7a2 2 0 0 1-2-2z",
  collection: "M4 4h6v7H4zM14 4h6v7h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  revision: "M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5",
  profil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c.8-3.6 4-5 8-5s7.2 1.4 8 5",
  // Types de cartes
  langage: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  framework: "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5",
  api: "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4",
  concept: "M9 18h6M10 21h4M8.5 15A6.5 6.5 0 1 1 15.5 15c-.6.6-.5 1.5-.5 3H9c0-1.5.1-2.4-.5-3z",
  outil: "M14.5 6.5a4.5 4.5 0 0 1 5.8-2.3L17 7.5l.5 2 2 .5 3-3.2a4.5 4.5 0 0 1-6.3 5.4L8 20.5a2.1 2.1 0 0 1-3-3l8.5-8a4.5 4.5 0 0 1 1-3z",
  protocole: "M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4",
  culture: "M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14",
  // Interface
  cadenas: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  recherche: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20",
  serie: "M12 3c.5 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 3C10 9 10.5 5.5 12 3z",
  exporter: "M12 4v11M7.5 10.5L12 15l4.5-4.5M4 20h16",
  importer: "M12 15V4M7.5 8.5L12 4l4.5 4.5M4 20h16",
  juste: "M5 12.5l4.5 4.5L19 7.5",
  faux: "M6 6l12 12M18 6L6 18",
  retour: "M11 5l-7 7 7 7M4 12h16",
};

export const icone = (nom) =>
  svg("svg", { viewBox: "0 0 24 24", class: "icone", "aria-hidden": "true" },
    svg("path", { d: TRACES[nom] }));
