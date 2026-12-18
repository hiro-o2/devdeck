// Icônes au trait, dessinées sur une grille de 24 × 24.

import { svg } from "./dom.js";

const TRACES = {
  // Navigation
  carte: "M9 4h8a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM3 8v8M10.5 10h5M10.5 14h3",
  langage: "M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14",
  collection: "M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM15 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z",
  revision: "M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5",
  profil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c.8-3.6 4-5 8-5s7.2 1.4 8 5",
  // Types de cartes
  "algorithme": "M6 4v5a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3v5M15 17l3 3 3-3M4 4h4",
  "structure-de-donnees": "M12 4.5v4M12 8.5l-6 4M12 8.5l6 4M6 12.5v4M18 12.5v4M12 2.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM6 16.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM18 16.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z",
  "systeme": "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
  "distribue": "M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM5 16a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM19 16a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM11 8l-5 8M13 8l5 8M7 18h10",
  "base-de-donnees": "M5 6c0-1.4 3-2.5 7-2.5S19 4.6 19 6s-3 2.5-7 2.5S5 7.4 5 6zM5 6v12c0 1.4 3 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3 2.5 7 2.5s7-1.1 7-2.5",
  "architecture": "M12 3l8.5 4.5L12 12 3.5 7.5zM3.5 12L12 16.5 20.5 12M3.5 16.5L12 21l8.5-4.5",
  "securite": "M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6zM9 12l2.2 2.2L15.2 10",
  "reseau": "M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4",
  "compilation": "M4 5h7M4 9h5M4 13h3M14 11l6 4-6 4zM11 15H4",
  "framework-api": "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4",
  // Interface
  cadenas: "M7 11h10a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 17 20H7a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 7 11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  recherche: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20",
  serie: "M12 3c.5 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 3C10 9 10.5 5.5 12 3z",
  exporter: "M12 4v11M7.5 10.5L12 15l4.5-4.5M4 20h16",
  importer: "M12 15V4M7.5 8.5L12 4l4.5 4.5M4 20h16",
  copier: "M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2",
  juste: "M5 12.5l4.5 4.5L19 7.5",
  faux: "M6 6l12 12M18 6L6 18",
  retour: "M14.5 5l-7 7 7 7",
  deplier: "M6 9l6 6 6-6",
};

export const icone = (nom) =>
  svg("svg", { viewBox: "0 0 24 24", class: "icone", "aria-hidden": "true" },
    svg("path", { d: TRACES[nom] }));
