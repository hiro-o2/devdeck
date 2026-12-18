// Glissements du doigt. On ne décide de l'axe qu'après quelques pixels, pour
// laisser le défilement vertical et les blocs de code fonctionner normalement.

const SEUIL_DEPART = 10;     // pixels avant de choisir un axe
const SEUIL_DISTANCE = 80;   // pixels pour valider le geste
const SEUIL_VITESSE = 0.5;   // pixels par milliseconde, pour un geste bref
const MARGE_BORD = 24;       // réservée au geste « retour » du système

/**
 * Vrai si la cible garde pour elle les gestes horizontaux : zone qui défile,
 * ou carte holographique, dont le reflet suit le doigt.
 */
function geresParLaCible(cible, limite) {
  if (cible.closest("[data-sans-glisser]")) return true;
  for (let el = cible; el && el !== limite; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}

/**
 * Suit les glissements sur un élément.
 * - accepter(axe, distance) : ce geste nous intéresse-t-il ?
 * - bouger(axe, distance) : appelé pendant le geste
 * - finir(axe, distance, valide) : appelé quand le doigt se lève
 */
export function suivreGlissement(element, { accepter, bouger, finir }) {
  let geste = null;

  const terminer = (annule) => {
    if (geste?.axe) {
      const { axe, distance } = geste;
      const vitesse = Math.abs(distance) / (performance.now() - geste.debut);
      const assezLoin = Math.abs(distance) > SEUIL_DISTANCE;
      finir(axe, distance, !annule && (assezLoin || (vitesse > SEUIL_VITESSE && Math.abs(distance) > 30)));
    }
    geste = null;
  };

  element.addEventListener("touchstart", (e) => {
    if (e.touches.length > 1) return terminer(true);
    const { clientX: x, clientY: y } = e.touches[0];
    const auBord = x < MARGE_BORD || x > innerWidth - MARGE_BORD;
    geste = { x, y, auBord, cible: e.target, debut: performance.now(), axe: null, distance: 0 };
  }, { passive: true });

  element.addEventListener("touchmove", (e) => {
    if (!geste) return;
    const dx = e.touches[0].clientX - geste.x;
    const dy = e.touches[0].clientY - geste.y;
    if (!geste.axe) {
      if (Math.hypot(dx, dy) < SEUIL_DEPART) return;
      const axe = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      const bloque = axe === "x" && (geste.auBord || geresParLaCible(geste.cible, element));
      if (bloque || !e.cancelable || !accepter(axe, axe === "x" ? dx : dy)) {
        geste = null;
        return;
      }
      geste.axe = axe;
    }
    e.preventDefault(); // le geste est à nous : pas de défilement
    geste.distance = geste.axe === "x" ? dx : dy;
    bouger(geste.axe, geste.distance);
  }, { passive: false });

  element.addEventListener("touchend", () => terminer(false));
  element.addEventListener("touchcancel", () => terminer(true));
}
