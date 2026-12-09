# D&D Lite Studio 0.9

Wersja 0.9 zawiera klasy z raportu 0.3, specjalizacje, wybory zależne i parametry zasobów. Można je edytować lub duplikować w tych samych katalogach; nie ma osobnego formatu eksportu. Nowe pola opisuje [dokumentacja schematów](SCHEMATY-I-ZAWARTOSC.md). Dla złożonych struktur, takich jak formy i schematy wynalazków, najłatwiej zduplikować istniejący wpis i zmienić jego pola.

Jeżeli masz kopię Studio sprzed aktualizacji, pozostaje ona zachowana. **Przywróć katalog z gry** wczyta nową wersję wybranego katalogu po potwierdzeniu; wcześniej wyeksportuj własne zmiany. Klucz pamięci `dnd-lite-studio-v08` celowo pozostał ten sam, aby nie zgubić dotychczasowej pracy.

Studio otwiera się bezpośrednio pod `editor.html` (także pod `/DnD-Lite/editor.html` na GitHub Pages). Nie ma odnośnika w menu gracza. Uruchom stronę przez HTTP, tak jak kreator; otwieranie pliku przez `file://` nie zapewnia działania `fetch`. Narzędzie nie wymaga backendu, Node.js ani npm w środowisku użytkownika.

## Pierwsze kroki

1. Wybierz katalog. Wyszukiwarka obejmuje nazwę, ID i treść; filtr gotowości korzysta z tych samych statusów co kreator.
2. Otwórz wpis lub wybierz **Nowy wpis**. Formularz przewinie się do widocznego miejsca. **Duplikuj** zachowuje wszystkie pola i nadaje wolne ID z końcówką `-kopia`.
3. Rozwijaj potrzebne sekcje: zdolności automatyczne, pule, wymagania, zasoby, modyfikatory. **Dodaj** tworzy element listy; elementy można duplikować, usuwać i przesuwać wyżej. Kolejność sugerowanych atrybutów ma znaczenie.
4. **Zatwierdź formularz** przenosi szkic do lokalnego katalogu. **Cofnij zmiany formularza** odrzuca tylko szkic, również nowy, jeszcze niezatwierdzony wpis. Zmiana wpisu lub katalogu z otwartym formularzem pyta o jego zatwierdzenie.
5. Sprawdź **Walidację zestawu** i **Podgląd generowanego JSON**. Popraw błędy odwołań przed wykorzystaniem danych w grze.
6. Rozwiń **Pliki i przywracanie katalogu**. Pobierz katalog JSON albo ZIP. Przeniesienie pobranych plików do `data/` wykonuje autor projektu; Studio nie zapisuje ich automatycznie na dysku.

## Klasy, zdolności i zaklęcia

Formularze wykorzystują obecne pola katalogów. Etykieta pokazuje polską nazwę i klucz danych. Wybory zależne od innych katalogów mają nazwy i ID; brakujący ID pozostaje widoczny, dopóki autor go nie poprawi.

- Klasa: opisy, gotowość, zdrowie/mana/ruch, sugerowane cechy, automatyczne zdolności, pule zdolności i zaklęć, dostępne zaklęcia, biegłości, liczba wyborów, zestawy i zasoby. Pola ilustracji `images.male` i `images.female` dodaje się przez **Dodaj opcjonalne pole**. Starsze `image` pozostaje obsługiwane.
- Zdolność: rodzaj akcji, opis, źródła, koszt, limit użyć, odnawianie, modyfikatory, wymagania i opcjonalny dodatkowy wybór. Wpis źródła opisuje pochodzenie — aby przyznać zdolność, dodaj ją również do klasy, rasy, talentu lub puli.
- Zaklęcie: rodzaj, poziom, szkoła, opis, rodzaj akcji, koszt, wymagania i modyfikatory. Opcjonalne limity i odnawianie można dodać osobno.
- Wymagania: po wyborze typu dodaj odpowiednie pole: `id` dla klasy/rasy/zdolności, `attributeId` i `value` dla minimalnej cechy, `value` dla poziomu albo `skillId` dla biegłości. Można zachować nieużywane pola po zmianie typu; silnik interpretuje pola właściwe dla wybranego typu.
- Puste pole liczbowe oznacza `null`, a nie zero. Zero jest rzeczywistą liczbą. Przy ilustracji, koszcie i odnawianiu można jawnie wrócić do wartości nieustalonej.
- Koszt nazwanego zasobu zapisuje istniejący format `{amount, resourceId}`. Studio nie dodaje automatycznego zużywania zasobów ani nowych mechanik.

