# DnD-Lite 0.10.0 — 14 klas i 42 specjalizacje

Wersja lokalna z 13 grudnia 2026 r. Każda specjalizacja ma co najmniej jeden sprawdzony wariant postaci z pełnym PDF. Profil startowy ma stałą premię z biegłości +2 i zachowuje klasy, zasoby oraz specjalizacje projektu. To system do tworzenia postaci bez awansu poziomowego. Odnowienia zasobów pozostają ręczne. Wcześniejsze raporty opisują stan historyczny.

## Źródła i granice zgodności

- [D&D Free Rules 2024](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes) i [atrybucja SRD](SRD-ATTRIBUTION.md) — wspólne reguły i czary. Liczby wyborów i część cech pozostają zgodne z profilem DnD-Lite.
- [D&D: World of Warcraft](https://www.dndbeyond.com/sources/dnd/wow), [omówienie dziewięciu specjalizacji](https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft) oraz [przykład Kapłana Cienia](https://www.dndbeyond.com/posts/2258-customize-your-champion-with-these-5-multiclass) — publiczne materiały potwierdzają związek Formy cienia z ukrywaniem, obrażeniami psychicznymi i nekrotycznymi oraz możliwość kilku wyzwoleń Zarazy w turze. Konkretne koszty, zasięgi i kości pochodzą z profilu projektu lub są autorskie. Nie zweryfikowano ich z pełnym tekstem dodatku.
- [Eberron: Forge of the Artificer](https://www.dndbeyond.com/sources/dnd/efota) to odrębne wydanie. Projekt zachowuje własne schematy, punkty inżynierii oraz trzy specjalizacje Artificera. Gunslinger i Iskra eteru są autorskie.

## Zmiany od ostatniego raportu

| Klasa | Stan i decyzje |
|---|---|
| Wojownik, Łotrzyk, Barbarzyńca, Mnich, Bard | Zachowane profile. Ponownie sprawdzono trzy specjalizacje każdej klasy. |
| Łowca | Cztery archetypy towarzysza mają obrony, szczególną cechę, działanie bez rozkazu i powrót po utracie HP. Traper otrzymał czas działania, pole działania i warunki zakończenia efektów. |
| Paladyn | Święty strażnik, Mściciel i Upadły mają własne efekty za Kanalizowanie i po dwa stale przygotowane czary. Cztery inne czary i Boskie uderzenie dają łącznie siedem. |
| Kapłan | Światło otrzymało listę domenową z 2024. Cień ma cztery autorskie czary z przypisanymi komórkami i koncentracją. Każdy odrębny nieudany rzut może uruchomić Zarazę, do wyczerpania użyć. |
| Czarnoksiężnik | Krok Fey liczy promień od celu teleportacji. Łańcuch ma profil chowańca. Dar pradawnych daje wybór Czujności lub Szczęściarza. Punkty szczęścia gracz zapisuje ręcznie. |
| Druid | Osiem form zwierzęcych ma rozmiary i cechy fizyczne w opisach. Obrońca otrzymuje 6 tymczasowych HP, w Kręgu dzikości 9. Premie nie sumują się. Duch sowy ma własne parametry. |
| Mag | Szkielet, zombie i widmo mają cechy fizyczne, zmysły oraz reguły zachowania bez rozkazu. |
| Zaklinacz | Dwie rozszerzone pule po osiem czarów, z których wybiera się po dwa. Pozostawiają wybór nawet po przygotowaniu sześciu czarów podstawowych. Jedno rzucenie wywołuje najwyżej jedną erupcję. |
| Artificer | Dwie umiejętności, dwie sztuczki, Naprawa, cztery czary i dwa czary specjalizacji, wyposażenie, zasady schematów i modeli pancerza. |
| Gunslinger | Trzy umiejętności z sześciu i zestaw z magiczną Iskrą eteru, która korzysta ze Zręczności. Nie prowadzi się osobnej ewidencji amunicji. |

## Zapis i kontrola

Stary zapis może wymagać wyboru nowych pól lub zastąpienia czaru przyznanego przez przysięgę. Zachowano schemat zapisu 5. Przed aktualizacją warto wyeksportować JSON postaci. Wcześniejszy projekt Studio jest oddzielną kopią katalogów.

- 304/304 testów Node, w tym 42 profile, brak wyposażenia, premie Artificera, komórki i koncentracja Cienia.
- Chrome z Playwright — po osiem przebiegów przy 390 i 1280 px dla ostatnich klas. Pięć ekranów na sześciu szerokościach 360–1920 px. Osobne zestawy Łowcy i Paladyna obejmują nawigację klawiaturą i PDF. Dwa wcześniejsze zestawy przeglądarkowe po 8/8.
- 42 pobrane PDF z przykładowymi postaciami, 233 strony. Programowo sprawdzono obecność wersji, brak oznaczenia roboczego i położenie tekstu względem marginesów. Nie oceniano wzrokowo każdej strony, balansu w rozgrywce ani wszystkich kombinacji wyborów.
- Skutki sytuacyjne, ruch, działania towarzyszy, wyzwalacze i część bonusów opisowych stosuje się przy stole. Kreator nie prowadzi walki.
