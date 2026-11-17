"""Demo bills for the SUWEREN prototype: full texts of every version in the version tree.

A version is a list of drafting units (one line per art./ust./pkt). Each child is defined
as an edit of its parent, mirroring SUWEREN's "snapshot + delta from parent" storage.
Statute texts quoted here are public-domain normative acts (art. 4 Polish copyright law).
"""
from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class Version:
    id: str
    parent: str | None
    title: str
    author: str
    date: str  # ISO date the version was published
    units: list[str]
    features: dict[str, float] = field(default_factory=dict)


def edit(units: list[str], replace: dict[int, str] | None = None,
         insert_after: dict[int, list[str]] | None = None, delete: set[int] | None = None) -> list[str]:
    """Return a new unit list; indices always refer to the parent's units."""
    replace, insert_after, delete = replace or {}, insert_after or {}, delete or set()
    out: list[str] = []
    for i, u in enumerate(units):
        if i not in delete:
            out.append(replace.get(i, u))
        out.extend(insert_after.get(i, []))
    return out


# ---------------------------------------------------------------- project 1: e-voting in housing communities
# Current law (Dz.U. 2026 poz. 232), art. 23 ust. 1, used as the "before" text on the project page.
UWL_ART23_UST1 = (
    "1. Uchwały właścicieli lokali są podejmowane bądź na zebraniu, bądź w drodze indywidualnego zbierania "
    "głosów przez zarząd; uchwała może być wynikiem głosów oddanych częściowo na zebraniu, częściowo w drodze "
    "indywidualnego ich zbierania."
)

ROOT = [
    "Art. 1. W ustawie z dnia 24 czerwca 1994 r. o własności lokali (Dz. U. z 2026 r. poz. 232) wprowadza się następujące zmiany:",
    "1) w art. 23 ust. 1 otrzymuje brzmienie:",
    "„1. Uchwały właścicieli lokali są podejmowane bądź na zebraniu, bądź w drodze indywidualnego zbierania głosów przez zarząd, "
    "bądź w drodze głosowania elektronicznego; uchwała może być wynikiem głosów oddanych w różnych trybach.”;",
    "2) po art. 23 dodaje się art. 23a w brzmieniu:",
    "„Art. 23a. 1. Głosowanie elektroniczne zarządza i przeprowadza zarząd w systemie teleinformatycznym zapewniającym "
    "identyfikację właściciela lokalu, w szczególności przy użyciu aplikacji mObywatel.",
    "2. Głosowanie elektroniczne trwa nie krócej niż 7 dni.",
    "3. Wyniki głosowania zarząd udostępnia właścicielom lokali niezwłocznie po jego zakończeniu.”.",
    "Art. 2. Ustawa wchodzi w życie po upływie 6 miesięcy od dnia ogłoszenia.",
]

BASE_FEATURES = dict(days14=0, paper=0, exclusive=0, open_votes=0, notify=0, proxy=0,
                     detail=0, quorum=0, manager=0, vacatio3=0, notice7=0, change_vote=0)


def feats(parent: dict[str, float], **kw: float) -> dict[str, float]:
    f = dict(parent)
    f.update(kw)
    return f


