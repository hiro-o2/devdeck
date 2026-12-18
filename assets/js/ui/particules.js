// Gerbe de confettis à la sortie d'une carte légendaire. Ce sont les petits
// rectangles que laisse une perforatrice : les trous du motif, éjectés.

import { animationsReduites, h } from "./dom.js";

const NOMBRE = 130;
const DUREE = 2400;     // ms
const GRAVITE = 1500;   // px/s²
const FREIN = 1.6;      // par seconde
const COULEURS = ["#f5c542", "#ffdf7e", "#d99a12", "#fff3c9", "#ff9f6b", "#b794f6"];

const entre = (a, b) => a + Math.random() * (b - a);

export function gerbe(element) {
  if (animationsReduites()) return;
  const { left, top, width, height } = element.getBoundingClientRect();
  const toile = h("canvas", { class: "particules", "aria-hidden": "true" });
  const densite = Math.min(devicePixelRatio || 1, 2);
  toile.width = innerWidth * densite;
  toile.height = innerHeight * densite;
  document.body.append(toile);
  const dessin = toile.getContext("2d");
  dessin.scale(densite, densite);

  const grains = Array.from({ length: NOMBRE }, () => {
    const angle = entre(-Math.PI, 0); // vers le haut
    const vitesse = entre(260, 980);
    return {
      x: left + width / 2 + entre(-width, width) * 0.3,
      y: top + height / 2,
      vx: Math.cos(angle) * vitesse * 0.8,
      vy: Math.sin(angle) * vitesse,
      tour: entre(0, 6.3), rotation: entre(-9, 9),
      taille: entre(5, 10),
      couleur: COULEURS[Math.floor(Math.random() * COULEURS.length)],
    };
  });

  const debut = performance.now();
  let avant = debut;
  function image(maintenant) {
    const dt = Math.min((maintenant - avant) / 1000, 0.04);
    const age = (maintenant - debut) / DUREE;
    avant = maintenant;
    if (age >= 1) return toile.remove();
    dessin.clearRect(0, 0, innerWidth, innerHeight);
    dessin.globalAlpha = Math.min(1, (1 - age) * 2.5);
    for (const g of grains) {
      g.vx -= g.vx * FREIN * dt;
      g.vy += (GRAVITE - g.vy * FREIN) * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.tour += g.rotation * dt;
      dessin.save();
      dessin.translate(g.x, g.y);
      dessin.rotate(g.tour);
      dessin.scale(1, Math.cos(g.tour * 1.7)); // le papier pivote sur lui-même
      dessin.fillStyle = g.couleur;
      dessin.fillRect(-g.taille / 3, -g.taille / 2, g.taille / 1.5, g.taille);
      dessin.restore();
    }
    requestAnimationFrame(image);
  }
  requestAnimationFrame(image);
}
