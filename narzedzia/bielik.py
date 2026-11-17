"""Generate the prototype's AI texts with Bielik running locally (Ollama, OpenAI-compatible API).

Results are cached in narzedzia/bielik.json; only missing keys are generated unless --force is given.
The static demo replays these real model outputs; nothing is written by hand into this file.

Usage: python3 -I narzedzia/bielik.py [--force] [--only KEY_PREFIX]
"""
from __future__ import annotations

import json
import sys
import time
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "narzedzia"))
import projekty  # noqa: E402

CACHE = ROOT_DIR / "narzedzia" / "bielik.json"
URL = "http://127.0.0.1:11434/v1/chat/completions"
MODEL = "SpeakLeash/bielik-11b-v3.1-instruct:Q4_K_M"

SYS_PLAIN = ("Jesteś asystentem w aplikacji publicznej. Objaśniasz przepisy prostym, życzliwym językiem dla zwykłych ludzi. "
             "Piszesz po polsku, krótko, bez żargonu prawniczego, bez wstępów typu „Oto” i bez list punktowanych.")
SYS_LEGIS = ("Jesteś doświadczonym legislatorem. Redagujesz przepisy zgodnie z Zasadami techniki prawodawczej: "
             "zachowujesz numerację jednostek redakcyjnych, polskie cudzysłowy „…” i styl ustawy. Nie dodajesz komentarzy.")


def ask(system: str, user: str, max_tokens: int = 700) -> str:
    body = json.dumps({"model": MODEL, "temperature": 0.2, "max_tokens": max_tokens,
                       "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}).encode()
    req = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=900) as r:
        return json.load(r)["choices"][0]["message"]["content"].strip()


def bill(units: list[str]) -> str:
    return "\n".join(units)


def tasks() -> dict[str, callable]:
    vs = projekty.build_wspolnoty()
    by_id = {v.id: v for v in vs}
    best = by_id["s13"]
    t: dict[str, callable] = {}

    t["wspolnoty:projekt"] = lambda: {"streszczenie": ask(SYS_PLAIN,
        f"Obecny przepis:\n{projekty.UWL_ART23_UST1}\n\nProjekt zmiany:\n{bill(best.units)}\n\n"
        "Wyjaśnij w 3 krótkich zdaniach, co ten projekt zmienia dla mieszkańców wspólnoty mieszkaniowej.")}

    for v in vs:
        if v.parent is None:
            t[f"wspolnoty:{v.id}"] = (lambda v=v: {"zmiana": ask(SYS_PLAIN,
                f"Obecny przepis:\n{projekty.UWL_ART23_UST1}\n\nProjekt:\n{bill(v.units)}\n\n"
                "Jednym zdaniem (do 25 słów): co ten projekt wprowadza?")})
        else:
            p = by_id[v.parent]
            t[f"wspolnoty:{v.id}"] = (lambda v=v, p=p: {"zmiana": ask(SYS_PLAIN,
                f"Poprzednia wersja projektu:\n{bill(p.units)}\n\nNowa wersja:\n{bill(v.units)}\n\n"
                "Jednym zdaniem (do 25 słów): co zmienia nowa wersja w porównaniu z poprzednią? Zacznij od czasownika, np. „Wydłuża…”, „Dodaje…”.")})

    t["parking:projekt"] = lambda: {"streszczenie": ask(SYS_PLAIN,
        f"Projekt ustawy:\n{bill(projekty.PARKING)}\n\nWyjaśnij w 3 krótkich zdaniach, co ten projekt daje pacjentom i ich bliskim.")}

    for p in projekty.DEMO_PROPOSALS:
        def draft(p=p):
            text = ask(SYS_LEGIS,
                f"Projekt ustawy (każda jednostka redakcyjna w osobnej linii):\n{bill(best.units)}\n\n"
                f"Propozycja obywatela, napisana językiem potocznym:\n„{p['prosba']}”\n\n"
                "Wprowadź do projektu zmianę realizującą tę propozycję. Zmień tylko to, co konieczne; jeśli dodajesz ustęp, "
                "popraw numerację kolejnych ustępów i przenieś zamykający cudzysłów oraz znaki „”.” na koniec ostatniego ustępu "
                "artykułu 23a. Zwróć WYŁĄCZNIE pełny tekst projektu po zmianie, jednostka po jednostce, w osobnych liniach.",
                max_tokens=1200)
            units = [ln.strip() for ln in text.splitlines() if ln.strip() and not ln.strip().startswith("```")]
            summary = ask(SYS_PLAIN,
                f"Poprzednia wersja projektu:\n{bill(best.units)}\n\nNowa wersja:\n{bill(units)}\n\n"
                "Jednym zdaniem (do 25 słów): co zmienia nowa wersja? Zacznij od czasownika.")
            return {"tekst": units, "streszczenie": summary, "baza": best.id}
        t[f"demo:{p['id']}"] = draft

    t["demo:dedup"] = lambda: {"odpowiedz": ask(SYS_PLAIN,
        "Użytkownik napisał: „Chcę, żeby wspólnota mieszkaniowa mogła głosować nad uchwałami w aplikacji, a nie tylko na zebraniach.”\n\n"
        "Istniejące projekty ustaw w aplikacji:\n"
        "1. E-głosowanie we wspólnotach mieszkaniowych: uchwały wspólnoty przez aplikację, nie tylko na zebraniu (14 wersji, 99 549 osób popiera).\n"
        "2. Bezpłatny parking przy szpitalach: 3 godziny za darmo, a dla dializ, chemii i rodziców dzieci bez limitu.\n"
        "3. Defibrylator AED w każdej szkole.\n\n"
        "W 2 krótkich zdaniach powiedz użytkownikowi, który istniejący projekt odpowiada jego pomysłowi i dlaczego lepiej "
        "dołączyć do niego niż zakładać nowy. Zwracaj się do użytkownika na „Ty”.")}
    return t


def main() -> None:
    force = "--force" in sys.argv
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else ""
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    for key, fn in tasks().items():
        if not key.startswith(only) or (key in cache and not force):
            continue
        t0 = time.time()
        cache[key] = fn()
        CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1))
        print(f"[{time.time() - t0:5.1f}s] {key}: {json.dumps(cache[key], ensure_ascii=False)[:300]}", flush=True)


if __name__ == "__main__":
    main()