def build_wspolnoty() -> list[Version]:
    v: dict[str, Version] = {}

    def add(id_, parent, title, author, date, units, **kw):
        pf = v[parent].features if parent else BASE_FEATURES
        v[id_] = Version(id_, parent, title, author, date, units, feats(pf, **kw))
        return v[id_].units

    s1 = add("s1", None, "Wersja wyjściowa", "Tomasz W., Gdańsk", "2026-09-28", ROOT)
    s2 = add("s2", "s1", "Głosowanie trwa 14 dni", "Irena K., Łódź", "2026-10-01",
             edit(s1, replace={5: "2. Głosowanie elektroniczne trwa nie krócej niż 14 dni."}), days14=1)
    s3 = add("s3", "s1", "Karta papierowa na żądanie", "Krzysztof B., Lublin", "2026-10-02",
             edit(s1, replace={6: "4. Wyniki głosowania zarząd udostępnia właścicielom lokali niezwłocznie po jego zakończeniu.”."},
                  insert_after={5: ["3. Na żądanie właściciela lokalu zarząd doręcza mu kartę do głosowania w postaci papierowej; "
                                    "głos oddany na tej karcie wlicza się do wyniku głosowania elektronicznego."]}), paper=1)
    s4 = add("s4", "s1", "Wyłącznie przez mObywatela", "Paweł D., Warszawa", "2026-10-03",
             edit(s1, replace={4: "„Art. 23a. 1. Głosowanie elektroniczne zarządza i przeprowadza zarząd wyłącznie przy użyciu "
                                  "aplikacji mObywatel."}), exclusive=1)
    s5 = add("s5", "s3", "Karta papierowa i 14 dni", "Irena K., Łódź", "2026-10-06",
             edit(s3, replace={5: "2. Głosowanie elektroniczne trwa nie krócej niż 14 dni."}), days14=1)
    s6 = add("s6", "s3", "Jawne głosy imienne", "Marek Z., Poznań", "2026-10-08",
             edit(s3, replace={7: "4. Wyniki głosowania, wraz z informacją o sposobie głosowania każdego właściciela lokalu, "
                                  "zarząd udostępnia właścicielom lokali niezwłocznie po jego zakończeniu.”."}), open_votes=1)
    s7 = add("s7", "s5", "Zawiadomienie w aplikacji", "Agnieszka P., Kraków", "2026-10-12",
             edit(s5, replace={7: "5. Wyniki głosowania zarząd udostępnia właścicielom lokali niezwłocznie po jego zakończeniu.”."},
                  insert_after={6: ["4. O głosowaniu zarząd zawiadamia każdego właściciela lokalu co najmniej 3 dni przed jego "
                                    "rozpoczęciem, w tym za pośrednictwem aplikacji mObywatel."]}), notify=1)
    s8 = add("s8", "s5", "Krótsze vacatio legis", "Jakub S., Wrocław", "2026-10-14",
             edit(s5, replace={8: "Art. 2. Ustawa wchodzi w życie po upływie 3 miesięcy od dnia ogłoszenia."}), vacatio3=1)
    s9 = add("s9", "s7", "Wyniki z sumą udziałów", "Agnieszka P., Kraków", "2026-10-19",
             edit(s7, replace={8: "5. Wyniki głosowania, obejmujące liczbę głosów oddanych za uchwałą i przeciw niej oraz sumę "
                                  "odpowiadających im udziałów, zarząd udostępnia właścicielom lokali niezwłocznie po jego zakończeniu.”."}),
             detail=1)
    s10 = add("s10", "s7", "Pełnomocnik w aplikacji", "Stanisław M., Opole", "2026-10-21",
              edit(s7, replace={8: "6. Wyniki głosowania zarząd udostępnia właścicielom lokali niezwłocznie po jego zakończeniu.”."},
                   insert_after={7: ["5. Właściciel lokalu może udzielić pełnomocnictwa do oddania głosu w głosowaniu "
                                     "elektronicznym, w tym przy użyciu aplikacji mObywatel."]}), proxy=1)
    s11 = add("s11", "s2", "Kworum połowy udziałów", "Ryszard O., Bydgoszcz", "2026-10-23",
              edit(s2, insert_after={5: ["3. Uchwała podjęta w drodze głosowania elektronicznego jest ważna, jeżeli w głosowaniu "
                                         "wzięli udział właściciele lokali, którym przysługuje co najmniej połowa udziałów."]},
                   replace={6: "4. Wyniki głosowania zarząd udostępnia właścicielom lokali niezwłocznie po jego zakończeniu.”."}),
              quorum=1)
    s12 = add("s12", "s4", "Bez wyjątków dla papieru", "Paweł D., Warszawa", "2026-10-25",
              edit(s4, replace={6: "3. Głos oddany w innej formie niż w aplikacji mObywatel jest nieważny. Wyniki głosowania zarząd "
                                   "udostępnia właścicielom lokali niezwłocznie po jego zakończeniu.”."}), exclusive=2)
    s13 = add("s13", "s9", "Także zarządca nieruchomości", "Elżbieta R., Katowice", "2026-10-30",
              edit(s9, replace={4: "„Art. 23a. 1. Głosowanie elektroniczne zarządza i przeprowadza zarząd albo zarządca, któremu zarząd "
                                   "nieruchomością wspólną powierzono w sposób określony w art. 18 ust. 1, w systemie teleinformatycznym "
                                   "zapewniającym identyfikację właściciela lokalu, w szczególności przy użyciu aplikacji mObywatel."}),
              manager=1)
    add("s14", "s13", "Zawiadomienie 7 dni wcześniej", "Bartosz L., Rzeszów", "2026-11-12",
        edit(s13, replace={7: "4. O głosowaniu zarząd zawiadamia każdego właściciela lokalu co najmniej 7 dni przed jego "
                              "rozpoczęciem, w tym za pośrednictwem aplikacji mObywatel."}), notice7=1)
    return list(v.values())


# Plain-language proposals the demo user can pick; Bielik turns each into a new version of BEST.
DEMO_PROPOSALS = [
    {"id": "p_zmiana", "chip": "Można zmienić głos do końca", "prosba":
        "Chcę, żeby do końca głosowania można było zmienić swój głos, bo czasem ktoś się pomyli albo zmieni zdanie."},
    {"id": "p_wynik", "chip": "Wynik przychodzi powiadomieniem", "prosba":
        "Niech wynik głosowania przychodzi każdemu właścicielowi jako powiadomienie w aplikacji mObywatel, a nie tylko wisi na klatce."},
    {"id": "p_10dni", "chip": "10 dni zamiast 14", "prosba":
        "14 dni to za długo, wystarczy 10 dni na głosowanie."},
]

# ---------------------------------------------------------------- project 2: free hospital parking (signature collection)
PARKING = [
    "Art. 1. W ustawie z dnia 15 kwietnia 2011 r. o działalności leczniczej (Dz. U. z 2026 r. poz. 156) po art. 23a dodaje się art. 23b w brzmieniu:",
    "„Art. 23b. 1. Podmiot leczniczy wykonujący działalność leczniczą w rodzaju stacjonarne i całodobowe świadczenia zdrowotne, "
    "który udostępnia miejsca postojowe dla pojazdów pacjentów i osób odwiedzających, zapewnia nieodpłatny postój przez pierwsze 3 godziny.",
    "2. Nieodpłatny postój bez ograniczenia czasu przysługuje:",
    "1) pacjentowi w trakcie hemodializy, chemioterapii lub radioterapii;",
    "2) rodzicowi albo opiekunowi prawnemu małoletniego pacjenta hospitalizowanego.",
    "3. Uprawnienie, o którym mowa w ust. 2, potwierdza się przy użyciu aplikacji mObywatel albo zaświadczenia wydanego przez podmiot leczniczy.”.",
    "Art. 2. Ustawa wchodzi w życie po upływie 3 miesięcy od dnia ogłoszenia.",
]
