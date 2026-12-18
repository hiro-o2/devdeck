// Mini-colorateur syntaxique : commentaires, textes, nombres et mots-clés.
// Il ne comprend pas la grammaire des langages, il repère des motifs.

import { h } from "./dom.js";

const DIESE = String.raw`#.*`;
const BARRES = String.raw`\/\/.*|\/\*[\s\S]*?\*\/`;
const TIRETS = String.raw`--.*`;

// Forme des commentaires, par langage
const COMMENTAIRES = {
  python: DIESE, bash: DIESE, ruby: DIESE, elixir: DIESE, julia: DIESE,
  nix: DIESE, makefile: DIESE, dockerfile: DIESE, graphql: DIESE, text: String.raw`^#.*`,
  javascript: BARRES, jsx: BARRES, c: BARRES, rust: BARRES, zig: BARRES,
  gleam: BARRES, dart: BARRES, protobuf: BARRES, wgsl: BARRES,
  sql: TIRETS, lua: TIRETS, haskell: TIRETS, elm: TIRETS,
  prolog: "%.*", erlang: "%.*", lisp: ";.*", wasm: ";;.*", apl: "⍝.*",
  forth: String.raw`\\ .*|\( [^)]*\)`, tla: String.raw`\\\*.*`, cobol: String.raw`\*>.*`,
  smalltalk: String.raw`"[^"]*"`,
  html: String.raw`<!--[\s\S]*?-->|\/\/.*`, astro: String.raw`<!--[\s\S]*?-->|\/\/.*`,
};

// Un vocabulaire commun suffit : les extraits sont courts
const MOTS = new Set(`
  abstract and as async await begin break case catch class comptime const continue def defmodule
  defun del do echo elif else end enum except export extends extern false final finally fn
  for from func function if implementation import impl in is lambda let local loop match message
  module mut new nil None not null of or override pub raise receive return returns rpc self
  service static stream struct super switch syntax then this throw true True False try type
  undefined use val var void when where while with yield
  SELECT FROM WHERE GROUP BY ORDER HAVING LIMIT COUNT AVG ROUND CREATE TABLE INSERT INTO VALUES
  AS AND DESC ALL TEXT RUN COPY CMD WORKDIR MODULE VARIABLE DIVISION SECTION PROCEDURE PIC VALUE
  MULTIPLY DISPLAY STOP query sudo git curl tmux ffmpeg rg dig
`.trim().split(/\s+/));

const TEXTES = String.raw`"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|` + "`(?:\\\\.|[^`\\\\])*`";
const NOMBRES = String.raw`\b(?:0x[\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:e-?\d+)?)\b`;

function construireRegex(langage) {
  const commentaire = COMMENTAIRES[langage] ?? "(?!)"; // (?!) ne correspond jamais
  // En prose et en Brainfuck, une apostrophe n'ouvre pas un texte
  const textes = ["text", "brainfuck"].includes(langage) ? "(?!)" : TEXTES;
  return new RegExp(
    `(?<com>${commentaire})|(?<txt>${textes})|(?<nb>${NOMBRES})|(?<mot>[A-Za-z_]\\w*)`, "gm");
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
      : MOTS.has(mot) && langage !== "brainfuck" && langage !== "text" ? "c-mot" : null;
    if (!classe) continue;
    noeuds.push(code.slice(position, resultat.index), h("span", { class: classe }, resultat[0]));
    position = resultat.index + resultat[0].length;
  }
  noeuds.push(code.slice(position));
  return noeuds;
}

/** Bloc de code complet. Il défile en interne, jamais la page. */
export const blocCode = ({ langage, code }) =>
  h("figure", { class: "code" },
    h("figcaption", {}, langage),
    h("pre", { tabindex: "0", role: "region", "aria-label": `Exemple de code ${langage}` },
      h("code", {}, colorer(code, langage))));
