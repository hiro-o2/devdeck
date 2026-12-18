// Une question à quatre choix, suivie de son explication.

import { hasard } from "../draw.js";
import { h } from "./dom.js";
import { icone } from "./icones.js";
import { TYPES } from "./libelles.js";

/** Mélange les choix, pour ne pas retenir une position plutôt qu'une réponse. */
function melanger({ choix, reponse }, graine) {
  return choix
    .map((texte, i) => ({ texte, juste: i === reponse, ordre: hasard(`${graine}:${i}`) }))
    .sort((a, b) => a.ordre - b.ordre);
}

function marquer(bouton, classe, mention) {
  bouton.classList.add(classe);
  bouton.append(icone(classe), h("span", { class: "invisible" }, mention));
}

/**
 * surReponse(juste) est appelé une fois la réponse donnée. Il renvoie
 * { message, actions } : ce qu'il faut afficher sous l'explication.
 */
export function quiz(carte, graine, surReponse) {
  const correction = h("div", { class: "correction", role: "status" });
  const boutons = melanger(carte.quiz, graine).map(({ texte, juste }) => {
    const bouton = h("button", { class: "choix", type: "button", onclick: () => repondre(bouton, juste) },
      h("span", {}, texte));
    return Object.assign(bouton, { estJuste: juste });
  });

  function repondre(choisi, juste) {
    for (const b of boutons) {
      b.disabled = true;
      if (b.estJuste) marquer(b, "juste", "Bonne réponse");
    }
    if (!juste) marquer(choisi, "faux", "Votre réponse");
    const { message, actions } = surReponse(juste);
    correction.replaceChildren(
      h("p", { class: "verdict" }, juste ? "Bonne réponse" : "Pas cette fois"),
      h("p", {}, carte.quiz.explication),
      h("p", { class: "discret" }, message),
      h("div", { class: "actions" }, actions));
    actions.at(-1).focus({ preventScroll: true });
    correction.scrollIntoView({ block: "nearest" });
  }

  return h("div", { class: "quiz", "data-type": carte.type },
    h("div", { class: "question" },
      h("p", { class: "type" }, icone(carte.type), TYPES[carte.type]),
      h("h2", {}, carte.quiz.question)),
    h("div", { class: "liste-choix" }, boutons), correction);
}
