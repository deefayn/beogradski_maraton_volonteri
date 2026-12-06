const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const path = require("path");

// Nacin povezivanja sa bazom: "windows" (tvoj Windows nalog) ili "sql" (korisnik i lozinka)
const NACIN = "windows";
const SERVER = "localhost";
const INSTANCA = "SQLEXPRESS";
const BAZA = "beogradski_maraton";
const ODBC_DRIVER = "ODBC Driver 17 for SQL Server";
const SQL_KORISNIK = "sa";
const SQL_LOZINKA = "ovde_upisi_lozinku";

const sql = NACIN === "windows" ? require("mssql/msnodesqlv8") : require("mssql");

let config;
if (NACIN === "windows") {
  config = {
    connectionString:
      "Driver={" + ODBC_DRIVER + "};Server=" + SERVER + "\\" + INSTANCA +
      ";Database=" + BAZA + ";Trusted_Connection=yes;TrustServerCertificate=yes;"
  };
} else {
  config = {
    server: SERVER,
    database: BAZA,
    user: SQL_KORISNIK,
    password: SQL_LOZINKA,
    options: { instanceName: INSTANCA, trustServerCertificate: true }
  };
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "frontend")));

let pool = null;

async function baza() {
  if (!pool) {
    pool = await sql.connect(config);
  }
  return pool;
}

function greska(res, e) {
  console.error(e);
  if (e.number === 2627 || e.number === 2601) {
    return res.status(409).json({ poruka: "Ovaj e-mail je već u upotrebi." });
  }
  res.status(500).json({ poruka: "Greška na serveru. Proveri da li baza radi." });
}

function uzmiId(vrednost) {
  const broj = parseInt(vrednost, 10);
  return isNaN(broj) ? null : broj;
}

function emailJeIspravan(email) {
  const at = email.indexOf("@");
  const tacka = email.lastIndexOf(".");
  return at > 0 && tacka > at + 1 && tacka < email.length - 1 && email.indexOf(" ") === -1;
}

const SELECT_DOGADJAJI =
  "SELECT d.id, d.naziv, CONVERT(NVARCHAR(10), d.datum, 23) AS datum, " +
  "LEFT(CONVERT(NVARCHAR(8), d.vreme_od, 108), 5) + N' – ' + LEFT(CONVERT(NVARCHAR(8), d.vreme_do, 108), 5) AS vreme, " +
  "v.naziv AS vrsta, d.lokacija, d.lat, d.lng " +
  "FROM dogadjaji d JOIN vrste_dogadjaja v ON v.id = d.vrsta_id ";

app.get("/", function (req, res) {
  res.redirect("/pocetna.html");
});

// ---------- REGISTRACIJA I PRIJAVA ----------

app.post("/api/registracija", async function (req, res) {
  try {
    const { ime, email, telefon, lozinka, iskustvo, napomena } = req.body;

    if (!ime || !email || !telefon || !lozinka || !iskustvo) {
      return res.status(400).json({ poruka: "Popunite sva obavezna polja." });
    }
    if (!emailJeIspravan(email)) {
      return res.status(400).json({ poruka: "E-mail adresa nije ispravna." });
    }
    if (lozinka.length < 6) {
      return res.status(400).json({ poruka: "Lozinka mora imati najmanje 6 karaktera." });
    }
    if (["nema", "malo", "mnogo"].indexOf(iskustvo) === -1) {
      return res.status(400).json({ poruka: "Iskustvo nije ispravno." });
    }

    const db = await baza();
    const postoji = await db.request()
      .input("email", sql.NVarChar, email)
      .query("SELECT id FROM volonteri WHERE email = @email");
    if (postoji.recordset.length > 0) {
      return res.status(409).json({ poruka: "Nalog sa ovim e-mailom već postoji." });
    }

    const hash = await bcrypt.hash(lozinka, 10);
    await db.request()
      .input("ime", sql.NVarChar, ime)
      .input("email", sql.NVarChar, email)
      .input("telefon", sql.NVarChar, telefon)
      .input("hash", sql.NVarChar, hash)
      .input("iskustvo", sql.NVarChar, iskustvo)
      .input("napomena", sql.NVarChar, napomena || null)
      .query(
        "INSERT INTO volonteri (ime, email, telefon, lozinka_hash, iskustvo, napomena) " +
        "VALUES (@ime, @email, @telefon, @hash, @iskustvo, @napomena)"
      );
    res.json({ poruka: "Uspešna registracija." });
  } catch (e) {
    greska(res, e);
  }
});

