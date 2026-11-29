# Zgłoszenie na mObywatel Challenge: szkic pól formularza

Link do prototypu: https://suweren.plaba.me

## Tytuł

Inicjatywy obywatelskie w mObywatelu (SUWEREN): od pomysłu do 100 000 podpisów z pomocą Bielika

## Opis (limit 4000 znaków)

Obywatelska inicjatywa ustawodawcza jest w Konstytucji (art. 118 ust. 2), ale dla zwykłego człowieka to najtrudniejsza sprawa w państwie. Trzeba napisać projekt językiem ustawy, znaleźć ludzi, którzy myślą podobnie, i zebrać 100 000 odręcznych podpisów w 3 miesiące. Dlatego robią to prawie wyłącznie organizacje z prawnikami i wolontariuszami. SUWEREN to moduł mObywatela, który prowadzi przez całą tę drogę, krok po kroku, w telefonie.

Co poprawiamy w prototypie mobywatel.ai: rozmowa z asystentem świetnie działa przy prostych sprawach, ale gubi się przy procesie wieloetapowym i wspólnej pracy nad dokumentem. W dymkach czatu nie da się śledzić wersji projektu ani porównywać zmian w przepisach. Dodajemy zakładkę „Prawo” obok „Dokumentów”. Stan sprawy jest zawsze na ekranie: co projekt zmienia dla Ciebie, ile ma poparcia, na jakim jest etapie. Każde działanie (głos, poprawka, karta poparcia) otwiera się w panelu nad projektem, bez wychodzenia z kontekstu. Asystent zostaje: na „Chcę zmienić prawo” albo „Chcę poprzeć zbiórkę” odpowiada i otwiera właściwe miejsce.

Trzy etapy, każdy pokazany w prototypie:

1. Tworzenie. Każdy może zgłosić projekt albo zaproponować poprawkę zwykłymi słowami. Bielik zapisuje ją językiem ustawy, a aplikacja pokazuje zmienione przepisy jako diff. Poprzednie wersje zostają, więc projekt rośnie jak drzewo, a każde dwie wersje można porównać. Zanim powstanie nowy projekt, Bielik sprawdza, czy ktoś nie pisze już podobnego, żeby głosy się nie rozpraszały.

2. Zbiórka zgodna z ustawą z 24 czerwca 1999 r. Głos w aplikacji to deklaracja, nie podpis. Gdy najlepsza wersja zbierze 120 000 deklaracji (100 000 plus zapas na nieważne podpisy), autorzy zakładają komitet, zbierają 1000 podpisów i zawiadamiają Marszałka Sejmu. Od tej chwili tekst jest zamrożony. Aplikacja przygotowuje kartę poparcia z danymi z rejestru PESEL i kodem QR: obywatel ją drukuje, podpisuje odręcznie i wysyła listem. Obok pokazujemy postulat: podpis w mObywatelu przez portal poparcia (w Sejmie jest poselski projekt takiej zmiany), wyraźnie oznaczony jako dziś nieważny.

3. Sejm. Po wniesieniu projektu obywatel widzi jego etap i może poprosić o powiadomienie o czytaniu i głosowaniu.

Ranking wersji. Jedna osoba to jeden głos, bo tożsamość potwierdza mObywatel. Ranking nie liczy samych głosów, tylko sprawdza, czy zmiana przekonuje. Każdy głos porównujemy z głosem tej samej osoby na najbliższą wcześniejszą wersję w tej gałęzi (algorytm NRA). Przekonany przeciwnik liczy się podwójnie, utracony zwolennik też. Wynik to dolna granica przedziału ufności, więc wersja, którą zobaczyło niewiele osób, nie wygra przypadkiem. Zwykły użytkownik widzi jedną ocenę 0–100; szczegóły są pod „Jak liczymy ten wynik?”.

Rola Bielika. Bielik 11B redaguje poprawki pisane potocznym językiem, streszcza projekty i zmiany oraz wykrywa podobne inicjatywy. Każdy jego tekst jest oznaczony i trzeba go przeczytać przed publikacją: model pomaga, decyduje człowiek.

Prywatność. Inni widzą liczby oraz imię i inicjał autora wersji, nie nazwiska głosujących. Dane z karty poparcia dostaje tylko komitet, a przy sprawdzaniu Marszałek Sejmu i PKW.

Jak obejrzeć: na stronie jest „Pokaz w 2 minuty”, przewodnik przez cztery kroki (poprawka z Bielikiem, karta poparcia, projekt w Sejmie, nowy pomysł bez duplikatów). Można też samemu wejść w zakładkę „Prawo”. Projekty, osoby i liczby głosów są przykładowe (symulacja 118 tys. głosujących), a ranking liczy ten sam algorytm co działające MVP SUWERENA (FastAPI i PostgreSQL). Teksty ustaw w danych to prawdziwe przepisy (ustawa o własności lokali, ustawa o działalności leczniczej).

## Polskie modele i technologie

Bielik 11B v3.1 Instruct (SpeakLeash), uruchomiony lokalnie przez Ollama. Redaguje poprawki obywateli językiem ustawy (jednostki redakcyjne, cudzysłowy, numeracja), streszcza projekty i zmiany prostym językiem i wykrywa podobne inicjatywy. W wersji na stronie odtwarzamy prawdziwe odpowiedzi Bielika wygenerowane wcześniej, bo strona jest statyczna. Uruchomiona lokalnie z Bielikiem aplikacja redaguje dowolną propozycję na żywo.
