// Outils de dates. Partout dans l'application, un jour est une chaîne
// « AAAA-MM-JJ » calculée à l'heure de Paris, quel que soit l'appareil.

const FUSEAU = "Europe/Paris";
const JOUR_MS = 86_400_000;

// Le format suédois produit directement AAAA-MM-JJ
const formatJour = new Intl.DateTimeFormat("sv-SE", {
  timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit",
});
const formatHeure = new Intl.DateTimeFormat("fr-FR", {
  timeZone: FUSEAU, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

const enUTC = (jour) => Date.parse(`${jour}T00:00:00Z`);

export const aujourdhui = (maintenant = new Date()) => formatJour.format(maintenant);

/** Ajoute (ou retire) des jours à une date. */
export function ajouterJours(jour, nombre) {
  return new Date(enUTC(jour) + nombre * JOUR_MS).toISOString().slice(0, 10);
}

/** Nombre de jours entre deux dates (positif si b est après a). */
export const ecartEnJours = (a, b) => Math.round((enUTC(b) - enUTC(a)) / JOUR_MS);

/** Vrai si la valeur est une date réelle au format AAAA-MM-JJ. */
export function estJourValide(valeur) {
  if (typeof valeur !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return false;
  const ms = enUTC(valeur);
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(valeur);
}

/** Date lisible, par exemple « vendredi 18 décembre ». */
export function enToutesLettres(jour, options = { weekday: "long", day: "numeric", month: "long" }) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...options }).format(enUTC(jour));
}

/** Temps restant avant minuit à Paris, par exemple « 5 h 12 ». */
export function avantMinuit(maintenant = new Date()) {
  const [heures, minutes] = formatHeure.format(maintenant).split(":").map(Number);
  const reste = 24 * 60 - (heures * 60 + minutes);
  const h = Math.floor(reste / 60);
  const m = reste % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}
