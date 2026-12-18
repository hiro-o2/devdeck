// Création d'éléments sans framework.
// Les textes passent toujours par des nœuds texte, jamais par innerHTML.

const SVG = "http://www.w3.org/2000/svg";

function creer(element, attributs, enfants) {
  for (const [nom, valeur] of Object.entries(attributs)) {
    if (valeur === null || valeur === undefined || valeur === false) continue;
    if (nom.startsWith("on")) element.addEventListener(nom.slice(2), valeur);
    else if (nom.startsWith("--")) element.style.setProperty(nom, valeur);
    else element.setAttribute(nom, valeur === true ? "" : valeur);
  }
  // Les enfants null ou false sont ignorés, ce qui permet « condition && h(...) »
  element.append(...enfants.flat().filter((e) => e !== null && e !== undefined && e !== false));
  return element;
}

export const h = (balise, attributs = {}, ...enfants) =>
  creer(document.createElement(balise), attributs, enfants);

export const svg = (balise, attributs = {}, ...enfants) =>
  creer(document.createElementNS(SVG, balise), attributs, enfants);

// L'espace insécable garde le nombre et le mot sur la même ligne
export const pluriel = (n, singulier, plusieurs = `${singulier}s`) =>
  `${n}\u00a0${n > 1 ? plusieurs : singulier}`;

export const animationsReduites = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Place le focus sur un titre, pour guider clavier et lecteurs d'écran. */
export function focaliser(element) {
  element.tabIndex = -1;
  element.focus({ preventScroll: true });
}
