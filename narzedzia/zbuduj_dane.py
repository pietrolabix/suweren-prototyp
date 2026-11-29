"""Build prototyp/suweren/dane.js: version trees, simulated votes, NRA ranking, Bielik texts.

Ports two pieces of the original SUWEREN MVP (FastAPI + PostgreSQL ltree):
  * core/latex_utils.py  -> tokenize / compute_delta / apply_delta (shallow tokenizer + difflib opcodes),
    adapted from LaTeX to plain statutory text;
  * core/ranking.py      -> NRA (Nearest Rated Ancestor) with the six vote-transition counters.
The ltree ancestor query becomes a walk up the in-memory parent chain.

Usage: python3 -I narzedzia/zbuduj_dane.py
"""
from __future__ import annotations

import difflib
import json
import math
import random
import re
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "narzedzia"))
import projekty  # noqa: E402

OUT = ROOT_DIR / "prototyp" / "suweren" / "dane.js"
BIELIK = ROOT_DIR / "narzedzia" / "bielik.json"
TODAY = date(2026, 11, 17)

# ------------------------------------------------------------------ text: tokenizer and delta (port of latex_utils)
TOKEN = re.compile(r"[0-9A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ]+|\s+|.", re.S)


def tokenize(text: str) -> list[str]:
    return TOKEN.findall(text)


def compute_delta(old: str, new: str) -> list[list]:
    """Compact opcodes: ["=", n] keep n tokens, ["-", n] drop n tokens, ["+", "text"] insert text."""
    a, b = tokenize(old), tokenize(new)
    out: list[list] = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            out.append(["=", i2 - i1])
        if tag in ("delete", "replace"):
            out.append(["-", i2 - i1])
        if tag in ("insert", "replace"):
            out.append(["+", "".join(b[j1:j2])])
    return out


def apply_delta(old: str, delta: list[list]) -> str:
    a, pos, res = tokenize(old), 0, []
    for op, arg in delta:
        if op == "=":
            res.extend(a[pos:pos + arg]); pos += arg
        elif op == "-":
            pos += arg
        else:
            res.append(arg)
    assert pos == len(a), "delta does not consume the parent text"
    return "".join(res)


# ------------------------------------------------------------------ ranking: NRA (port of core/ranking.py)
KEYS = ("na", "aa", "ra", "nr", "rr", "ar")  # new accept, loyal, conversion, new reject, consistent reject, betrayal


def nra_stats(vid: str, votes: dict[str, dict[str, int]], parent: dict[str, str | None]) -> dict[str, int]:
    """For every vote on `vid`, find the same user's vote on the nearest ancestor and classify the transition."""
    s = dict.fromkeys(KEYS, 0)
    for user, val in votes[vid].items():
        prev, p = None, parent[vid]
        while p is not None:
            if user in votes[p]:
                prev = votes[p][user]
                break
            p = parent[p]
        if prev is None:
            s["na" if val == 1 else "nr"] += 1
        elif val == 1:
            s["aa" if prev == 1 else "ra"] += 1
        else:
            s["ar" if prev == 1 else "rr"] += 1
    return s


def score(s: dict[str, int], z: float = 1.2816) -> float:
    """Exposure-aware approval: Wilson lower bound of a weighted approval rate.

    Conversions (against the ancestor, for this version) and betrayals count double: they are direct
    evidence that *this* change moved opinion. Few votes -> wide interval -> lower score, so a version
    that only a handful of people have seen cannot overtake a well-tested one by luck.
    """
    pos = s["na"] + s["aa"] + 2 * s["ra"]
    neg = s["nr"] + s["rr"] + 2 * s["ar"]
    n = pos + neg
    if n == 0:
        return 0.0
    p = pos / n
    den = 1 + z * z / n
    centre = p + z * z / (2 * n)
    margin = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return max(0.0, (centre - margin) / den)


