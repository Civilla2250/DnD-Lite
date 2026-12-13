# Pochodzenia · DnD-Lite 0.12.0

## Tworzenie postaci

1. Wybierz pochodzenie. W podglądzie rozwiń „Cechy, biegłości i wyposażenie”. Jeśli otrzymujesz drugi raz tę samą biegłość, sprawdź komunikaty na etapie Umiejętności.
2. Przydziel sześć wartości bazowych. W polu premii pochodzenia wybierz +2 do jednej i +1 do drugiej cechy lub +1 do każdej z trzech. Limit wynosi 20. Sugestie klasy dotyczą tylko wartości bazowych.
3. Na etapie Talent otrzymujesz talent pochodzenia automatycznie. Jeśli widzisz dodatkowe pule, zapisz każdy wybór. Człowiek zachowuje osobny talent rasowy. Przy powtórzeniu talentu, którego nie można wziąć dwukrotnie, wróć do Zdolności. Adept magii musi używać innej listy.
4. Wybierz pakiet pochodzenia albo 50 sztuk złota i osobno zestaw klasy. Wariant pieniężny zachowuje biegłość w narzędziu, ale nie daje przedmiotu. Włóczęga wybiera zestaw do gry w wariancie pakietowym.
5. W podsumowaniu sprawdź wynik cech i talent. Magia pochodzenia ma własną cechę i licznik. Można rzucić czar I kręgu za darmowe użycie albo za komórkę. Magia rasowa, klasowa i pochodzenia korzystają ze wspólnej koncentracji.

## Zakres podręcznika

| Talent | Pochodzenia |
|---|---|
| Adept magii | Akolita (Kapłan), Przewodnik (Druid), Mędrzec (Mag) |
| Czujność | Przestępca, Strażnik |
| Karczemny zabijaka | Żeglarz |
| Muzyk | Artysta |
| Rzemieślnik | Rzemieślnik |
| Szczęściarz | Kupiec, Włóczęga |
| Twardziel | Rolnik |
| Uzdrowiciel | Pustelnik |
| Wszechstronnie wyszkolony | Szarlatan, Szlachcic, Skryba |
| Zaciekły napastnik | Żołnierz |

Wędrowiec i Uczeń pozostają osobnymi wariantami archiwalnymi. Nie zastępujemy ich automatycznie. Przy przejściu na nowe pochodzenie poprzedni talent trafia do legacyPerks. Powrót do dawnego pochodzenia odtwarza wybór. Przed aktualizacją można zachować kopię JSON.

## Katalogi

- backgrounds.json — boostAttributeIds zawiera trzy różne identyfikatory cech. originPerkId wskazuje wpis perks.json z originOnly. skillIds wskazuje dwie biegłości. Wybory narzędzi i pakietów korzystają z pendingChoices.
- Postać przechowuje baseAttributes oraz backgroundBonuses według identyfikatora pochodzenia. Pole attributes to wynik używany przez obliczenia oraz wymagania. Ponowne odczytanie danych przelicza wartości z bazy.
- abilities.json — backgroundTool identyfikuje biegłość powiązaną z pakietem includeBackgroundTool. uniqueTraining ogranicza dublowanie biegłości. Pula innate_spell z originMagic używa cechy originAttribute i zasobu origin-magic.
- Szablon startowy odpowiada 3. poziomowi, więc Twardziel dodaje 6 HP. Koszty zakupów, przerzuty, użycie kości zdrowia i wytwarzanie przedmiotów rozstrzygacie przy stole. Drobne rzeczy w pakiecie oraz złoto są opisane zbiorczo. Brak automatycznego sklepu i symulacji walki.
- Testy uruchamiają polecenia node --test oraz node tests/backgrounds.browser.mjs z Playwright i Chrome. Zestaw przeglądarkowy startuje z przygotowanym Wojownikiem i zmienia pochodzenie w kreatorze.

## Źródła

[Zasady pochodzeń 2024](https://www.dndbeyond.com/sources/dnd/br-2024/character-origins), [omówienie talentów i 16 pochodzeń przez D&D Beyond](https://www.dndbeyond.com/posts/1785-the-backgrounds-and-origin-feats-in-the-2024), [przykład parametrów Rzemieślnika w zestawieniu PHB 2024](https://dnd2024.wikidot.com/background:artisan), [atrybucja SRD](SRD-ATTRIBUTION.md). Nazwy i opisy po polsku stanowią opracowanie projektu.

