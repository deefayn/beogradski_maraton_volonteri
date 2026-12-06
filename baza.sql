CREATE DATABASE beogradski_maraton;
GO

USE beogradski_maraton;
GO

CREATE TABLE vrste_dogadjaja (
  id INT IDENTITY(1,1) PRIMARY KEY,
  sifra NVARCHAR(30) NOT NULL UNIQUE,
  naziv NVARCHAR(100) NOT NULL
);
GO

CREATE TABLE volonteri (
  id INT IDENTITY(1,1) PRIMARY KEY,
  ime NVARCHAR(100) NOT NULL,
  email NVARCHAR(150) NOT NULL UNIQUE,
  telefon NVARCHAR(30) NOT NULL,
  lozinka_hash NVARCHAR(255) NOT NULL,
  iskustvo NVARCHAR(10) NOT NULL
    CHECK (iskustvo IN (N'nema', N'malo', N'mnogo')),
  napomena NVARCHAR(300) NULL,
  vrsta_id INT NULL,
  kreiran DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
  CONSTRAINT fk_volonteri_vrsta
    FOREIGN KEY (vrsta_id) REFERENCES vrste_dogadjaja(id) ON DELETE SET NULL
);
GO

CREATE TABLE dogadjaji (
  id INT IDENTITY(1,1) PRIMARY KEY,
  vrsta_id INT NOT NULL,
  naziv NVARCHAR(150) NOT NULL,
  datum DATE NOT NULL,
  vreme_od TIME NOT NULL,
  vreme_do TIME NOT NULL,
  lokacija NVARCHAR(200) NOT NULL,
  lat DECIMAL(9,6) NOT NULL,
  lng DECIMAL(9,6) NOT NULL,
  CONSTRAINT fk_dogadjaji_vrsta
    FOREIGN KEY (vrsta_id) REFERENCES vrste_dogadjaja(id)
);
GO

CREATE TABLE prijave_na_dogadjaje (
  volonter_id INT NOT NULL,
  dogadjaj_id INT NOT NULL,
  prijavljen DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
  CONSTRAINT pk_prijave PRIMARY KEY (volonter_id, dogadjaj_id),
  CONSTRAINT fk_prijave_volonter
    FOREIGN KEY (volonter_id) REFERENCES volonteri(id) ON DELETE CASCADE,
  CONSTRAINT fk_prijave_dogadjaj
    FOREIGN KEY (dogadjaj_id) REFERENCES dogadjaji(id) ON DELETE CASCADE
);
GO

CREATE TABLE zahtevi_za_lozinku (
  id INT IDENTITY(1,1) PRIMARY KEY,
  email NVARCHAR(150) NOT NULL,
  token NVARCHAR(100) NOT NULL UNIQUE,
  kreiran DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
  istice DATETIME2 NOT NULL,
  iskoriscen BIT NOT NULL DEFAULT 0
);
GO

INSERT INTO vrste_dogadjaja (sifra, naziv) VALUES
  (N'okrepa', N'Okrepna stanica'),
  (N'garderoba', N'Garderoba'),
  (N'cilj', N'Cilj'),
  (N'expo', N'Expo'),
  (N'start', N'Start');
GO

INSERT INTO dogadjaji (vrsta_id, naziv, datum, vreme_od, vreme_do, lokacija, lat, lng) VALUES
  ((SELECT id FROM vrste_dogadjaja WHERE sifra = N'expo'),
   N'Maraton Expo – Podela startnih paketa', '2027-04-17', '10:00', '18:00',
   N'Beogradski sajam, Hala 1', 44.796300, 20.435700),
  ((SELECT id FROM vrste_dogadjaja WHERE sifra = N'start'),
   N'Start maratona i polumaratona', '2027-04-18', '06:00', '10:30',
   N'Raskrsnica Bulevara kralja Aleksandra i Resavske', 44.809800, 20.466400),
  ((SELECT id FROM vrste_dogadjaja WHERE sifra = N'okrepa'),
   N'Okrepna stanica – 10. kilometar', '2027-04-18', '06:30', '12:30',
   N'Bulevar Mihajla Pupina (Novi Beograd)', 44.819500, 20.421800),
  ((SELECT id FROM vrste_dogadjaja WHERE sifra = N'cilj'),
   N'Ciljna zona i dodela medalja', '2027-04-18', '08:00', '15:00',
   N'Terazije (kod hotela Moskva)', 44.813500, 20.460600);
GO