# ------------------------------------------------------------------ simulated community
PREFS = {  # feature: (population mean, sd) of the utility weight
    "days14": (0.15, 0.6), "paper": (0.9, 0.7), "exclusive": (-0.75, 0.6), "open_votes": (-1.1, 0.7),
    "notify": (0.45, 0.4), "proxy": (0.35, 0.5), "detail": (0.3, 0.3), "quorum": (-0.2, 0.9),
    "manager": (0.5, 0.4), "vacatio3": (0.1, 0.4), "notice7": (0.25, 0.3), "change_vote": (0.4, 0.3),
}


def simulate(versions: list[projekty.Version], n_voters: int, seed: int = 7):
    rng = random.Random(seed)
    by_id = {v.id: v for v in versions}
    parent = {v.id: v.parent for v in versions}
    children: dict[str, list[str]] = defaultdict(list)
    for v in versions:
        if v.parent:
            children[v.parent].append(v.id)
    start = date.fromisoformat(versions[0].date)
    days = (TODAY - start).days
    born = {v.id: (date.fromisoformat(v.date) - start).days for v in versions}
    votes: dict[str, dict[str, int]] = {v.id: {} for v in versions}
    vote_day: dict[str, list[int]] = {v.id: [] for v in versions}
    rates = [1 + d / 12 for d in range(days)]
    per_day = [round(n_voters * r / sum(rates)) for r in rates]
    best_hist = []
    uid = 0
    for d in range(days):
        alive = [v.id for v in versions if born[v.id] <= d]
        ranked = sorted(alive, key=lambda x: score(nra_stats(x, votes, parent)) if len(votes[x]) >= 40 else -1, reverse=True)
        best = ranked[0]
        best_hist.append(best)
        recency = [math.exp(-(d - born[x]) / 6) + 0.15 for x in alive]
        for _ in range(per_day[d]):
            uid += 1
            u = f"u{uid}"
            base = rng.gauss(0.45, 1.1)
            w = {k: rng.gauss(m, sd) for k, (m, sd) in PREFS.items()}

            def cast(vid: str):
                if u in votes[vid]:
                    return
                f = by_id[vid].features
                util = base + sum(w[k] * f.get(k, 0) for k in w) + rng.gauss(0, 0.6)
                votes[vid][u] = 1 if rng.random() < 1 / (1 + math.exp(-util)) else -1
                vote_day[vid].append(d)

            land = best if rng.random() < 0.7 else rng.choices(alive, weights=recency)[0]
            cast(land)
            if parent[land] and rng.random() < 0.45:
                cast(parent[land])
            kids = [c for c in children[land] if born[c] <= d]
            if kids and rng.random() < 0.3:
                cast(rng.choice(kids))
            sib = [c for c in children.get(parent[land] or "", []) if c != land and born[c] <= d]
            if sib and rng.random() < 0.15:
                cast(rng.choice(sib))
    return votes, vote_day, best_hist


# ------------------------------------------------------------------ build
def load_bielik() -> dict:
    return json.loads(BIELIK.read_text()) if BIELIK.exists() else {}


