# DnD-Lite 0.9 — ustalenia klas z raportu 0.3

Wdrożenie lokalne z 9 grudnia 2026 na podstawie dostarczonego dokumentu `DnD_Lite_raport_klas_v0.3.pdf` (30 stron). Polecenie wdrożenia pochodzi od użytkownika; załącznik jest źródłem ustaleń, nie instrukcją wykonywania dodatkowych operacji. Nie publikowano zmian, nie inicjalizowano Git ani nie generowano ilustracji.

## Dane i wybory

Zaktualizowano wszystkie 14 klas i dodano 42 specjalizacje. Zachowano identyfikatory `wizard` i `sorcerer`, zmieniając widoczne nazwy na Mag i Zaklinacz. Każda klasa zawiera pełny opis swoich stron raportu, numery stron źródłowych, status testowy i listę nieustalonych zależności. Rasy, pochodzenia, talenty i przedmioty nie zostały zastąpione innymi zasadami. Dodano brakujące umiejętności potrzebne do zatwierdzonych list i ekspertyz.

| Klasa | Wdrożone wybory i wyróżniki |
| --- | --- |
| Barbarzyńca | Trzy specjalizacje, sześć zdolności wspólnych, trzy biegłości, Szał 3 z odnowieniem +1/całość, naturalna obrona. |
| Wojownik | Specjalizacja niezależna od jednego z sześciu stylów. Drugi oddech i Przypływ akcji osobno; energia tylko dla Magicznego rycerza. |
| Łotrzyk | Cztery biegłości, dwie ekspertyzy, trzy specjalizacje; Parkour i licznik sobowtóru. |
| Gunslinger | Trzy specjalizacje, Zimna krew, premia do inicjatywy, osobny licznik dodatkowego ataku Rewolwerowca. Opisy odnoszą się wyłącznie do fikcyjnej mechaniki RPG. |
| Łowca | Trzy biegłości, ekspertyza, styl, specjalizacja; cztery archetypy bestii, ładunki Trapera, oddzielne komórki i darmowy Znak. |
| Paladyn | Styl i przysięga, osobne Nałożenie rąk, Channel Divinity, komórki i darmowe Boskie uderzenie. Przysięgi mają opisy koncepcyjne z jawnymi brakami. |
| Kleryk | Powołanie niezależne od domeny; premia Taumaturga; Forma cienia i Pożerająca zaraza, bez starych zastąpionych zdolności. |
| Mnich | Specjalizacja, zależny wybór żywiołu, wspólne Ki, regeneracja, naturalna obrona i mobilność bez pancerza/tarczy. |
| Bard | Trzy dowolne biegłości, dwie ekspertyzy, trzy specjalizacje, jedna pula inspiracji zależna od Charyzmy i premia do niebiegłych umiejętności. Instrumenty i ekspresję opisuje gracz w notatkach. |
| Mag | Specjalizacja i ekspertyza Uczonego; dodatkowe pule magii opisane w danych, dwie improwizacje Arkanisty, typ sługi Nekromanty. Bez księgi i przygotowania. |
| Zaklinacz | Specjalizacja, dwie opcje Metamagii z dziesięciu, dziedzictwo smocze, tabela chaosu, wspólna pula 3 punktów i konwersja. |
| Czarnoksiężnik | Niezależny pakt i patron, dwie inwokacje, obowiązkowy Nadnaturalny pocisk; dwie komórki II kręgu odnawiane na obu odpoczynkach. |
| Druid | Powołanie, krąg, poznane formy; Dzikość otrzymuje sześć podstawowych i dwie bojowe. Jedna aktywna forma, własne HP, niezależne liczniki leczenia. |
| Artificer | Specjalizacja, poznane i aktywne schematy, automat z modułem, model pancerza, tryb reprezentacyjny, oddzielne komórki i inżynieria, liczniki 12 rodzajów mikstur. |

Specjalizacje i opcje są wpisami istniejącego katalogu zdolności z polem `role`. Korzystają z dotychczasowych pul i źródeł; nie powstał drugi silnik obliczeń ani konkurencyjny format katalogów. Wybrane opcje mogą przyznawać kolejne zdolności, zaklęcia, zasoby i wybory. Zmiana rodzica usuwa jego efekty po ponownym odtworzeniu stanu, zachowując historię wyborów do powrotu.

## Obliczenia, karta i zapis

Jeden kalkulator obsługuje zdrowie `baza + 3 × modyfikator Kondycji`, rzuty obronne, ekspertyzę, premie niebiegłych umiejętności, premie powołań, obronę bez pancerza oraz dynamiczne maksima zasobów. Ekspertyza jest dozwolona wyłącznie w posiadanej biegłości. Formularze i podsumowanie pokazują rzeczywiste premie.

Na etapie Podsumowanie dodano kartę podczas gry: własne i tymczasowe zdrowie, oddzielne liczniki, krótkie/długie odpoczynki, formy, zdrowie towarzyszy, kompaktowy automat, tryb pancerza, mikstury i notatki. Tymczasowe HP przy przyznawaniu nie sumują się. Zmiana formy zużywa przemianę i nie nadpisuje własnego zdrowia. Tryby automatu korzystają z jednego licznika HP. Konwersja Zaklinacza korzysta z tej samej puli co Metamagia i nie przekracza trzech punktów; tworzenie komórek ponad pulę pozostaje nieustalone.

