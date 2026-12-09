# D&D Lite 0.8 — D&D Lite Studio

Prace wykonano lokalnie 8 grudnia 2026. Dodano osobny panel [editor.html](../editor.html), bez odnośnika w menu gracza. Nie publikowano zmian, nie inicjalizowano Git, nie zmieniano zasad ani docelowej zawartości katalogów. Kreator zachował swoją architekturę i schemat zapisu postaci 5. Oznaczenie 0.8 znajduje się na stronie głównej, w kreatorze, Studio i metadanych oraz stopce PDF.

## Zakres zmian

Studio obsługuje rasy, klasy, zdolności, zaklęcia, umiejętności, pochodzenia, talenty, przedmioty, zestawy wyposażenia, konfigurację, samouczki i instrukcję. Udostępniono też atrybuty, wykorzystywane przez odwołania. Formularze zachowują rzeczywiste formaty katalogów; konfiguracja pozostaje pojedynczym obiektem.

Dodano wyszukiwanie, filtr gotowości, tworzenie, edycję, duplikowanie, usuwanie z potwierdzeniem, podgląd JSON, import oraz eksport. Pola odwołań korzystają z list nazw; brakujące ID pozostają widoczne. Tablice mają dodawanie, duplikowanie, usuwanie i zmianę kolejności. Nieznane pola pozostają w kopii i eksporcie.

Klasy, zdolności i zaklęcia mają formularze opcji mechanicznych: zdrowia, many, cech, przyznań, pul, biegłości, wymagań, źródeł, zasobów, kosztów, limitów, odnawiania i modyfikatorów. Obsługiwane są oba warianty ilustracji oraz starsze `image`; nie pobierano ani nie generowano grafik. Pozostałe katalogi używają prostszego formularza rekurencyjnego.

Osobny model projektu zapisuje katalogi i szkic formularza w `dnd-lite-studio-v08`. Przywraca szkic po odświeżeniu, pozwala go odrzucić albo zatwierdzić i przywrócić wybrany katalog z gry. Nie zapisuje plików projektu i nie ingeruje w pamięć postaci. Konflikt kart oraz uszkodzona kopia blokują automatyczny zapis. Przy niedostępnej pamięci nadal można edytować i eksportować.

Eksport obejmuje pojedynczy JSON, ZIP wszystkich zmienionych katalogów lub ZIP kompletnego zestawu z manifestem. Archiwa zawierają standardowe pliki katalogowe, bez alternatywnego formatu danych. Błędy całego zestawu wymagają jawnego potwierdzenia przed eksportem. Walidacja Studio rozszerza istniejący `dataValidator.js` o typy, wymagane pola, pule, wymagania, modyfikatory, zasoby i gotowość.

Na telefonie operacje plikowe są zwinięte, katalog ma ograniczoną wysokość, a otwarcie wpisu przewija do formularza i przenosi fokus. Sekcje zagnieżdżone rozwija się osobno; po dodaniu wiersza pozostają otwarte. Kontrolki mają co najmniej 44 px, pola tekst 16 px, etykiety, widoczny fokus i tekstowe komunikaty. Nie ma przyklejonych paneli zasłaniających formularz na telefonie.

## Testy

| Zestaw | Wynik |
| --- | --- |
| Dotychczasowe testy silnika i katalogów | 7/7 |
| Testy aktualizacji z 0.7 | 16/16 |
| Dotychczasowy runner przeglądarkowy | 8/8 |
| Dotychczasowy runner PDF | 8/8 |
| Nowe `studio.test.js` | 15/15 |
| **Łącznie** | **54/54** |

Nowe testy obejmują izolację kopii, osobny klucz pamięci, przywracanie szkicu, zachowanie nieznanych pól, zatwierdzanie i cofanie, struktury importu, uszkodzony projekt, unikalne ID, zerwane odwołania, typy zagnieżdżone, pule, wymagania, modyfikatory, statusy, mapowanie pól do katalogów, szablony nowych wpisów, ZIP oraz integrację eksportowanej klasy, zdolności i przedmiotu z istniejącym silnikiem.

