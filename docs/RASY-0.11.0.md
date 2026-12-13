# Rasy w DnD-Lite 0.11.0

## Zakres

Poprzedni katalog zawierał 10 ras i głównie opisy robocze. Brakowało m.in. Orka, Goliata, wyborów dziedzictwa, rozmiarów, części biegłości i magii niezależnej od klasy. Obecnie 10 ras korzysta z reguł 2024, a Półelf i Półork są dodatkowymi wariantami 2014. Rasa nie zwiększa atrybutów. Aplikacja nie prowadzi awansu. Dla efektów zależnych od poziomu przyjęto poziom 3 i premię z biegłości +2. Nie uwzględniamy cech od poziomu 5, w tym lotu Drakona i dużej postaci Goliata.

| Rasa | Wybory i działanie |
|---|---|
| Człowiek | Rozmiar, dodatkowa biegłość, inspiracja, jeden z 10 talentów pochodzenia. |
| Elf | Jedna z trzech biegłości, linia i cecha magii. Elf leśny ma ruch 10,5 m, drow widzenie do 36 m, elf wysoki wybiera sztuczkę Maga. |
| Krasnolud | +3 HP, widzenie do 36 m, odporność na truciznę, zmysł drgań. |
| Diabelstwo | Dwa rozmiary i trzy dziedzictwa z odmienną odpornością i czarami. |
| Gnom | Linia skalna lub leśna, cecha magii oraz przewagi w obronie. |
| Drakon | Dziesięciu przodków, odporność, dwa użycia oddechu i obrona zależna od Kondycji. |
| Niziołek | Szczęście, odwaga, zwinność i naturalne skradanie. |
| Aasimar | Rozmiar, światło, leczenie, odporności i trzy formy wybierane przy użyciu objawienia. |
| Ork | Widzenie do 36 m, adrenalina, nieustępliwość. |
| Goliat | Ruch 10,5 m, potężna budowa i jeden z sześciu darów. |
| Półork i Półelf | Cechy z 2014 r. bez premii do atrybutów. |

## Jak korzystać

Otwórz podgląd rasy i rozwiń „Cechy i wybory rasowe”. Po zatwierdzeniu przejdź do Zdolności, a następnie Umiejętności. Dodatkowe pule pojawiają się po zapisaniu wyborów. Po wczytaniu starszej postaci uzupełnij nowe pola wskazane w podsumowaniu. Przed zmianami można pobrać kopię JSON.

Magia rasowa ma oddzielną cechę, atak i trudność obrony. Jest dostępna również dla klas niemagicznych. W podsumowaniu rozwiń nazwę czaru w sekcji „Magia rasowa”. Możesz wydać darmowe użycie albo odpowiednią komórkę. Oba rodzaje magii współdzielą koncentrację. W PDF zaklęcie znane z kilku źródeł ma jeden pełny opis.

Efekty sytuacyjne, dodatkowe rzuty, inspirację, dobór formy objawienia, czas trwania, narzędzia i kości zdrowia rozlicza gracz z MG. Odpoczynki pozostają ręczne. W profilu DnD-Lite talent Wszechstronnie wyszkolony daje trzy umiejętności, bez mieszania ich z narzędziami. Wybór sztuczki wysokiego elfa jest dostępny od razu. Pochodzenia, zwykła pula talentów i system języków nie były przebudowywane. Nowe rasy korzystają z zastępczego widoku bez ilustracji.

## Dane i testy

W races.json pola size, baseSpeed i pendingChoices określają parametry bazowe i wybory. W abilities.json bodySize oraz visionRange wskazują wybrany rozmiar i widzenie w metrach. Liczy się największy zasięg. innateAttribute wskazuje atrybut, innateSpellIds wskazuje czary. Pula innate_spell odwołuje się do spells i pozostaje niezależna od przygotowanych zaklęć klasy. W aktualnych profilach jest jedna pula bezpłatnych użyć magii rasowej na postać, identyfikowana prefiksem innate-. Nie dodawaj drugiej bez rozszerzenia obsługi kosztów.

Uruchom node --test oraz node tests/races.browser.mjs (Chrome i Playwright). Testy obejmują 12 ras z 14 klasami dla przykładowego profilu każdej klasy, opcje rasowe, zmianę rasy, zapis, koszty, koncentrację i PDF. Nie sprawdzają wszystkich możliwych kombinacji specjalizacji, tła i biegłości.

## Źródła

- [Character Origins — Free Rules 2024](https://www.dndbeyond.com/sources/dnd/br-2024/character-origins)
- [Talenty pochodzenia z podręcznika 2024](https://www.dndbeyond.com/posts/1785-the-backgrounds-and-origin-feats-in-the-2024)
- [Aasimar — zestawienie reguł 2024](https://dnd2024.wikidot.com/species%3Aaasimar)
- [Rasy z zasad 2014](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/races)
- [Atrybucja SRD](SRD-ATTRIBUTION.md)
