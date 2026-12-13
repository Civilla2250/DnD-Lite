# Schematy danych D&D Lite 0.12.0

[Zestawy na przygodę — warianty i zgodność zapisów](ZESTAWY-PRZYGODA.md)

[Pochodzenia, cechy i talenty startowe](POCHODZENIA-0.12.0.md)

[Rasy, wybory i magia rasowa](RASY-0.11.0.md)

[Aktualny stan 14 klas i 42 specjalizacji](KLASY-0.10.0.md)

Opcjonalne pola zdolności spellAttackBonus, combatArmorBonus i combatSpeedBonus to nieujemne liczby całkowite. Premia do ataku zaklęciem nie zmienia trudności obrony. Premie modelu pancerza działają tylko w trybie bojowym. Bastion i Wzmacniacz pancerza dają razem maksymalnie +1 KP.

## Paladyn 0.9.6

Gotowe podstawy, wybór 4 zaklęć spośród 15 plus automatyczne Boskie uderzenie, 2 mistrzostwa, 2 biegłości i 2 zestawy startowe. W 0.10.0 każda przysięga przyznaje dwa odrębne zaklęcia. Opcjonalne `abilities[].freeSpellCast = {spellId, freeResourceId}` wskazuje alternatywny koszt znanego zaklęcia. Studio waliduje odwołania. Liczniki nadal w istniejącym `playState.resources`, schemat zapisu 5. Szczegóły, ograniczenia i niewdrożone propozycje: [PALADYN-0.9.6.md](PALADYN-0.9.6.md).

## Łowca 0.9.5

Gotowe podstawy klasy, Łowca potworów oraz 14 zaklęć pierwszego kręgu z polskimi opisami. W 0.10.0 Władca bestii i Traper obsługują pełny PDF. Nowe opcjonalne pola magii, koncentracji, Znaku oraz propozycje dalszych ustaleń opisuje [LOWCA-0.9.5.md](LOWCA-0.9.5.md). Schemat zapisu nadal 5, klucze postaci i Studio bez zmian.

## Mnich 0.9.4

Pełny zakres i nowe pola: [MNICH-0.9.4.md](MNICH-0.9.4.md). Schemat zapisu pozostaje 5. Zatwierdzona zasada kolejnych prac: braki uzupełniamy regułami 2024; zaklęcia klas magicznych mają pochodzić z tej edycji i otrzymać polskie opisy mechaniki. Aktualizacja 0.9.4 dotyczyła Mnicha i nie dodawała katalogu zaklęć.

## Barbarzyńca i mistrzostwo Wojownika 0.9.3

Aktualne zasady, nowe pola Szału i zakres testów: [BARBARZYNCA-0.9.3.md](BARBARZYNCA-0.9.3.md). Wojownik ma teraz `weaponMasteryStatus: "enabled"` i 3 wybory mistrzostwa; Barbarzyńca 2. Dawny status odłożenia w raporcie 0.9.1 jest historyczny.

## Łotrzyk 0.9.2

Pełny zakres, nowe opcjonalne pola, wybory mistrzostwa/języka i źródła zasad: [LOTRZYK-0.9.2.md](LOTRZYK-0.9.2.md). Nie zmieniono formatu zapisów postaci ani osobnej przestrzeni roboczej Studio.

## Raport klas 0.3 — rozszerzenia 0.9

Nie zmieniono formatu katalogów ani identyfikatorów klas. `wizard` wyświetla nazwę Mag, `sorcerer` — Zaklinacz. Nowe pola są opcjonalne, dzięki czemu stare katalogi nadal działają. Zakres wdrożenia i ograniczenia: [RAPORT-0.9.md](RAPORT-0.9.md).