app.post("/api/prijava", async function (req, res) {
  try {
    const { email, lozinka } = req.body;
    if (!email || !lozinka) {
      return res.status(400).json({ poruka: "Unesite e-mail i lozinku." });
    }
    const db = await baza();
    const rezultat = await db.request()
      .input("email", sql.NVarChar, email)
      .query("SELECT id, ime, lozinka_hash FROM volonteri WHERE email = @email");
    const korisnik = rezultat.recordset[0];
    if (!korisnik || !(await bcrypt.compare(lozinka, korisnik.lozinka_hash))) {
      return res.status(401).json({ poruka: "Pogrešan e-mail ili lozinka." });
    }
    res.json({ id: korisnik.id, ime: korisnik.ime });
  } catch (e) {
    greska(res, e);
  }
});

app.post("/api/zaboravljena-lozinka", async function (req, res) {
  try {
    const { email } = req.body;
    if (!email || !emailJeIspravan(email)) {
      return res.status(400).json({ poruka: "E-mail adresa nije ispravna." });
    }
    const db = await baza();
    const postoji = await db.request()
      .input("email", sql.NVarChar, email)
      .query("SELECT id FROM volonteri WHERE email = @email");
    if (postoji.recordset.length > 0) {
      const token = crypto.randomBytes(24).toString("hex");
      await db.request()
        .input("email", sql.NVarChar, email)
        .input("token", sql.NVarChar, token)
        .query(
          "INSERT INTO zahtevi_za_lozinku (email, token, istice) " +
          "VALUES (@email, @token, DATEADD(HOUR, 1, SYSDATETIME()))"
        );
    }
    res.json({ poruka: "Ako nalog postoji, uputstvo je poslato na e-mail." });
  } catch (e) {
    greska(res, e);
  }
});

// ---------- VOLONTERI (READ, UPDATE, DELETE) ----------

app.get("/api/volonteri/:id", async function (req, res) {
  try {
    const id = uzmiId(req.params.id);
    if (id === null) return res.status(400).json({ poruka: "Neispravan id." });

    const db = await baza();
    const rezultat = await db.request()
      .input("id", sql.Int, id)
      .query(
        "SELECT vo.ime, vo.email, vo.telefon, ISNULL(v.sifra, N'') AS lokacija " +
        "FROM volonteri vo LEFT JOIN vrste_dogadjaja v ON v.id = vo.vrsta_id " +
        "WHERE vo.id = @id"
      );
    if (rezultat.recordset.length === 0) {
      return res.status(404).json({ poruka: "Volonter nije pronađen." });
    }
    res.json(rezultat.recordset[0]);
  } catch (e) {
    greska(res, e);
  }
});

app.put("/api/volonteri/:id", async function (req, res) {
  try {
    const id = uzmiId(req.params.id);
    if (id === null) return res.status(400).json({ poruka: "Neispravan id." });

    const { ime, email, telefon, lokacija } = req.body;
    if (!ime || !email || !telefon) {
      return res.status(400).json({ poruka: "Popunite sva polja." });
    }
    if (!emailJeIspravan(email)) {
      return res.status(400).json({ poruka: "E-mail adresa nije ispravna." });
    }

    const db = await baza();
    await db.request()
      .input("id", sql.Int, id)
      .input("ime", sql.NVarChar, ime)
      .input("email", sql.NVarChar, email)
      .input("telefon", sql.NVarChar, telefon)
      .input("lokacija", sql.NVarChar, lokacija || "")
      .query(
        "UPDATE volonteri SET ime = @ime, email = @email, telefon = @telefon, " +
        "vrsta_id = (SELECT id FROM vrste_dogadjaja WHERE sifra = @lokacija) WHERE id = @id"
      );
    res.json({ poruka: "Podaci su sačuvani." });
  } catch (e) {
    greska(res, e);
  }
});

