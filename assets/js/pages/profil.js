// Onglet « Profil » : série, statistiques, export et import.

import { ajouterJours, enToutesLettres } from "../dates.js";
import { meilleureSerie, serieEnCours } from "../draw.js";
import { INTERVALLES } from "../review.js";
import { lireSauvegarde } from "../storage.js";
import { rarete } from "../ui/carte.js";
import { h, pluriel } from "../ui/dom.js";
import { icone } from "../ui/icones.js";
import { RARETES } from "../ui/libelles.js";
import { accordNecessaire, demanderAccord } from "../ui/relief.js";

const JOURS_AFFICHES = 28;

/** Les quatre dernières semaines, remplies les jours d'activité. */
function calendrier(jours, date) {
  const faits = new Set(jours);
  const cases = Array.from({ length: JOURS_AFFICHES }, (_, i) => ajouterJours(date, i + 1 - JOURS_AFFICHES));
  const nombre = cases.filter((j) => faits.has(j)).length;
  return h("div", { class: "calendrier", role: "img",
    "aria-label": `Actif ${pluriel(nombre, "jour")} sur les ${JOURS_AFFICHES} derniers` },
    cases.map((j) => h("i", { class: faits.has(j) ? "fait" : null,
      title: enToutesLettres(j, { day: "numeric", month: "long" }) })));
}

function exporter(ctx) {
  const contenu = new Blob([JSON.stringify(ctx.etat, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(contenu);
  const lien = h("a", { href: url, download: `devdeck-${ctx.date()}.json` });
  document.body.append(lien);
  lien.click();
  lien.remove();
  // Laisse au navigateur le temps de lancer le téléchargement
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  ctx.annoncer("Sauvegarde exportée.");
}

const resume = ({ collection, langages, jours }) => [
  pluriel(Object.keys(collection).length, "carte"),
  pluriel(Object.keys(langages).length, "langage"),
  pluriel(jours.length, "jour"),
].join(", ");

async function importer(ctx, champ) {
  const fichier = champ.files[0];
  if (!fichier) return;
  const etat = lireSauvegarde(await fichier.text().catch(() => ""));
  champ.value = ""; // permet de choisir deux fois le même fichier
  if (!etat) return ctx.annoncer("Ce fichier n'est pas une sauvegarde DevDeck valide.");
  const question = `Remplacer votre progression (${resume(ctx.etat)}) par celle du fichier (${resume(etat)}) ?`;
  if (ctx.etat.jours.length && !confirm(question)) return;
  ctx.remplacerEtat(etat);
  ctx.annoncer("Progression importée.");
}

const statistique = (valeur, nom) =>
  h("li", {}, h("strong", {}, valeur), h("span", {}, nom));

function panneauInclinaison(ctx) {
  const bouton = h("button", { class: "bouton", type: "button", onclick: async () => {
    const accorde = await demanderAccord();
    bouton.disabled = accorde;
    ctx.annoncer(accorde ? "Les cartes épiques et légendaires suivent le téléphone." : "Accès refusé.");
  } }, "Activer l'inclinaison");
  return h("section", { class: "panneau" }, h("h2", {}, "Reflets"),
    h("p", { class: "discret" }, "Les cartes holographiques peuvent réagir aux mouvements du téléphone."), bouton);
}

export function afficher(racine, ctx) {
  const date = ctx.date();
  const { jours, quiz, collection } = ctx.etat;
  const serie = serieEnCours(jours, date);
  const possedees = ctx.cartes.filter((c) => ctx.possede(c.id));
  const vus = ctx.langages.filter((l) => ctx.vu(l.id));
  const explores = vus.filter((l) => ctx.etat.langages[l.id].explore);
  const ancrees = possedees.filter((c) => collection[c.id].etape === INTERVALLES.length - 1);

  const repartition = Object.keys(RARETES).map((r) => {
    const total = ctx.cartes.filter((c) => c.rarete === r).length;
    const n = possedees.filter((c) => c.rarete === r).length;
    return h("li", { "data-rarete": r }, rarete(r),
      h("span", { class: "compte" }, `${n}/${total}`),
      h("span", { class: "jauge", "--part": String(total ? n / total : 0) }));
  });

  const champ = h("input", { type: "file", accept: ".json,application/json", hidden: true,
    onchange: () => importer(ctx, champ) });

  racine.replaceChildren(
    h("header", { class: "entete" }, h("h1", {}, "Profil")),
    h("div", { class: "profil" },
      h("section", { class: "panneau panneau-serie" },
        h("h2", { class: "invisible" }, "Série"),
        h("p", { class: "serie" }, icone("serie"), h("strong", {}, serie),
          serie > 1 ? "jours de suite" : "jour de suite"),
        calendrier(jours, date),
        h("p", { class: "discret" }, `Record : ${pluriel(meilleureSerie(jours), "jour")}`)),
      h("section", { class: "panneau" }, h("h2", {}, "Statistiques"),
        h("ul", { class: "statistiques" },
          statistique(`${possedees.length}/${ctx.cartes.length}`, "cartes retournées"),
          statistique(ancrees.length, ancrees.length > 1 ? "cartes ancrées" : "carte ancrée"),
          statistique(`${explores.length}/${vus.length}`, "langages explorés"),
          statistique(quiz.total ? `${Math.round((100 * quiz.justes) / quiz.total)} %` : "–",
            quiz.total ? `de réussite sur ${pluriel(quiz.total, "question")}` : "de réussite aux quiz"))),
      h("section", { class: "panneau" },
        h("h2", {}, "Raretés"), h("ul", { class: "repartition" }, repartition)),
      accordNecessaire() && panneauInclinaison(ctx),
      h("section", { class: "panneau" },
        h("h2", {}, "Sauvegarde"),
        h("p", { class: "discret" },
          "Votre progression reste dans ce navigateur. Exportez-la pour la garder en lieu sûr ou changer d'appareil."),
        h("div", { class: "actions" },
          h("button", { class: "bouton", type: "button", onclick: () => champ.click() },
            icone("importer"), "Importer"),
          h("button", { class: "bouton principal", type: "button", onclick: () => exporter(ctx) },
            icone("exporter"), "Exporter"), champ)),
      h("p", { class: "discret secret" },
        "Le motif de chaque carte est son titre, perforé en binaire. Celui du dos est la date du jour.")));
}