| Pole | Znaczenie |
| --- | --- |
| `classes.healthAttributeMultiplier` | Mnożnik modyfikatora Kondycji; dla raportu 3, bez pola dotychczasowe 1. |
| `savingThrowProficiencies` | Lista ID atrybutów z biegłością w rzutach obronnych. |
| `rulesVersion`, `rulesPages`, `rulesText` | Pochodzenie reguł i pełny opis rozdziału klasy. |
| `completionIssues` | Lista jawnych braków blokujących finalny PDF; nie blokuje podglądu ani PDF roboczego. Może występować w klasie i zdolności. |
| `skillsPending` | Lista klasowych biegłości nie została zatwierdzona. Liczba pozostaje w `skillChoiceCount`; zamiast losowej listy stosuje się komunikat w `completionIssues`. |
| `spellcasting` | Atrybut, liczby sztuczek/zaklęć, dozwolone kręgi i `catalogPending`. Jest planem katalogu; nie tworzy brakujących zaklęć. |
| `abilities.role` | Np. `specialization`, `form`, `scheme`, `active-scheme`, `companion`, `armor-model`. Specjalizacja jest wyborem jednej zdolności z istniejącej puli. |
| `abilities.abilityIds`, `spellIds`, `resourceGrants`, `pendingChoices` | Przyznania wybranej zdolności, paktu lub specjalizacji. Odtwarzane z katalogów po każdej zmianie. |
| `pendingChoices.type: skill_expertise` | `optionsSource: skills`; wybór tylko spośród posiadanych biegłości. Wynik trafia do osobnej listy `expertise`, nie przyznaje nowej biegłości. |
| `pendingChoices.countOverrides` | Mapa ID aktywnej zdolności na wymaganą i maksymalną liczbę wyborów. Np. 6/3 schematy Technomaga, 0 ręcznych wyborów form dla Kręgu dzikości. |
| `allowedLevels`, `schools` w puli | Filtry kręgów i szkół w `getChoiceOptions`; muszą odpowiadać wartościom w katalogu zaklęć. Nie służą zgadywaniu brakujących list. |
| `resources.maximumAttribute`, `minimum` | Maksimum z modyfikatora atrybutu, np. inspiracja z Charyzmy, minimum 1. Bazowe `maximum` może być wtedy `null`. |
| `shortRestRecovery` | Nieujemna liczba odzyskiwanych użyć albo `all`. Długi odpoczynek odnawia pulę. |
| `abilities.resourceOverrides` | Mapa ID zasobu na nowe maksimum, np. 2 improwizacje Arkanisty. Nie tworzy drugiej puli. |
| `unarmoredDefense` | `attributes` i `allowShield`; obrona bez założonego pancerza. |
| `unarmoredSpeedBonus`, `shieldArmorBonus`, `untrainedSkillBonus`, `skillAttributeBonuses` | Wąskie, deklaratywne premie z zatwierdzonych reguł; nie wykonują kodu z JSON. |
| `formStats`, `formResource`, `formTemporaryHp`, `formArmorMinimum` | Statystyki i koszt formy. Pusta tabela oznacza zachowanie statystyk; własne HP nie są zastępowane. |
| `companionStats`, `companionModifier` | Ustalone statystyki towarzysza i modułu; `compactMode` wskazuje automat z trybem bez ataku. |
| `recipes`, `armorModel` | Receptury mikstur i wybrany model technomaga, wykorzystywane przez kartę podczas gry. |
| `config.progressionEnabled: false` | Brak pokazywania poziomu na PDF; zachowane wewnętrzne `level` służy zgodności starych zapisów. |

Wpis zaklęcia do podglądu może mieć `school: null` i `abilityType: null`, jeśli dokument nie ustala tych parametrów. Jest drukowany w osobnej sekcji „parametry do ustalenia”, nie przypisywany do zgadniętego rodzaju akcji.

Opcjonalne pola zapisu postaci (schemat 5): `expertise`, `loadout: {armorId, shieldId}`, `playState: {resources, currentHp, temporaryHp, activeFormId, companions, notes, armorMode?, mixtures?}`. Liczniki zasobów są rozdzielone kluczem `klasa:zasób`. Odczyt i import sprawdzają typy tych pól. Nowe maksimum ogranicza użyteczną wartość licznika, ale nie powoduje nadpisania plików katalogowych.

Stan wyposażenia to rozróżnienie noszenia pancerza od posiadania go w plecaku. Dla profili raportu 0.3 premie pancerza z przedmiotów wymagają wyboru w `loadout`; starsze profile zachowują dawny sposób liczenia. Pełne nowe reguły pancerzy pozostają do ustalenia.

## Studio 0.8