Dodatkowo wykonano w Chrome:

- Utworzenie przez formularze próbnej zdolności i przedmiotu, duplikację i edycję klasy oraz aktualizację zestawu wyposażenia. Eksport ZIP został odczytany przez .NET `ZipArchive`; wszystkie 14 plików są poprawnymi JSON-ami.
- Wczytanie wyeksportowanych katalogów w izolowanej sesji kreatora poprzez odpowiedzi HTTP. Pełny przebieg mobilny uwzględnił próbną klasę, zdolność i przedmiot oraz pobrał rzeczywisty PDF. Katalogi źródłowe w `data/` nie zostały zastąpione.
- Edycję istniejącego Wojownika w formularzu: bazowe zdrowie 10 → 11, bez zmiany JavaScript. Kreator z wyeksportowanym katalogiem przeliczył tę samą postać z 13 do 14 punktów zdrowia.
- Pełne utworzenie Czarodzieja w desktopowym kreatorze z oryginalnymi katalogami i pobranie PDF.
- **78 widoków Studio** (13 katalogów × 6 szerokości) oraz **60 widoków kreatora** (10 etapów × 6 szerokości): 360, 390, 430, 768, 1280 i 1920 px, bez poziomego overflow.
- Przywrócenie zmienionego szkicu po odświeżeniu, cofnięcie szkicu, import i eksport nieznanych zagnieżdżonych pól, odrzucenie uszkodzonego JSON bez zmiany projektu oraz anulowanie eksportu z błędami bez pobrania pliku.
- Wyszukiwanie i filtr gotowości, zachowanie zapisu postaci, ochronę przed konfliktem dwóch kart, zachowanie uszkodzonego zapisu oraz edycję przy zablokowanym `localStorage`.
- Etykiety kontrolek, przejście Tab i widoczny fokus; działanie pod prefiksem `/DnD-Lite/`.

Wyniki maszynowe: [test-results.json](../output/0.8/test-results.json), [responsywność Studio](../output/0.8/responsive.json), [responsywność kreatora](../output/0.8/creator-responsive.json). Podglądy: [telefon](../output/0.8/studio-mobile.png), [formularz telefonu](../output/0.8/studio-mobile-form.png), [desktop](../output/0.8/studio-desktop.png). Artefakty integracji: [próbne katalogi ZIP](../output/0.8/studio-test-catalogs.zip), [próbna postać PDF](../output/0.8/studio-test-character.pdf), [Czarodziej PDF](../output/0.8/desktop-wizard.pdf). Próbne wpisy są wyłącznie materiałem testowym w `output/0.8/`, nie zawartością gry.

## Ograniczenia

Formularze pozostałych katalogów są uniwersalne, a konfiguracja używa nazw technicznych istniejących pól. Nie ma importu ZIP, automatycznego przepisywania ID w zależnych katalogach, automatycznego scalania ze zmienionymi plikami gry ani wielopoziomowej historii cofania. Cofanie dotyczy otwartego szkicu; przywracanie katalogu wymaga potwierdzenia. Eksport z błędami jest możliwy wyłącznie po ostrzeżeniu, na potrzeby przenoszenia niedokończonego projektu.

Walidator nie dowodzi osiągalności każdej kombinacji wymagań ani równowagi zasad. Nowy rodzaj mechaniki nadal wymaga kodu. Nie przeprowadzono testów na fizycznym telefonie, z klawiaturą Android/iOS, czytnikiem ekranu, Safari ani Firefox. Testy klawiatury i etykiet nie oznaczają pełnej certyfikacji dostępności.

Node.js/npm nie instalowano jako zależności aplikacji. Testy `node:test` uruchomiono w dostępnym środowisku JavaScript narzędzia; automatyzacja korzystała z tymczasowego Playwright i osobnego profilu Chrome. Instrukcja użytkowania: [STUDIO.md](STUDIO.md).
