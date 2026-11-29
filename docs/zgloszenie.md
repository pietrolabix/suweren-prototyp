# Zgłoszenie na mObywatel Challenge: szkic pól formularza

Link do prototypu: https://suweren.plaba.me

## Tytuł

Inicjatywy obywatelskie w mObywatelu (SUWEREN): od pomysłu do 100 000 podpisów z pomocą Bielika

## Opis (limit 4000 znaków)

Obywatelska inicjatywa ustawodawcza jest w Konstytucji (art. 118 ust. 2), ale dla zwykłego człowieka to najtrudniejsza sprawa w państwie. Trzeba napisać projekt językiem ustawy, znaleźć ludzi, którzy myślą podobnie, i zebrać 100 000 odręcznych podpisów w 3 miesiące. Dlatego robią to prawie wyłącznie organizacje z prawnikami i wolontariuszami. SUWEREN to nowa sprawa w mObywatelu: prowadzi przez całą tę drogę w telefonie, prostym językiem.

Co poprawiamy w prototypie mobywatel.ai: rozmowa z asystentem świetnie działa przy prostych sprawach, ale gubi się przy procesie wieloetapowym i wspólnej pracy nad dokumentem. W dymkach czatu nie da się śledzić wersji projektu ani porównywać zmian w przepisach. Dodajemy zakładkę „Prawo” obok „Dokumentów”. Stan sprawy jest zawsze na ekranie: jedno zdanie o tym, co projekt zmienia dla Ciebie, pasek poparcia i etap. Każde działanie (głos, poprawka, karta poparcia) otwiera się w panelu nad projektem, bez gubienia kontekstu. Asystent zostaje wejściem: na „Chcę zmienić prawo” albo „Chcę poprzeć zbiórkę” odpowiada i otwiera właściwe miejsce.

Korzystamy z tego, co mObywatel już ma: potwierdzonej tożsamości (jedna osoba, jeden głos), danych z rejestru PESEL, Face ID i powiadomień.

Trzy etapy, każdy pokazany w prototypie:

1. Tworzenie. Każdy może zgłosić projekt albo zaproponować poprawkę zwykłymi słowami. Bielik zapisuje ją językiem ustawy, a aplikacja pokazuje zmienione przepisy jak w trybie śledzenia zmian. Poprzednie wersje zostają, więc projekt rośnie jak drzewo, a każde dwie wersje można porównać. Zanim powstanie nowy projekt, Bielik sprawdza, czy ktoś nie pisze już podobnego, żeby głosy się nie rozpraszały.

2. Zbiórka zgodna z ustawą z 24 czerwca 1999 r. Głos w aplikacji to deklaracja, nie podpis. Gdy najlepsza wersja zbierze 120 000 deklaracji (100 000 plus zapas na podpisy nieważne), autorzy zakładają komitet, zbierają 1000 podpisów i zawiadamiają Marszałka Sejmu. Od tej chwili tekst jest zamrożony. Aplikacja przygotowuje kartę poparcia do druku lub zapisu jako PDF, uzupełnioną danymi z rejestru PESEL i kodem QR, więc nikt nie przepisuje ręcznie numeru PESEL ani adresu, w których łatwo o błąd unieważniający podpis. Obywatel podpisuje kartę odręcznie i wysyła listem. Obok pokazujemy postulat: podpis w mObywatelu przez portal poparcia (w Sejmie jest poselski projekt takiej zmiany), wyraźnie oznaczony jako dziś nieważny.

3. Sejm. Po wniesieniu projektu obywatel widzi jego etap i może włączyć powiadomienie o czytaniu i głosowaniu.

Ranking wersji. Ranking nie liczy samych głosów, tylko sprawdza, czy zmiana przekonuje: każdy głos porównujemy z głosem tej samej osoby na najbliższą wcześniejszą wersję w tej gałęzi. Przekonany przeciwnik liczy się podwójnie, utracony zwolennik też. Wynik to dolna granica przedziału ufności, więc wersja, którą zobaczyło niewiele osób, nie wygra przypadkiem. Użytkownik widzi jedną ocenę 0–100; szczegóły są pod „Jak liczymy ten wynik?”.

Rola Bielika. Bielik 11B redaguje poprawki pisane potocznym językiem, streszcza projekty i zmiany oraz wykrywa podobne inicjatywy. Każdy tekst AI jest oznaczony i przed publikacją zatwierdza go człowiek: model pomaga, decyduje obywatel.

Prywatność. Inni widzą liczby oraz imię i inicjał autora wersji, nie nazwiska głosujących. Dane z karty poparcia dostaje tylko komitet, a przy sprawdzaniu podpisów Marszałek Sejmu i PKW.

Jak obejrzeć: po otwarciu strony aplikacja pyta, czy przeprowadzić Cię przez pokaz. Samouczek w czterech rozdziałach podświetla, co kliknąć (poprawka z Bielikiem, karta poparcia, projekt w Sejmie, nowy pomysł), a klikasz sam. Można też od razu wejść w zakładkę „Prawo”. Projekty, osoby i liczby głosów są przykładowe (symulacja 118 tys. głosujących), a ranking liczy algorytm przeniesiony z wcześniejszego MVP SUWERENA (FastAPI, PostgreSQL). Teksty ustaw w danych to prawdziwe przepisy (ustawa o własności lokali, ustawa o działalności leczniczej).

## Polskie modele i technologie

Bielik 11B v3.1 Instruct (SpeakLeash), uruchomiony lokalnie przez Ollama (kwantyzacja Q4_K_M). Redaguje poprawki obywateli językiem ustawy (jednostki redakcyjne, cudzysłowy, numeracja), streszcza projekty i zmiany prostym językiem oraz wykrywa podobne inicjatywy. Prototyp na stronie jest statyczny, więc odtwarza prawdziwe odpowiedzi Bielika wygenerowane wcześniej. Ta sama aplikacja uruchomiona na komputerze z Bielikiem w Ollamie redaguje dowolną propozycję na żywo.
