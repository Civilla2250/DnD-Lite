# Łowca — DnD-Lite 0.9.5

## Zakres uzgodniony z użytkownikiem

Gotowe: wspólna część Łowcy i specjalizacja Łowca potworów. Władca bestii i Traper pozostają wybieralnymi profilami roboczymi. Ich `completionIssues` blokują finalny PDF i pojawiają się w podsumowaniu oraz PDF roboczym. Nie zmieniono zatwierdzonych statystyk towarzyszy ani parametrów efektów Trapera. Propozycje poniżej nie zostały wdrożone jako zasady.

## Tworzenie postaci

- HP: 22 + 3 × modyfikator Kondycji; rzuty obronne: Siła i Zręczność.
- 3 umiejętności z dotychczasowej listy, 1 ekspertyza w posiadanej biegłości.
- 2 dodatkowe języki z tabel standardowych i rzadkich. Druidyczny i żargon złodziejski nie są zwykłymi opcjami Łowcy. Dwa wybrane języki muszą się różnić; gracz sprawdza, czy zna już dany język z fabuły lub pochodzenia (brak wspólnego rejestru języków ras i tła).
- 1 z 6 zatwierdzonych stylów DnD-Lite, niezależnie od specjalizacji. Nie dodano opcji Wojownika natury ani nie zastąpiono stylów ich innymi wersjami.
- Mistrzostwo 2 rodzajów broni spośród istniejących 38; działa dotychczasowy silnik wszystkich 8 efektów. Wybór nie przyznaje przedmiotów.
- Wyposażenie A: ćwiekowana skórzana zbroja (12 + Zręczność), krótki miecz i sejmitar, łuk, 20 strzał i kołczan, ognisko druidyczne, pakiet odkrywcy, 7 sztuk złota. B: 150 sztuk złota, bez automatycznych zakupów.
- Skład zestawu oparto na 2024. Zachowano uzgodnione już parametry wspólnej broni DnD-Lite, w tym zasięg łuku 24 m. Nie zastąpiono go po cichu podręcznikowym zasięgiem. Sprzęt z pochodzenia pozostaje niezależny.

## Magia i Łowca potworów

Pełna lista 14 zaklęć pierwszego kręgu Łowcy z edycji 2024. Znak łowcy jest automatyczny, a 4 pozostałe wybiera się z 13: Alarm, Przyjaźń ze zwierzętami, Leczenie ran, Wykrycie magii, Wykrycie trucizn i chorób, Spętujące uderzenie, Oplątanie, Chmura mgły, Dobre jagody, Grad cierni, Skok, Długi krok, Rozmowa ze zwierzętami. Nie dodawano wyższych kręgów do wyboru ani progresji poziomów.

Każdy wpis ma polski opis mechaniki, nazwę angielską, szkołę, czas rzucania, zasięg, składniki, czas trwania, oznaczenie rytuału i koncentracji oraz źródło. Pełne zasady rozwija się przy wyborze, w podsumowaniu i drukuje na karcie. Dotychczasowe szkielety o tych samych ID uzupełniono, dzięki czemu inne klasy odwołujące się do nich korzystają z aktualnych opisów.

Zachowano 3 komórki pierwszego kręgu, cechę magii Mądrość i 2 darmowe rzucenia Znaku. Karta pokazuje atak zaklęciem oraz trudność obrony. Przycisk rzucenia odejmuje jeden właściwy zasób; darmowy Znak nie pobiera równocześnie komórki. Rytuał wymaga odpowiedniej etykiety, trwa o 10 minut dłużej i nie zużywa komórki. Ciężki pancerz blokuje rzucanie przez Łowcę.

Znak zapisuje nazwę celu i koncentrację. Ponowne kliknięcie aktywnego Znaku nie pobiera kosztu. Przeniesienie jest bezpłatne, ale opis przypomina warunki: poprzedni cel spadł do 0 HP, późniejsza tura, akcja dodatkowa, widoczny nowy cel do 27 m. Nie odnawia czasu. Zakończenie koncentracji usuwa warunkową premię; nie zwraca zasobów. Nowe zaklęcie wymagające koncentracji zastępuje poprzednie po potwierdzeniu.

Łowca potworów zachowuje autorskie 1k8 Znaku zamiast 1k6, wiedzę o odporności/niewrażliwości/podatności na obrażenia i przewagę przy identyfikacji stworzeń. Kość jest pokazywana jako premia do trafienia oznaczonego celu, nie doliczana do każdej broni przeciw dowolnemu przeciwnikowi. Nie dodano podręcznikowych opcji Colossus Slayer/Horde Breaker, które zmieniłyby zatwierdzoną specjalizację.

