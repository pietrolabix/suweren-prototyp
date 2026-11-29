# SUWEREN w mObywatelu: opis UI przed przebudową (stan na 29.11.2026)

> Ten opis dotyczy wersji sprzed przebudowy (commit 3dd05bd, zrzuty z tego commitu). Po rozmowie z Gemini UI przebudowano: zakładka „Prawo”, pasek KPI, przypięte akcje, dolne panele, lista wersji zamiast drzewa SVG i przewodnik „Pokaz w 2 minuty”. Aktualne zrzuty są w `docs/ui-zrzuty/`.

Dokument do wspólnego porządkowania interfejsu (z Gemini). Opisuje, **co dziś jest na ekranie**, jak się
między ekranami przechodzi i co moim zdaniem nie działa. Zrzuty są w `docs/ui-zrzuty/`: plik `NN-nazwa.png`
pokazuje to, co widać na telefonie (390×844), a `NN-nazwa-calosc.png` cały przewijany ekran.

Demo na żywo: https://suweren.plaba.me (strona statyczna, bez serwera i bez logowania).

## 1. Kontekst i ograniczenia, których nie ruszamy

- **Konkurs mObywatel Challenge**, termin 30.11.2026. Jury klika w prototyp na telefonie albo na komputerze.
- **Baza:** otwarty prototyp mObywatel.ai (MIT). Mamy jego portfel dokumentów, czat „Co chcesz załatwić?”, karty
  odpowiedzi w czacie i potwierdzenie „Face ID”. SUWEREN jest do niego **wpięty jako moduł**, nie jest osobną aplikacją.
- **Statycznie:** żadnego backendu. Odpowiedzi Bielika są nagrane wcześniej i odtwarzane. Głosy działają lokalnie w przeglądarce.
- **Prawo:** deklaracja w aplikacji nie jest podpisem. Ustawowa zbiórka to 100 000 podpisów odręcznych na papierze
  (ustawa z 24.06.1999, art. 5–13). Podpis w aplikacji pokazujemy wyłącznie jako **postulat** z dopiskiem, że dziś nie byłby ważny.
- **Teksty AI** muszą być oznaczone („Bielik 11B”) z ostrzeżeniem, że mogą zawierać błędy.
- **Persona:** domyślnie Marta Kowalska. Rodzaj gramatyczny zmienia się z personą (poparłaś/poparłeś).

## 2. Model danych widoczny w UI

Trzy projekty, każdy w innej fazie:

| Projekt | Faza | Co pokazuje |
|---|---|---|
| E-głosowanie we wspólnotach mieszkaniowych | Tworzenie wersji | 14 wersji w drzewie, ranking NRA, głosowanie, porównania, poprawki z Bielikiem |
| Bezpłatny parking przy szpitalach | Zbiórka podpisów | 71 308 / 100 000 podpisów, 7 kroków ustawowych, karta poparcia do druku, podpis-postulat |
| Defibrylator AED w każdej szkole | W Sejmie | 142 906 podpisów, etapy prac w Sejmie |

**Wersja** ma: numer, tytuł, autora (imię i inicjał, miasto), datę, rodzica, tekst (jednostki redakcyjne),
jednozdaniowy opis zmiany od Bielika, 6 liczników NRA, liczbę głosów za i przeciw oraz ocenę rankingu 0–100.

## 3. Wygląd ogólny