Osobny panel `editor.html` edytuje opisane niżej katalogi bez zmiany ich formatu. Instrukcja formularzy, lokalnych szkiców, walidacji oraz importu i eksportu znajduje się w [STUDIO.md](STUDIO.md). Katalogi gry i schemat zapisu postaci 5 pozostają bez zmian. Studio zapisuje własny projekt pod osobnym kluczem `dnd-lite-studio-v08`; nie korzysta z klucza postaci w konfiguracji.

## Ilustracje i dostępność zawartości (0.7)

Rasa i klasa mogą posiadać dwie niezależne ilustracje pełnej sylwetki:

```json
{
  "id": "elf",
  "image": "assets/races/elf.webp",
  "images": {
    "male": "assets/races/elf-male.webp",
    "female": "assets/races/elf-female.webp"
  },
  "creationStatus": "playtest"
}
```

To przykład ścieżek, nie lista dostarczonych plików. Nie dodano ani nie pobrano ilustracji. Zalecane nazewnictwo: `assets/races/<id>-male.webp`, `assets/races/<id>-female.webp`, analogicznie `assets/classes/`. Można używać PNG/JPG/WebP. Kadr pionowy **2:3**, pełna sylwetka; podgląd używa `object-fit: contain`, bez przycinania. Rozmiar np. 800 × 1200 px jest wskazówką dla przyszłych autorów, nie wymogiem silnika.

`images.male` i `images.female` są opcjonalnymi ścieżkami tekstowymi lub `null`. Gdy dostępne są dwa warianty, podgląd oferuje dwa przyciski z `aria-pressed`. Przy jednym wariancie pokazuje go bez przełącznika. Gdy nie ma żadnego wariantu, używa dotychczasowego `image`; gdy nie ma również tego pola, pokazuje kompaktowy placeholder. Niepoprawna ścieżka daje komunikat zamiast uszkodzonej ikony. Przełączenie ilustracji jest wyłącznie stanem widoku: nie zmienia płci, modelu, źródeł zdolności ani zapisu postaci. PDF nie pobiera tych ilustracji.

Status selekcji wynika z `creationStatus`:

| Wartość | Znaczenie |
| --- | --- |
| `ready` | Gotowy element; możliwy wybór po spełnieniu wymagań |
| `playtest` | Zasady testowe; możliwy wybór z widocznym oznaczeniem |
| `preview` | Element w przygotowaniu; tylko podgląd, bez wyboru |

Pole może wystąpić w każdym katalogu wyborów. Dla starszych wpisów `mechanicsStatus: "szkielet"` oznacza `preview`, a status zawierający „robocz” oznacza `playtest`; pozostałe wpisy domyślnie otrzymują `ready`. To zgodność wsteczna — dla nowej zawartości zalecany jest jawny status. Żadne identyfikatory klas nie są wpisane do warunków dostępności w JavaScript. Wszystkie 14 klas pozostają w katalogu, cztery dotychczasowe profile są testowe, a szkielety mają status podglądu.

Sama etykieta `ready` nie zastępuje danych mechanicznych: klasa bez liczbowego `baseHealth` nie może być wybrana. `config.requiredStats` określa wymagane obliczalne statystyki przy eksporcie; obecnie są to `maxHp`, `armorClass`, `initiative`. Nie dodano wartości many ani prędkości do istniejących zasad. Mana i ruch pozostają nieustalone tam, gdzie brakuje definicji, a komunikat końcowy wyjaśnia znaczenie znaku `—`.

## Zapisy a aktualizacja katalogów (0.7)

`js/catalogState.js` rozwiązuje ID wybranej rasy, klasy, pochodzenia i talentów na aktualne definicje, a następnie odtwarza przyznania istniejącym silnikiem zdolności i wyborów. Obliczenia wykonuje wyłącznie `statCalculator.js`. Uruchamia się to przy wczytaniu/importowaniu postaci oraz po zmianach wyborów i cech. Nie ma automatycznego odświeżania katalogów z serwera w trakcie sesji — po ich edycji trzeba odświeżyć stronę.

Imię, tożsamość, bazowe cechy i poprawne wybory są zachowywane. Zmienione opisy i statystyki pochodzą z bieżących definicji. Niedozwolony wybór pozostaje w `pendingChoices.selection`, otrzymuje komunikat i blokuje ukończenie; nie przyznaje nieaktualnych efektów. Zmiana cech ponownie sprawdza wymagania wybranych zdolności i talentów. Nieaktualny talent można usunąć, nawet gdy zniknął z katalogu. Zmiana tablicy cech wymaga ponownego przydziału niedozwolonych wartości bez ich cichego kasowania.