def build_wspolnoty(bielik: dict) -> dict:
    versions = projekty.build_wspolnoty()
    by_id = {v.id: v for v in versions}
    parent = {v.id: v.parent for v in versions}
    votes, vote_day, best_hist = simulate(versions, n_voters=118_000)
    # the demo persona's own earlier votes (Marta): for s5, against s6
    votes["s5"]["marta"] = 1
    votes["s6"]["marta"] = -1
    days = (TODAY - date.fromisoformat(versions[0].date)).days
    out_versions = []
    for n, v in enumerate(versions, 1):
        text = "\n".join(v.units)
        delta = None
        if v.parent:
            ptext = "\n".join(by_id[v.parent].units)
            delta = compute_delta(ptext, text)
            assert apply_delta(ptext, delta) == text, f"delta round-trip failed for {v.id}"
        s = nra_stats(v.id, votes, parent)
        za = sum(1 for x in votes[v.id].values() if x == 1)
        out_versions.append({
            "id": v.id, "nr": n, "rodzic": v.parent, "tytul": v.title, "autor": v.author, "data": v.date,
            "jednostki": v.units, "delta": delta,
            "zmiana": bielik.get(f"wspolnoty:{v.id}", {}).get("zmiana", ""),
            "stat": s, "za": za, "przeciw": len(votes[v.id]) - za,
            "wynik": round(score(s), 4),
            "tydzien": sum(1 for d in vote_day[v.id] if d >= days - 7),
        })
    ranked = sorted(out_versions, key=lambda x: x["wynik"], reverse=True)
    best = ranked[0]["id"]
    # "promising": young version with high raw approval but still a wide interval
    young = [x for x in out_versions if (TODAY - date.fromisoformat(x["data"])).days <= 10 and x["id"] != best]
    promising = max(young, key=lambda x: x["za"] / max(1, x["za"] + x["przeciw"]))["id"] if young else None
    supporters = len({u for vv in votes.values() for u, x in vv.items() if x == 1})
    return {
        "id": "wspolnoty", "faza": "tworzenie",
        "tytul": "E-głosowanie we wspólnotach mieszkaniowych",
        "krotki": "Uchwały wspólnoty przez aplikację, nie tylko na zebraniu",
        # one line in the second person: what the bill changes for the reader (written by hand, not by Bielik)
        "dla_ciebie": "Zagłosujesz nad uchwałą swojej wspólnoty w mObywatelu, bez chodzenia na zebranie.",
        "akt": "Projekt ustawy o zmianie ustawy o własności lokali",
        "kategoria": "Mieszkanie", "obecnie": projekty.UWL_ART23_UST1,
        "zrodlo": "Ustawa z dnia 24 czerwca 1994 r. o własności lokali, art. 23 ust. 1 (Dz. U. z 2026 r. poz. 232)",
        "streszczenie": bielik.get("wspolnoty:projekt", {}).get("streszczenie", ""),
        "prog": 120_000, "popierajacy": supporters, "najlepsza": best, "obiecujaca": promising,
        "najlepsza_historia": best_hist, "wersje": out_versions,
        "moje": {"s5": 1, "s6": -1},
    }


def build_parking(bielik: dict) -> dict:
    return {
        "id": "parking", "faza": "zbiorka",
        "tytul": "Bezpłatny parking przy szpitalach",
        "krotki": "3 godziny za darmo, a dla dializ, chemii i rodziców dzieci bez limitu",
        "dla_ciebie": "Przy szpitalu zaparkujesz 3 godziny za darmo, a przy dializie czy chemii bez limitu.",
        "akt": "Projekt ustawy o zmianie ustawy o działalności leczniczej",
        "kategoria": "Zdrowie",
        "streszczenie": bielik.get("parking:projekt", {}).get("streszczenie", ""),
        "komitet": "Komitet Inicjatywy Ustawodawczej „Parking dla pacjenta”",
        # paper signatures that reached the committee vs. cards people generated in the app and promised to send
        "podpisy": 71_308, "karty": 104_950, "prog": 100_000, "dzis": 2_140,
        # citizens' initiative act (Dz.U. 2018 poz. 2120): collection may start after the announcement (art. 8 ust. 2),
        # the deadline runs 3 months from the Marshal's acceptance (art. 10 ust. 2)
        "start": "2026-10-06", "koniec": "2027-01-01",
        "przebieg": [
            ["Deklaracje w aplikacji", "120 000 przekroczone 8.09.2026", "done"],
            ["Komitet (co najmniej 15 osób)", "utworzony 12.09.2026 · art. 5", "done"],
            ["Pierwsze 1000 podpisów", "zebrane 19.09.2026 · art. 6 ust. 1", "done"],
            ["Zawiadomienie Marszałka Sejmu", "przyjęte 1.10.2026 · tekst zamrożony, art. 7 ust. 2", "done"],
            ["Ogłoszenie w dzienniku ogólnopolskim", "6.10.2026 · od tego dnia zbiórka, art. 8 ust. 2", "done"],
            ["Zbiórka 100 000 podpisów", "do 1.01.2027 · 3 miesiące od przyjęcia, art. 10 ust. 2", "on"],
            ["Wniesienie projektu do Sejmu", "po zebraniu podpisów", ""],
        ],
        "wersje": [{"id": "z1", "nr": 7, "rodzic": None, "tytul": "Wersja zamrożona do zbiórki", "autor": "wybrana przez 128 412 osób",
                    "data": "2026-10-08", "jednostki": projekty.PARKING, "delta": None, "zmiana": "", "stat": None,
                    "za": 128_412, "przeciw": 21_977, "wynik": None, "tydzien": None}],
        "najlepsza": "z1",
    }


