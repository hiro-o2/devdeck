// Message bref en bas de l'écran, lu aussi par les lecteurs d'écran.

import { h } from "./dom.js";

const DUREE = 4000;
const boite = h("div", { class: "annonce", role: "status" });
let minuterie;

export function annoncer(texte) {
  // Une fiche ouverte masque le reste de la page : l'annonce doit être dedans
  (document.querySelector("dialog[open]") ?? document.body).append(boite);
  boite.textContent = texte;
  boite.classList.add("visible");
  clearTimeout(minuterie);
  minuterie = setTimeout(() => boite.classList.remove("visible"), DUREE);
}
