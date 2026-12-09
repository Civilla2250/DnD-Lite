# Raport prac — wersja 0.6

Data: 8 grudnia 2026. Zmiany wykonano lokalnie. Niczego nie opublikowano na GitHubie.

## Zmiany

- Dodano rzeczywisty generator PDF działający w przeglądarce: lokalny pdfmake 0.2.20 i osadzone czcionki Roboto, z licencjami i sumami kontrolnymi.
- Na końcowym etapie są trzy osobne opcje: pobranie PDF, dotychczasowy wydruk przeglądarkowy oraz eksport JSON. Nazwa PDF zawiera imię postaci i zachowuje polskie znaki.
- Kontrola kompletności jest współdzielona przez kreator i eksport. Niepełna postać otrzymuje listę braków i powroty do etapów; finalny PDF jest blokowany. Sprawdzane są faktyczne wybory, także przy nieaktualnym zapisanym statusie puli.
- Karta A4 zawiera tożsamość, wyniki centralnego kalkulatora, wszystkie umiejętności, wyposażenie z parametrami, talenty, zasoby oraz pola do ręcznych zapisów. Zdolności i zaklęcia są deduplikowane i podzielone na cztery opisane kategorie z odmiennymi symbolami.
- Tekst pozostaje zaznaczalny. Osadzone fonty obsługują polskie znaki. Jasny dokument ma delikatne obramowania, numerację, imię w nagłówku i automatyczny podział długiej zawartości.
- Zachowano model postaci w schemacie 5, zapis i wymianę JSON, 14 klas oraz istniejące zasady. Nie dodano ilustracji ani mechanik. Wersję widoczną na stronie głównej i w kreatorze zmieniono na 0.6.
- Dodano [dokumentację generatora](GENERATOR-PDF.md) i zaktualizowano [schematy danych](SCHEMATY-I-ZAWARTOSC.md).

## Wyniki testów

| Zakres | Wynik |
| --- | --- |
| Dotychczasowy runner `tests/browser.html` | **8/8** |
| Nowy runner `tests/pdf.html` | **8/8** |
| Wojownik, Czarodziej, Bard, Czarnoksiężnik | Po **2 strony A4**, bez ilustracji |
| Syntetyczny wariant z maną, dodatkowym zasobem i limitem użyć | **2 strony**, poprawne koszty, regeneracja i pola zużycia |
| Rozbudowany katalog: +24 zaklęcia, +24 przedmioty, +24 umiejętności, +24 zasoby; długi opis i imię | **10 stron**, zachowane końce wszystkich opisów |
| Polskie znaki | Poprawny odczyt i wygląd `ĄĆĘŁŃÓŚŹŻ ąćęłńóśźż` |
| Źródła zdolności | Wspólny ID z pięciu źródeł występuje raz |
| Kompletność | Finalny eksport zablokowany, lista braków i przycisk powrotu działają |
| Nieaktualny `resolved` z pustym wyborem | Poprawnie wykryty brak |
| Pobranie PDF na widoku komputerowym | Rzeczywisty plik pobrany, ponownie odczytany przez PDF.js: 2 strony i polski tekst |
| Pobranie PDF w emulacji telefonu 390 × 844 z dotykiem | Rzeczywisty plik pobrany i ponownie odczytany: 2 strony i polski tekst |
| Eksport JSON na telefonie | Pobrany i sparsowany; `schemaVersion: 5` |
| Drukowanie | Przyciski wywołują `window.print`; zachowany widok drukowania |
| Brak pliku biblioteki PDF | Czytelny błąd, przycisk ponownie aktywny; pobranie po ponownej próbie działa |
| Szerokości 360, 390, 430, 768, 1280, 1920 px | Brak poziomego overflow na ekranie eksportu |
| Prefiks `/DnD-Lite/` | Katalogi, moduły, biblioteka i pobieranie działają |
| Stan modelu | Generowanie nie modyfikuje postaci |

Wygenerowane pliki sprawdzono lokalnym PDF.js: format A4, liczba stron, numeracja i imię na każdej stronie, tekst i polskie znaki, granice tekstu oraz przecięcia prostokątów tekstowych. Obejrzano wyrenderowane strony czterech profili i wariantów dodatkowych, w tym wszystkie strony karty rozbudowanej. W sprawdzanych plikach nie stwierdzono uciętego ani nakładającego się tekstu.

Karty testowe:

- [Wojownik](../output/pdf/fighter.pdf)
- [Czarodziej](../output/pdf/wizard.pdf)
- [Bard](../output/pdf/bard.pdf)
- [Czarnoksiężnik](../output/pdf/warlock.pdf)
- [Mana i źródła](../output/pdf/mana-i-źródła.pdf)
- [Niekompletna karta robocza](../output/pdf/niekompletna-robocza.pdf)
- [Duża karta, 10 stron](../output/pdf/obszerny.pdf)

Dowody pobrania: `output/pdf/desktop-download.pdf` i `mobile-download.pdf`. Maszynowy wynik runnera PDF: `output/pdf/test-results.json`; obrazy kontrolne: `output/pdf/previews/`.

## Ograniczenia i środowisko

Testy wykonano w lokalnym Chrome przez Playwright; telefon był emulowany. Nie sprawdzono fizycznego telefonu, Safari/iOS, Firefoksa ani drukarki. Fizyczne pobranie pliku przez przeglądarkę zostało sprawdzone — nie ograniczono się do deklaracji dokumentu lub nagłówka `%PDF`.

W systemowym PATH nie ma Node.js, npm, Pythona ani Popplera. Testów `node:test` nie uruchamiano. Użyto dostępnego środowiska JavaScript narzędzia, tymczasowego statycznego serwera HTTP i lokalnego Chrome; PDF.js posłużył do odczytu i renderowania. Użytkownik aplikacji nie musi instalować tych narzędzi. Tymczasowe narzędzia automatyzacji i profil przeglądarki usunięto po testach; runner przeglądarkowy i jego zależności pozostają w projekcie.

Aktualne katalogi mają `baseMana: null` także dla klas magicznych i nie określają podstawowej prędkości. Generator respektuje ten stan: nie dopisuje many i pokazuje `—` dla nieobliczalnego ruchu. Manę zweryfikowano na kopii danych testowych. Zasady robocze pozostają oznaczone w stopce. Tryb karty roboczej jest dostępny w API generatora i testach, bez osobnego przycisku w interfejsie.

## Git

`git rev-parse --show-toplevel` zwraca `fatal: not a git repository (or any of the parent directories): .git`. W katalogu projektu nie ma katalogu ani pliku `.git`; Git nie znajduje metadanych również w jego katalogach nadrzędnych. Jest to folder plików projektu, a nie rozpoznawalny checkout ani worktree.

Na podstawie dostępnych plików nie da się ustalić, czy folder powstał przez kopiowanie, rozpakowanie archiwum, czy wcześniejsze usunięcie `.git`. Brak dowodów na konkretną przyczynę. Nie inicjalizowano repozytorium i nie tworzono ani nie zmieniano metadanych Git. Raport zmian opiera się na edytowanych plikach i testach, nie na `git diff`.
