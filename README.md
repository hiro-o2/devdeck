# DevDeck

Une carte par jour pour découvrir un sujet informatique que l'on n'aurait pas croisé par hasard. On la retourne, on la collectionne, et elle revient en quiz pour ne pas l'oublier.

HTML, CSS et JavaScript sans framework ni étape de build. Aucune ressource externe.

## Tester en local

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. Ouvrir `index.html` directement ne marche pas : les modules JavaScript exigent un serveur.

Pour essayer sur un téléphone connecté au même Wi-Fi : `http://<IP de l'ordinateur>:8000`.

Pour repartir de zéro, dans la console du navigateur : `localStorage.removeItem("devdeck:v1")`.

## Ajouter une carte

Ajouter un objet à la liste de `data/cards.json` :

```json
{
  "id": "mon-sujet",
  "titre": "Mon sujet",
  "type": "concept",
  "rarete": "rare",
  "annee": 2011,
  "accroche": "Une phrase qui donne envie de lire.",
  "definition": "Une ou deux phrases simples.",
  "utilite": "À quoi ça sert, avec un cas réel.",
  "exemple": { "langage": "python", "code": "print('court et commenté')" },
  "anecdote": "Origine ou histoire.",
  "liens": ["hash", "git"],
  "quiz": {
    "question": "Une question compréhensible sans voir la carte ?",
    "choix": ["A", "B", "C", "D"],
    "reponse": 0
  }
}
```

- `type` : `langage`, `framework`, `api`, `concept`, `outil`, `protocole` ou `culture`.
- `rarete` : `commune`, `rare`, `epique` ou `legendaire`. Plus une carte est rare, moins elle a de chances de sortir.
- `exemple` : 15 lignes au maximum, facultatif pour le type `culture`.
- `liens` : au moins deux ids existants.
- `reponse` : position du bon choix, à partir de 0. Les choix sont mélangés à l'affichage.

Ne pas renommer l'`id` d'une carte publiée : la progression des joueurs s'y réfère.

Pour colorer les commentaires d'un nouveau langage, compléter `COMMENTAIRES` dans `assets/js/ui/code.js`.

## Lancer le validateur

```bash
python3 _tools/validate.py
```

Il faut Python 3, sans dépendance. Le script liste toutes les erreurs et renvoie le code 1 s'il y en a.

## Comment ça marche

- **Tirage** : la date du jour à Paris sert de graine. À collection égale, la même date donne la même carte sur tous les appareils. Les cartes jamais tirées passent en premier ; quand tout est collectionné, d'anciennes cartes ressortent.
- **Révision** : une carte revient après 1, 3, 7, 14 puis 30 jours. Une bonne réponse passe à l'intervalle suivant, une erreur ramène à 1 jour. Trois questions par jour au maximum.
- **Sauvegarde** : tout est dans le `localStorage` du navigateur, sous la clé `devdeck:v1`. L'onglet Profil permet d'exporter et d'importer.
- **Hors ligne** : le service worker ne s'active qu'en HTTPS ou sur localhost. En HTTP sur une IP, le site marche normalement, sans cache hors ligne.

## Structure

```
index.html            page unique
manifest.json, sw.js  installation et cache hors ligne
assets/css/style.css  tout le style
assets/js/
  app.js              onglets, historique, démarrage
  dates.js            jours à l'heure de Paris
  storage.js          lecture, écriture et contrôle de la progression
  draw.js             tirage du jour et séries
  review.js           révision espacée
  ui/                 une vue ou un composant par fichier
assets/icons/         icônes
data/cards.json       les cartes
_tools/validate.py    validateur, non utilisé par le site
```

Si un fichier JavaScript est ajouté, l'inscrire aussi dans la liste `FICHIERS` de `sw.js`.

## Mise en ligne

Le dépôt se clone tel quel dans la racine du serveur web. Le dossier `.git` s'y trouve alors aussi : pensez à en bloquer l'accès dans la configuration du serveur.
