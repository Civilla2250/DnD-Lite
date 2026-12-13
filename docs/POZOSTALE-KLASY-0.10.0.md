> Archiwalna propozycja. [Aktualny raport](KLASY-0.10.0.md) zastępuje poniższe ustalenia.

# Osiem klas · D&D Lite 0.10.0

## Stan lokalny

Pełną kartę można uzyskać dla 8 z 24 specjalizacji przy odpowiednich wyborach. Bard ma Inspiratora, Manipulatora i Barda bojowego. Kapłan ma Domenę życia. Czarnoksiężnik ma Piekielnego patrona i Wielkiego Przedwiecznego, o ile nie wybierze Paktu Łańcucha ani Daru pradawnych. Mag ma Mistrza żywiołów i Arkanistę. Pozostałe ścieżki zachowują listę braków na karcie roboczej.

## Propozycje do zatwierdzenia

Poniższe wartości są autorskimi propozycjami. Nie zmieniają katalogów. Zachowujemy istniejące koszty, limity i ręczne odnawianie zasobów.

### Kapłan

- Światło — Błogosławieństwo, Tarcza wiary, Pomoc i Ochronna więź (Warding Bond). Błogosławiona ochrona obejmuje innego sojusznika, któremu zaklęcie zwiększa KP, punkty zdrowia lub premię do rzutu. Jeden cel na rzucenie.
- Cień — dodatkowa kość przyjmuje typ obrażeń zaklęcia. Przy obu typach gracz wybiera jeden. Zaraza reaguje tylko na nieudany rzut przeciw własnemu zaklęciu kapłana, raz na turę.
- Cztery czary cienia używają akcji, zasięgu 18 m, jednego widocznego celu i obrony Mądrością. Sukces neguje efekt. Słowo cienia — Ból (I) zadaje 1k6 psychicznych natychmiast oraz na końcu kolejnych tur celu przed powtórzeniem obrony. Koncentracja do minuty, sukces kończy efekt. Eksplozja umysłu (I) zadaje 3k6 psychicznych. Wampiryczne objęcie (II) zadaje 3k8 nekrotycznych i leczy za połowę faktycznych obrażeń w dół. Psychiczny horror (II) przeraża na czas koncentracji do minuty, obrona ponawiana na końcu tur celu.

### Czarnoksiężnik

Krok Fey mierzy 3 m od miejsca lądowania. Dar pradawnych pozwala wybrać Hart ducha albo Uważnego badacza z zachowaniem wymagań i bez powtórzeń. Chowaniec Łańcucha jest malutki, ma KP 13, 7 punktów zdrowia, ruch 9 m, lot 12 m i widzenie w ciemności 18 m. Działa po właścicielu, może pomagać i zwiadować, bez samodzielnego ataku.

### Druid

Proponowane cechy w kolejności Siła, Zręczność, Kondycja. Pozostają biegłości postaci, bez podwajania. Zachowujemy ruch i efekty z katalogu.

| Forma | Rozmiar | Cechy |
|---|---|---|
| Drapieżnik | średni | 14/16/12 |
| Obrońca | duży | 16/10/16 |
| Zwiadowca | malutki | 4/16/10 |
| Wędrowiec | duży | 16/12/14 |
| Pływak | średni | 14/14/12 |
| Wspinacz | mały | 10/16/12 |
| Pierwotny drapieżnik | duży | 16/16/14 |
| Pierwotny niedźwiedź | duży | 18/10/16 |

Obrońca w Kręgu dzikości otrzymuje 12 tymczasowych punktów zdrowia zamiast 9, bez sumowania. Dziki towarzysz korzysta z profilu kota, sowy albo szczura z zasad 2024, bez ataków.

### Mag

Sługa Nekromanty bez rozkazu wykonuje Unik. Widzenie w ciemności 18 m. Szkielet 10/14/12, zombie 14/8/16, widmo 6/14/10 w kolejności jak wyżej. Widmo lata, nie przenika ścian. Pozostałe dwa poruszają się po ziemi. Tylko akcje podstawowe i atak z katalogu, bez dodatkowych cech potworów.

### Zaklinacz

- Smoczy dziedzic wybiera dwa z Burning Hands, Chromatic Orb, Scorching Ray i Dragon’s Breath.
- Psionik wybiera dwa z Dissonant Whispers, Tasha’s Hideous Laughter, Detect Thoughts i Mind Spike. Obie pule wykluczają duplikaty z listy głównej.
- Tkacz chaosu rozpatruje jedną erupcję na rzucenie. Automatyczna zastępuje losowanie wystąpienia. Efekty kosmetyczne bez czasu trwają minutę.

### Artificer

Dwie umiejętności spośród Śledztwa, Wiedzy tajemnej, Historii, Medycyny, Natury i Zwinnych dłoni. Zestaw startowy obejmuje lekki pancerz, narzędzia majsterkowicza i pakiet podróżny. Naprawa osobno, dwie sztuczki z Light, Mage Hand, Guidance i Fire Bolt oraz cztery czary I kręgu z Alarm, Cure Wounds, Detect Magic, Faerie Fire, Grease i Identify.

Dla wynalazków bez określonych parametrów proponuję akcję, dotyk przy montażu, 9 m przy wskazaniu celu, minutę działania aktywnego i jeden efekt tego samego schematu na cel. Automat mały, KP 13, 15 punktów zdrowia, ruch 9 m, bez rozkazu Unik. Wzmocnienie pancerza nie kumuluje się samo ze sobą.

### Gunslinger

Trzy umiejętności spośród Akrobatyki, Spostrzegawczości, Śledztwa, Zwinnych dłoni, Zastraszania i Przetrwania. Proponowane warianty pakietu fabularnego to podróżnik, hazardzista i zwiadowca. Parametry abstrakcyjnych ataków i gospodarowanie zasobami pozostają otwarte.

## Weryfikacja

- node --test — 259/259, w tym 66 testów ośmiu klas.
- node tests/casters.browser.mjs z Playwright — po jednym profilu każdej klasy przy 390 i 1280 px. Sprawdzenie pięciu etapów na sześciu szerokościach 360–1920 px, filtrów zaklęć i widoku Studio.
- Pobrano osiem PDF, cztery pełne i cztery robocze, od 3 do 7 stron. Starsze zestawy przeglądarkowe kreatora i PDF po 8/8. Kontrola programowa nie obejmuje oceny wizualnej każdej strony.
- Po zatwierdzeniu propozycji zmienić odpowiednie definicje i blokady completionIssues, zaktualizować oczekiwane ścieżki w tests/casters.test.js i ponowić oba polecenia. Nie zdejmować blokad całej klasy, dopóki pozostały wspólne braki.

