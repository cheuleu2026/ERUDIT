#!/usr/bin/env python3
"""
Importe les QCM d'administration réseau (deux PDF : sujets + corrigé) et les croise.

Usage :
    python3 outils/importer_admin_reseau.py SUJETS.pdf CORRIGE.pdf [sortie.json [copie_site.json]]
    ex. : python3 outils/importer_admin_reseau.py sujets.pdf corrige.pdf \
              outils/admin-reseau/admin-reseau.json frontend/public/revision/admin-reseau.json

Les arguments peuvent aussi être des fichiers .txt déjà extraits (pdftotext -layout).
Sorties :
    - un JSON : 15 exposés, dans l'ordre des documents, chaque question avec ses propositions
      (A, B, C, D dans l'ordre d'origine), ses bonnes réponses (indices 0-based) et l'explication ;
    - un rapport de contrôle (affiché, et écrit à côté du JSON en .rapport.txt).

Le script ne corrige rien : il signale tout ce qui est suspect pour relecture humaine.
Code de sortie 0 = aucune erreur bloquante, 1 = au moins une incohérence à relire.
"""
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

LETTRES = "ABCD"

RE_PIED = re.compile(r"Page\s+\d+\s+of\s+\d+")
RE_THEME = re.compile(r"^\s*Thème\s+(\d+)\s*:\s*(.+?)\s*$")
RE_QUESTION = re.compile(r"^\s*Q(\d+)\s*\.\s*(.*)$")
RE_OPTION = re.compile(r"^\s*([A-Da-d])\)\s*(.*)$")    # certains exposés utilisent des minuscules
RE_REPONSE = re.compile(r"^\s*Q(\d+)\s*[—–-]\s*([A-Da-d](?:\s*(?:,|et)\s*[A-Da-d])*)\s*:\s*(.*)$")
RE_TABLE = re.compile(r"^\s*(\d{2})\s+(.+?)\s{2,}(\d+)\s+(Choix.*)?$")
RE_COMPTE = re.compile(r"\s*\((\d+)\s*(?:questions?)?\)?\s*$")
RE_MODE_MULTIPLE = re.compile(r"choix\s+multiples", re.I)


def texte(chemin):
    """Texte d'un PDF (via pdftotext -layout) ou d'un .txt déjà extrait."""
    p = Path(chemin)
    if p.suffix.lower() == ".txt":
        return p.read_text(encoding="utf-8")
    return subprocess.run(["pdftotext", "-layout", str(p), "-"], check=True,
                          capture_output=True, text=True).stdout


def normaliser(s):
    s = s.replace("’", "'").replace("‘", "'").replace("«", '"').replace("»", '"')
    s = s.replace(" ", " ").replace(" ", " ")
    return re.sub(r"\s+", " ", s).strip().lower()


def ligne_utile(ligne):
    """Vrai si la ligne n'est ni vide ni un pied de page."""
    return bool(ligne.strip()) and not RE_PIED.search(ligne)


# ------------------------------------------------------------------ sujets
def lire_sujets(brut):
    declares = {}                     # n° d'exposé -> (titre court, nombre annoncé)
    themes, th, q, champ = [], None, None, None
    for ligne in brut.splitlines():
        if not ligne_utile(ligne):
            continue
        if th is None:
            m = RE_TABLE.match(ligne)
            if m:
                declares[int(m.group(1))] = (m.group(2).strip(), int(m.group(3)))
        m = RE_THEME.match(ligne)
        if m:
            th = {"numero": int(m.group(1)), "titre": RE_COMPTE.sub("", m.group(2)).strip(),
                  "multiple": False, "questions": []}
            themes.append(th)
            q = champ = None
            continue
        if th is None:
            continue
        if re.match(r"^\s*\d+\s+questions?\b", ligne):          # « 20 questions à choix unique. »
            th["multiple"] = bool(RE_MODE_MULTIPLE.search(ligne))
            continue
        m = RE_QUESTION.match(ligne)
        if m:
            q = {"numero": int(m.group(1)), "enonce": m.group(2).strip(), "options": {}}
            th["questions"].append(q)
            champ = "enonce"
            continue
        m = RE_OPTION.match(ligne)
        if m and q is not None:
            champ = m.group(1).upper()
            q["options"][champ] = m.group(2).strip()
            continue
        if q is not None:                                        # ligne de continuation
            if champ == "enonce":
                q["enonce"] += " " + ligne.strip()
            elif champ:
                q["options"][champ] += " " + ligne.strip()
    return themes, declares


