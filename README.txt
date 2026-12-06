VOLONTIRANJE - BEOGRADSKI MARATON
=================================

ULAZ NA SAJT
Sajtu se pristupa preko ovog linka (početna stranica):

  Volontiranje – Beogradski maraton
  https://volonx.web.app/pocetna.html


O PROJEKTU
VolonX je veb-aplikacija za volontere Beogradskog maratona. Volonter može da napravi
nalog, prijavi se, pregleda događaje na kojima je potrebna pomoć, vidi ih na
mapi i prijavi se na događaje kao volonter.


STRANICE I FUNKCIONALNOSTI

1. Početna (pocetna.html)
   - Kratak opis o čemu se radi.
   - Informacije o volontiranju (uslovi, obuka, majica i obrok).
   - Spisak poslova koje volonteri mogu da rade (podela startnih paketa,
     okrepne stanice, obezbeđivanje staze, start i cilj, medalje, garderoba,
     info centar, medicinska i logistička podrška).

2. Registracija (registracija.html)
   - Forma sa poljima: ime i prezime, e-mail, telefon, lozinka, ponovljena
     lozinka, prethodno iskustvo (radio dugmad), napomena i saglasnost
     (checkbox).
   - Validacija u JavaScript-u: e-mail mora sadržati @ i ispravan domen,
     telefon mora imati 8 do 14 cifara, lozinka mora imati najmanje 6
     karaktera, slovo i cifru, lozinke moraju da se poklapaju, saglasnost je
     obavezna. Greške se prikazuju na stranici.
   - Lozinka se na serveru čuva kao heš (bcrypt), nikad kao običan tekst.

3. Prijava (prijava.html)
   - Prijava e-mailom i lozinkom.
   - "Zapamti me": e-mail se pamti u kolačiću, a prijava u localStorage
     (ako nije štiklirano, u sessionStorage).
   - Link ka stranici "Zaboravljena lozinka".

4. Zaboravljena lozinka (zaboravljena-lozinka.html)
   - Unos e-maila za zahtev za promenu lozinke. Zahtev se beleži u bazi.

5. Profil volontera (profil.html)
   - Pregled i izmena podataka (ime, e-mail, telefon, lokacija).
   - Brisanje naloga.
   - Raspored i dolazak i lista "Moji događaji" sa dugmetom za otkazivanje
     prijave.
   - Stranica je zaštićena: bez prijave preusmerava na stranicu za prijavu.

6. Događaji (mapa-kalendar.html)
   - Kartice događaja sa datumom, vremenom, vrstom volontiranja i lokacijom.
   - Klik na karticu otvara prozor sa detaljima i mapom (Google Maps API;
     ako ključ nije podešen, prikazuje se OpenStreetMap).
   - Prijavljeni volonter može da klikne "Registruj se za događaj".

Navigacija ka svim stranicama nalazi se na vrhu svake stranice, a dugme
"Odjavi se" vidi samo prijavljen korisnik.


KOLAČIĆI I ČUVANJE PODATAKA
- Baner za kolačiće (prihvatam / odbijam) pamti izbor u kolačiću.
- Ako korisnik prihvati kolačiće, e-mail iz "Zapamti me" se čuva 30 dana.
- localStorage i sessionStorage čuvaju osnovne podatke o prijavljenom
  korisniku (id i ime).


BAZA PODATAKA (Microsoft SQL Server)
- volonteri               nalozi volontera
- vrste_dogadjaja         okrepna stanica, garderoba, cilj, expo, start
- dogadjaji               događaji sa datumom, vremenom i koordinatama
- prijave_na_dogadjaje    veza volonter - događaj
- zahtevi_za_lozinku      zahtevi sa stranice "Zaboravljena lozinka"

Skripta za pravljenje baze nalazi se u fajlu baza.sql.


TEHNOLOGIJE
- Frontend: HTML, CSS (flexbox i grid, responzivan dizajn), JavaScript
- Backend: Node.js, Express, paketi mssql i bcryptjs
- Baza: Microsoft SQL Server
- Spoljni API: Google Maps JavaScript API
- Hosting statičnih stranica: Firebase Hosting


CRUD FUNKCIONALNOST
- Create: registracija naloga, prijava na događaj
- Read: pregled profila, događaja i svojih prijava
- Update: izmena podataka u profilu
- Delete: brisanje naloga, otkazivanje prijave na događaj


STRUKTURA PROJEKTA
  baza.sql      skripta za bazu
  backend/      server.js, package.json
  frontend/     HTML stranice, style.css, skripta.js


POKRETANJE SA SERVEROM I BAZOM (lokalno)
1. Pokrenuti baza.sql u SQL Server-u.
2. U terminalu: cd backend, zatim npm install, zatim node server.js
3. Otvoriti http://localhost:3000


NAPOMENA O HOSTINGU
Link https://volonx.web.app/pocetna.html prikazuje stranice sajta (Firebase
Hosting služi samo statične fajlove). Funkcije koje zahtevaju server i bazu
(registracija, prijava, profil, događaji i prijava na događaje) rade kada je
pokrenut backend (tačka "Pokretanje sa serverom i bazom").
