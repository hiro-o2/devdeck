// Bloc de code : mini-colorateur syntaxique et bouton « Copier ».
// Le colorateur ne comprend pas la grammaire des langages, il repère des motifs.

import { h } from "./dom.js";
import { icone } from "./icones.js";

const BARRES = String.raw`\/\/.*|\/\*[\s\S]*?\*\/`;
const DIESE = String.raw`#.*`;
const TIRETS = String.raw`--.*`;
const POURCENT = "%.*";
const POINT_VIRGULE = ";.*";

// Forme des commentaires, par langage
const COMMENTAIRES = {
  ...pour("c cpp csharp java javascript typescript go rust swift kotlin scala dart zig odin d gleam groovy chapel pony koka", BARRES),
  ...pour("python ruby perl elixir julia nim awk r crystal raku roc mojo uiua", DIESE),
  ...pour("haskell idris elm purescript lua sql ada eiffel", TIRETS),
  ...pour("prolog erlang postscript", POURCENT),
  ...pour("common-lisp scheme racket clojure", POINT_VIRGULE),
  php: String.raw`\/\/.*|#.*`,
  fsharp: String.raw`\/\/.*|\(\*[\s\S]*?\*\)`,
  ocaml: String.raw`\(\*[\s\S]*?\*\)`,
  pascal: String.raw`\{[^}]*\}`,
  lean: String.raw`--.*|\/-[\s\S]*?-\/`,
  tcl: String.raw`;#.*|^\s*#.*`,
  smalltalk: String.raw`"[^"]*"`,
  simula: String.raw`![^;]*;`,
  fortran: "!.*",
  factor: "! .*",
  cobol: String.raw`^ {6}\*.*`,
  forth: String.raw`\\ .*|\( [^)]*\)`,
  j: String.raw`NB\..*`,
  apl: "⍝.*",
};

// Ici, l'apostrophe a un autre sens (durée de vie, citation, attribut...) :
// seul un caractère isolé comme 'a' est un texte
const APOSTROPHE_SPECIALE = new Set(
  ("rust haskell ocaml fsharp scala ada idris lean elm purescript common-lisp scheme racket "
  + "clojure tcl forth factor postscript koka uiua java c cpp").split(" "));

// Langages où les mots-clés s'écrivent dans n'importe quelle casse
const SANS_CASSE = new Set("ada cobol fortran pascal simula sql".split(" "));

// Un vocabulaire commun suffit : les extraits sont courts
const MOTS = new Set(`
  abstract actor add and as async await base be begin break case catch class comptime compute cond
  const constructor continue coroutine data declare def default defclass defer define defmacro
  defmethod defmodule defn defstruct defun deriving die display division do doseq effect elif else
  elseif elsif end ensure entry enum evaluate except export extends extends extension extern false
  final finally fn for foreach forall from fun func function given goto grammar group guard handle if
  impl implementation implements import in include inductive inherit inline input instance interface
  into invariant is lambda let letrec limit local loop macro match message method mixin module move
  multi mut mutable my namespace new newtype nil none not null object of on open operator option or
  order otherwise override package perform pic proc procedure program protected protocol pub public
  private raise receive record ref repeat require rescue return returns sealed section select self
  service set spawn static step stop strategy struct sub subroutine subset super switch task template
  then theorem this throw trait true try type typedef typename union unless unsafe until use using
  val value values var variable virtual void when where while with working yield
  False None True SELECT FROM WHERE GROUP BY ORDER HAVING INSERT UPDATE DELETE CREATE TABLE INDEX
  BEGIN COMMIT ROLLBACK AND OR AS ON ANALYZE EXPLAIN
`.trim().split(/\s+/));

const NOMBRES = String.raw`\b(?:0x[\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b`;
const GUILLEMETS = String.raw`"(?:\\.|[^"\\\n])*"`;
const APOSTROPHES = String.raw`'(?:\\.|[^'\\\n])*'`;
const CARACTERE = String.raw`'(?:\\.|[^'\\\n])'`;
const GABARIT = "`(?:\\\\.|[^`\\\\])*`";

function pour(langages, valeur) {
  return Object.fromEntries(langages.split(" ").map((l) => [l, valeur]));
}

function construireRegex(langage) {
  const commentaire = COMMENTAIRES[langage] ?? "(?!)"; // (?!) ne correspond jamais
  const textes = [GUILLEMETS, APOSTROPHE_SPECIALE.has(langage) ? CARACTERE : APOSTROPHES];
  if (["javascript", "typescript", "go"].includes(langage)) textes.push(GABARIT);
  return new RegExp(
    `(?<com>${commentaire})|(?<txt>${textes.join("|")})|(?<nb>${NOMBRES})|(?<mot>[A-Za-z_][\\w-]*)`, "gm");
}

/** Découpe le code en nœuds : textes bruts et éléments colorés. */
export function colorer(code, langage) {
  const noeuds = [];
  let position = 0;
  for (const resultat of code.matchAll(construireRegex(langage))) {
    const { com, txt, nb, mot } = resultat.groups;
    const classe = com !== undefined ? "c-com"
      : txt !== undefined ? "c-txt"
      : nb !== undefined ? "c-nb"
      : MOTS.has(SANS_CASSE.has(langage) ? mot.toLowerCase() : mot) ? "c-mot" : null;
    if (!classe) continue;
    noeuds.push(code.slice(position, resultat.index), h("span", { class: classe }, resultat[0]));
    position = resultat.index + resultat[0].length;
  }
  noeuds.push(code.slice(position));
  return noeuds;
}

/** Copie un texte. Le presse-papiers moderne exige HTTPS : sinon, ancienne méthode. */
async function copier(texte) {
  if (window.isSecureContext && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(texte);
      return true;
    } catch { /* permission refusée : on tente l'autre méthode */ }
  }
  const focus = document.activeElement;
  const zone = h("textarea", { class: "invisible", readonly: true, "aria-hidden": "true" });
  zone.value = texte;
  // Dans une fiche ouverte, le reste de la page ne peut pas recevoir le focus
  (document.querySelector("dialog[open]") ?? document.body).append(zone);
  zone.focus({ preventScroll: true });
  zone.setSelectionRange(0, texte.length);
  const reussi = document.execCommand("copy");
  zone.remove();
  focus?.focus({ preventScroll: true });
  return reussi;
}

function boutonCopier(code, etiquette) {
  const texte = h("span", {}, "Copier");
  const bouton = h("button", { class: "copier", type: "button", "aria-label": `Copier : ${etiquette}`,
    onclick: async () => {
      const reussi = await copier(code);
      bouton.classList.toggle("fait", reussi);
      bouton.replaceChild(icone(reussi ? "juste" : "copier"), bouton.firstChild);
      texte.textContent = reussi ? "Copié" : "Échec";
      setTimeout(() => {
        bouton.classList.remove("fait");
        bouton.replaceChild(icone("copier"), bouton.firstChild);
        texte.textContent = "Copier";
      }, 1800);
    } }, icone("copier"), texte);
  return bouton;
}

/**
 * Bloc de code complet. Il défile en interne, jamais la page.
 * « etiquette » distingue ce bloc des autres pour les lecteurs d'écran.
 */
export const blocCode = ({ langage, code, titre, etiquette = `Code ${titre}` }) =>
  h("figure", { class: "code" },
    h("figcaption", {}, h("span", {}, titre), boutonCopier(code, etiquette)),
    h("pre", { tabindex: "0", role: "region", "aria-label": etiquette },
      h("code", {}, colorer(code, langage))));