Opcjonalne pola modelu, nadal w schemacie **5**:

- `recoveryChoices`: dawne pule i zaznaczenia, które nie należą do obecnego profilu. Powrót do wcześniejszej klasy może je przywrócić, o ile nadal są dozwolone.
- `recoveryEntries`: `{field, entry}` dla dawnych ręcznych wpisów bez źródeł, których definicja zniknęła. Nie przyznają efektów; wracają po przywróceniu definicji.
- `catalogNotices`: komunikaty odtwarzane podczas uzgadniania danych; nie są regułami gry.

Przed wczytaniem istniejącego zapisu lub importem zachowywana jest jego poprzednia surowa wersja w localStorage pod kluczem `<storageKey>-backup` (jedna poprzednia kopia). Eksport JSON zawiera również dane do odzyskiwania. Uszkodzony zapis nie jest zastępowany pustą postacią: automatyczne zapisywanie zostaje wstrzymane. Zmiana zapisu w innej karcie także wstrzymuje zapis starszej karty, żeby jej zamknięcie nie nadpisało nowszych danych.

Przy usuwaniu ID z katalogów zaktualizuj również odwołania w innych katalogach. Walidator odrzuca niespójny zestaw definicji przed uruchomieniem kreatora. Zapis postaci z nieistniejącym wyborem jest natomiast wczytywany do naprawy. Jawne `optionIds: []` oznacza pustą pulę; brak `optionIds` oznacza dostęp do katalogu wskazanego przez `optionsSource`, z uwzględnieniem wymagań.

Nowa zawartość korzystająca z już obsługiwanych pól, rodzajów wymagań, źródeł i wzorów może być dodawana przez JSON. Nowy rodzaj mechaniki, wzoru lub interakcji nadal wymaga rozszerzenia silnika — wersja 0.7 nie interpretuje dowolnego kodu wpisanego w JSON.

Wszystka zawartość aplikacji znajduje się w katalogu `data/`. Dodawanie wpisów do istniejącego katalogu nie wymaga zmian w JavaScript. Identyfikatory są stabilne, unikalne w obrębie katalogu, zapisane małymi literami i używane jako odwołania między plikami.

## Pliki i formaty

`manifest.json` wskazuje pliki katalogów. Wpis `catalogs` mapuje nazwę używaną przez kreator na względną nazwę pliku. Dodając katalog, dodaj wpis do manifestu i ewentualnie renderer etapu w `config.json`.

`races.json` zawiera `id`, `name`, `storyDescription`, `beginnerDescription`, `image`, `descriptionStatus` i `abilityIds`. `image` jest ścieżką względną do lokalnego WebP albo `null`. Przykład:

```json
{
  "id": "human",
  "name": "Człowiek",
  "storyDescription": "Wszechstronny bohater.",
  "beginnerDescription": "Postać, której historia może pójść w wielu kierunkach.",
  "image": "assets/races/human.webp",
  "descriptionStatus": "roboczy",
  "abilityIds": ["human-versatility", "human-determination"]
}
```

`classes.json` ma schemat:

```json
{
  "id": "wizard",
  "name": "Czarodziej",
  "image": null,
  "storyDescription": "Uczy się magii przez badanie.",
  "beginnerDescription": "Roboczy opis dla początkującego.",
  "playStyle": "Przygotowanie i wykorzystywanie zaklęć.",
  "difficulty": "Średnia (roboczo)",
  "baseHealth": 6,
  "baseMana": null,
  "suggestedAttributes": ["intelligence", "constitution", "dexterity"],
  "automaticAbilityIds": ["wizard-study"],
  "selectableAbilityPools": [],
  "availableSpellIds": ["light", "spark"],
  "spellChoicePools": [
    {"id":"wizard-cantrip","label":"Wybierz sztuczkę","spellIds":["light","spark"],"kind":"cantrip","requiredCount":1,"maximumCount":1}
  ],
  "availableSkillIds": ["investigation", "perception"],
  "skillChoiceCount": 2,
  "equipmentSetIds": ["wizard-kit"],
  "resources": [],
  "mechanicsStatus": "robocza"
}
```