# ------------------------------------------------------------------ corrigé
def lire_corrige(brut):
    reponses = {}                     # (n° d'exposé, n° de question) -> dict
    titres = {}
    th, courant = None, None
    for ligne in brut.splitlines():
        if not ligne_utile(ligne):
            continue
        m = RE_THEME.match(ligne)
        if m:
            th = int(m.group(1))
            titres[th] = RE_COMPTE.sub("", m.group(2)).strip()
            courant = None
            continue
        if th is None:
            continue
        if re.match(r"^\s*questions?\)\s*$", ligne):             # fin d'un titre coupé en deux lignes
            continue
        m = RE_REPONSE.match(ligne)
        if m:
            lettres = re.findall(r"[A-Da-d]", m.group(2))
            courant = {"lettres": [x.upper() for x in lettres], "brut": m.group(3).strip()}
            reponses[(th, int(m.group(1)))] = courant
            continue
        if courant is not None:
            courant["brut"] += " " + ligne.strip()
    return reponses, titres


# ------------------------------------------------------------------ croisement
def meilleure_option(options, brut):
    """Quelle proposition le texte du corrigé reprend-il en tête ? -> (lettre, score, longueur reprise)."""
    t = normaliser(brut)
    meilleur = (None, 0.0, 0)
    for lettre, valeur in options.items():
        o = normaliser(valeur).rstrip(".")
        if not o:
            continue
        if t.startswith(o):
            score = 1.0
        else:
            score = difflib.SequenceMatcher(None, o, t[:len(o) + 8]).ratio()
        # à égalité, la proposition la plus longue l'emporte (« JSON_IETF » avant « JSON »)
        if score > meilleur[1] or (score == meilleur[1] and len(o) > meilleur[2]):
            meilleur = (lettre, score, len(o))
    return meilleur


def retirer_prefixe(brut, valeur):
    """Enlève de l'explication la reprise de la proposition (si elle est littérale)."""
    o = normaliser(valeur).rstrip(".")
    t_norm = normaliser(brut)
    if o and t_norm.startswith(o):
        # on avance dans le texte brut jusqu'à avoir consommé len(o) caractères normalisés
        i, compte = 0, 0
        while i < len(brut) and compte < len(o):
            if normaliser(brut[:i + 1]) != normaliser(brut[:i]):
                compte = len(normaliser(brut[:i + 1]))
            i += 1
        reste = brut[i:].lstrip(" .")
        return reste or brut
    return brut