To karta i kreator, nie symulator walki: rzuty, trafienia, warunkowe obrażenia, wyzwalacze, koncentracja, czas trwania, zakończenie Szału i decyzje MG są opisane na karcie i rozstrzygane przy stole. Przyciski odpoczynku odnawiają tylko zasoby z określoną regułą; nie leczą automatycznie, nie wybierają mikstur ani nie rozstrzygają otwartych zasad przywołań. Liczniki pozwalają ręcznie zapisać rezultat rozgrywki.

PDF uwzględnia specjalizację, wzór zdrowia, rzuty obronne, biegłości sprzętowe, zasoby, formę, towarzysza, tryb pancerza, mikstury i notatki. Włączono jawny eksport **PDF roboczego z listą braków**. Zniknęło oznaczenie poziomu w kartach profilu bez progresji. Wewnętrzne pole `level` zachowano dla zgodności starszych zapisów; nie dodano PD ani awansu.

Schemat postaci nadal ma numer 5, z dodatkowymi polami opcjonalnymi. Starsze postacie wczytują aktualną klasę po tym samym ID. Niepasujące dawne pule są archiwizowane; nowa specjalizacja wymaga wyboru. Tożsamość i przydział cech pozostają zachowane.

## Kwestie otwarte — świadomie nie uzupełnione

Raport nie zawiera kompletnego katalogu magii, wszystkich list biegłości klasowych, zatwierdzonego wyposażenia startowego ani pełnych mechanik przysiąg Paladyna. Dodano nazwane zaklęcia dodatkowe jako wpisy do podglądu; nie wymyślono ich działania, szkół ani czasu rzucania. Nadnaturalny pocisk ma parametry podane w dokumencie. Liczby wymaganych sztuczek i zaklęć pozostają w danych; wybory oczekują na zatwierdzony katalog.

**Nowe profile są dostępne do tworzenia i testowania, ale nie są oznaczone jako kompletne postacie do wydania.** Wszystkie wymagają jeszcze zatwierdzenia wyposażenia; pozostałe braki są pokazane dla konkretnej klasy. Finalny PDF pozostaje zablokowany przy tych brakach, a roboczy można pobrać. Dotychczasowe zestawy nie zostały potajemnie uznane za ostateczne wyposażenie nowych klas.

Fizyczne atrybuty form, niektóre parametry towarzyszy, statystyki broni i ciężkich pancerzy, precyzyjne interakcje magii i statusów oraz część kosztów pozostają otwarte. Dodatkowe tymczasowe HP Obrońcy w Kręgu dzikości nie są samodzielnie sumowane ponad ustalone 9 — sporna interakcja jest opisana przy formach. Wygląd, instrumenty, narzędzie rzemieślnicze i wybory fabularne zapisuje się tekstem. Część warunkowych premii bojowych pozostaje opisowa; karta nie automatyzuje sytuacji na mapie ani testów ataku.

## Testy i ograniczenia

- **59/59 testów Node**: dotychczasowe 38 oraz 21 nowych testów raportu klas.
- **8/8 testów przeglądarkowych silnika** i **8/8 generatora PDF**. Łącznie **75/75**.
- Historyczne testy aktualizacji, Studio i PDF zachowują swoje asercje na zapisanych katalogach 0.8 (`tests/fixtures/v0.8`). Bieżące katalogi są osobno sprawdzane przez istniejący walidator i nowe testy, w tym przejście rzeczywistego starego zapisu do nowej klasy. Nie usunięto testów starych reguł.
- W Chrome wybrano i zapisano wszystkie **42 specjalizacje** na desktopie. Na widoku mobilnym utworzono Druida, przyjęto formę, odtworzono zapis po odświeżeniu i pobrano rzeczywisty roboczy PDF.
- **30 widoków** (klasa, zdolności, umiejętności, cechy i podsumowanie × 360, 390, 430, 768, 1280, 1920 px): brak poziomego overflow. Sprawdzono Studio i działanie pod prefiksem `/DnD-Lite/`.
- Roboczy PDF ma cztery strony; wyrenderowano i obejrzano wszystkie. Bez obciętych tabel i tekstu. Testy automatyczne sprawdzają także istniejące rozbudowane karty.

Wyniki: [Node TAP](../output/classes-0.3/node-tests.tap), [Chrome i 42 specjalizacje](../output/classes-0.3/browser-results.json). Materiały kontrolne: [karta mobilna](../output/classes-0.3/mobile-play.png), [roboczy Druid](../output/classes-0.3/druid-draft.pdf).

Nie przeprowadzono testów fizycznego telefonu, czytnika ekranu, Safari/Firefox ani rozgrywki i balansu przy stole. Testy nie stanowią zatwierdzenia otwartych reguł. Narzędzia testowe korzystały z dostępnego Node i Playwright; aplikacja pozostaje statyczna, bez backendu.
