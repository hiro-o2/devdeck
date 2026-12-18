# DevDeck

Cinq minutes par jour pour apprendre l'informatique avancée : une carte (algorithmes, systèmes distribués, compilation, sécurité…) et un langage de programmation. Les cartes retournées reviennent en quiz pour ne pas être oubliées.

HTML, CSS et JavaScript sans framework ni étape de build. Aucune ressource externe.

## Tester en local

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. Ouvrir `index.html` directement ne marche pas : les modules JavaScript exigent un serveur.

Pour essayer sur un téléphone connecté au même Wi-Fi : `http://<IP de l'ordinateur>:8000`.

Pour repartir de zéro, dans la console du navigateur : `localStorage.clear()`.

## Ajouter une carte

Ajouter un objet à la liste de `data/cards.json` :

```json
{
  "id": "mon-sujet",
  "titre": "Mon sujet",
  "type": "distribue",
  "rarete": "rare",
  "accroche": "Une phrase qui donne envie de lire.",
  "definition": "Deux phrases au maximum.",
  "en_profondeur": "Premier paragraphe.\n\nDeuxième.\n\nTroisième.",
  "compromis": "Quand l'utiliser, quand l'éviter, face à quoi.",
  "pieges": ["Une erreur classique.", "Une autre."],
  "en_vrai": "Où on le rencontre en production.",
  "exemple": { "langage": "python", "code": "print('réaliste et commenté')" },
  "liens": ["raft", "quorums"],
  "quiz": {
    "question": "Une question qui teste la compréhension ?",
    "choix": ["A", "B", "C", "D"],
    "reponse": 0,
    "explication": "Pourquoi c'est la bonne réponse."
  }
}
```

- `type` : `algorithme`, `structure-de-donnees`, `systeme`, `distribue`, `base-de-donnees`, `architecture`, `securite`, `reseau`, `compilation` ou `framework-api`.
- `rarete` : `commune`, `rare`, `epique` ou `legendaire`, selon la difficulté. Plus une carte est rare, moins elle a de chances de sortir.
- `en_profondeur` : 3 à 5 paragraphes séparés par une ligne vide.
- `exemple` : 25 lignes au maximum. `langage` est l'id d'un langage, ou `sql`.
- `liens` : au moins deux ids existants.
- `reponse` : position du bon choix, à partir de 0. Les choix sont mélangés à l'affichage.

## Ajouter un langage

Ajouter un objet à `data/languages.json`, en prenant une entrée existante pour modèle. À respecter :

- `histoire` : 2 ou 3 paragraphes séparés par une ligne vide.
- `extraits` : exactement trois, dans l'ordre « Hello world idiomatique », fonctionnalité signature, mini-programme. Chacun a un `titre`, un `code` et une `explication`.
- `comparaison` : toujours `"probleme": "fizzbuzz"`, de 1 à 100, pour que tous les langages soient comparables.
- `langages_proches` : au moins un id existant.

Pour colorer ses commentaires, ajouter l'id dans `COMMENTAIRES` (`assets/js/ui/code.js`).

Ne pas renommer l'`id` d'une carte ou d'un langage publié : la progression s'y réfère.

## Lancer le validateur

```bash
python3 _tools/validate.py
```

Il faut Python 3, sans dépendance. Le script contrôle les deux fichiers, liste toutes les erreurs et renvoie le code 1 s'il y en a. Il vérifie la forme, pas l'exactitude des textes ni du code.

## Comment ça marche

- **Tirages** : la date du jour à Paris sert de graine, avec une graine différente pour la carte et le langage. À progression égale, la même date donne le même résultat sur tous les appareils. Ce qui n'est jamais sorti passe en premier.
- **Révision** : une carte revient après 1, 3, 7, 14 puis 30 jours. Une bonne réponse passe à l'intervalle suivant, une erreur ramène à 1 jour. Trois questions par jour au maximum.
- **Série** : un jour compte si l'on retourne la carte ou si l'on marque un langage comme exploré.
- **Sauvegarde** : tout est dans le `localStorage`, sous la clé `devdeck:v2`. La série et ses dates sont reprises de `devdeck:v1` si elle existe. L'onglet Profil permet d'exporter et d'importer.
- **HTTP sur une IP** : tout fonctionne, sauf ce que les navigateurs réservent à HTTPS, c'est-à-dire le cache hors ligne et l'inclinaison du téléphone. Les reflets suivent alors le doigt, et la copie de code passe par une méthode de repli.
- **Mouvement** : tout est coupé si l'appareil demande de réduire les animations.

## Structure

```
index.html              page unique
manifest.json, sw.js    installation et cache hors ligne
assets/css/
  base.css              variables, navigation, mise en page
  composants.css        chaque composant
  animations.css        tout le mouvement
assets/js/
  app.js                onglets, historique, démarrage
  dates.js              jours à l'heure de Paris
  storage.js            lecture, écriture, contrôle et migration
  draw.js               tirages du jour et séries
  review.js             révision espacée
  pages/                une page par onglet
  ui/                   composants : carte, langage, code, quiz, relief…
assets/icons/           icônes
data/cards.json         les cartes
data/languages.json     les langages
_tools/validate.py      validateur, non utilisé par le site
```

Si un fichier JavaScript ou CSS est ajouté, l'inscrire aussi dans la liste `FICHIERS` de `sw.js`.

## Mise en ligne

Le dépôt se clone tel quel dans la racine du serveur web. Deux réglages utiles côté serveur :

- bloquer l'accès au dossier `.git`, qui s'y trouve alors aussi ;
- compresser les fichiers JSON (gzip) : les données pèsent environ 650 Ko sans compression.
