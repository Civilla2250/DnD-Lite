# DnD-Lite 0.7 — UX, dostępność i stabilność

Zmiany wykonano lokalnie 8 grudnia 2026. Nie publikowano plików i nie inicjalizowano repozytorium Git. Zachowano 10 ras, 14 klas, dotychczasowe mechaniki oraz schemat zapisu 5.

## Audyt początkującego gracza

| Etap | Ustalenie i poprawka |
| --- | --- |
| Rasa | Objaśnienie praktycznej roli rasy, wymaganie jednego wyboru, tekstowe oznaczenie wybranej karty. Szczegóły zdolności dostępne w podglądzie. |
| Klasa | Wyraźny podział na gotowe, testowe i dostępne tylko do podglądu. Szkielety bez zasad zdrowia nie prowadzą do dalszego tworzenia pozornie kompletnej postaci. |
| Zdolności | Objaśniono rodzaje akcji; osobno można rozwinąć zdolności przyznane automatycznie. Grupy pokazują liczbę zaznaczeń, wymaganie i limit. |
| Umiejętności | Wyjaśniono biegłość i premię do rzutu. Obszerny słownik przykładów można rozwinąć zamiast przewijać go za każdym razem. |
| Pochodzenie | Wyjaśniono związek z historią i przyznaniami. Naprawiono utratę przedmiotów z pochodzenia po wybraniu zestawu wyposażenia. |
| Cechy | Wskazówki tłumaczą modyfikator i sugestie klasy. Zmiany cech ponownie sprawdzają wymagania. Wartości niezgodne z nową tablicą są widoczne i wymagają poprawy. |
| Talent | Widoczna liczba wyborów, instrukcja zamiany przy pełnym limicie, blokada niespełnionych wymagań. Usunięty z katalogu talent ma osobny przycisk naprawy. |
| Wyposażenie | Można obejrzeć wszystkie zestawy; wybór zestawu obcej klasy jest blokowany z wyjaśnieniem. |
| Tożsamość | Tylko imię jest wymagane. Naprawiono aktualizację przycisku Dalej po wpisaniu imienia. Formularze mają etykiety, czytelne rozmiary i tryb bez przyklejonej nawigacji podczas edycji. |
| Podsumowanie | Lista braków prowadzi do właściwych etapów. Komunikat rozróżnia komplet wyborów od roboczych zasad i nieustalonych wartości. PDF, druk i JSON pozostają osobnymi czynnościami. |

Teksty pomocy w `tutorials.json` opisują decyzje gracza, a nie strukturę plików czy konfigurację programu. Pozostawiono katalogową zawartość roboczą; nie dopisywano nowych klas, zdolności ani zaklęć.

## Telefon i dostępność

- Katalog jest kompaktowy; na telefonie karty pokazują przede wszystkim nazwę, status i przycisk. Pełny opis znajduje się w osobnym podglądzie.
- Podgląd używa natywnego `dialog`: otwiera się w obrębie ekranu, ma własne przewijanie, widoczny przycisk zamknięcia i podpis. Escape zamyka okno, fokus wraca do przycisku źródłowego, a Tab pozostaje wewnątrz podglądu. Nie trzeba szukać panelu na końcu katalogu.
- Przycisk **Moja postać** prowadzi do podsumowania. Powrót do bieżącego etapu jest dostępny na początku i końcu podsumowania. Przy zmianie między układem telefonu i desktopu stan panelu dostosowuje się do szerokości; na desktopie długi panel może przewijać się niezależnie.
- Przyciski, pola tekstowe, selecty i elementy summary mają co najmniej 44 px wysokości, a wiersze wyboru co najmniej 48 px. Checkboxy mają duże powiązane etykiety. Przyciski nie wymagają hover.
- Pola formularzy mają tekst 16 px. Przy aktywnym polu lub małej wysokości widoku dolna nawigacja przestaje być przyklejona. Uwzględniono safe area i odstęp przewijania do kontrolek.
- Dodano widoczny fokus dla linków, pól, selectów, summary i elementów z tabindex, link pomijania nawigacji oraz obsługę preferencji ograniczonego ruchu.
- Grupy wyborów używają `fieldset` i `legend`. Liczniki mają komunikaty na żywo; usunięto nadmiernie rozległe `aria-live` z całego podsumowania.
- Wybranie, brak i niedostępność są opisane tekstem, nie samym kolorem. Błędy pozostają widoczne do zamknięcia. Przyciski wariantów ilustracji mają stabilne etykiety i `aria-pressed`.
- Zmierzono kontrast sześciu podstawowych kolorów tekstu na trzech używanych tłach. Najniższy wynik wyniósł **5,67:1**. Jest to kontrola palety, nie deklaracja pełnej certyfikacji WCAG.

## Ilustracje

Dodano opcjonalne `images.male` i `images.female`, z zachowaniem starszego `image`. Obsługiwane są zero, jeden i dwa warianty, niedostępny plik oraz przełączanie w podglądzie. Obszar ilustracji ma proporcje 2:3 i używa `contain`, bez przycinania sylwetki. Wariant nie zmienia mechaniki ani zapisu. Brak ilustracji nie zajmuje niepotrzebnie dużego pustego obszaru.

Nie wygenerowano ani nie pobrano ilustracji. Integrację przełącznika sprawdzono przy użyciu istniejących ikon projektu jako tymczasowych ścieżek testowych. Strukturę i zalecane nazewnictwo opisuje [dokumentacja schematów](SCHEMATY-I-ZAWARTOSC.md).

## Aktualizacja katalogów i zapisy

