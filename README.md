# SUWEREN w mObywatelu: klikalny prototyp na mObywatel Challenge

Moduł do wspólnego pisania obywatelskich projektów ustaw, wpięty w otwarty prototyp mObywatel.ai
(licencja MIT, © Janusz Cieszyński). Nie jest to oficjalna aplikacja mObywatel.

## Uruchomienie

```bash
python3 -m http.server 8791 --bind 127.0.0.1 --directory prototyp
```

Na żywo: https://suweren.plaba.me (Cloudflare Workers, pliki statyczne: `npx wrangler deploy`).
Lokalnie: http://127.0.0.1:8791/ (`?osoba=jan|ewa|kacper` zmienia osobę, `?suweren=1` od razu otwiera zakładkę Prawo,
`?pokaz=1` od razu uruchamia samouczek).

Uruchomiona lokalnie, gdy działa Ollama z modelem `SpeakLeash/bielik-11b-v3.1-instruct:Q4_K_M`,
pozwala wpisać dowolną poprawkę, którą Bielik redaguje na żywo. Wersja w internecie odtwarza odpowiedzi Bielika nagrane wcześniej. Żeby to wyłączyć, dodaj `?bielik=off`.

## Struktura

- `prototyp/`: front prototypu mObywatel.ai (MIT) z modułem SUWEREN.
  - `suweren/suweren.js`: zakładka „Prawo” (lista, projekt, wersje i ranking, tekst, porównanie przez wspólnego przodka, „jak to działa”), panele akcji (głos, poprawka z Bielikiem, nowy projekt z wykrywaniem duplikatów, karta poparcia do druku, podpis w aplikacji jako postulat), interaktywny samouczek, ranking NRA.
  - `suweren/wpiecie.js`: przypomnienia na ekranie głównym i podpowiedź w czacie.
  - `suweren/dane.js`: wygenerowane dane (nie edytować ręcznie).
  - `assets/`: własne grafiki (karty, awatary, znak §) zamiast elementów spoza licencji MIT.
- `narzedzia/projekty.py`: teksty wszystkich wersji projektów ustaw (każda wersja jako zmiana rodzica).
- `narzedzia/zbuduj_dane.py`: symulacja 118 tys. głosujących, ranking NRA (port `core/ranking.py`), delty (port `core/latex_utils.py`) → `prototyp/suweren/dane.js`.
- `narzedzia/bielik.py`: teksty AI generowane lokalnie Bielikiem → `narzedzia/bielik.json` (cache).
- `narzedzia/grafiki.py`: generator własnych grafik SVG.
- `docs/`: opis UI ze zrzutami ekranów i tekst zgłoszenia.

## Odświeżenie danych

```bash
python3 -I narzedzia/bielik.py          # tylko brakujące teksty; --force generuje wszystko od nowa
python3 -I narzedzia/zbuduj_dane.py
```

## Licencje

Moduł SUWEREN, narzędzia i grafiki: MIT, © Piotr Łaba (`LICENSE`). Kod prototypu bazowego: MIT, © Janusz Cieszyński (`prototyp/LICENSE-mobywatel-ai.txt`). Godło, logo i oznaczenia mObywatela,
wygląd dokumentów i zdjęcia osób z prototypu bazowego zostały usunięte i zastąpione własnymi grafikami.
Teksty ustaw cytowane w danych to akty normatywne (art. 4 ustawy o prawie autorskim).