Pola liczbowe, mechaniczne i opisy mogą być `null` lub puste dla szkieletu klasy. Nie należy dodawać szczegółowych mechanik bez zatwierdzenia. `selectableAbilityPools` używa pól `id`, `label`, `abilityIds`, `requiredCount`, `maximumCount`, opcjonalnie `requirements`. `spellChoicePools` ma analogiczne `spellIds` i opcjonalny `kind` (`cantrip` albo `spell`). Zasób klasowy: `{ "id":"focus", "name":"Skupienie", "maximum":1, "recharge":"long_rest", "status":"robocza" }`.

`abilities.json` jest współdzielonym katalogiem zdolności ras, klas, talentów, pochodzeń, wyposażenia i zaklęć. Wymagane pola:

```json
{
  "id": "fighter-parry",
  "name": "Parowanie",
  "shortDescription": "Robocza reakcja do wyboru.",
  "description": "Szczegóły działania do zatwierdzenia.",
  "image": "assets/icons/reaction.svg",
  "source": [{"type":"class","id":"fighter"}],
  "type": "reaction",
  "resourceCost": null,
  "uses": null,
  "recharge": null,
  "statModifiers": [],
  "mechanicsStatus": "robocza"
}
```

Dozwolone `type`: `main_action`, `bonus_action`, `reaction`, `passive`. `source` jest tablicą źródeł `{type,id}`. Przy zdolności wybranej z puli źródło może zawierać `choiceId`. Oczekujący wybór definiuje `pendingChoice`, np. `{ "type":"skill_proficiency", "count":1, "step":"skills", "optionsSource":"skills", "label":"Wybierz umiejętność" }`. Dla sztuczki użyj `optionsSource:"spells"` i `spellKind:"cantrip"`.

Rodzaje źródeł używane w przypisaniach: `race`, `class`, `background`, `perk`, `equipment`, `spell`, `choice`. `optionsSource` wskazuje nazwę katalogu z manifestu, np. `abilities`, `spells` albo `skills`. Pulę można ograniczyć przez `optionIds` oraz `requiredCount` i `maximumCount`.

Wymagania są deklaratywne i filtrowane przez silnik wyboru. Obsługiwane przykłady:

```json
{"type":"class","id":"fighter"}
{"type":"race","id":"elf"}
{"type":"level_min","value":1}
{"type":"ability","id":"darkvision"}
{"type":"attribute_min","attributeId":"dexterity","value":12}
{"type":"skill_proficiency","skillId":"perception"}
```

`skills.json`: `id`, `name`, `attributeId`, `description`, `examples`. `attributeId` musi wskazywać atrybut z `attributes.json`.

```json
{"id":"perception","name":"Spostrzegawczość","attributeId":"wisdom","description":"Zauważasz otoczenie.","examples":["wypatrzenie zasadzki","usłyszenie odgłosu"]}
```

`attributes.json`: `id`, `name`, `abbreviation`, `description`, `examples`. Obecnie używane ID: `strength`, `dexterity`, `constitution`, `intelligence`, `wisdom`, `charisma`.

`backgrounds.json`: `id`, `name`, `image`, `storyDescription`, `beginnerDescription`, `skillIds`, `abilityIds`, `itemIds`, `statModifiers`, `pendingChoices`, `mechanicsStatus`.

`perks.json`: `id`, `name`, `description`, `abilityIds`, `skillIds`, `spellIds`, `statModifiers`, `resourceGrants`, `mechanicsStatus`. Liczbę wyborów określa `config.json`.

`spells.json`: `id`, `name`, `kind`, `level`, `school`, `description`, `abilityType`, `resourceCost`, `statModifiers`, `requirements`, `mechanicsStatus`. `kind` to `cantrip` albo `spell`.

`equipment.json`: `id`, `name`, `description`, `type`, `image`, opcjonalne `damage`, `armorValue`, `properties`, `statModifiers`, `abilityIds`, `mechanicsStatus`. Obrażenia i wartości w przykładowym katalogu są robocze.

`equipment-sets.json`: `id`, `name`, `classIds`, `itemIds`, `description`, `mechanicsStatus`. Odwołania muszą istnieć w `classes.json` i `equipment.json`.

