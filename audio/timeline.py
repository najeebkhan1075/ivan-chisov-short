# Ivan Chisov picture/sound timeline. DUR is the measured voice.wav
# duration; beats anchored to words.json / sentences.json.
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 56.728 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json)
SENT = {0: 0.0, 1: 3.982, 2: 8.47, 3: 12.932, 4: 16.861, 5: 20.843, 6: 24.585,
        7: 27.582, 8: 29.355, 9: 32.485, 10: 36.228, 11: 39.278, 12: 42.861,
        13: 46.63, 14: 50.745, 15: 53.316, 16: 54.956}

# Legacy names kept so music.py / sfx.py / mix.py need no structural changes.
HOOK_END = SENT[1]        # navigator aboard the Il-4
SETTING_END = SENT[3]     # fighters attack
HOOP = SENT[2]            # winter Eastern Front
SLIP = SENT[2]
BURST_SENT = 14.706       # crippled
BURST = 13.611            # attacked
NOWARN = SENT[5]
BLAST = 14.706            # bomber crippled
WALL = 17.095             # jumped
GALLONS = 20.532          # parachute closed: the long fall
WAVE = 22.793             # easy target
TEA = 26.812              # pull the cord
WAKE = SENT[14]           # recovered / hospital
SNAP = 32.644             # struck the ravine edge
DIED2 = SENT[15]
LUCKILY = SENT[7]
UNLUCKY = SENT[8]
VAT = SENT[11]            # cushion analogy
HOOPS = SENT[11]
STRAIN = SENT[12]         # snow gave way / slope
BALLOON = SENT[13]        # cavalry rush in
POP = 50.462              # alive
AFTER = SENT[14]          # recovered, flying again
CENTURY = SENT[14]
THEATRE = SENT[15]        # parachute never opened (callback)
STILL = SENT[15]
END = DUR

# music dropout: silent from "Luckily" through blackout, strike and slide,
# returning at the cushion analogy.
QUAKE = LUCKILY
DROPOUT_START = QUAKE
RETURN = SENT[11]         # cushion analogy (music returns)
CRASH = SNAP
BOWL_ANALOGY = SENT[12]
LAKE = THEATRE

SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", SETTING_END, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
