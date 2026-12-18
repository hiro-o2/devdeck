// Onglet « Révision » : quiz des cartes dont l'intervalle est écoulé.

import { ajouterJours, ecartEnJours, enToutesLettres } from "../dates.js";
import { hasard } from "../draw.js";
import { cartesARevoir, noterReponse, prochaineRevision, QUESTIONS_PAR_JOUR } from "../review.js";
import { focaliser, h, pluriel } from "./dom.js";
import { icone } from "./icones.js";
import { TYPES } from "./libelles.js";

const entete = (droite) =>
  h("header", { class: "entete" }, h("h1", {}, "Révision"), droite);

/** « demain » ou « dans 5 jours ». */
function delai(date, cible) {
  const ecart = ecartEnJours(date, cible);
  return ecart <= 1 ? "demain" : `dans ${pluriel(ecart, "jour")}`;
}

function rienAFaire(ctx, date) {
  const faites = ctx.etat.revision.date === date ? ctx.etat.revision.faites : 0;
  const prochaine = prochaineRevision(ctx.etat, ctx.parId);
  if (!prochaine) {
    return { titre: "Rien à réviser pour l'instant",
      texte: "Retournez votre première carte : elle reviendra ici en question dès demain." };
  }
  // Quota atteint : s'il reste des cartes en retard, elles attendent demain
  const quand = prochaine <= date ? ajouterJours(date, 1) : prochaine;
  const suite = `Prochaine question ${delai(date, quand)}, ${enToutesLettres(quand)}.`;
  return faites > 0
    ? { titre: "C'est tout pour aujourd'hui", texte: `${pluriel(faites, "question")} sur ${QUESTIONS_PAR_JOUR} au maximum. ${suite}` }
    : { titre: "Vous êtes à jour", texte: suite };
}

function afficherRepos(racine, ctx, date) {
  const { titre, texte } = rienAFaire(ctx, date);
  racine.replaceChildren(entete(null),
    h("div", { class: "repos" },
      h("div", { class: "repos-icone" }, icone("revision")),
      h("h2", {}, titre), h("p", {}, texte)),
    h("button", { class: "bouton", type: "button",
      onclick: () => ctx.aller(prochaineRevision(ctx.etat, ctx.parId) ? "collection" : "aujourdhui") },
      prochaineRevision(ctx.etat, ctx.parId) ? "Relire mes cartes" : "Voir la carte du jour"));
}

/** Mélange les choix, pour ne pas retenir une position plutôt qu'une réponse. */
function melangerChoix({ choix, reponse }, graine) {
  return choix
    .map((texte, i) => ({ texte, juste: i === reponse, ordre: hasard(`${graine}:${i}`) }))
    .sort((a, b) => a.ordre - b.ordre);
}

export function afficher(racine, ctx) {
  const date = ctx.date();
  const [carte, ...suivantes] = cartesARevoir(ctx.etat, ctx.parId, date);
  if (!carte) return afficherRepos(racine, ctx, date);

  const suite = h("div", { class: "correction", role: "status" });
  const boutons = melangerChoix(carte.quiz, `${date}:${carte.id}`).map(({ texte, juste }) => {
    const bouton = h("button", { class: "choix", type: "button",
      onclick: () => repondre(bouton, juste) }, h("span", {}, texte));
    bouton.estJuste = juste;
    return bouton;
  });

  function marquer(bouton, classe, nomIcone, mention) {
    bouton.classList.add(classe);
    bouton.append(icone(nomIcone), h("span", { class: "invisible" }, mention));
  }

  function repondre(choisi, juste) {
    noterReponse(ctx.etat, carte.id, juste, date);
    ctx.sauver();
    for (const b of boutons) {
      b.disabled = true;
      if (b.estJuste) marquer(b, "juste", "juste", "Bonne réponse");
    }
    if (!juste) marquer(choisi, "faux", "faux", "Votre réponse");

    const retour = delai(date, ctx.etat.collection[carte.id].prochaine);
    const suivante = h("button", { class: "bouton principal", type: "button",
      onclick: () => { ctx.rafraichir(); scrollTo(0, 0); focaliser(racine.querySelector("h2")); } },
      suivantes.length ? "Question suivante" : "Terminer");
    suite.replaceChildren(
      h("p", {}, h("strong", {}, juste ? "Bonne réponse." : "Pas cette fois."),
        ` « ${carte.titre} » reviendra ${retour}.`),
      h("div", { class: "actions" },
        h("button", { class: "bouton", type: "button", onclick: () => ctx.ouvrirFiche(carte.id) },
          "Relire la carte"),
        suivante));
    suivante.focus({ preventScroll: true });
    suite.scrollIntoView({ block: "nearest" });
  }

  racine.replaceChildren(
    entete(h("p", { class: "total" }, pluriel(suivantes.length + 1, "question"))),
    h("div", { class: "quiz", "data-type": carte.type },
      h("div", { class: "question" },
        h("p", { class: "type" }, icone(carte.type), TYPES[carte.type]),
        h("h2", {}, carte.quiz.question)),
      h("div", { class: "liste-choix" }, boutons), suite));
}
