# Łotrzyk — 0.9.2

Wdrożenie ustaleń z raportu klas 0.3 i decyzji użytkownika z 12 grudnia 2026. Nie przeprowadzano ani nie wymagano testów przy stole. Balans pozostaje do ewentualnych późniejszych korekt. Zmiany lokalne, bez publikacji.

## Kompletna postać

Wybory: specjalizacja, 4 biegłości klasowe, 2 ekspertyzy w posiadanych biegłościach, 2 mistrzostwa broni, 1 dodatkowy język oraz jeden z trzech zestawów. Zdrowie 18 + 3 × modyfikator Kondycji; obronne Zręczność i Inteligencja. Pochodzenie, talent, rasa, cechy i imię korzystają z istniejących etapów.

Mistrzostwo i żargon nie są odłożone: użytkownik wybrał D&D 2024. Pula obejmuje 19 rodzajów broni prostej oraz bojowej finezyjnej lub lekkiej, w których Łotrzyk ma biegłość. Zmiana dwóch mistrzostw jest bazowo dozwolona po długim odpoczynku, przez ponowny wybór w kreatorze. Aplikacja nie mierzy czasu odpoczynków i nie zmienia wyborów samodzielnie. Efekty wymagające celu i rzutu rozstrzyga prowadzący.

Żargon jest przyznany automatycznie, dodatkowy język wybierany z tabel D&D 2024. Wspólny jest traktowany jako język bazowy, żargon jako już znany; nie oferuje się ich ponownie. Pozostałe wcześniej znane języki fabularne należy uwzględnić przy wyborze, ponieważ aplikacja nie modeluje jeszcze pełnego zestawu języków wszystkich ras i pochodzeń. Języki i mistrzostwa to wpisy katalogu zdolności z rolą, nie nowy format zapisu.

## Trzy zestawy

- Rapier, lekki pancerz, narzędzia złodziejskie i pakiet podróżny.
- Krótki miecz i sejmitar (dwie lekkie finezyjne bronie), ten sam pancerz i wyposażenie pomocnicze.
- Krótki łuk DnD-Lite, ten sam pancerz i wyposażenie pomocnicze.

Zachowano zaakceptowane parametry: rapier 1k8, każda lekka broń 1k6, łuk 1k8 i 24 m. **Łuk zachowuje wartość DnD-Lite, nie podręcznikowe obrażenia krótkiego łuku.** Mistrzostwo krótkiego łuku pozostaje Vex. Pancerz jest zakładany po wybraniu zestawu. Wybór mistrzostwa nie przyznaje przedmiotów: można znać mistrzostwo broni, której nie ma jeszcze w ekwipunku.

Nick dla sejmitara przenosi dodatkowy atak lekką bronią do akcji Atak. Nie tworzy trzeciego ataku i nie dodaje dodatniego modyfikatora obrażeń. Bez wybranego mistrzostwa ten sam atak zużywa akcję dodatkową. Karta pokazuje efekt tylko dla właściwego, wybranego rodzaju broni. Wspólne rodzaje sprzętu Wojownika nie uzyskują samoczynnie mistrzostwa.

## Specjalizacje i poprawki techniczne

- Skrytobójca: przewaga inicjatywy, Precyzyjny atak 3k6 zamiast 2k6. Obrażenia warunkowe nie są dodawane do każdego trafienia ani ponownie do drugiej broni w tej samej turze.
- Złodziej: Szybkie dłonie jako akcja dodatkowa; Parkour jako pasywna zdolność. Ruch 12 m, premia naliczana raz. Akcje dodatkowe pozostają wspólnym ograniczeniem tury.
- Iluzjonista: osobne Magiczna dłoń (akcja dodatkowa), Pomniejsza iluzja (akcja) i Iluzoryczny sobowtór (reakcja). Własne limity i zasięgi z raportu pozostają. Dłoń trwa minutę. Rozpoznawanie iluzji korzysta z Inteligencji; karta oblicza 8 + biegłość + modyfikator Inteligencji.
- Sobowtór ma 3 użycia. Licznik można ustawiać ręcznie; bazowe odnawianie odpoczynkiem zachowano zgodnie z poleceniem użytkownika. Nie dodano nowego systemu regeneracji.
- Ekspertyza może prawidłowo dotyczyć biegłości zastępczej: zapis/odczyt zachowuje jej premię. Po utracie źródła biegłości wymaga ponownego wyboru.
- PDF pokazuje obliczone ataki, wybrane mistrzostwa, język, przewagę inicjatywy, trudność iluzji i poprawne kategorie zdolności. Brak dowolnego wymaganego wyboru nadal blokuje pełny eksport.

## Schemat i źródła

Nowe opcjonalne pola zdolności: `conditionalDamage: {kind: "precision", dice: "2k6", count: 2}`, `initiativeAdvantage`, `difficultyClass: {base: 8, attributeId: "intelligence", proficiency: true}`, `mastery: {weaponKind, effect}`. Rodzaj broni w `weaponProfile.weaponKind`; dla pary również `offhandWeaponKind` i `offhandName`. Schemat postaci nadal 5; klucze zapisu gracza i Studio niezmienione.

Zasady domyślne zweryfikowano w źródłach D&D 2024; własne ustalenia DnD-Lite mają pierwszeństwo:

- [Łotrzyk: mistrzostwo i żargon](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes).
- [Rodzaje broni i efekty mistrzowskie](https://www.dndbeyond.com/sources/dnd/br-2024/equipment).
- [Tabele języków](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character).
- [Magiczna dłoń](https://www.dndbeyond.com/spells/2619008-mage-hand) i [Pomniejsza iluzja](https://www.dndbeyond.com/spells/2619039-minor-illusion).
- [Inteligencja jako cecha magii Łotrzyka, PHB 2024 w Roll20](https://roll20.net/compendium/dnd5e/Subclasses%3AArcane%20Trickster?expansion=32231).

## Weryfikacja

`node --test` oraz `tests/rogue.browser.mjs`. Artefakty kontroli i wyniki w `output/pdf/rogue/`. Przypadki obejmują 3 specjalizacje × 3 zestawy, ekspertyzę, migrację zapisów, zmianę specjalizacji, wybory mistrzostwa, Nick i ręczne liczniki. Nie są to testy balansu przy stole.

Wyniki końcowe: **99/99 testów Node**, **8/8 wcześniejszych testów przeglądarkowych silnika**, **8/8 wcześniejszych testów PDF**. Regresja wyborów wszystkich 42 specjalizacji: poprawna. Studio waliduje aktualny zestaw katalogów.

**9/9 pełnych PDF Łotrzyka**, każdy po 4 strony A4, bez etykiety karty niekompletnej. Skontrolowano treść i granice tekstu, wyrenderowano Popplerem i obejrzano wszystkie 36 stron na arkuszach kontrolnych. Bez uciętego tekstu. Widoki podsumowania Łotrzyka 390 i 1280 px: bez poziomego przewijania. Osobny test regresji aplikacji obejmuje sześć szerokości 360–1920 px. Brak błędów JavaScript w badanych przebiegach.

Nie badano fizycznych telefonów ani Safari/Firefox. Pełne pochodzenia i języki wszystkich ras nie są przedmiotem tej aktualizacji. Wynik testów technicznych nie stanowi oceny balansu.
