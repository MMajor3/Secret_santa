# Spuluno Święta

Darmowa, statyczna aplikacja do losowania prezentów dla 2–30 osób na GitHub Pages.

## Publikacja / aktualizacja
1. Wgraj `index.html`, `style.css`, `app.js` i `README.md` do głównego katalogu repozytorium.
2. Jeśli repozytorium już istnieje, wybierz zastąpienie starych plików.
3. Kliknij **Commit changes**.
4. GitHub Pages zaktualizuje stronę automatycznie.

## Losowanie
- Od 2 do 30 uczestników.
- Można dodawać i usuwać osoby.
- Imiona/nazwiska muszą być unikatowe.
- Nikt nie losuje siebie, każda osoba jest celem dokładnie raz.
- Każdy dostaje osobny link.

## Prywatność
Każdy wynik jest osobno szyfrowany AES-256-GCM. Dane i klucz są w fragmencie URL po znaku `#`, który nie jest wysyłany w standardowym żądaniu HTTP do hostingu. Aplikacja nie ma backendu ani bazy danych. Link jest sekretnym dostępem do wyniku — wysyłaj go prywatnie i zachowaj wszystkie linki. Wymagane HTTPS (GitHub Pages).
