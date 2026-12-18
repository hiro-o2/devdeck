// Onglet « Révision » : quiz des cartes dont l'intervalle est écoulé.

import { ajouterJours, ecartEnJours, enToutesLettres } from "../dates.js";
import { cartesARevoir, noterReponse, prochaineRevision, QUESTIONS_PAR_JOUR } from "../review.js";
import { focaliser, h, pluriel } from "../ui/dom.js";
import { icone } from "../ui/icones.js";
import { quiz } from "../ui/quiz.js";

const entete = (droite) =>
  h("header", { class: "entete" }, h("h1", {}, "Révision"), droite);

/** « demain » ou « dans 5 jours ». */
function delai(date, cible) {
  const ecart = ecartEnJours(date, cible);
  return ecart <= 1 ? "demain" : `dans ${pluriel(ecart, "jour")}`;
}

function afficherRepos(racine, ctx, date) {
  const faites = ctx.etat.revision.date === date ? ctx.etat.revision.faites : 0;
  const prochaine = prochaineRevision(ctx.etat, ctx.cartesParId);
  let titre = "Rien à réviser pour l'instant";
  let texte = "Retournez votre première carte : elle reviendra ici en question dès demain.";
  if (prochaine) {
    // Quota atteint : s'il reste des cartes en retard, elles attendent demain
    const quand = prochaine <= date ? ajouterJours(date, 1) : prochaine;
    titre = faites ? "C'est tout pour aujourd'hui" : "Vous êtes à jour";
    texte = (faites ? `${pluriel(faites, "question")} sur ${QUESTIONS_PAR_JOUR} au maximum. ` : "")
      + `Prochaine question ${delai(date, quand)}, ${enToutesLettres(quand)}.`;
  }
  racine.replaceChildren(entete(null),
    h("div", { class: "repos" },
      h("div", { class: "repos-icone" }, icone("revision")),
      h("h2", {}, titre), h("p", {}, texte),
      h("button", { class: "bouton", type: "button",
        onclick: () => ctx.aller(prochaine ? "collection" : "carte") },
        prochaine ? "Relire mes cartes" : "Voir la carte du jour")));
}

export function afficher(racine, ctx) {
  const date = ctx.date();
  const [carte, ...suivantes] = cartesARevoir(ctx.etat, ctx.cartesParId, date);
  if (!carte) return afficherRepos(racine, ctx, date);

  const surReponse = (juste) => {
    noterReponse(ctx.etat, carte.id, juste, date);
    ctx.sauver();
    const retour = delai(date, ctx.etat.collection[carte.id].prochaine);
    return {
      message: `« ${carte.titre} » reviendra ${retour}.`,
      actions: [
        h("button", { class: "bouton", type: "button", onclick: () => ctx.ouvrirCarte(carte.id) },
          "Relire la carte"),
        h("button", { class: "bouton principal", type: "button", onclick: () => {
          ctx.rafraichir();
          scrollTo(0, 0);
          focaliser(racine.querySelector("h2"));
        } }, suivantes.length ? "Question suivante" : "Terminer"),
      ],
    };
  };

  racine.replaceChildren(
    entete(h("p", { class: "total" }, pluriel(suivantes.length + 1, "question"))),
    quiz(carte, `${date}:${carte.id}`, surReponse));
}
