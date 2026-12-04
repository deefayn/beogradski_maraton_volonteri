# DA BISTE POGLEDALI SAJT KLIKNITE NA SAJT.HTML NE NA INDEX
# Volonteri Beogradskog maratona

Veb aplikacija za prijavu i raspoređivanje volontera na Beogradskom maratonu (HZS 9.0 – domaći zadatak).

## Stranice
- `index.html` – početna: o volontiranju, poslovi, kako se prijaviti
- `prijava.html` – prijava volontera (forma sa tekstom, select-om, checkbox-ovima, radio dugmadima, textarea; validacija u JavaScript-u)
- `login.html` – prijava na nalog
- `profil.html` – profil volontera: status, smena, zadaci, obaveštenja, izmena i brisanje prijave
- `organizatori.html` – organizatori: pregled volontera, CRUD smena, raspoređivanje, prisustvo, predlog rasporeda

## Pokretanje
Otvorite `index.html` u pregledaču (ili `npx serve .`). Nema build koraka.

Demo nalog za organizatore: `organizator@maraton.rs` / `organizator123`

## Podaci
`js/store.js` je jedini sloj za podatke. Trenutno koristi localStorage sa "tabelama" `users`, `volunteers`, `shifts`, `assignments`.
Kada backend bude spreman, zamenjuju se samo funkcije u `BM.db` i `BM.auth` (fetch pozivi), stranice ostaju iste.