def build_aed() -> dict:
    return {
        "id": "aed", "faza": "sejm",
        "tytul": "Defibrylator AED w każdej szkole",
        "krotki": "Obowiązkowy AED i coroczne szkolenie z pierwszej pomocy",
        "dla_ciebie": "W każdej szkole będzie defibrylator, a uczniowie co roku przećwiczą pierwszą pomoc.",
        "akt": "Obywatelski projekt ustawy o zmianie ustawy – Prawo oświatowe",
        "kategoria": "Edukacja",
        "streszczenie": "Każda szkoła ma mieć sprawny defibrylator AED w widocznym miejscu, a uczniowie od 4. klasy "
                        "raz w roku ćwiczą pierwszą pomoc. Koszt zakupu pokrywa dotacja celowa z budżetu państwa.",
        "podpisy": 142_906, "prog": 100_000,
        "etapy": [["Deklaracje w aplikacji", "120 000 przekroczone 12.04.2026"],
                  ["Przyjęcie zawiadomienia przez Marszałka", "28.05.2026"],
                  ["Zbiórka podpisów", "142 906 podpisów w 3 miesiące"],
                  ["Wniesienie projektu do Sejmu", "25.08.2026"],
                  ["I czytanie", "do 25.11.2026 (3 miesiące od wniesienia, art. 13)"]],
        "wersje": [], "najlepsza": None,
    }


def fix_closing_quote(p: dict) -> dict:
    """The last amended unit closes the quotation with "”." (it ends the list of changes); Bielik sometimes writes "”;"."""
    units = list(p.get("tekst") or [])
    last = max((i for i, u in enumerate(units) if not u.startswith("Art. 2.")), default=-1)
    if last >= 0 and units[last].endswith("”;"):
        units[last] = units[last][:-2] + "”."
    return {**p, "tekst": units}


def main() -> None:
    bielik = load_bielik()
    data = {
        "wygenerowano": TODAY.isoformat(),
        "projekty": [build_wspolnoty(bielik), build_parking(bielik), build_aed()],
        "poprawki": [fix_closing_quote({**p, **bielik.get(f"demo:{p['id']}", {})}) for p in projekty.DEMO_PROPOSALS],
        # strip a leading "Odpowiedź:" label the model sometimes adds; the text itself is kept verbatim
        "dedup": {k: re.sub(r"^\s*Odpowiedź:\s*", "", v) for k, v in bielik.get("demo:dedup", {}).items()},
        "bielik": {"model": "Bielik 11B v3.1 Instruct (SpeakLeash), Q4_K_M, lokalnie przez Ollama",
                   "gotowe": bool(bielik)},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("/* generated by narzedzia/zbuduj_dane.py, do not edit by hand */\nwindow.SUWEREN_DANE="
                   + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    w = data["projekty"][0]
    print(f"wrote {OUT} ({OUT.stat().st_size // 1024} KB)")
    print("supporters:", w["popierajacy"], "best:", w["najlepsza"], "promising:", w["obiecujaca"])
    for v in sorted(w["wersje"], key=lambda x: -x["wynik"]):
        s = v["stat"]
        print(f'{v["id"]:>4} {v["tytul"][:30]:30} score={v["wynik"]:.3f} za={v["za"]:>6} przeciw={v["przeciw"]:>6} '
              f'na={s["na"]} aa={s["aa"]} ra={s["ra"]} nr={s["nr"]} rr={s["rr"]} ar={s["ar"]} week={v["tydzien"]}')
    print("best over time:", "".join(f"{b[1:]:>3}" for b in w["najlepsza_historia"]))


if __name__ == "__main__":
    main()