`config.json` określa kolejność etapów, renderer, katalog, pola wyboru, pola przyznawanych korzyści, metody cech, liczbę talentów, premię biegłości, wzory i klucz zapisu. Etapy mogą użyć rendererów: `catalog`, `choices`, `skills`, `attributes`, `perks`, `equipment`, `identity`, `summary`. Nowy typ rendereru wymaga zmiany silnika; dodawanie wpisów do istniejących typów nie wymaga zmian JS.

`tutorials.json`: tablica `{id,title,intro,help}`; `id` powinno odpowiadać ID etapu. `rules.json`: tablica `{id,title,text}` renderowana przez stronę instrukcji.

Poniższe kompletne wpisy pokazują format pozostałych katalogów:

```json
{"id":"constitution","name":"Kondycja","abbreviation":"KON","description":"Opisuje wytrzymałość.","examples":["długi marsz","opieranie się zmęczeniu"]}
```

```json
{"id":"traveler","name":"Wędrowiec","image":null,"storyDescription":"Długo podróżowałeś.","beginnerDescription":"Pochodzenie dla odkrywcy.","skillIds":["survival"],"abilityIds":[],"itemIds":["travel-pack"],"statModifiers":[],"pendingChoices":[],"mechanicsStatus":"robocza"}
```

```json
{"id":"keen-study","name":"Uważny badacz","description":"Robocza biegłość w Śledztwie.","abilityIds":[],"skillIds":["investigation"],"spellIds":[],"statModifiers":[],"resourceGrants":[],"mechanicsStatus":"robocza"}
```

```json
{"id":"light","name":"Światełko","kind":"cantrip","level":0,"school":"przemiany","description":"Robocze źródło światła.","abilityType":"main_action","resourceCost":null,"statModifiers":[],"requirements":[],"mechanicsStatus":"robocza"}
```

```json
{"id":"leather-armor","name":"Skórzana zbroja","description":"Lekka zbroja.","type":"armor","image":null,"damage":null,"armorValue":11,"properties":[],"statModifiers":[{"target":"stats.armorClass","operation":"setBase","value":11}],"abilityIds":[],"mechanicsStatus":"robocza"}
```

```json
{"id":"fighter-kit","name":"Zestaw Wojownika","classIds":["fighter"],"itemIds":["sword","leather-armor","shield"],"description":"Przykładowy zestaw testowy.","mechanicsStatus":"robocza"}
```

```json
{"schemaVersion":1,"catalogs":{"races":"races.json","classes":"classes.json","abilities":"abilities.json"},"config":"config.json"}
```

```json
{"id":"race","label":"Rasa","renderer":"catalog","catalog":"races","selectionField":"race","sourceType":"race","grantFields":["abilityIds"],"title":"Wybierz rasę","description":"Wybierz pochodzenie bohatera.","required":true}
```

```json
{"id":"race","title":"Rasa","intro":"Wybierz pochodzenie bohatera.","help":"Opisy są edytowalne w danych JSON."}
```

```json
{"id":"narration","title":"Narracja","text":"Zasady mają wspierać wspólną opowieść."}
```

## Modyfikatory i źródła

Przykład modyfikatora:

```json
{"target":"skills.perception","operation":"add","value":2}
```

Obsługiwane operacje kalkulatora: `add`, `multiply`, `setBase`. Używaj stabilnych celów: `stats.maxHp`, `stats.armorClass`, `stats.maxMana`, `stats.initiative`, `stats.speed`, `skills.<skillId>`, `resources.<resourceId>`. Modyfikatory runtime otrzymują `id` oraz `sources`; ten sam efekt z tego samego źródła jest liczony raz. Różne źródła pozostają odrębne.

Pola `uses` i `resourceCost` przyjmują liczbę albo `null`. Pole `recharge` jest konfigurowalnym tekstowym ID; użyte przykłady to `per_session`, `per_combat` i `long_rest`. Są to etykiety, nie implementacja symulatora regeneracji.

Biegłość jest zapisana jako wpis umiejętności `{ "id":"perception", "proficient":true, "sources":[{"type":"race","id":"human","choiceId":"choice:human-versatility"}] }`. Premia biegłości pochodzi z `config.proficiencyBonus` i nie jest dodawana ponownie, jeśli ten sam skill ma więcej niż jedno źródło biegłości.