Dodano wąski moduł `catalogState.js`, który odtwarza stan pochodny przez istniejący silnik przyznań i wyborów. Kalkulator statystyk pozostał jeden. Definicje wybrane po ID pochodzą z aktualnych katalogów, zamiast ze starych kopii zapisanych wraz z postacią.

Poprawne wybory, cechy i tożsamość są zachowywane. Nieaktualne zaznaczenia pozostają widoczne do naprawy, lecz nie przyznają nieprawidłowych efektów. Nowe obowiązkowe pule są wykrywane. Dawne pule są zachowywane do ewentualnego powrotu do wcześniejszej klasy. Ręczne stare wpisy bez definicji trafiają do danych odzyskiwania. Zapobiegnięto podwójnemu naliczaniu modyfikatorów zestawu przy starych wpisach wyposażenia bez źródeł.

Przed wczytaniem/importem zapisywana jest poprzednia surowa kopia w localStorage pod kluczem zakończonym `-backup`. Uszkodzony zapis oraz konflikt z inną kartą wstrzymują automatyczny zapis; zamknięcie starszej karty nie nadpisuje nowszej postaci. Import sprawdza również typy zagnieżdżonych danych. Nieistniejące ID wyborów nie uniemożliwiają wczytania postaci do naprawy.

`creationStatus` i `config.requiredStats` sterują gotowością z danych. Klasa bez zdrowia oraz niekompletna postać nie mogą otrzymać finalnego PDF. Jawnie pusta pula `optionIds: []` nie udostępnia już przypadkowo całego katalogu.

## Wyniki testów

| Testy automatyczne | Wynik |
| --- | --- |
| Dotychczasowe `engine.test.js` i `catalogs.test.js` | **7/7** |
| Nowe `updates.test.js` | **16/16** |
| Dotychczasowy runner `tests/browser.html` | **8/8** |
| Runner PDF `tests/pdf.html` | **8/8** |
| Łącznie | **39/39** |

Testy aktualizacji obejmują cztery profile, idempotencję i brak mutacji wejścia, zmianę opisu/zdrowia/efektu zdolności, usunięte opcje, nowe pule, wymagania cech i talentów, zależności między przyznaniami, usuniętą klasę i talent, zachowanie wyposażenia, powrót do dawnej klasy, puste pule, warianty ilustracji, uszkodzony import, odzyskiwanie ręcznych wpisów i zmianę tablicy cech.

Dodatkowo wykonano w Chrome:

- Pełne utworzenie Wojownika w mobilnym widoku oraz Czarodzieja na desktopie, z faktycznym pobraniem PDF.
- Osobną emulację telefonu z obsługą dotyku: otwarcie i zamknięcie podglądu przez tap oraz rzeczywiste pobranie PDF po imporcie kompletnej postaci.
- Wszystkie **10 etapów × 6 szerokości = 60 widoków**, dla 360, 390, 430, 768, 1280 i 1920 px: brak poziomego overflow.
- Widok o wysokości 400 px z aktywnym polem: nawigacja statyczna, tekst pola 16 px, brak poziomego overflow.
- Podgląd z Enter, obieg Tab, Escape, blokadę fokusu poza oknem i powrót fokusu; przejście do podsumowania i powrót.
- Zapis sprzed aktualizacji katalogu: nowy opis i zdrowie pojawiają się w aplikacji, nieaktualny wybór blokuje PDF i może zostać poprawiony.
- Usunięty talent: widoczne wyjaśnienie, usunięcie dawnego wyboru i wybór nowego talentu.
- Ilustracje: przełączenie źródła obrazu i stanu `aria-pressed`, proporcja 2:3, `contain`, brak zmiany JSON postaci, komunikat po błędzie pliku.
- Uszkodzony zapis: pozostaje nienadpisany po opuszczeniu aplikacji. Zapis z innej karty również pozostaje zachowany po zamknięciu starszej karty.
- Działanie pod prefiksem `/DnD-Lite/`, odpowiadającym sposobowi hostowania na GitHub Pages.

Wyniki maszynowe: [test-results.json](../output/0.7/test-results.json), [60 widoków](../output/0.7/responsive.json). Materiały kontrolne: [katalog mobilny](../output/0.7/mobile-catalog.png), [podgląd mobilny](../output/0.7/mobile-preview.png), [Wojownik z mobilnego przebiegu](../output/0.7/mobile-fighter.pdf), [Czarodziej z desktopowego przebiegu](../output/0.7/desktop-wizard.pdf).

## Pozostałe ograniczenia

Nie testowano fizycznego telefonu, rzeczywistej klawiatury systemowej Android/iOS, Safari, Firefoksa, drukarki ani czytnika ekranu. Telefon i małą wysokość ekranu sprawdzono w Chrome; działanie na sprzęcie pozostaje do potwierdzenia. Test fokusu i semantyki DOM nie zastępuje testu z NVDA/VoiceOver.

Aktualne profile nadal są testowe. Nie ustalono zasad ruchu ani many dla klas, które mają puste wartości; nie wprowadzono ich w ramach poprawek UX. Nowa zawartość wykorzystująca obecne wzory, wymagania i źródła może być rozwijana przez JSON. Nowy rodzaj mechaniki wciąż wymaga kodu. Katalogi muszą pozostać spójne referencyjnie; zmiany są wczytywane przy odświeżeniu strony, bez hot reload.

Nie instalowano Node.js/npm jako wymogu aplikacji. Testy `node:test` uruchomiono tym razem za pomocą dostępnego środowiska JavaScript narzędzia. Do automatyzacji użyto tymczasowego Playwright i osobnego profilu Chrome. Generator PDF i aplikacja nadal działają jako statyczna strona. Brak `.git` pozostaje bez zmian; nie inicjalizowano repozytorium i nie publikowano wersji 0.7.
