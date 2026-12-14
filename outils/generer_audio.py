"""Génère de courts extraits audio synthétisés (aucun droit d'auteur) et banque/oreille.txt.
Lancer : python outils/generer_audio.py   (nécessite numpy et ffmpeg)

Thème « oreille » : intervalles, accords, gammes, formes d'onde, morse.
Pour ajouter tes propres extraits : dépose un mp3 dans frontend/public/medias/audio/
et écris une ligne dans une banque : Question|Bonne|Faux1|Faux2|Faux3|audio=medias/audio/mon-fichier.mp3
"""
import hashlib, pathlib, random, subprocess, tempfile, wave
import numpy as np

random.seed(5)
RACINE = pathlib.Path(__file__).resolve().parent
SORTIE = RACINE.parent / "frontend/public/medias/audio"
SR = 22050
if SORTIE.exists():
    for f in SORTIE.glob("*.mp3"):
        f.unlink()
SORTIE.mkdir(parents=True, exist_ok=True)


def freq(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def onde(f, duree, forme="triangle", vol=0.5):
    t = np.arange(int(SR * duree)) / SR
    ph = (f * t) % 1.0
    if forme == "sinus":
        y = np.sin(2 * np.pi * ph)
    elif forme == "carre":
        y = np.where(ph < 0.5, 1.0, -1.0) * 0.6
    elif forme == "dents":
        y = (2 * ph - 1) * 0.7
    else:  # triangle
        y = 2 * np.abs(2 * ph - 1) - 1
    a = np.minimum(1, t / 0.015)                       # attaque
    r = np.minimum(1, (duree - t) / 0.08)               # relâchement
    return y * a * np.clip(r, 0, 1) * vol


def silence(d):
    return np.zeros(int(SR * d))


def ecrire(signal, graine):
    nom = hashlib.sha1(graine.encode()).hexdigest()[:10] + ".mp3"
    signal = signal / max(1e-9, np.max(np.abs(signal))) * 0.8
    with tempfile.TemporaryDirectory() as d:
        w = pathlib.Path(d) / "x.wav"
        with wave.open(str(w), "wb") as f:
            f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
            f.writeframes((signal * 32767).astype(np.int16).tobytes())
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(w), "-b:a", "48k", str(SORTIE / nom)], check=True)
    return "medias/audio/" + nom


lignes = ["# Généré par outils/generer_audio.py : ne pas modifier à la main.", "@theme=oreille", "@series=oreille"]


def question(enonce, bonne, faux, fichier):
    lignes.append(f"{enonce}|{bonne}|{'|'.join(faux)}|audio={fichier}")


def trois(liste, bonne):
    autres = [x for x in liste if x != bonne]
    random.shuffle(autres)
    return autres[:3]


# 1. Intervalles joués l'un après l'autre
INTERVALLES = {"seconde majeure": 2, "tierce mineure": 3, "tierce majeure": 4, "quarte juste": 5,
               "quinte juste": 7, "sixte majeure": 9, "septième mineure": 10, "octave": 12}
for nom, demi in INTERVALLES.items():
    for depart in (55, 60, 64):
        s = np.concatenate([onde(freq(depart), 0.8), silence(0.1), onde(freq(depart + demi), 1.0)])
        question("Quel intervalle musical entends-tu (deux notes jouées l'une après l'autre) ?", nom,
                 trois(list(INTERVALLES), nom), ecrire(s, f"int{nom}{depart}"))

# 2. Accords
ACCORDS = {"majeur": (0, 4, 7), "mineur": (0, 3, 7), "diminué": (0, 3, 6), "augmenté": (0, 4, 8)}
for nom, notes in ACCORDS.items():
    for racine in (52, 57, 62):
        s = sum(onde(freq(racine + n), 1.6, "triangle", 0.3) for n in notes)
        question("Quel est le type de cet accord de trois notes ?", nom, trois(list(ACCORDS), nom),
                 ecrire(s, f"acc{nom}{racine}"))
        arp = np.concatenate([onde(freq(racine + n), 0.35) for n in notes] + [sum(onde(freq(racine + n), 1.0, "triangle", 0.3) for n in notes)])
        question("Cet arpège est celui d'un accord…", nom, trois(list(ACCORDS), nom), ecrire(arp, f"arp{nom}{racine}"))

# 3. Gammes (huit notes montantes)
GAMMES = {"majeure": (0, 2, 4, 5, 7, 9, 11, 12), "mineure naturelle": (0, 2, 3, 5, 7, 8, 10, 12),
          "pentatonique mineure": (0, 3, 5, 7, 10, 12), "par tons entiers": (0, 2, 4, 6, 8, 10, 12),
          "chromatique": tuple(range(13))}
for nom, degres in GAMMES.items():
    for depart in (57, 60):
        s = np.concatenate([onde(freq(depart + d), 0.32) for d in degres])
        question("Quelle gamme entends-tu monter ?", nom, trois(list(GAMMES), nom), ecrire(s, f"gam{nom}{depart}"))

# 4. Formes d'onde (clin d'œil à l'électronique)
FORMES = {"sinusoïdale": "sinus", "carrée": "carre", "triangulaire": "triangle", "en dents de scie": "dents"}
for nom, code in FORMES.items():
    for m in (45, 52, 57):
        question("Quelle est la forme de ce signal sonore (même note, timbre différent) ?", nom,
                 trois(list(FORMES), nom), ecrire(onde(freq(m), 1.6, code, 0.6), f"forme{nom}{m}"))

# 5. Morse
MORSE = {"A": ".-", "B": "-...", "C": "-.-.", "D": "-..", "E": ".", "F": "..-.", "G": "--.", "H": "....", "I": "..",
         "J": ".---", "K": "-.-", "L": ".-..", "M": "--", "N": "-.", "O": "---", "P": ".--.", "Q": "--.-", "R": ".-.",
         "S": "...", "T": "-", "U": "..-", "V": "...-", "W": ".--", "X": "-..-", "Y": "-.--", "Z": "--.."}


def morse(mot, unite=0.09):
    morceaux = []
    for i, lettre in enumerate(mot):
        for signe in MORSE[lettre]:
            morceaux += [onde(700, unite * (1 if signe == "." else 3), "sinus", 0.5), silence(unite)]
        morceaux.append(silence(unite * 2))
    return np.concatenate(morceaux)


MOTS = ["SOS", "AMI", "PAIX", "LION", "CODE", "JAVA", "ROUGE", "NORD", "LUNE", "MIEL", "OR", "AIR"]
for mot in MOTS:
    question("Quel mot est transmis en code Morse ?", mot, trois(MOTS, mot), ecrire(morse(mot), "morse" + mot))

(RACINE / "banque/oreille.txt").write_text("\n".join(lignes) + "\n", encoding="utf-8")
print(len(lignes) - 3, "extraits audio générés")