## Dane i zgodność zapisów

- `classes.spellcasting.enabled`: włącza obsługę rzucania; obecnie tylko Łowca. `allowedLevels` ogranicza obsługiwane zaklęcia.
- `abilities.huntersMark: {spellId, dice, freeResourceId}`: zaklęcie, podstawowa kość, zasób darmowych rzuceń.
- `abilities.huntersMarkDice`: nadpisanie kości przez specjalizację, bez sumowania.
- `spells.castingTime`, `components`, `concentration`, `ritual`, `englishName`, `sourceUrl`: dodatkowe opcjonalne pola w obecnym katalogu. Zachowano `kind`, `level`, `abilityType`, `resourceCost` i pozostałe dotychczasowe pola.
- `playState.concentration: {spellId, target, ownerClassId} | null`: aktywna koncentracja. Zmiana klasy, usunięcie zaklęcia lub wybór innej listy kończą niedozwoloną koncentrację z komunikatem; nie odnawiają zasobów. Zmiana specjalizacji aktualizuje kość Znaku z katalogu.
- Schemat zapisu nadal 5, klucz postaci bez zmian; Studio ma nadal odrębny zapis. Tożsamość, poprawne wybory i ręcznie dodane przedmioty są zachowane. Stare zapisy Łowcy wymagają uzupełnienia nowych pul.
- Studio udostępnia nowe pola i sprawdza typy, zaklęcie Znaku, kość oraz zasób. Dane nadal są edytowane w lokalnej kopii, bez nadpisywania plików projektu.

## Propozycje do zatwierdzenia — nieaktywne w aplikacji

### Władca bestii

Proponuję zachować cztery uzgodnione zestawy HP/KP/ataku/obrażeń/ruchu. Dodatkowe reguły poniżej są propozycją DnD-Lite, nie cytatem ani pełnym odwzorowaniem podklasy 2024:

1. Bez polecenia towarzysz może poruszać się i używa Uniku; może wykonywać reakcje. Polecenie innej akcji nadal kosztuje akcję dodatkową Łowcy. Jeśli Łowca nie może działać, towarzysz broni siebie i Łowcy według rozstrzygnięcia MG.
2. Obrony: wspólne +2 do rzutów obronnych, z jednym wyróżnikiem +4: Drapieżnik — Zręczność, Obrońca — Kondycja, Zwiadowca — Zręczność, Spryciarz — Zręczność. To propozycja uproszczonego profilu bez sześciu pełnych cech, wymagająca akceptacji.
3. Drapieżnik: po trafieniu raz w turze może spróbować przewrócić cel Duży lub mniejszy; obrona na Siłę przeciw trudności magii Łowcy. Obrońca: reakcją utrudnia jeden atak przeciw innemu sojusznikowi w odległości 1,5 m, jeśli widzi atakującego. Zwiadowca: odlatując, nie prowokuje ataku okazyjnego od istoty, którą właśnie zaatakował. Spryciarz: może zastąpić atak akcją Pomoc, wspierając jednego sojusznika przeciw celowi do 1,5 m. Żadna z tych opcji nie dodaje drugiego ataku.
4. Zwykłe leczenie działa normalnie. Przy 0 HP towarzysz jest nieprzytomny i wykonuje standardowe rzuty przeciw śmierci. Proponowany sposób odzyskania po śmierci: minuta opieki i 1 komórka, jeśli śmierć nastąpiła w ostatniej godzinie — powrót z pełnym HP. Nowe zwierzę poza tym oknem wymaga godziny więzi z odpowiednią Bestią i decyzji MG; tylko jeden aktywny towarzysz. Nie uzależniamy tego od korzystania z odpoczynków.

### Traper

Proponuję pozostawić 3 ładunki, koszt 1 ładunku i akcji dodatkowej oraz dotychczasową trudność 8 + biegłość + Mądrość. Uzupełnienia do akceptacji:

