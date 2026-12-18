// Effet machine à écrire. Le texte occupe sa place dès le départ : seules les
// lettres apparaissent, la page ne bouge pas.

import { animationsReduites, h } from "./dom.js";

const PAR_LETTRE = 22; // ms

export function taper(element, delai = 0) {
  if (animationsReduites()) return;
  const texte = element.textContent;
  const lettres = Array.from(texte, (c) => h("span", {}, c));
  element.replaceChildren(
    h("span", { class: "invisible" }, texte), // lu d'un seul bloc par les lecteurs d'écran
    h("span", { "aria-hidden": "true" }, lettres));
  const animations = lettres.map((l, i) => l.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: 60, delay: delai + i * PAR_LETTRE, fill: "backwards" }));
  animations.at(-1)?.finished.then(() => element.replaceChildren(texte), () => {});
}