- **Styl bazowy** mObywatel.ai: jasnoszare tło, białe karty o dużym promieniu (~16 px), czerwony akcent (#d0103a-ish)
  na przyciskach i linkach, font systemowy (SF/Inter), duże nagłówki.
- **Kolory faz:** niebieski (tworzenie), czerwony (zbiórka), zielony (Sejm). Używają ich etykiety-„pigułki” i paski postępu.
- **Teksty ustaw** są pisane szeryfem (Georgia-like) w białej karcie. Diff: zielone podkreślenie z tłem oznacza dodane,
  czerwone przekreślenie usunięte. W porównaniu A/B: niebieski to A, pomarańczowy to B.
- **Ramka Bielika:** fioletowa pigułka „✧ Streszczenie: Bielik 11B” nad akapitem. Pod spodem szary dopisek
  „Tekst wygenerował model językowy…”.
- **Nawigacja modułu:** jeden pełnoekranowy arkusz („sheet”) nad aplikacją. Ma stos ekranów, u góry
  „‹ Zamknij/Wróć” i tytuł na środku. Brak dolnej nawigacji modułu.

## 4. Wejścia do modułu

1. **Karta w portfelu** „Inicjatywy obywatelskie” (czerwono-fioletowa, z §), na samej górze stosu dokumentów (`01-start.png`).
2. **Ikona §** w nagłówku, obok koperty.
3. **Kafelek przypomnienia** nad polem czatu: „Zbiórka: parking przy szpitalach · Zostało 33 dni · i 4 inne sprawy”.
   Drugi kafelek (rotuje): „Nowa wersja projektu, który poparłaś”.
4. **Czat:** fraza typu „Chcę zmienić prawo”, „poprzeć zbiórkę”, „nowa wersja” uruchamia scenariusz SUWEREN.
5. **Intro przy pierwszej wizycie** (tylko telefon i wąskie okno, `00-intro.png`): logo §, dwa zdania,
   przyciski „Zobacz inicjatywy” i „Rozejrzę się sam”.
6. **Desktop ≥1100 px** (`17-desktop.png`): po lewej panel koncepcji (logo, nagłówek, akapit, 4 kroki
   „Przejdź przez pokaz”, przełącznik osób Marta/Jan/Ewa/Kacper, zastrzeżenie). Po prawej telefon w ramce iPhone'a.

## 5. Ekrany w arkuszu (przeglądanie)

### 5.1 Lista: „Inicjatywy obywatelskie” (`02-lista-calosc.png`)
Od góry:
- H2 „Zmieniaj prawo razem z innymi”;
- 3-wierszowy lead o progu 120 000 deklaracji i 100 000 podpisów;
- karta zaufania z tarczą „Jedna osoba, jeden głos” (3 linijki);
- segmenty-filtry Wszystkie / Tworzone / Zbiórki podpisów / W Sejmie (ostatni ucięty, przewija się w poziomie);
- 3 karty projektów, każda z: pigułka fazy + kategoria + liczba wersji, tytuł, podtytuł, pasek postępu, dwie liczby pod paskiem;
- przyciski-kontury „Mam pomysł na zmianę prawa” i „Jak to działa?”;
- drobny disclaimer.

### 5.2 Projekt w fazie tworzenia (`03-projekt-tworzony-calosc.png`, ok. 4 ekrany przewijania)
1. Pigułka fazy, meta (kategoria · 14 wersji · 99 549 osób popiera), H2 tytuł, akt prawny.
2. **Pasek faz** (3 zakładki-segmenty, aktywna podkreślona na czerwono). Wygląda jak klikalne zakładki, ale nie jest.
3. **Streszczenie Bielika:** długi akapit, ok. 12 linijek.
4. „CO ZMIENIA SIĘ W USTAWIE”: diff art. 23 ust. 1 wobec obecnego prawa, legenda, źródło.
5. „PROWADZI W RANKINGU”: karta wersji 13 (tytuł, autor, opis zmiany), pasek NRA w 6 kolorach, liczby,
   drugi pasek (postęp do progu), przyciski „Popieram” i „Jestem przeciw”.
6. „CO SIĘ STANIE PO 120 000 DEKLARACJI”: oś czasu w 5 krokach i notka prawna.
7. Trzy kafle-akcje: Czytaj projekt / Drzewo wersji / Zaproponuj zmianę.
8. Przycisk „Jak liczymy ranking?” i disclaimer.

### 5.3 Tekst wersji (`04-tekst-wersji-calosc.png`)
- Meta, tytuł wersji, opis zmiany (Bielik);
- zakładki „Zmiany wobec wersji N” / „Cały tekst”;
- tekst z diffem;
- karta „Twój głos na wersję N” (Popieram / Przeciw);
- „Pokaż w drzewie” i „Porównaj z inną”.

### 5.4 Drzewo wersji (`05-drzewo-calosc.png`)
- Lead (4 linijki instrukcji).
- SVG drzewo: kółka z numerem, wielkość = liczba głosów, kolor od szarego do ciemnozielonego = ocena.
  Zielona ścieżka prowadzi do najlepszej wersji. Ramka przerywana zielona oznacza najlepszą, pomarańczowa obiecującą.
  Czarna kropka to Twój głos, a pogrubiony obrys zaznaczenie.
- Skala kolorów i legenda.
- **Karta zaznaczonej wersji:**
  - tytuł, autor, pigułki statusu, opis;
  - pasek NRA i **lista 6 liczników** (nowe poparcie, utrzymane poparcie, przekonani przeciwnicy, nowy sprzeciw,
    utrzymany sprzeciw, utraceni zwolennicy), zdanie podsumowania, ocena /100, głosy w tygodniu;
  - Popieram / Przeciw, Czytaj / Porównaj.

### 5.5 Porównanie wersji (`06-porownanie.png`)
- Dwa selekty (A niebieski, B pomarańczowy) z uciętymi tytułami;
- linijka „Wspólny przodek: wersja 13. Ścieżka A… Ścieżka B…”;
- zakładki A ↔ B / Co zmieniło A / Co zmieniło B;
- tylko zmienione jednostki;
- legenda.

### 5.6 Jak to działa (`07-jak-to-dziala-calosc.png`)
- Numerowana lista 8 punktów, każdy z pogrubionym tytułem i 2–5 linijkami tekstu
  (tożsamość, wersje jak gałęzie, ranking NRA, Bielik, deklaracje ≠ podpisy, zbiórka zgodna z ustawą, postulat, prywatność);
- notka o modelu.

### 5.7 Projekt w zbiórce (`08-projekt-zbiorka-calosc.png`)
- Nagłówek i pasek faz;
- karta liczb:
  - pasek z liczbą podpisów, „zostało 33 dni”;
  - 104 950 kart wygenerowanych, „dziś +2140”;
  - nazwa komitetu;
- „PRZEBIEG ZGODNIE Z USTAWĄ”: oś czasu 7 kroków z datami i artykułami (5 zrobionych, 1 bieżący, 1 przyszły);
- streszczenie Bielika (ok. 13 linijek);
- „TEKST ZAMROŻONY DO ZBIÓRKI”: pełny tekst ustawy;
- notka o art. 7 ust. 2;
- przycisk główny „Poprzyj: karta do podpisu” i kontur „Podpis w aplikacji (postulat)”.

### 5.8 Projekt w Sejmie (`09-projekt-w-sejmie.png`)
- Nagłówek i pasek faz;
- streszczenie;
- „Przebieg” w formie wierszy etykieta–wartość;
- notka o kadencji.

## 6. Ścieżki w czacie

Akcje wymagające potwierdzenia albo AI dzieją się w czacie, jak inne sprawy w mObywatelu: arkusz się zamyka i otwiera się rozmowa.

1. **Pomysł → duplikat** (`10-czat-pomysl-duplikat-calosc.png`):
   - „Chcę zmienić prawo” daje akapit powitalny i 3 chipy;
   - „Mam pomysł…” prosi o jedno zdanie (chip z przykładem);
   - pigułka „Bielik” i odpowiedź, że podobny projekt istnieje;
   - karta projektu (wersje, popiera, prowadzi);
   - chipy: Pokaż projekt / Zaproponuj w nim zmianę / Mimo to załóż nowy.
2. **Poprawka** (`11-…`, `12-…`):
   - bot mówi, do której wersji dopiszemy zmianę;
   - chipy z 3 przygotowanymi prośbami (w demo statycznym wpisanie własnej treści daje komunikat „wybierz przykład”);
   - kropki „pisze…”;
   - karta „Twoja poprawka w języku ustawy” (Bielik, jednozdaniowe streszczenie, diff tylko zmienionych jednostek, ostrzeżenie);
   - karta potwierdzenia „Opublikować jako nową wersję?” z 4 wierszami i przyciskami Anuluj / Opublikuj;
   - Face ID;
   - zielona karta „Wersja 15 opublikowana”, akapit, chipy „Pokaż w drzewie” / „Porównaj”.
3. **Zbiórka i karta poparcia** (`13-…`, `14-…`):
   - zdanie o stanie zbiórki;
   - karta projektu z długim streszczeniem i 3 wierszami;
   - chipy;
   - „Poprzyj projekt”: akapit o art. 9 ust. 2, potem karta potwierdzenia z 6 wierszami danych (PESEL maskowany)
     i notą „nie można wycofać”, na koniec Face ID;
   - **podgląd karty do druku** (nagłówek komitetu, dane, linia podpisu, QR z opisem);
   - karta „Karta gotowa, czekamy na list”;
   - chipy „Przypomnij za 3 dni” / „A gdyby można było podpisać w aplikacji?”.
4. **Podpis-postulat** (`15-…`):
   - akapit z pogrubionym „Dziś ten podpis nie byłby jeszcze ważny”;
   - karta potwierdzenia „Podpisz (pokaz)”;
   - karta wyniku z wierszem „Ważność dziś: brak”.
5. **Nowa wersja popartego projektu** (`16-…`): informacja i karta diffu (Bielik), chipy Popieram / Przeciw / Pokaż w drzewie.

Po każdym głosie pojawia się **toast** u dołu: „Głos zapisany. …” z wyjaśnieniem, jak głos policzył NRA.

## 7. Problemy, które widzę (do dyskusji)

**Architektura informacji**
- Moduł jest **schowany**: wygląda jak jeszcze jedna karta dokumentu w portfelu, choć nie jest dokumentem. Nie ma zakładki „Prawo” obok Dokumentów.
- **Dwa światy nawigacji:** przeglądanie w arkuszu, akcje w czacie. Przejście zamyka arkusz i wrzuca do rozmowy, więc łatwo się zgubić i trudno wrócić do projektu.
- Projekt w fazie tworzenia to **jeden bardzo długi ekran** (4+ ekrany przewijania) z 8 sekcjami tej samej wagi. Najważniejsze („o co chodzi” i „poprzyj tę wersję”) jest rozproszone.
- „Jak to działa” to ściana tekstu. Wyjaśnienia prawne powtarzają się w 4 miejscach (lista, projekt, jak to działa, czat).

**Hierarchia wizualna**
- Za dużo tekstu: streszczenia Bielika mają 10–13 linijek, leady po 3–4. Na telefonie przewija się głównie prozę.
- Ekran projektu ma **dwa paski postępu** jeden pod drugim (NRA i próg), które łatwo pomylić.
- **Pasek faz** wygląda jak klikalne zakładki.
- **6 liczników NRA** to wiedza dla eksperta, a pokazujemy je zwykłemu użytkownikowi w drzewie.
- Kafle-akcje (Czytaj / Drzewo / Zaproponuj) są na samym dole długiego ekranu.
- Przyciski-kontury na liście („Mam pomysł”, „Jak to działa?”) mają ten sam wygląd i wagę.

**Błędy drobne, widoczne na zrzutach**
- W czacie pigułka **„Bielik” łamie się na trzy linijki** („Bi / eli / k”) nad odpowiedzią o duplikacie (`10-…`).
- W porównaniu A↔B zmiana jednej cyfry (3→7) rysuje się jako **nachodzące na siebie znaki** (`06-…`).
- Tekst poprawki od Bielika kończy się „”;” zamiast „”.”. Stary ustęp traci końcowy cudzysłów, a nowy go dostaje: diff pokazuje to jako błąd.
- Selekty w porównaniu obcinają tytuły wersji („Wersja 13: Tak…”).
- Na liście ostatni filtr „W Sejmie” jest ucięty i nic nie sygnalizuje przewijania w poziomie.
- Streszczenia są w liczbie mnogiej i pisane prawniczo, a nie „co to zmienia dla Ciebie”.

**Demo statyczne**
- Wpisanie własnej poprawki kończy się komunikatem „wybierz przykład”. To rozczarowuje, lepiej od razu dać tylko chipy albo podpowiedzieć.
- Brak oczywistej „ścieżki pokazu” na telefonie (na desktopie jest w panelu bocznym).

## 8. Kierunek, który wcześniej zaproponowałem (do weryfikacji)

- Osobna zakładka **„Prawo”** w dolnej nawigacji (Dokumenty / Sprawy / Prawo) zamiast karty w portfelu.
- 4 ekrany zamiast 8:
  1. **Odkrywaj:** „Dotyczy Ciebie”, wyszukiwarka „Zapytaj Bielika o prawo”, krótkie karty;
  2. **Projekt:** jedno zdanie „co to zmienia dla Ciebie”, 3 najlepsze wersje obok siebie, głos,
     „Zapytaj o ten projekt”; drzewo i NRA schowane pod „Historia wersji”;
  3. **Rozmowa z Bielikiem:** pytania i redagowanie poprawki z diffem i publikacją;
  4. **Poprzyj:** jeden pasek postępu ustawowego, karta do druku z QR, karta-postulat.
- Mniej tekstu, stopniowe odsłanianie szczegółów (prawo, NRA, ranking) w rozwijanych sekcjach.

## 9. Pytania do Gemini

1. Czy moduł powinien być zakładką, kartą w portfelu, czy jednym i drugim?
2. Jak ułożyć ekran projektu, żeby w pierwszym ekranie było: o co chodzi, kto popiera, co mogę zrobić?
3. Jak pokazać drzewo wersji i ranking NRA laikowi bez 6 liczników, a ekspertowi z nimi?
4. Czat czy arkusz dla akcji (głos, poprawka, karta poparcia)? A może dolny panel (bottom sheet) nad projektem?
5. Co wyciąć, żeby pokaz dla jury trwał 2 minuty i był zrozumiały bez instrukcji?

## 10. Mapa plików (dla wprowadzania zmian)

- `prototyp/suweren/suweren.js`: wszystkie ekrany (`SCREENS`), scenariusze czatu (`S.sw*`), drzewo, diff, NRA.
- `prototyp/suweren/suweren.css`: style modułu (prefiks `sw-`).
- `prototyp/suweren/wpiecie.js`: karta w portfelu, kafelki przypomnień, podpowiedź w czacie.
- `prototyp/suweren/dane.js`: dane generowane przez `narzedzia/zbuduj_dane.py` (nie edytować ręcznie).
- Baza mObywatel.ai: `core.js` (czat: `say`, `chips`, `info`, `confirmCard`, `result`), `style.css`, `index.html`.
