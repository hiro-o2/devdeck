// Inclinaison 3D des cartes et reflet holographique.
// Tout élément [data-relief] penche vers le doigt ou la souris. S'il contient
// des calques .holo et .eclat, ils glissent en sens inverse, comme un reflet.
// Un seul écouteur pour toute la page, une seule boucle, qui s'arrête au repos.

import { animationsReduites } from "./dom.js";

const ANGLE = 9;        // degrés au bord de la carte
const SOUPLESSE = 0.14; // part du chemin parcourue à chaque image
const suivis = new Map(); // élément -> { x, y, force, cx, cy, cf }
let boucle = null;

const borner = (v) => Math.max(-1, Math.min(1, v));

function dessiner(el, { x, y, force }) {
  const angle = el.dataset.relief === "leger" ? ANGLE * 0.7 : ANGLE;
  el.style.transform =
    `perspective(900px) rotateX(${-y * angle}deg) rotateY(${x * angle}deg)`;
  const holo = el.querySelector(".holo");
  if (!holo) return;
  holo.style.transform = `translate(${x * 24}%, ${y * 24}%)`;
  holo.style.opacity = 0.45 + force * 0.5;
  const eclat = el.querySelector(".eclat");
  eclat.style.transform = `translate(${x * 45}%, ${y * 45}%)`;
  eclat.style.opacity = force * 0.8;
}

function effacer(el) {
  for (const e of [el, ...el.querySelectorAll(".holo, .eclat")]) {
    e.style.transform = "";
    e.style.opacity = "";
  }
}

function image() {
  for (const [el, s] of suivis) {
    s.x += (s.cx - s.x) * SOUPLESSE;
    s.y += (s.cy - s.y) * SOUPLESSE;
    s.force += (s.cf - s.force) * SOUPLESSE;
    const auRepos = s.cf === 0 && Math.abs(s.x) + Math.abs(s.y) + s.force < 0.01;
    if (auRepos || !el.isConnected) {
      effacer(el);
      suivis.delete(el);
    } else {
      dessiner(el, s);
    }
  }
  boucle = suivis.size ? requestAnimationFrame(image) : null;
}

function viser(el, x, y, force = 1) {
  const s = suivis.get(el) ?? { x: 0, y: 0, force: 0 };
  Object.assign(s, { cx: borner(x), cy: borner(y), cf: force });
  suivis.set(el, s);
  boucle ??= requestAnimationFrame(image);
}

/** Les cartes autres que « sauf » reviennent à plat. */
function relacher(sauf = null) {
  for (const [el, s] of suivis) if (el !== sauf) Object.assign(s, { cx: 0, cy: 0, cf: 0 });
}

function surPointeur(e) {
  const el = e.target.closest?.("[data-relief]");
  relacher(el);
  if (!el || animationsReduites()) return;
  const r = el.getBoundingClientRect();
  viser(el, ((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
}

/* ---------- Gyroscope ---------- */

let repos = null; // position du téléphone au départ, prise comme horizontale

function surOrientation({ beta, gamma }) {
  if (beta === null || gamma === null || document.hidden || animationsReduites()) return;
  repos ??= { beta, gamma };
  // La référence suit lentement la main, pour rester juste si l'on change de posture
  repos.beta += (beta - repos.beta) * 0.01;
  repos.gamma += (gamma - repos.gamma) * 0.01;
  const zone = document.querySelector("dialog[open]") ?? document.querySelector("main");
  const carte = zone?.querySelector("[data-relief]:has(.holo)");
  if (carte?.closest("[inert]") === null) {
    viser(carte, (gamma - repos.gamma) / 22, (beta - repos.beta) / 22, 0.7);
  }
}

const capteur = window.isSecureContext ? window.DeviceOrientationEvent : undefined;

/** iOS demande un accord explicite, à obtenir pendant un appui. */
export const accordNecessaire = () => typeof capteur?.requestPermission === "function";

export async function demanderAccord() {
  const accorde = await capteur.requestPermission().catch(() => "denied") === "granted";
  if (accorde) addEventListener("deviceorientation", surOrientation);
  return accorde;
}

export function activerRelief() {
  const options = { passive: true };
  document.addEventListener("pointerdown", surPointeur, options);
  document.addEventListener("pointermove", surPointeur, options);
  for (const fin of ["pointerup", "pointercancel"]) {
    document.addEventListener(fin, (e) => { if (e.pointerType !== "mouse") relacher(); }, options);
  }
  document.documentElement.addEventListener("pointerleave", () => relacher(), options);
  if (capteur && !accordNecessaire()) addEventListener("deviceorientation", surOrientation);
}
