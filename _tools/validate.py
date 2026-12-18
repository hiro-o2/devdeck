#!/usr/bin/env python3
"""Vérifie data/cards.json et data/languages.json.

Utilisation : python3 _tools/validate.py
Python 3 seul, sans dépendance. Code de sortie 1 en cas d'erreur.
"""

import json
import re
import sys
from collections import Counter
from pathlib import Path

DONNEES = Path(__file__).resolve().parent.parent / "data"

MIN_CARTES, MIN_LANGAGES = 120, 60
MAX_LIGNES = 25
TYPES = {
    "algorithme", "structure-de-donnees", "systeme", "distribue", "base-de-donnees",
    "architecture", "securite", "reseau", "compilation", "framework-api",
}
RARETES = {"commune", "rare", "epique", "legendaire"}
FORMAT_ID = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")

TEXTE, LISTE, ENTIER, OBJET = "texte", "liste de textes", "entier", "objet"
CARTE = {
    "id": TEXTE, "titre": TEXTE, "type": TEXTE, "rarete": TEXTE, "accroche": TEXTE,
    "definition": TEXTE, "en_profondeur": TEXTE, "compromis": TEXTE, "pieges": LISTE,
    "en_vrai": TEXTE, "exemple": OBJET, "liens": LISTE, "quiz": OBJET,
}
LANGAGE = {
    "id": TEXTE, "nom": TEXTE, "annee": ENTIER, "createurs": TEXTE, "paradigmes": LISTE,
    "typage": TEXTE, "execution": TEXTE, "accroche": TEXTE, "histoire": TEXTE,
    "philosophie": TEXTE, "utilise_pour": LISTE, "qui_l_utilise": LISTE, "ecosysteme": LISTE,
    "extraits": "liste", "comparaison": OBJET, "a_savoir": LISTE, "langages_proches": LISTE,
}

erreurs = []


def erreur(ou, message):
    erreurs.append(f"{ou} : {message}")


def est_texte(v):
    return isinstance(v, str) and v.strip() != ""


def est_entier(v):
    return isinstance(v, int) and not isinstance(v, bool)


def conforme(v, genre):
    return {
        TEXTE: lambda: est_texte(v),
        LISTE: lambda: isinstance(v, list) and len(v) > 0 and all(map(est_texte, v)),
        ENTIER: lambda: est_entier(v),
        OBJET: lambda: isinstance(v, dict),
        "liste": lambda: isinstance(v, list) and len(v) > 0,
    }[genre]()


def verifier_champs(ou, objet, modele):
    """Signale les champs absents, mal typés ou inconnus. Renvoie les noms valides."""
    bons = set()
    for champ, genre in modele.items():
        if champ not in objet:
            erreur(ou, f"champ « {champ} » absent")
        elif not conforme(objet[champ], genre):
            erreur(ou, f"champ « {champ} » vide ou incorrect ({genre} attendu)")
        else:
            bons.add(champ)
    for champ in sorted(objet.keys() - modele.keys()):
        erreur(ou, f"champ inconnu « {champ} »")
    return bons


def charger(nom, minimum):
    chemin = DONNEES / nom
    try:
        elements = json.loads(chemin.read_text(encoding="utf-8"))
    except FileNotFoundError:
        erreur(nom, "fichier absent")
        return []
    except (json.JSONDecodeError, UnicodeDecodeError) as e:
        erreur(nom, f"JSON invalide ({e})")
        return []
    if not isinstance(elements, list):
        erreur(nom, "une liste est attendue")
        return []
    if len(elements) < minimum:
        erreur(nom, f"{len(elements)} éléments, {minimum} au minimum")
    return elements


def verifier_ids(nom, elements):
    objets = []
    for rang, e in enumerate(elements, 1):
        if not isinstance(e, dict):
            erreur(f"{nom} n° {rang}", "un objet est attendu")
        elif not est_texte(e.get("id")) or not FORMAT_ID.fullmatch(e["id"]):
            erreur(f"{nom} n° {rang}", "id absent ou mal formé (minuscules, chiffres, tirets)")
        else:
            objets.append(e)
    for id_, n in Counter(e["id"] for e in objets).items():
        if n > 1:
            erreur(id_, f"id utilisé {n} fois dans {nom}")
    return objets, {e["id"] for e in objets}