def croiser(themes, declares, reponses, titres_corrige):
    anomalies, infos = [], []
    sortie = []
    repartition = {l: 0 for l in LETTRES}
    for th in themes:
        n = th["numero"]
        tc = titres_corrige.get(n)
        if tc is not None and normaliser(tc) != normaliser(th["titre"]):
            anomalies.append(f"Exposé {n:02d} : titre différent — sujets « {th['titre']} » / corrigé « {tc} »")
        attendu = declares.get(n, (None, None))[1]
        if attendu is not None and attendu != len(th["questions"]):
            anomalies.append(f"Exposé {n:02d} : {attendu} questions annoncées, {len(th['questions'])} lues dans les sujets")
        numeros = [q["numero"] for q in th["questions"]]
        if numeros != list(range(1, len(numeros) + 1)):
            anomalies.append(f"Exposé {n:02d} : numérotation irrégulière {numeros}")
        questions = []
        for q in th["questions"]:
            ref = f"Exposé {n:02d} Q{q['numero']}"
            opts = q["options"]
            if list(opts) != list(LETTRES[:len(opts)]) or not 2 <= len(opts) <= 4:
                anomalies.append(f"{ref} : propositions inattendues {list(opts)}")
            r = reponses.get((n, q["numero"]))
            if r is None:
                anomalies.append(f"{ref} : aucune réponse trouvée dans le corrigé")
                continue
            lettres = sorted(set(r["lettres"]))
            if any(l not in opts for l in lettres):
                anomalies.append(f"{ref} : réponse {lettres} absente des propositions {list(opts)}")
                continue
            if not th["multiple"] and len(lettres) != 1:
                anomalies.append(f"{ref} : exposé « choix unique » mais réponses {lettres}")
            if th["multiple"] and not 1 <= len(lettres) <= 3:
                anomalies.append(f"{ref} : exposé « choix multiples » mais {len(lettres)} réponses {lettres}")
            if len(set(normaliser(v) for v in opts.values())) != len(opts):
                anomalies.append(f"{ref} : deux propositions identiques")
            explication = r["brut"]
            if len(lettres) == 1:
                repartition[lettres[0]] += 1
                lettre, score, _ = meilleure_option(opts, r["brut"])
                if lettre != lettres[0] and score >= 0.85:
                    anomalies.append(f"{ref} : le corrigé donne la lettre {lettres[0]} mais son texte reprend la "
                                     f"proposition {lettre} (« {opts[lettre][:60]} »)")
                elif score < 0.6:
                    infos.append(f"{ref} : texte du corrigé non comparable à la proposition {lettres[0]} (à relire)")
                explication = retirer_prefixe(r["brut"], opts[lettres[0]])
            questions.append({
                "id": f"{n:02d}-{q['numero']:02d}",
                "numero": q["numero"],
                "enonce": q["enonce"],
                "options": [opts[l] for l in LETTRES if l in opts],
                "bonnes": [LETTRES.index(l) for l in lettres],
                "explication": explication.strip(),
            })
        sortie.append({"numero": n, "titre": th["titre"],
                       "titre_court": declares.get(n, (th["titre"], 0))[0],
                       "multiple": th["multiple"], "questions": questions})
    # réponses du corrigé sans question correspondante
    connues = {(th["numero"], q["numero"]) for th in themes for q in th["questions"]}
    for cle in sorted(set(reponses) - connues):
        anomalies.append(f"Corrigé : réponse Exposé {cle[0]:02d} Q{cle[1]} sans question dans les sujets")
    return sortie, anomalies, infos, repartition


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    sujets, corrige = sys.argv[1], sys.argv[2]
    sortie = Path(sys.argv[3]) if len(sys.argv) > 3 else Path("admin-reseau.json")
    themes, declares = lire_sujets(texte(sujets))
    reponses, titres = lire_corrige(texte(corrige))
    expose, anomalies, infos, repartition = croiser(themes, declares, reponses, titres)

    total = sum(len(t["questions"]) for t in expose)
    multiples = sum(1 for t in expose for q in t["questions"] if len(q["bonnes"]) > 1)
    lignes = [f"Exposés : {len(expose)}   Questions : {total}   (annoncé : {sum(v[1] for v in declares.values())})",
              f"Réponses lues dans le corrigé : {len(reponses)}",
              f"Questions à plusieurs bonnes réponses : {multiples}",
              "Répartition des bonnes réponses uniques : " + ", ".join(f"{l}={c}" for l, c in repartition.items()),
              ""]
    for t in expose:
        mode = "choix multiples" if t["multiple"] else "choix unique"
        lignes.append(f"  {t['numero']:02d}  {len(t['questions']):>2} questions  {mode:<15} {t['titre']}")
    lignes.append("")
    lignes.append(f"ANOMALIES BLOQUANTES ({len(anomalies)})")
    lignes += ["  - " + a for a in anomalies] or ["  aucune"]
    lignes.append(f"À RELIRE PAR PRUDENCE ({len(infos)})")
    lignes += ["  - " + a for a in infos] or ["  aucune"]
    rapport = "\n".join(lignes)

    sortie.write_text(json.dumps({"exposes": expose}, ensure_ascii=False, indent=1), encoding="utf-8")
    if len(sys.argv) > 4:        # copie compacte servie par le site (frontend/public/revision/)
        copie = Path(sys.argv[4])
        copie.parent.mkdir(parents=True, exist_ok=True)
        copie.write_text(json.dumps({"exposes": expose}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    sortie.with_suffix(".rapport.txt").write_text(rapport + "\n", encoding="utf-8")
    print(rapport)
    print(f"\nÉcrit : {sortie}")
    return 1 if anomalies else 0


if __name__ == "__main__":
    sys.exit(main())
