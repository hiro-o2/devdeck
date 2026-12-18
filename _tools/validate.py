#!/usr/bin/env python3
"""Vérifie data/cards.json. Outil de développement, non utilisé par le site.

Usage : python3 _tools/validate.py
Code de sortie : 0 si tout est bon, 1 sinon.
"""

import json
import re
import sys
from collections import Counter
from pathlib import Path

FICHIER = Path(__file__).resolve().parent.parent / "data" / "cards.json"

TYPES = ["langage", "framework", "api", "concept", "outil", "protocole", "culture"]
RARETES = ["commune", "rare", "epique", "legendaire"]
TEXTES = ["id", "titre", "type", "rarete", "accroche", "definition", "utilite", "anecdote"]
CHAMPS = {*TEXTES, "annee", "exemple", "liens", "quiz"}

MINIMUM_CARTES = 120
MINIMUM_LIENS = 2
MAXIMUM_LIGNES_CODE = 15
NOMBRE_CHOIX = 4


def est_texte(valeur):
    return isinstance(valeur, str) and valeur.strip() != ""


def est_entier(valeur):
    # En Python, True est un int : on l'exclut explicitement
    return isinstance(valeur, int) and not isinstance(valeur, bool)


def verifier_exemple(carte):
    """L'exemple n'est facultatif que pour les cartes « culture »."""
    if "exemple" not in carte:
        if carte.get("type") != "culture":
            yield "champ « exemple » manquant"
        return
    exemple = carte["exemple"]
    if not isinstance(exemple, dict):
        yield "« exemple » doit être un objet"
        return
    for champ in ("langage", "code"):
        if not est_texte(exemple.get(champ)):
            yield f"« exemple.{champ} » manquant ou vide"
    if est_texte(exemple.get("code")):
        lignes = len(exemple["code"].splitlines())
        if lignes > MAXIMUM_LIGNES_CODE:
            yield f"exemple trop long : {lignes} lignes (maximum {MAXIMUM_LIGNES_CODE})"


def verifier_liens(carte, ids):
    liens = carte.get("liens")
    if not isinstance(liens, list) or not all(est_texte(lien) for lien in liens):
        yield "« liens » doit être une liste d'ids"
        return
    if len(set(liens)) < MINIMUM_LIENS:
        yield f"au moins {MINIMUM_LIENS} liens différents attendus"
    if len(set(liens)) != len(liens):
        yield "lien en double"
    for lien in liens:
        if lien not in ids:
            yield f"lien vers une carte inexistante : {lien}"
        if lien == carte.get("id"):
            yield "la carte se cite elle-même"


def verifier_quiz(carte):
    quiz = carte.get("quiz")
    if not isinstance(quiz, dict):
        yield "« quiz » manquant"
        return
    if not est_texte(quiz.get("question")):
        yield "« quiz.question » manquante ou vide"
    choix = quiz.get("choix")
    if not isinstance(choix, list) or not all(est_texte(c) for c in choix):
        yield "« quiz.choix » doit être une liste de textes"
        return
    if len(choix) != NOMBRE_CHOIX:
        yield f"{NOMBRE_CHOIX} choix attendus, {len(choix)} trouvés"
    if len(set(choix)) != len(choix):
        yield "deux choix du quiz sont identiques"
    reponse = quiz.get("reponse")
    if not est_entier(reponse) or not 0 <= reponse < len(choix):
        yield f"« quiz.reponse » invalide : {reponse!r}"


def verifier_carte(carte, ids):
    """Produit un message par problème trouvé sur une carte."""
    for champ in TEXTES:
        if not est_texte(carte.get(champ)):
            yield f"champ « {champ} » manquant ou vide"
    for champ in sorted(set(carte) - CHAMPS):
        yield f"champ inconnu : {champ}"
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", str(carte.get("id", ""))):
        yield "id invalide (minuscules, chiffres et tirets seulement)"
    if carte.get("type") not in TYPES:
        yield f"type inconnu : {carte.get('type')!r}"
    if carte.get("rarete") not in RARETES:
        yield f"rareté inconnue : {carte.get('rarete')!r}"
    if not est_entier(carte.get("annee")):
        yield "« annee » doit être un entier"
    yield from verifier_exemple(carte)
    yield from verifier_liens(carte, ids)
    yield from verifier_quiz(carte)


def verifier(cartes):
    """Renvoie la liste de toutes les erreurs du fichier."""
    if not isinstance(cartes, list) or not all(isinstance(c, dict) for c in cartes):
        return ["la racine du fichier doit être une liste d'objets"]
    erreurs = []
    if len(cartes) < MINIMUM_CARTES:
        erreurs.append(f"{len(cartes)} cartes, il en faut au moins {MINIMUM_CARTES}")
    compte = Counter(str(c.get("id")) for c in cartes)
    erreurs += [f"id en double : {i} ({n} fois)" for i, n in compte.items() if n > 1]
    for position, carte in enumerate(cartes, start=1):
        nom = carte.get("id") or f"carte n° {position}"
        erreurs += [f"[{nom}] {e}" for e in verifier_carte(carte, set(compte))]
    for champ, valeurs in (("type", TYPES), ("rarete", RARETES)):
        presentes = {c.get(champ) for c in cartes}
        erreurs += [f"aucune carte pour {champ} = {v}" for v in valeurs if v not in presentes]
    return erreurs


def main():
    try:
        cartes = json.loads(FICHIER.read_text(encoding="utf-8"))
    except (OSError, ValueError) as erreur:
        print(f"Lecture impossible de {FICHIER} : {erreur}")
        return 1

    erreurs = verifier(cartes)
    if erreurs:
        print(f"{len(erreurs)} erreur(s) :")
        for erreur in erreurs:
            print(f"  - {erreur}")
        return 1

    print(f"OK : {len(cartes)} cartes valides.")
    for champ, valeurs in (("type", TYPES), ("rarete", RARETES)):
        compte = Counter(c[champ] for c in cartes)
        print("  " + ", ".join(f"{v} : {compte[v]}" for v in valeurs))
    return 0


if __name__ == "__main__":
    sys.exit(main())
