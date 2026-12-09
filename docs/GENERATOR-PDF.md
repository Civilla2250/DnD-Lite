# Generator karty postaci — DnD-Lite 0.7

## Korzystanie

Na etapie **Podsumowanie** znajdują się osobne przyciski: **Pobierz kartę postaci PDF**, **Wydrukuj kartę postaci** oraz **Eksportuj dane postaci JSON**. PDF jest rzeczywistym plikiem `application/pdf` o nazwie `DnD-Lite-<imię>.pdf`. Nazwa zachowuje polskie znaki; znaki zabronione w nazwach plików są zastępowane myślnikami.

Przed eksportem sprawdzane są wymagane wybory. Lista braków zawiera opisy i przyciski powrotu do właściwych etapów. Niekompletna postać nie może otrzymać finalnego PDF. Eksport JSON pozostaje dostępny także dla niekompletnej postaci. Wydruk przez przeglądarkę zachowuje dotychczasowy, niezależny widok HTML.

Stronę należy otwierać przez HTTP(S), tak jak kreator 0.5. GitHub Pages może hostować wszystkie pliki pod dowolnym prefiksem projektu. Użytkownik aplikacji nie potrzebuje Node.js, npm ani backendu. Biblioteka i fonty są lokalne; nie ma odwołań do CDN w działającej aplikacji. Nie dodano service workera: pierwsze otwarcie nadal wymaga dostępu do plików strony.

## Przepływ danych

Od wersji 0.7 kreator przed wywołaniem eksportu odświeża postać przez `catalogState.js`. Dzięki temu kalkulator i PDF otrzymują aktualne definicje, przyznania i zweryfikowane wybory. `completion.js` blokuje również niedostępną zawartość, niespełnione wymagania, niepoprawny przydział cech oraz brak wymaganych statystyk wskazanych w `config.requiredStats`. Nie zmieniono formatu PDF ani zasad obliczeń.

- `js/completion.js`: wspólna kontrola kompletności dla nawigacji, podsumowania i generatora. Liczy faktyczne wybory i sprawdza ich dostępność przez `getChoiceOptions`; zapisany status `resolved` nie zastępuje walidacji.
- `js/pdfExport.js`, `buildPdfDefinition(character, catalogs, options)`: tworzy deklaratywny opis dokumentu pdfmake. `catalogs` musi zawierać także `config`. Funkcja wywołuje istniejący `calculateCharacterStats`; nie ma własnych wzorów mechaniki. Model i katalogi nie są modyfikowane.
- Opisy i nazwy są wyszukiwane w katalogach po ID z modelu. Wszystkie kategorie przyznanych zdolności oraz zaklęcia trafiają do wspólnej listy deduplikowanej po ID, bez względu na liczbę źródeł. Należy zachować unikalne ID między katalogami zdolności i zaklęć. Generator respektuje przyznania zapisane przez centralny silnik.
- `generateCharacterPdf(...)`: ładuje kolejno lokalny pdfmake i osadzony font, tworzy strumień PDF i zwraca `Promise<Blob>`. Obsługuje wyjątki układu i błędy strumienia. Nie pobiera ilustracji.
- `downloadPdfBlob(blob, filename)`: uruchamia pobranie przez adres Blob. Adres jest zwalniany po 60 sekundach, aby mobilna przeglądarka zdążyła rozpocząć pobieranie.

Definicja dokumentu zawiera `content`, `styles`, `defaultStyle`, format A4, marginesy, metadane oraz funkcje nagłówka i stopki. To wewnętrzny format prezentacji, a nie drugi model postaci ani nowy format zapisu. PDF nie zawiera załączonego JSON. Tekst jest tekstem PDF z osadzonym fontem; linie i symbole są wektorowe.

Eksport danych JSON nadal używa `serializeCharacter` z `storage.js`, zawiera cały centralny model i zachowuje `schemaVersion: 5` oraz dotychczasowy klucz localStorage. Wersja aplikacji 0.7 nie wymaga migracji danych.

Opcja programistyczna `{draft: true}` pozwala wygenerować kartę roboczą z listą braków i oznaczeniem na każdej stronie. Nie jest wystawiona jako dodatkowy przycisk dla użytkownika; jej działanie sprawdza runner testowy.

## Zawartość i układ

Sekcja Bohater zawiera tożsamość, zdrowie, pancerz, inicjatywę i ruch, manę tylko przy liczbowej wartości kalkulatora, zasoby klasowe, atrybuty, wszystkie umiejętności katalogowe, wyposażenie, talenty i linie notatek. Nieznana wartość ma znak `—`; generator nie dopisuje brakujących zasad, np. prędkości czy many. Pola bieżących zasobów pozostają puste do ręcznego uzupełniania.

Sekcja Zdolności zaczyna się na nowej stronie. Cztery grupy mają podpisy i różne symbole: zielone koło, złoty trójkąt, niebieski romb i fioletową nieskończoność. Są rozpoznawalne również w czerni i bieli. Dodatkowe informacje o tożsamości znajdują się na końcu tej sekcji. Liczbowe limity 1–12 otrzymują pola `[ ]`; większe limity mają linię do wpisania zużycia.

