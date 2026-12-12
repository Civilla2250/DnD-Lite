# Wojownik — komplet do testów, 0.9.1

Wdrożenie zatwierdzonych propozycji z 12 grudnia 2026. Klasa jest kompletna do tworzenia postaci i pełnego PDF; nie oznacza to zakończonych testów balansu gry.

## Wybory

- 1 specjalizacja: Taktyk, Obrońca albo Magiczny rycerz.
- 1 niezależny styl: Szermierz, Mistrz broni ciężkiej, Mistrz dwóch broni, Strzelec, Tarczownik lub Pięściarz.
- 2 z 8 umiejętności: Akrobatyka, Atletyka, Historia, Intuicja, Opieka nad zwierzętami, Spostrzegawczość, Przetrwanie, Zastraszanie.
- Zestaw wyposażenia. Rekomendacja zależy od stylu, ale nie ogranicza swobody wyboru.
- Zwykłe etapy kreatora: rasa, pochodzenie, cechy, talent i imię.

Mistrzostwo trzech rodzajów broni odłożono poza tę wersję (`weaponMasteryStatus: "deferred"`). Nie jest ukrytym wymaganiem ani dodatkową premią.

## Wyposażenie i ataki

Sześć zestawów: miecz i tarcza, broń szermiercza i tarcza, broń dwuręczna, para lekkich broni, łuk, walka bez broni. Wariant szermierczy pozwala wybrać lekki pancerz i atak oparty na Zręczności. Pozostałe wartości odpowiadają zatwierdzonej tabeli. Każdy zestaw zawiera pakiet podróżny z jawnym opisem zawartości.

Nowa broń Wojownika ma oddzielne identyfikatory, dzięki czemu stare testowe miecze innych klas nie zmieniają obrażeń. `fighter-kit` zachowuje identyfikator, ale korzysta z nowego wyposażenia. Zapisane postacie odczytują jego aktualny skład. Wybrany ponownie zestaw zakłada domyślny pancerz i tarczę. W podsumowaniu można je zdjąć; nieistniejące w ekwipunku elementy są usuwane z noszonego zestawu z komunikatem.

Ciężki pancerz daje 16 obrony niezależnie od dodatniego lub ujemnego modyfikatora Zręczności. Tarcza daje +2, Tarczownik dalsze +1. Lekki pancerz daje 11 + Zręczność. Pięściarz może nosić pancerz.

Podsumowanie i PDF pokazują premie ataku oraz obrażenia, wybierając korzystniejszą dozwoloną cechę. Para broni ma osobny wiersz ataku dodatkowego. Broń dwuręczna ostrzega o konieczności zdjęcia tarczy. Cios Pięściarza podaje warunek pustych rąk i braku tarczy. Lista opisuje dostępne opcje, nie przyznaje dodatkowych ataków. Rzuty i warunkowe efekty rozstrzyga się przy stole.

## Magiczny rycerz i pozostałe doprecyzowania

Magiczne ostrze, Magiczna fala i Odpychający cios są osobnymi wpisami zdolności przyznawanymi przez specjalizację. Zachowano jedną wspólną pulę 3 punktów energii: krótki odpoczynek +1, długi całość.

Fala zastępuje jeden atak, ma zasięg 9 m i premię Siła albo Zręczność + biegłość; obrażenia 2k6 mocy bez cechy. Koszt przepada przy pudle. Nie korzysta ze stylów broni i nie łączy się z ostrzem ani ciosem. Ostrze i cios można połączyć po trafieniu bronią wręcz za 2 punkty; każdy najwyżej raz na trafienie. Nie dodano listy zaklęć.

Szermierz dopuszcza tarczę. Mistrz broni ciężkiej poprawia wyłącznie kości samej broni. Obrońca działa raz we własnej turze bez zużywanego zasobu. Taktyczny umysł wymaga dostępnego Drugiego oddechu i zużywa go tylko przy zmianie porażki w sukces; nie leczy przy tym zdrowia.

## Zależności wspólne

Podstawowy ruch: 9 m. Instrukcja opisuje jedną akcję, jedną akcję dodatkową, jedną reakcję na rundę i jeden atak ze zwykłej akcji Atak. Przypływ akcji dodaje akcję, nie drugą akcję dodatkową ani reakcję.

`config.duplicateSkillPolicy: "replacement"` włącza zastępcze biegłości również dla innych klas. Za każde nadmiarowe niezależne źródło tej samej biegłości pojawia się wybór innej, jeszcze nieposiadanej umiejętności. Brak wyboru blokuje finalny PDF. Usunięcie źródła odbiera zastępczą biegłość i archiwizuje wybór, tak jak inne nieaktywne pule. Powrót do źródła przywraca dozwolony wybór. Premia z biegłości nie sumuje się.

## Ograniczenia

Nie dodano symulatora walki, automatycznych rzutów ani pomiarów odległości. Użycia i zdrowie nadal zmienia się licznikami. Pełne zasady świata (np. odpoczynek i utrata przytomności), balans, fizyczne telefony i inne silniki przeglądarek wymagają odrębnych testów. Pozostałe klasy zachowują własne ostrzeżenia o brakach. Dane postaci i Studio zachowują dotychczasowe klucze oraz schemat zapisu.

## Powtarzalne sprawdzenie

- `node --test` — testy silnika, Studio, migracji i matrycy 18 wariantów.
- `node tests/fighter.browser.mjs` — Chrome/Playwright: pełna ścieżka mobilna, zastępcza biegłość, 18 pełnych PDF pobieranych przyciskiem, kontrola tekstu i granic stron, 6 szerokości, Studio i wcześniejsze testy przeglądarkowe/PDF.
- Artefakty: `output/pdf/fighter/`; raport automatyczny: `results.json`.

Zmiany nie zostały opublikowane w ramach tego etapu.

## Wyniki weryfikacji — 12.12.2026

- 83/83 testy Node: 59 dotychczasowych oraz 24 nowe (18 kombinacji i 6 testów sprzętu, powtórzeń biegłości, zasobów i blokad eksportu).
- 8/8 dotychczasowych testów przeglądarkowych silnika i 8/8 testów generatora PDF.
- 18/18 pełnych kart PDF pobranych z rzeczywistego przycisku kreatora, naprzemiennie przy szerokości 390 i 1280 px. Taktyk i Obrońca: po 3 strony; Magiczny rycerz: po 4 strony. Łącznie 60 stron A4, bez tekstu poza granicami stron i bez oznaczenia karty niekompletnej. Render Poppler i przegląd wszystkich stron na arkuszach kontrolnych: bez ucięcia tekstu i nakładania treści.
- Pełne tworzenie mobilne od pustego zapisu, włącznie z zastępczą biegłością po wyborze pochodzenia i domyślnie noszonym wyposażeniem.
- 24 widoki (4 etapy × 360, 390, 430, 768, 1280, 1920 px): bez poziomego przewijania. Studio: cały zestaw poprawny. Brak błędów JavaScript w badanych przebiegach.

Karty zawierają nadal oznaczenie zasad testowych; kompletność postaci nie jest deklaracją końcowego balansu. Dłuższe tabele i opisy przepływają na kolejne strony. Nie badano fizycznego telefonu ani Safari/Firefox.