def verifier_references(ou, refs, ids, minimum, champ):
    if len(refs) < minimum:
        erreur(ou, f"« {champ} » : {minimum} au minimum")
    if len(set(refs)) != len(refs):
        erreur(ou, f"« {champ} » contient un doublon")
    for r in refs:
        if r == ou:
            erreur(ou, f"« {champ} » pointe vers lui-même")
        elif r not in ids:
            erreur(ou, f"« {champ} » : « {r} » n'existe pas")


def verifier_carte(c, ids):
    ou = c["id"]
    bons = verifier_champs(ou, c, CARTE)
    if "type" in bons and c["type"] not in TYPES:
        erreur(ou, f"type inconnu « {c['type']} »")
    if "rarete" in bons and c["rarete"] not in RARETES:
        erreur(ou, f"rareté inconnue « {c['rarete']} »")
    if "en_profondeur" in bons and not 3 <= len(c["en_profondeur"].split("\n\n")) <= 5:
        erreur(ou, "« en_profondeur » : 3 à 5 paragraphes séparés par une ligne vide")
    if "liens" in bons:
        verifier_references(ou, c["liens"], ids, 2, "liens")
    if "exemple" in bons:
        ex = verifier_champs(f"{ou}, exemple", c["exemple"], {"langage": TEXTE, "code": TEXTE})
        if "code" in ex and (n := len(c["exemple"]["code"].split("\n"))) > MAX_LIGNES:
            erreur(ou, f"exemple de {n} lignes, {MAX_LIGNES} au maximum")
    if "quiz" in bons:
        modele = {"question": TEXTE, "choix": LISTE, "reponse": ENTIER, "explication": TEXTE}
        q, quiz = verifier_champs(f"{ou}, quiz", c["quiz"], modele), c["quiz"]
        if "choix" in q and (len(quiz["choix"]) != 4 or len(set(quiz["choix"])) != 4):
            erreur(ou, "quiz : 4 choix différents attendus")
        if "reponse" in q and not 0 <= quiz["reponse"] <= 3:
            erreur(ou, "quiz : « reponse » doit aller de 0 à 3")


def verifier_langage(l, ids):
    ou = l["id"]
    bons = verifier_champs(ou, l, LANGAGE)
    if "annee" in bons and not 1940 <= l["annee"] <= 2100:
        erreur(ou, f"année improbable : {l['annee']}")
    if "histoire" in bons and not 2 <= len(l["histoire"].split("\n\n")) <= 3:
        erreur(ou, "« histoire » : 2 ou 3 paragraphes")
    if "langages_proches" in bons:
        verifier_references(ou, l["langages_proches"], ids, 1, "langages_proches")
    if "extraits" in bons:
        if len(l["extraits"]) != 3:
            erreur(ou, "3 extraits attendus")
        for n, e in enumerate(l["extraits"], 1):
            if isinstance(e, dict):
                verifier_champs(f"{ou}, extrait {n}", e,
                                {"titre": TEXTE, "code": TEXTE, "explication": TEXTE})
            else:
                erreur(ou, f"extrait {n} : un objet est attendu")
    if "comparaison" in bons:
        c = verifier_champs(f"{ou}, comparaison", l["comparaison"],
                            {"probleme": TEXTE, "code": TEXTE})
        if "probleme" in c and l["comparaison"]["probleme"] != "fizzbuzz":
            erreur(ou, "la comparaison porte toujours sur « fizzbuzz »")


def repartition(elements, champ):
    compte = Counter(str(e.get(champ)) for e in elements)
    return ", ".join(f"{k} {n}" for k, n in compte.most_common())


def main():
    cartes, ids_cartes = verifier_ids("cards.json", charger("cards.json", MIN_CARTES))
    langages, ids_langages = verifier_ids(
        "languages.json", charger("languages.json", MIN_LANGAGES))
    for c in cartes:
        verifier_carte(c, ids_cartes)
    for l in langages:
        verifier_langage(l, ids_langages)

    if erreurs:
        print(f"{len(erreurs)} erreur(s) :", *erreurs, sep="\n  ")
        return 1
    print(f"OK : {len(cartes)} cartes et {len(langages)} langages valides.")
    print("  Types   :", repartition(cartes, "type"))
    print("  Raretés :", repartition(cartes, "rarete"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