app.delete("/api/volonteri/:id", async function (req, res) {
  try {
    const id = uzmiId(req.params.id);
    if (id === null) return res.status(400).json({ poruka: "Neispravan id." });

    const db = await baza();
    await db.request()
      .input("id", sql.Int, id)
      .query("DELETE FROM volonteri WHERE id = @id");
    res.json({ poruka: "Nalog je obrisan." });
  } catch (e) {
    greska(res, e);
  }
});

// ---------- DOGADJAJI I PRIJAVE NA DOGADJAJE ----------

app.get("/api/dogadjaji", async function (req, res) {
  try {
    const db = await baza();
    const rezultat = await db.request()
      .query(SELECT_DOGADJAJI + "ORDER BY d.datum, d.vreme_od");
    res.json(rezultat.recordset);
  } catch (e) {
    greska(res, e);
  }
});

app.get("/api/volonteri/:id/dogadjaji", async function (req, res) {
  try {
    const id = uzmiId(req.params.id);
    if (id === null) return res.status(400).json({ poruka: "Neispravan id." });

    const db = await baza();
    const rezultat = await db.request()
      .input("id", sql.Int, id)
      .query(
        SELECT_DOGADJAJI +
        "JOIN prijave_na_dogadjaje p ON p.dogadjaj_id = d.id " +
        "WHERE p.volonter_id = @id ORDER BY d.datum, d.vreme_od"
      );
    res.json(rezultat.recordset);
  } catch (e) {
    greska(res, e);
  }
});

app.post("/api/prijave", async function (req, res) {
  try {
    const volonter = uzmiId(req.body.volonter);
    const dogadjaj = uzmiId(req.body.dogadjaj);
    if (volonter === null || dogadjaj === null) {
      return res.status(400).json({ poruka: "Neispravni podaci." });
    }

    const db = await baza();
    const postoji = await db.request()
      .input("v", sql.Int, volonter)
      .input("d", sql.Int, dogadjaj)
      .query("SELECT 1 AS ima FROM prijave_na_dogadjaje WHERE volonter_id = @v AND dogadjaj_id = @d");
    if (postoji.recordset.length > 0) {
      return res.json({ poruka: "Već ste prijavljeni na ovaj događaj." });
    }

    await db.request()
      .input("v", sql.Int, volonter)
      .input("d", sql.Int, dogadjaj)
      .query("INSERT INTO prijave_na_dogadjaje (volonter_id, dogadjaj_id) VALUES (@v, @d)");
    res.json({ poruka: "Uspešno ste se prijavili na događaj." });
  } catch (e) {
    greska(res, e);
  }
});

app.delete("/api/prijave/:volonter/:dogadjaj", async function (req, res) {
  try {
    const volonter = uzmiId(req.params.volonter);
    const dogadjaj = uzmiId(req.params.dogadjaj);
    if (volonter === null || dogadjaj === null) {
      return res.status(400).json({ poruka: "Neispravni podaci." });
    }

    const db = await baza();
    await db.request()
      .input("v", sql.Int, volonter)
      .input("d", sql.Int, dogadjaj)
      .query("DELETE FROM prijave_na_dogadjaje WHERE volonter_id = @v AND dogadjaj_id = @d");
    res.json({ poruka: "Prijava je otkazana." });
  } catch (e) {
    greska(res, e);
  }
});

app.listen(3000, function () {
  console.log("Server radi na http://localhost:3000");
});