1. Umieszczenie: widoczny punkt podłoża do 9 m, z dostępną przestrzenią. Są to abstrakcyjne efekty gry, bez symulacji przygotowania fizycznych urządzeń.
2. Unieruchomienie: jedno pole 1,5 × 1,5 m, oczekuje do 1 godziny; pierwsze stworzenie wchodzące w pole uruchamia efekt. Obrona na Zręczność; porażka = ruch 0 do końca następnej tury celu. Po wyzwoleniu znika niezależnie od wyniku obrony. Nie dodaje stanu Skrępowany.
3. Trudny teren: dotychczasowy kwadrat 4,5 × 4,5 m utrzymuje się przez minutę. Dym: dotychczasowy promień 3 m przez minutę, silne przesłonięcie; silny wiatr go rozprasza.
4. Alarm: sześcian o boku 6 m, do 8 godzin, powiadomienie Łowcy w odległości do 1,6 km. Przy ustawieniu określa się istoty wyłączone z alarmu. Może reagować wielokrotnie, nie zadaje obrażeń. Parametry inspirowane zaklęciem Alarm, ale koszt i akcja Trapera pozostają autorskie.
5. Dym i trudny teren są widoczne. Ukrytą pułapkę/alarm wykrywa aktywne Szukanie — test Mądrości (Percepcja) przeciw trudności Trapera. Po wykryciu można akcją spróbować ją rozbroić testem Zręczności z narzędziami złodziejskimi przeciw tej samej trudności. Sukces usuwa efekt; porażka zużywa akcję, bez automatycznego trafienia lub obrażeń. MG może dopuścić inne działania pasujące do sytuacji.

## Testy i ograniczenia

151/151 testów Node, w tym 20 nowych testów Łowcy. Sprawdzone: 6 stylów × 2 zestawy Łowcy potworów, wszystkie 13 wybieranych zaklęć, mistrzostwa 38 rodzajów broni, języki, ekspertyza po zmianie biegłości, koszty, brak zasobów, koncentracja, rytuały, zapis/odczyt, stare zapisy, zmiana katalogów i walidacja Studio. Wszystkie cztery archetypy bestii oraz Traper pozostają robocze i nie przechodzą walidacji finalnej karty.

Regresja przeglądarkowa: 42 specjalizacje, Studio, 8/8 dotychczasowych testów silnika oraz 8/8 generatora PDF. Szczegółowe artefakty Łowcy: `output/ranger` oraz `output/pdf/ranger`; scenariusz `tests/ranger.browser.mjs`.

Test Chrome Łowcy zakończony powodzeniem: pełny przebieg mobilny, 12/12 kombinacji stylu i wyposażenia z rzeczywistym eksportem PDF, poprawna blokada finalnego PDF i eksport roboczy obu nieukończonych specjalizacji, dodatkowa karta z inną listą zaklęć. Sprawdzono zapis Znaku po odświeżeniu, przeniesienie celu, koszty, zmianę koncentracji i rytuał, obsługę klawiaturą oraz brak poziomego przewijania przy 360, 390, 430, 768, 1280 i 1920 px. Brak błędów JavaScript.

Wygenerowano 15 PDF-ów (84 strony), sprawdzono granice tekstu automatycznie i przejrzano wyrenderowane strony. Nie stwierdzono nachodzenia tekstu ani obcięcia treści. Zachowano dotychczasowy układ generatora, z osobną sekcją zdolności i zaklęć; karty mają 5–6 stron.

Aplikacja nie jest symulatorem walki: nie sprawdza odległości na mapie, trafień, składników w rękach, akcji w turze ani faktycznego spadku celu do 0 HP. Nie odmierza czasu fikcji. Przyciski rytuału oznaczają ukończenie rzucania; poprzednią koncentrację należy zakończyć już przed jego rozpoczęciem. Zaklęcia bez koncentracji nie mają automatycznych liczników efektów, leczenie i premie cudzych celów rozlicza gracz z MG. Nie przebudowano odpoczynków ani balansu. Testy mobilne używają viewportów Chrome, nie fizycznego telefonu. Zmiany lokalne, bez publikacji.

## Źródła

- [SRD 5.2.1, CC BY 4.0](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf): Łowca, wyposażenie, zasady magii i 13 opisów zaklęć. [Atrybucja](SRD-ATTRIBUTION.md).
- [Oficjalna lista Łowcy 2024](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes#RangerSpellList): weryfikacja kompletności pierwszego kręgu.
- [Grad cierni — PHB 2024 w Roll20](https://roll20.net/compendium/dnd5e/Spells:Hail%20of%20Thorns?expansion=32231): krótki własny opis parametrów mechanicznych; zaklęcie nie występuje w SRD 5.2.1. Nie przedstawiamy go jako treści na licencji SRD.
