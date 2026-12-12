# Barbarzyńca i mistrzostwo Wojownika — 0.9.3

Zmiany lokalne z 12 grudnia 2026. Przyjęte zasady DnD-Lite z raportu 0.3 pozostają nadrzędne wobec standardowych klas D&D. Nie zmieniono zdrowia, liczby biegłości, specjalizacji ani systemu odnawiania zasobów. Bez publikacji.

## Mistrzostwo broni

Wojownik wybiera 3 rodzaje, Barbarzyńca 2. Pula zawiera 38 rodzajów broni prostej i bojowej z tabeli 2024, w tym broń palną; sam wybór nie daje przedmiotu. Zachowano ograniczoną pulę 19 rodzajów Łotrzyka. Po długim odpoczynku Wojownik może zmienić jeden rodzaj, Barbarzyńca wybrane rodzaje. Gracz wraca do etapu Zdolności, gdy zasady pozwalają na zmianę; aplikacja nie prowadzi kalendarza odpoczynków.

Wszystkie osiem efektów: Cleave, Graze, Nick, Push, Sap, Slow, Topple, Vex. Efekt pojawia się przy zgodnej broni, tylko jeśli został wybrany. Nick przenosi dodatkowy atak lekką bronią do akcji Atak, raz na turę, bez trzeciego ataku. Graze po pudle nie korzysta z premii Szału ani dodatkowych kości. Cleave ma ograniczenie drugiego celu i nie dodaje dodatniego modyfikatora cechy. Rzuty obronne, cele, przewagi i przesunięcia rozstrzygacie przy stole.

Dotychczasowe ID i parametry sprzętu zachowano. `fighter-sword` odpowiada mieczowi długiemu (Sap), `fighter-rapier` rapierowi (Vex), `fighter-greatsword` mieczowi dwuręcznemu (Graze), `fighter-paired-blades` parze krótki miecz (Vex) + sejmitar (Nick), `fighter-bow` długiemu łukowi (Slow). To przypisanie właściwości mistrzowskich; własne kości i zasięgi DnD-Lite pozostają bez zmian. Magiczna fala nie otrzymuje mistrzostwa broni.

Źródła: [klasy D&D 2024](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes), [wyposażenie i właściwości mistrzowskie](https://www.dndbeyond.com/sources/dnd/br-2024/equipment).

## Kompletna postać Barbarzyńcy

Wybory: Berserker, Nieugięty lub Zelota; 3 umiejętności; 2 mistrzostwa; rasa, pochodzenie, cechy, talent, tożsamość i zestaw. Trzy zestawy zawierają pakiet podróżny oraz broń dwuręczną, broń jednoręczną z tarczą albo dwie lekkie bronie. Domyślnie bez pancerza. Naturalna obrona to 10 + modyfikator Zręczności + modyfikator Kondycji, z dozwoloną tarczą. Zdrowie: 26 + 3 × modyfikator Kondycji, z innymi przyznanymi premiami.

Szał można rozpocząć także podczas swobodnej eksploracji (free roam). Przycisk zużywa jedno z trzech użyć; ponowne kliknięcie podczas aktywnego Szału nie pobiera kolejnego. Maksymalnie 10 minut czasu świata gry, prowadzonego przez MG. Po wejściu w kolejność tur nadal obowiązuje zatwierdzony warunek wykonania ataku do końca własnej tury. Koniec czasu, tura bez ataku i utrata zdolności działania wymagają użycia przycisku zakończenia. Założenie ciężkiego pancerza lub zmiana klasy automatycznie kończy Szał; zdjęcie pancerza nie wznawia go.

Podczas Szału karta dolicza +2 do trafień używających Siły, także do drugiej lekkiej broni. Odporności i przewagi są opisane, nie odejmują samodzielnie obrażeń. Przełącznik pozwala używać Siły w atakach finezyjnych i umiejętnościach Pierwotnej siły; można wrócić do zwykłych cech przed danym rzutem. Domyślnie ataki używają wyższego dozwolonego modyfikatora.

Berserker: dodatkowe 1k4 na trafienie bronią używającą Siły pokazane jako efekt warunkowy. Nieugięty: przycisk po rzeczywistym ataku, także pudle, przyznaje 3 tymczasowe HP bez sumowania. Koniec Szału usuwa tylko pulę pochodzącą z tego efektu; większa pula innego pochodzenia pozostaje. Zelota: po rzeczywistym ataku, także pudle, leczy innego sojusznika do 3 m o 1k4; bez dodatkowej akcji i samoleczenia. Licznik zdrowia sojusznika oraz rzuty pozostają przy stole. Nie wolno sztucznie uruchamiać tych efektów atakami w przypadkowe przedmioty.

Pełny PDF zawiera wybrane mistrzostwa, wyposażenie, zasoby, stan Szału, aktualne obliczenia oraz wszystkie zdolności i zasady specjalizacji. Stary zapis Wojownika wymaga uzupełnienia nowej puli trzech mistrzostw przed eksportem pełnej karty; pozostałe poprawne dane zachowuje.

## Dane i Studio

Opcjonalne pola zdolności (formularze Studio i walidacja):

- `rageRule: {resourceId: "rage", damageBonus: 2}` — aktywacja i premia.
- `rageHitDice: "1k4"` — warunkowe kości trafienia w Szale.
- `rageTemporaryHp: 3` — tymczasowe HP po ataku.
- `rageSkillIds: ["acrobatics", ...]` — odwołania do katalogu umiejętności.
- `mastery.effect` rozszerzono o `cleave` i `graze`. `weaponKind`/`offhandWeaponKind` łączą sprzęt z wybranymi mistrzostwami.

Stan postaci: opcjonalne `playState.rageActive`, `rageUseStrength` (boolean) oraz `temporaryHpSource` (`rage` lub `other`). Schemat pozostaje 5, klucze zapisu gracza i Studio bez zmian. Ponowne wczytanie korzysta z aktualnych definicji katalogowych.

## Weryfikacja

- `node --test`: 113/113, w tym 14 nowych testów obejmujących 9 kombinacji Barbarzyńcy, premie, źródła HP, ciężki pancerz, zapis/odczyt, walidację i mistrzostwo.
- Dotychczasowy runner przeglądarkowy: 8/8; generator PDF: 8/8.
- Barbarzyńca: pełna ścieżka mobilna od pustej postaci; 9 kombinacji specjalizacja × zestaw, aktywacja/koniec Szału, odświeżenie zapisu i eksport pełnych PDF.
- Wojownik: pełna ścieżka mobilna oraz 18 kombinacji styl × specjalizacja z nowymi wyborami mistrzostwa i pełnymi PDF.
- Responsywność: 360, 390, 430, 768, 1280, 1920 px, brak poziomego przewijania w sprawdzonych widokach. Test regresji 42 specjalizacji, Druid i Studio.
- Artefakty: `output/pdf/barbarian`, `output/pdf/fighter`, `output/classes-0.3`. PDF-y sprawdzane pod kątem kompletności tekstu, granic strony i wyglądu po renderowaniu.

Nie przeprowadzano testów balansu w rozgrywce. Aplikacja jest kartą i kreatorem, nie symulatorem tur ani zegarem świata gry. Nie wdrażano nowego systemu regeneracji. Testy mobilne używają viewportów Chrome, nie fizycznego telefonu.
