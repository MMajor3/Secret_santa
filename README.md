# Secret Santa — GitHub Pages (0 zł) 🎁

Statyczna aplikacja do losowania prezentów dla dokładnie 6 osób. Nie wymaga serwera, bazy danych, kont w dodatkowych usługach ani kluczy API.

## Publikacja na GitHub Pages

1. Utwórz repozytorium na https://github.com/new (może być publiczne).
2. Wgraj do repozytorium pliki `index.html`, `style.css`, `app.js` oraz ten README.
3. Wejdź w repozytorium: **Settings → Pages**.
4. W sekcji **Build and deployment** wybierz **Deploy from a branch**.
5. Wybierz branch `main` oraz folder `/ (root)`, następnie kliknij **Save**.
6. Po chwili GitHub pokaże adres strony, np. `https://twoj-login.github.io/secret-santa/`.

Możesz też wrzucić pliki przez **Add file → Upload files** bez używania terminala.

## Jak używać

1. Otwórz opublikowaną stronę przez HTTPS.
2. Wpisz 6 różnych imion i nazwisk.
3. Kliknij „Losuj prezenty”.
4. Skopiuj sześć indywidualnych linków i wyślij każdemu wyłącznie jego link.
5. Odbiorca otwiera link i widzi osobę, której kupuje prezent.

## Jak działa prywatność

- Losowanie używa kryptograficznego generatora losowego przeglądarki.
- Tworzy permutację bez punktów stałych: nikt nie losuje siebie, a każda osoba jest celem dokładnie raz.
- Każdy link ma osobny klucz AES-256-GCM i zaszyfrowane imię/nazwisko odbiorcy.
- Dane losowania znajdują się w fragmencie adresu URL (`#...`), który nie jest wysyłany w zwykłym żądaniu HTTP do hostingu.
- Nie ma serwera ani bazy danych. Aplikacja nie zapisuje wyników i nie potrafi odzyskać zgubionych linków.

**Uwaga:** link jest sekretnym dostępem do wyniku. Każdy, kto go otrzyma, może zobaczyć przypisanie. Wysyłaj linki prywatnie i zachowaj kopię wszystkich sześciu. Samo szyfrowanie nie chroni przed osobą, której świadomie przekażesz link.

## Lokalny podgląd

Otwórz `index.html` w przeglądarce do podglądu wyglądu, ale szyfrowanie i generowanie linków wymagają bezpiecznego kontekstu HTTPS (GitHub Pages) albo lokalnego serwera deweloperskiego.
