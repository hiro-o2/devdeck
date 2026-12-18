// Fiche : panneau qui monte du bas, à fermer d'un glissement. Elle montre une
// carte ou un langage.

import { animationsReduites, focaliser, h } from "./dom.js";
import { suivreGlissement } from "./gestes.js";
import { icone } from "./icones.js";

/** Crée la fiche. surFermer et surRetour sont appelés quand l'utilisateur le demande. */
export function creerFiche({ surFermer, surRetour }) {
  const contenu = h("div", { class: "fiche-contenu" });
  const retour = h("button", { class: "bouton", type: "button", onclick: surRetour },
    icone("retour"), "Retour");
  const panneau = h("div", { class: "fiche-panneau" },
    h("div", { class: "poignee", "aria-hidden": "true" }), contenu,
    h("div", { class: "fiche-actions" }, retour,
      h("button", { class: "bouton principal", type: "button", onclick: surFermer }, "Fermer")));
  const dialogue = h("dialog", { class: "fiche",
    // Échap passe par l'historique, comme les autres façons de fermer
    oncancel: (e) => { e.preventDefault(); surFermer(); },
    onclick: (e) => { if (e.target === dialogue) surFermer(); } }, panneau);
  document.body.append(dialogue);

  const deplacement = (axe, d) =>
    axe === "x" ? `translate(${d}px, 0)` : `translate(0, ${d}px)`;
  let sortie = "translate(0, 100%)";

  suivreGlissement(panneau, {
    // Vers la droite, ou vers le bas si l'on est déjà en haut du contenu
    accepter: (axe, d) => d > 0 && (axe === "x" || contenu.scrollTop <= 0),
    bouger: (axe, d) => { panneau.style.transform = deplacement(axe, Math.max(0, d)); },
    finir: (axe, d, valide) => {
      if (valide && d > 0) {
        sortie = axe === "x" ? "translate(100%, 0)" : "translate(0, 100%)";
        return surFermer();
      }
      const depart = panneau.style.transform;
      panneau.style.transform = "";
      if (!animationsReduites()) {
        panneau.animate([{ transform: depart }, { transform: "none" }], { duration: 200, easing: "ease-out" });
      }
    },
  });

  return {
    /** Affiche des éléments. « profondeur » compte les fiches ouvertes l'une depuis l'autre. */
    ouvrir({ titre, elements, profondeur }) {
      contenu.replaceChildren(...elements);
      contenu.scrollTop = 0;
      retour.hidden = profondeur < 2;
      dialogue.setAttribute("aria-label", titre);
      panneau.style.transform = "";
      if (!dialogue.open) dialogue.showModal();
      focaliser(contenu.querySelector("h2"));
    },

    async fermer() {
      if (!dialogue.open || dialogue.classList.contains("sort")) return;
      dialogue.classList.add("sort");
      if (!animationsReduites()) {
        await panneau.animate(
          [{ transform: panneau.style.transform || "none" }, { transform: sortie }],
          { duration: 220, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
      }
      dialogue.close();
      dialogue.classList.remove("sort");
      for (const animation of panneau.getAnimations()) animation.cancel();
      panneau.style.transform = "";
      sortie = "translate(0, 100%)";
    },
  };
}
