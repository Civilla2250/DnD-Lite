# Mnich — 0.9.4

Wdrożenie zatwierdzonych ustaleń DnD-Lite i uzupełnień według D&D 2024. Zachowano 18 + 3 × modyfikator Kondycji zdrowia, 3 Ki, kość sztuk walki 1k6 oraz autorskie specjalizacje. Nie dodano komórek zaklęć ani mistrzostwa broni.

## Tworzenie postaci

- 2 umiejętności spośród Akrobatyki, Atletyki, Historii, Intuicji, Religii i Skradania.
- 1 biegłość w narzędziach rzemieślniczych albo instrumencie: wszystkie 17 + 10 opcji podręcznikowej tabeli.
- 1 specjalizacja: Mistrz pięści, Mistrz równowagi lub Mistrz żywiołów; ostatni wybiera Ogień, Wodę, Ziemię lub Powietrze.
- Wyposażenie: włócznia, 5 sztyletów, wybrane narzędzia/instrument, pakiet odkrywcy, 11 sztuk złota; alternatywnie 50 sztuk złota zamiast klasowego sprzętu. Biegłość pozostaje w obu wariantach. Złoto jest wpisem wyposażenia, wydatki i zakupy zapisuje gracz z MG — bez nowego sklepu ani ekonomii.

Broń mnicha: prosta do walki wręcz i lekka bojowa do walki wręcz. Sztuki walki wymagają braku pancerza i tarczy oraz używania tylko broni mnicha albo walki bez broni. W karcie można oznaczyć używanie innej broni; samo noszenie jej w plecaku nie wyłącza Sztuk walki. Obliczenia wybierają korzystniejszą dozwoloną cechę i kość; włócznia oburącz zachowuje 1k8. Sztylety mają bazowe 1k4, w Sztukach walki 1k6. Rzut włócznią i sztyletem: 6/18 m. Broń nieprzysługująca Mnichowi nie dostaje jego premii z biegłości.

Bez Sztuk walki zwykły cios zadaje 1 + Siła (minimum 0). Wyłączenie Sztuk walki przez inną broń nie odbiera Naturalnej obrony i mobilności; te zależą od pancerza i tarczy. Nie należy traktować listy ataków na karcie jako dodatkowych akcji.

## Ki, techniki i specjalizacje

Trudność obrony technik: 8 + biegłość + Mądrość. Odparcie redukuje całkowite obrażenia trafienia obejmującego obuchowe, kłute lub cięte o 1k10 + Zręczność + 3. Dopiero redukcja do zera pozwala zużyć 1 Ki i przekierować: widoczny cel do 1,5 m po ataku wręcz lub 18 m po dystansowym, bez całkowitej osłony. Obrona na Zręczność; porażka oznacza 2k6 + Zręczność obrażeń pierwotnego typu, sukces — brak obrażeń.

Przyciski odejmują Ki za Grad ciosów, płatną Cierpliwą obronę, płatny Krok wiatru i przekierowanie. Warianty bez Ki i wymagane akcje opisano w zdolnościach. Wewnętrzna regeneracja po wpisaniu wyniku k6 odnawia Ki, leczy wynik +3 do maksimum i zużywa oddzielne użycie; wolno uruchomić ją przy inicjatywie. Gracz rozlicza spełnienie warunków przy stole.

Mistrz pięści zachowuje warunkowe 1k4 przy drugim trafieniu tego samego celu i techniki Gradu ciosów. Mistrz równowagi ma osobne wpisy Przepływu energii i Harmonii; zastąpienie jednego ciosu opłaconego Gradu leczeniem nie pobiera ponownie Ki. Licznik Harmonii jest oddzielny.

Mistrz żywiołów uruchamia wzmocnienie za 1 Ki, akcją dodatkową. Włączenie nie pobiera kolejnego Ki, gdy ten sam efekt już działa. Ziemia dodaje 1 do obrony, Powietrze 3 m ruchu; zasięg ciosów bez broni wynosi 4,5 m. Ogień i Woda pokazują efekty warunkowe. Po minucie czasu świata gry należy wyłączyć wzmocnienie; zegar przeglądarki nie odmierza czasu fikcji. Zmiana żywiołu, specjalizacji lub klasy usuwa aktywny efekt bez zwrotu Ki.

## Dane, zapis i Studio

- Zdolności: `martialArts: {dice, attributeId}`, `deflectAttack: {levelBonus, dice}`, `monkCombinationDice`, `elementEmpowerment: {damageType, armorBonus, speedBonus, reach}`.
- `difficultyClass.label` pozwala opisać trudność obrony zamiast rozpoznawania iluzji; dotychczasowe wpisy zachowują domyślną etykietę.
- Biegłość narzędziowa: zdolność z `proficientToolId` odsyła do przedmiotu. Zestaw z `includeProficientTool: true` przyznaje dokładnie wybrany przedmiot; wybór złota tego nie robi.
- Broń: `weaponProfile.category` (`simple`/`martial`), `light`, `versatileDice`, `thrownRange`, `longRange`. Parametry dotychczasowej broni pozostają bez zmian, dodano metadane klasyfikacji.
- Stan gry: `playState.activeMonkElementId` (ID lub null), `monkNonMonkWeapon` (boolean). Zachowano schemat 5 i klucze localStorage.
- Stare zapisy wymagają uzupełnienia nowych wyborów; poprawne dane i ręczne przedmioty pozostają. Poprawiono błąd nieużywanego pancerza/tarczy dodanych ręcznie: nie podnoszą już obrony z plecaka.
- Studio udostępnia nowe pola, odwołania do narzędzi i walidację parametrów.

## Sprawdzenie

Wyniki: **131/131 testów Node**, **8/8 dotychczasowych testów przeglądarkowych**, **8/8 testów generatora PDF**. Regresja 42 specjalizacji i Studio zakończona bez błędów JavaScript.

Testy Node obejmują wszystkie 12 kombinacji: Mistrz pięści, Mistrz równowagi i 4 żywioły × 2 warianty wyposażenia. Ponadto testowane są wszystkie 27 biegłości narzędziowych, koszty, brak Ki, leczenie i limity, wyłączanie Sztuk walki, zmiany wcześniejszych wyborów, zapis/odczyt, stare zapisy i walidacja Studio.

Test przeglądarkowy: pełna ścieżka mobilna, obsługa Ki i regeneracji, aktywacja/koniec wzmocnienia, ponowne wczytanie, 12 pełnych PDF-ów; 360, 390, 430, 768, 1280 i 1920 px. Raporty i karty: `output/pdf/monk`. Regresja pozostałych klas i Studio: `tests/classReport.browser.mjs`.

Ograniczenia: brak symulatora akcji, trafień, stanów, zakupów i czasu w świecie gry; te decyzje prowadzi gracz z MG. Testy mobilne używają Chrome z odpowiednią szerokością, nie fizycznego telefonu. Nie przeprowadzano testów balansu przy stole, nie zmieniono regeneracji zasobów i nie publikowano aplikacji.

Źródło uzupełnień: [SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf), sekcje Monk i Equipment. Polskie opisy są opracowaniem na potrzeby aplikacji, z zachowaniem autorskich zmian DnD-Lite. [Informacja o źródle i licencji](SRD-ATTRIBUTION.md).