## Zmiana zawartości

Aby dodać rasę: dodaj wpis do `races.json`, zdolności do `abilities.json`, a następnie użyj ich ID w `abilityIds`. Aby dodać klasę: zachowaj wspólny schemat `classes.json`, przypisz automatyczne zdolności, pule wyboru, zaklęcia, umiejętności, zasoby i zestawy przez ID. Aby dodać przedmiot: wpisz go w `equipment.json`, a następnie dodaj jego ID do zestawu. Współdziel zdolności i zaklęcia przez ID zamiast kopiować opisy.

Ilustracje trzymaj lokalnie, np. `assets/races/new-race.webp` albo `assets/classes/new-class.webp`; ścieżki są względne do katalogu projektu. Gdy plik nie istnieje, UI wyświetla placeholder. Ikony kategorii znajdują się w `assets/icons/`.

Aby zmienić metodę cech, edytuj `attributeMethods` w `config.json`; przykładowa tablica `[15,14,13,12,10,8]` jest robocza. Wzory statystyk także są w `config.formulas`. Bieżące HP, KP i premie są tymczasowymi założeniami demonstracyjnymi, oznaczonymi jako robocze. `null` oznacza brak podstaw do obliczenia i powinien pozostać pusty.

## Walidacja, testy i zapisy

`js/dataValidator.js` kontroluje unikalność ID, typy zdolności, wymagane katalogi i odwołania. Powtarzalne testy przeglądarkowe są dostępne pod `tests/browser.html`; otwórz tę stronę przez `python -m http.server 8000`. Gdy Node.js jest dostępny, `npm test` uruchamia również testy wbudowanym `node:test` bez instalowania pakietów.

Model postaci ma `schemaVersion:5`. `js/storage.js` migruje starsze dane do bieżących pól, zapisuje automatycznie pod kluczem z konfiguracji, waliduje import JSON i odrzuca schematy nowsze niż obsługiwany. Eksport zawiera cały model. Wersja 0.6 dodaje rzeczywisty eksport PDF z lokalnym pdfmake, obok zachowanego wydruku przeglądarkowego. Schemat postaci pozostaje w wersji 5. Szczegóły generatora, pól prezentacyjnych, zależności i testów opisuje [GENERATOR-PDF.md](GENERATOR-PDF.md).
# Uzupełnienie 0.9.1 — Wojownik i sprzęt

- Klasa: `weaponMasteryStatus: "deferred"` dokumentuje odłożenie mistrzostwa. `skillsPending: false` włącza normalny wybór z `availableSkillIds`.
- Przedmiot: `weaponProfile: {attributeIds: ["strength", "dexterity"], hands: 1, kind: "melee"}`; rodzaj `melee` lub `ranged`, `hands` 1 albo 2, opcjonalne `paired: true` i `range` w metrach. Kości nadal w `damage.dice`. Para to jeden wpis reprezentujący dwie bronie.
- Pancerz: `armorCategory` (`light`, `medium`, `heavy`, `shield`), `armorDexterityCap`. Brak limitu oznacza pełną Zręczność; 0 pomija modyfikator także ujemny. Bazę i premię tarczy nadal definiują `statModifiers`.
- Zestaw: `recommendedStyleIds` odwołuje się do zdolności, `defaultLoadout: {armorId, shieldId}` wskazuje przedmioty zestawu lub null. Wybranie zestawu zakłada je; rekomendacja nie ogranicza wyborów.
- Zdolność stylu: `combatRule.kind`: `one-handed-damage` (+`value`), `heavy-dice-minimum` (+`value`), `offhand-modifier`, `ranged-attack` (+`value`), `unarmed` (+`dice`, `attributeId`).
- Zdolność ataku: `attackProfile: {dice, damageType, attributeIds, addDamageModifier, range}`. Pokazuje obliczoną premię i obrażenia bez efektów stylów broni. Koszt nadal w `resourceCost`.
- Konfiguracja: `baseSpeed: 9`, `duplicateSkillPolicy: "replacement"`. Zastępcze pule są wyliczane ze źródeł biegłości, nie dodaje się ich ręcznie do katalogu.
- Studio zachowuje te pola, udostępnia odwołania i sprawdza parametry nowego sprzętu. Schemat postaci pozostaje 5.





