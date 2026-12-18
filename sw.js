// Cache hors ligne. Enregistré seulement en contexte sécurisé (voir app.js).
// Stratégie : le réseau d'abord, pour avoir toujours la dernière version ;
// le cache prend le relais quand le réseau manque.

const CACHE = "devdeck-v1"; // à changer si un fichier ci-dessous est supprimé ou renommé

const FICHIERS = [
  "./",
  "./manifest.json",
  "./data/cards.json",
  "./assets/css/style.css",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-192.png",
  "./assets/js/app.js",
  "./assets/js/dates.js",
  "./assets/js/draw.js",
  "./assets/js/review.js",
  "./assets/js/storage.js",
  "./assets/js/ui/annonce.js",
  "./assets/js/ui/aujourdhui.js",
  "./assets/js/ui/carte.js",
  "./assets/js/ui/code.js",
  "./assets/js/ui/collection.js",
  "./assets/js/ui/dom.js",
  "./assets/js/ui/fiche.js",
  "./assets/js/ui/gestes.js",
  "./assets/js/ui/icones.js",
  "./assets/js/ui/libelles.js",
  "./assets/js/ui/motif.js",
  "./assets/js/ui/profil.js",
  "./assets/js/ui/revision.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  // Le stockage de cache est partagé par tout le domaine : on ne supprime que les nôtres
  e.waitUntil(caches.keys()
    .then((noms) => Promise.all(
      noms.filter((n) => n.startsWith("devdeck-") && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function reseauPuisCache(requete) {
  const cache = await caches.open(CACHE);
  try {
    const reponse = await fetch(requete);
    if (reponse.ok) await cache.put(requete, reponse.clone());
    return reponse;
  } catch (erreur) {
    const copie = await cache.match(requete, { ignoreSearch: true });
    if (copie) return copie;
    throw erreur;
  }
}

self.addEventListener("fetch", (e) => {
  const memeSite = new URL(e.request.url).origin === location.origin;
  if (e.request.method === "GET" && memeSite) e.respondWith(reseauPuisCache(e.request));
});