Typowe cztery profile mieszczą się na dwóch stronach. Dodatkowa zawartość automatycznie tworzy następne strony. Długie opisy mogą przechodzić między stronami; nie zamyka się ich w niepodzielnych kartach. Nagłówki tabel są powtarzane. Imię i numeracja są na każdej stronie. Pole ilustracji nie jest wymagane ani dodawane — brak grafiki nie ma wpływu na eksport.

Wygląd zmienia się w `pdfExport.js`: `tableLayout` kontroluje obramowania i odstępy; `styles`, `defaultStyle` i `pageMargins` kontrolują typografię; `categorySymbol` definiuje wektorowe ikony; `header` i `footer` — elementy powtarzalne. CSS aplikacji nie zmienia PDF. Po zmianie rozmiarów uruchom runner i obejrzyj karty.

## Pola prezentacyjne katalogów

Generator pokazuje `name`, `description` (z rezerwowym `shortDescription`) oraz niepuste: `resourceCost`, `uses`, `recharge`, `damage`, `healing`, `range`, `duration`, `target`, `area`, `armorValue`, `properties`. Nie wypisuje surowych obiektów JSON, `sources`, `statModifiers`, ID ani pustych technicznych pól.

Dotychczasowe liczbowe `resourceCost` i `uses` nadal działają. Warstwa prezentacji akceptuje dodatkowo tekst lub obiekty z polami `label`/`name`, `amount`/`value`/`maximum`, `dice`, `type`, `unit`, `description`. `resourceId` w koszcie rozwiązywane jest na nazwę istniejącego zasobu. `properties` może być listą tekstów. Przykład prezentacyjny, bez dodawania mechaniki:

```json
{
  "damage": {"dice": "1k6", "type": "cięte"},
  "range": {"value": 18, "unit": "m"},
  "resourceCost": {"amount": 1, "resourceId": "pact-focus"}
}
```

Etykiety regeneracji: `per_session` → „Co sesję”, `per_combat` → „Co walkę”, `long_rest` → „Po długim odpoczynku”, `short_rest` → „Po krótkim odpoczynku”. Dla nowego ID podaj `rechargeLabel` albo rozszerz mapę etykiet. Bez etykiety drukowane jest „Według opisu zdolności”, zamiast technicznego ID. Nowy parametr prezentacyjny należy dopisać do `detailLines`; dodawanie kolejnych elementów już obsługiwanych katalogów nie wymaga zmian generatora.

## Zależności i licencje

| Zależność | Wersja | Zastosowanie | Licencja |
| --- | --- | --- | --- |
| pdfmake | 0.2.20 | Generator w przeglądarce | MIT, `assets/vendor/pdfmake/LICENSE` |
| Roboto | Fonty z VFS pdfmake 0.2.20 | Polskie znaki; osadzane odmiany regular/medium/italic/medium italic | Apache 2.0, `assets/vendor/pdfmake/Roboto-LICENSE` |
| PDF.js / pdfjs-dist | 3.11.174 | Wyłącznie lokalny odczyt, kontrola tekstu i podgląd w testach | Apache 2.0, `tests/vendor/pdfjs/LICENSE` |

Pliki produkcyjne: `assets/vendor/pdfmake/pdfmake.min.js` i `vfs_fonts.js`. Źródła przypiętej wersji: https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/ . Dokumentacja API: https://pdfmake.github.io/docs/0.1/ . VFS osadza fonty z pakietu, więc nie wymaga ich instalowania w systemie. Sumy SHA-256 pobranych plików zapisano w `assets/vendor/pdfmake/SHA256SUMS.txt`.

## Testy

Uruchom aplikację dowolnym statycznym serwerem HTTP. Otwórz `tests/browser.html` (8 testów regresji) oraz `tests/pdf.html` (8 testów PDF). Drugi runner generuje rzeczywiste pliki, odczytuje je lokalnym PDF.js, kontroluje A4, liczbę stron, nagłówki, polskie znaki, granice i nakładanie bloków tekstu. Udostępnia pobieranie oraz wizualny podgląd wszystkich stron. Nie wymaga Node.js ani npm.

`tests/pdfFixtures.js` buduje profile przez istniejący silnik przyznań i wyborów. Warianty z maną, dodatkowymi parametrami i dużą zawartością modyfikują wyłącznie kopie katalogów w pamięci. Nie zmieniają zasad produkcyjnych.

Po sprawdzeniu runnera zweryfikuj interfejs: import kompletnego JSON, pobranie PDF, odrzucenie niekompletnej postaci i powrót do brakującego etapu, eksport JSON, wywołanie drukowania, awarię ładowania biblioteki i ponowną próbę. Sprawdź szerokości 360, 390, 430, 768, 1280 i 1920 px oraz ścieżkę z prefiksem `/DnD-Lite/`.