Pozostałe katalogi używają tego samego uniwersalnego formularza: obiekty mają sekcje, tablice mają wiersze, pola proste mają kontrolki odpowiedniego typu. Konfiguracja pozostaje pojedynczym obiektem, więc nie można jej zduplikować ani usunąć jako wpisu katalogu. Można tworzyć, edytować i duplikować jej elementy zagnieżdżone (np. etapy). Dodatkowo udostępniono katalog atrybutów, potrzebny do odwołań.

Nieznane pola zaimportowanego wpisu są przechowywane i wyświetlane rekurencyjnie. Zmiana znanego pola nie usuwa dodatkowych metadanych. Formularz nie dopisuje brakujących pól przy samym otwarciu wpisu. Nie jest edytorem dowolnego nowego schematu: wprowadzenie zupełnie nowego rodzaju mechaniki wymaga rozszerzenia silnika i formularzy.

## Kopia robocza i bezpieczeństwo

Każda zmiana formularza zapisuje się w `localStorage` pod **`dnd-lite-studio-v08`**. Zapis zawiera katalogi, bazę do porównania zmian i otwarty szkic. Po odświeżeniu przywracane są również niezatwierdzone pola. Zatwierdzenie formularza i zapis lokalny nie oznaczają eksportu plików.

Studio nie odczytuje ani nie modyfikuje zapisu postaci. Pole `config.storageKey` jest częścią edytowanego katalogu; nie steruje pamięcią Studio. Zmiana tego pola w później wdrożonej konfiguracji odłączy wcześniejsze zapisy graczy.

Uszkodzona kopia Studio nie jest automatycznie nadpisywana. Konflikt z drugą kartą wstrzymuje automatyczny zapis. W takiej sytuacji wyeksportuj pracę i odśwież stronę. Przy braku miejsca lub zablokowanej pamięci pojawia się komunikat; eksport jest wtedy podstawowym sposobem zachowania pracy. Dane lokalne nie są kopią zapasową poza przeglądarką.

**Przywróć katalog z gry** po potwierdzeniu zastępuje wyłącznie bieżący katalog danymi wczytanymi przy uruchomieniu strony i odrzuca jego szkic. Aby pobrać nowsze pliki źródłowe, najpierw odśwież Studio. Istniejąca kopia robocza nie jest po cichu scalana z aktualizacją katalogów.

## Import i eksport

- Import dotyczy wybranego katalogu. Plik musi być tablicą obiektów; tylko `config.json` jest obiektem. Zastąpienie lokalnych danych wymaga potwierdzenia. Błędny JSON lub błędna struktura główna są odrzucane bez zmiany kopii. Błędy semantyczne można wczytać do naprawy; walidacja pokaże problemy.
- **Eksport katalogu** pobiera jeden plik o nazwie z manifestu.
- **Eksport zmian ZIP** zawiera wszystkie katalogi różniące się od bazy lokalnego projektu, również bieżący szkic. Eksport nie zeruje tej listy zmian.
- **Eksport całego zestawu ZIP** zawiera wszystkie katalogi, konfigurację i manifest. Wewnątrz są zwykłe pliki JSON zgodne z grą, bez dodatkowego formatu pośredniego. ZIP nie zawiera kodu, fontów ani ilustracji.
- Eksport sprawdza cały zestaw, ponieważ błąd w jednym katalogu może dotyczyć innego. Zestaw z błędami wymaga jawnego potwierdzenia ostrzeżenia; anulowanie nie pobiera pliku. Taki eksport służy przenoszeniu szkicu, nie jest zapewnieniem działania w grze.
- Import ZIP nie jest obsługiwany. Po rozpakowaniu importuj pliki JSON kolejno; przejściowe zerwane odwołania znikną po wczytaniu zależnych katalogów.

Identyfikatory są trwałymi odwołaniami. Zmiana ID lub usunięcie wpisu nie przepisuje automatycznie innych katalogów. Walidator pokaże miejsca do naprawienia. Obecność wszystkich odwołań nie gwarantuje, że złożona kombinacja wymagań będzie osiągalna w rozgrywce — autor powinien wykonać próbę tworzenia postaci.

## Sprawdzanie zmian

Przed ręcznym zastąpieniem plików `data/` zachowaj kopię wcześniejszych katalogów. Testuj w osobnej kopii aplikacji lub z izolowanymi odpowiedziami HTTP; nie podmieniaj katalogów podczas gry na zapisanej postaci. Procedury i rzeczywiste wyniki tej wersji opisuje [raport 0.8](RAPORT-0.8.md). W środowisku z Node testy silnika i Studio uruchamia `node --test`; testy przeglądarkowe są pod `tests/browser.html` i `tests/pdf.html`.
