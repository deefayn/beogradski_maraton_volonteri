var API = "/api";
var GOOGLE_KLJUC = "AIzaSyC_UnpwgLhO_3I9M34wQh6ZioruHFMXRoA";
var googleSpreman = false;
var dogadjaji = [];
var izabraniDogadjaj = null;

function uzmiKorisnika() {
  var tekst = localStorage.getItem("korisnik") || sessionStorage.getItem("korisnik");
  return tekst ? JSON.parse(tekst) : null;
}

function sacuvajKorisnika(korisnik, zapamti) {
  if (zapamti) {
    localStorage.setItem("korisnik", JSON.stringify(korisnik));
  } else {
    sessionStorage.setItem("korisnik", JSON.stringify(korisnik));
  }
}

function obrisiKorisnika() {
  localStorage.removeItem("korisnik");
  sessionStorage.removeItem("korisnik");
}

async function zahtev(putanja, metoda, telo) {
  var opcije = {
    method: metoda || "GET",
    headers: { "Content-Type": "application/json" }
  };
  if (telo) {
    opcije.body = JSON.stringify(telo);
  }
  var odgovor = await fetch(API + putanja, opcije);
  var podaci = await odgovor.json().catch(function () { return {}; });
  if (!odgovor.ok) {
    throw new Error(podaci.poruka || "Došlo je do greške.");
  }
  return podaci;
}

function postaviCookie(ime, vrednost, dani) {
  var istice = new Date();
  istice.setTime(istice.getTime() + dani * 24 * 60 * 60 * 1000);
  document.cookie = ime + "=" + encodeURIComponent(vrednost) +
    "; expires=" + istice.toUTCString() + "; path=/; SameSite=Lax";
}

function uzmiCookie(ime) {
  var delovi = document.cookie.split("; ");
  for (var i = 0; i < delovi.length; i++) {
    var par = delovi[i].split("=");
    if (par[0] === ime) return decodeURIComponent(par[1]);
  }
  return null;
}

function obrisiCookie(ime) {
  document.cookie = ime + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
}

function prikaziBanerKolacica() {
  if (uzmiCookie("saglasnost") !== null) return;

  var baner = document.createElement("div");
  baner.id = "baner-kolacica";
  baner.innerHTML =
    "<p>Ovaj sajt koristi kolačiće da zapamti vaš e-mail pri prijavi.</p>" +
    "<div><button type='button' id='prihvati-kolacice'>Prihvatam</button> " +
    "<button type='button' id='odbij-kolacice'>Odbijam</button></div>";
  document.body.appendChild(baner);

  document.getElementById("prihvati-kolacice").addEventListener("click", function () {
    postaviCookie("saglasnost", "da", 365);
    baner.remove();
  });
  document.getElementById("odbij-kolacice").addEventListener("click", function () {
    postaviCookie("saglasnost", "ne", 365);
    obrisiCookie("zapamceni_email");
    baner.remove();
  });
}

function popuniZapamcenEmail() {
  var forma = document.getElementById("login-form");
  if (!forma) return;
  var email = uzmiCookie("zapamceni_email");
  if (email) {
    document.getElementById("email").value = email;
    document.querySelector("input[name='zapamti']").checked = true;
  }
}

function bezbedno(tekst) {
  var div = document.createElement("div");
  div.textContent = tekst;
  return div.innerHTML;
}

function prikaziGreske(lista) {
  var kutija = document.getElementById("greske");
  if (!kutija) {
    alert(lista.join("\n"));
    return;
  }
  kutija.innerHTML = "";
  lista.forEach(function (g) {
    var p = document.createElement("p");
    p.textContent = g;
    kutija.appendChild(p);
  });
}

function emailJeIspravan(email) {
  var at = email.indexOf("@");
  var tacka = email.lastIndexOf(".");
  return at > 0 && tacka > at + 1 && tacka < email.length - 1 && email.indexOf(" ") === -1;
}

function proveriEmail(email) {
  if (email === "") return "Unesite e-mail adresu.";
  if (email.indexOf("@") === -1) return "E-mail mora sadržati znak @.";
  if (!emailJeIspravan(email)) return "E-mail adresa nije ispravna (npr. ime@domen.com).";
  return "";
}

function proveriLozinku(lozinka) {
  if (lozinka === "") return "Unesite lozinku.";
  if (lozinka.length < 6) return "Lozinka mora imati najmanje 6 karaktera.";
  if (!/[0-9]/.test(lozinka)) return "Lozinka mora sadržati bar jednu cifru.";
  if (!/[a-zA-Z]/.test(lozinka)) return "Lozinka mora sadržati bar jedno slovo.";
  return "";
}

function telefonJeIspravan(telefon) {
  var cifre = telefon.replace(/[\s+\-\/]/g, "");
  return cifre.length >= 8 && cifre.length <= 14 && !isNaN(cifre);
}

function proveriProtekciju() {
  var zasticene = ["profil.html"];
  var stranica = window.location.pathname.split("/").pop();
  if (zasticene.indexOf(stranica) !== -1 && !uzmiKorisnika()) {
    window.location.href = "prijava.html";
  }
}

function podesiOdjavu() {
  var dugme = document.getElementById("odjava");
  if (!dugme) return;
  if (!uzmiKorisnika()) {
    dugme.style.display = "none";
    return;
  }
  dugme.addEventListener("click", function () {
    obrisiKorisnika();
    window.location.href = "pocetna.html";
  });
}

function podesiRegistraciju() {
  var forma = document.getElementById("prijava-form");
  if (!forma) return;

  forma.addEventListener("submit", async function (e) {
    e.preventDefault();
    var greske = [];

    var ime = document.getElementById("ime").value.trim();
    var email = document.getElementById("email").value.trim();
    var telefon = document.getElementById("telefon").value.trim();
    var lozinka = document.getElementById("lozinka").value;
    var lozinka2 = document.getElementById("lozinka2").value;
    var iskustvoDugme = document.querySelector("input[name='iskustvo']:checked");
    var napomena = document.getElementById("napomena").value.trim();
    var saglasnost = document.querySelector("input[name='saglasnost']").checked;

    if (ime.length < 3 || ime.indexOf(" ") === -1) {
      greske.push("Unesite ime i prezime.");
    }

    var greskaEmail = proveriEmail(email);
    if (greskaEmail !== "") greske.push(greskaEmail);

    if (!telefonJeIspravan(telefon)) {
      greske.push("Broj telefona nije ispravan (8 do 14 cifara).");
    }

    var greskaLozinka = proveriLozinku(lozinka);
    if (greskaLozinka !== "") {
      greske.push(greskaLozinka);
    } else if (lozinka !== lozinka2) {
      greske.push("Lozinke se ne poklapaju.");
    }

    if (!iskustvoDugme) {
      greske.push("Izaberite prethodno iskustvo.");
    }
    if (napomena.length > 300) {
      greske.push("Napomena može imati najviše 300 karaktera.");
    }
    if (!saglasnost) {
      greske.push("Morate dati saglasnost.");
    }

    if (greske.length > 0) {
      prikaziGreske(greske);
      return;
    }

    try {
      await zahtev("/registracija", "POST", {
        ime: ime,
        email: email,
        telefon: telefon,
        lozinka: lozinka,
        iskustvo: iskustvoDugme.value,
        napomena: napomena
      });
      alert("Uspešno ste se registrovali.");
      window.location.href = "prijava.html";
    } catch (greska) {
      prikaziGreske([greska.message]);
    }
  });
}

function podesiPrijavu() {
  var forma = document.getElementById("login-form");
  if (!forma) return;

  forma.addEventListener("submit", async function (e) {
    e.preventDefault();
    var greske = [];

    var email = document.getElementById("email").value.trim();
    var lozinka = document.getElementById("lozinka").value;
    var zapamti = document.querySelector("input[name='zapamti']").checked;

    var greskaEmail = proveriEmail(email);
    if (greskaEmail !== "") greske.push(greskaEmail);
    if (lozinka === "") greske.push("Unesite lozinku.");

    if (greske.length > 0) {
      prikaziGreske(greske);
      return;
    }

    try {
      var korisnik = await zahtev("/prijava", "POST", { email: email, lozinka: lozinka });
      sacuvajKorisnika({ id: korisnik.id, ime: korisnik.ime }, zapamti);
      if (zapamti && uzmiCookie("saglasnost") === "da") {
        postaviCookie("zapamceni_email", email, 30);
      } else {
        obrisiCookie("zapamceni_email");
      }
      window.location.href = "profil.html";
    } catch (greska) {
      prikaziGreske([greska.message]);
    }
  });
}

function podesiZaboravljenuLozinku() {
  var forma = document.getElementById("zaboravljena-form");
  if (!forma) return;

  forma.addEventListener("submit", async function (e) {
    e.preventDefault();
    var email = document.getElementById("email").value.trim();

    var greskaEmail = proveriEmail(email);
    if (greskaEmail !== "") {
      prikaziGreske([greskaEmail]);
      return;
    }

    try {
      var odgovor = await zahtev("/zaboravljena-lozinka", "POST", { email: email });
      prikaziGreske([odgovor.poruka]);
      forma.reset();
    } catch (greska) {
      prikaziGreske([greska.message]);
    }
  });
}

async function ucitajMojeDogadjaje() {
  var ul = document.getElementById("moji-dogadjaji-lista");
  if (!ul) return;

  var korisnik = uzmiKorisnika();
  var lista = [];
  try {
    lista = await zahtev("/volonteri/" + korisnik.id + "/dogadjaji");
  } catch (greska) {
    prikaziGreske([greska.message]);
  }

  ul.innerHTML = "";

  var spanLokacija = document.getElementById("raspored-lokacija");
  var spanVreme = document.getElementById("raspored-vreme");

  if (lista.length === 0) {
    var prazno = document.createElement("li");
    prazno.textContent = "Još niste izabrali nijedan događaj.";
    ul.appendChild(prazno);
    if (spanLokacija) spanLokacija.textContent = "Još nema izabranog događaja";
    if (spanVreme) spanVreme.textContent = "-";
    return;
  }

  if (spanLokacija) spanLokacija.textContent = lista[0].vrsta + " (" + lista[0].lokacija + ")";
  if (spanVreme) spanVreme.textContent = lista[0].datum + ", " + lista[0].vreme;

  lista.forEach(function (d) {
    var li = document.createElement("li");
    li.textContent = d.datum + " (" + d.vreme + ") — " + d.naziv + " [" + d.vrsta + ", " + d.lokacija + "] ";

    var dugme = document.createElement("button");
    dugme.type = "button";
    dugme.textContent = "Otkaži";
    dugme.addEventListener("click", async function () {
      if (!confirm("Otkazati prijavu na ovaj događaj?")) return;
      try {
        await zahtev("/prijave/" + korisnik.id + "/" + d.id, "DELETE");
        await ucitajMojeDogadjaje();
      } catch (greska) {
        prikaziGreske([greska.message]);
      }
    });

    li.appendChild(dugme);
    ul.appendChild(li);
  });
}

async function podesiProfil() {
  var dugmeSacuvaj = document.getElementById("sacuvaj-profil");
  if (!dugmeSacuvaj) return;

  var korisnik = uzmiKorisnika();
  if (!korisnik) return;

  try {
    var podaci = await zahtev("/volonteri/" + korisnik.id);
    document.getElementById("profil-ime").value = podaci.ime;
    document.getElementById("profil-email").value = podaci.email;
    document.getElementById("profil-telefon").value = podaci.telefon;
    document.getElementById("profil-lokacija").value = podaci.lokacija;
  } catch (greska) {
    prikaziGreske([greska.message]);
  }

  await ucitajMojeDogadjaje();

  dugmeSacuvaj.addEventListener("click", async function () {
    var ime = document.getElementById("profil-ime").value.trim();
    var email = document.getElementById("profil-email").value.trim();
    var telefon = document.getElementById("profil-telefon").value.trim();
    var lokacija = document.getElementById("profil-lokacija").value;
    var greske = [];

    if (ime.length < 3) greske.push("Ime je prekratko.");
    var greskaEmail = proveriEmail(email);
    if (greskaEmail !== "") greske.push(greskaEmail);
    if (!telefonJeIspravan(telefon)) greske.push("Broj telefona nije ispravan.");
    if (lokacija === "") greske.push("Izaberite lokaciju.");

    if (greske.length > 0) {
      prikaziGreske(greske);
      return;
    }

    try {
      await zahtev("/volonteri/" + korisnik.id, "PUT", {
        ime: ime,
        email: email,
        telefon: telefon,
        lokacija: lokacija
      });
      korisnik.ime = ime;
      sacuvajKorisnika(korisnik, !!localStorage.getItem("korisnik"));
      prikaziGreske(["Podaci su sačuvani."]);
    } catch (greska) {
      prikaziGreske([greska.message]);
    }
  });

  var dugmeObrisi = document.getElementById("obrisi-profil");
  if (dugmeObrisi) {
    dugmeObrisi.addEventListener("click", async function () {
      if (!confirm("Da li ste sigurni da želite da obrišete nalog?")) return;
      try {
        await zahtev("/volonteri/" + korisnik.id, "DELETE");
        obrisiKorisnika();
        window.location.href = "pocetna.html";
      } catch (greska) {
        prikaziGreske([greska.message]);
      }
    });
  }
}

function ucitajGoogleMape() {
  if (GOOGLE_KLJUC === "OVDE_UBACI_SVOJ_KLJUC") return;

  window.googleMapaSpremna = function () {
    googleSpreman = true;
  };
  window.gm_authFailure = function () {
    googleSpreman = false;
  };

  var skripta = document.createElement("script");
  skripta.src =
    "https://maps.googleapis.com/maps/api/js?key=" + GOOGLE_KLJUC +
    "&callback=googleMapaSpremna&libraries=marker";
  skripta.async = true;
  document.head.appendChild(skripta);
}

function prikaziMapuUPopupu(d) {
  var kutija = document.getElementById("popup-mapa");
  var lat = parseFloat(d.lat) || 44.8176;
  var lng = parseFloat(d.lng) || 20.4569;
  kutija.innerHTML = "";

  if (googleSpreman && window.google && google.maps) {
    var pozicija = { lat: lat, lng: lng };
    var mapa = new google.maps.Map(kutija, {
      center: pozicija,
      zoom: 16,
      mapId: "DEMO_MAP_ID"
    });
    if (google.maps.marker && google.maps.marker.AdvancedMarkerElement) {
      new google.maps.marker.AdvancedMarkerElement({
        map: mapa,
        position: pozicija,
        title: d.naziv
      });
    } else {
      new google.maps.Marker({ position: pozicija, map: mapa, title: d.naziv });
    }
    return;
  }

  var delta = 0.01;
  var bbox = (lng - delta) + "," + (lat - delta) + "," + (lng + delta) + "," + (lat + delta);
  kutija.innerHTML =
    "<iframe title='Mapa događaja' src='https://www.openstreetmap.org/export/embed.html?bbox=" +
    bbox + "&layer=mapnik&marker=" + lat + "," + lng + "'></iframe>";
}

function uzmiIkonicuVrste(vrsta) {
  var tekst = (vrsta || "").toLowerCase();
  if (tekst.indexOf("okrep") !== -1) return "💧";
  if (tekst.indexOf("garderob") !== -1) return "🎒";
  if (tekst.indexOf("cilj") !== -1) return "🏁";
  if (tekst.indexOf("expo") !== -1) return "🎟️";
  if (tekst.indexOf("start") !== -1) return "⚡";
  return "🏃";
}

function uzmiKlasuVrste(vrsta) {
  var tekst = (vrsta || "").toLowerCase();
  if (tekst.indexOf("okrep") !== -1) return "vrsta-okrepa";
  if (tekst.indexOf("garderob") !== -1) return "vrsta-garderoba";
  if (tekst.indexOf("cilj") !== -1) return "vrsta-cilj";
  if (tekst.indexOf("expo") !== -1) return "vrsta-expo";
  if (tekst.indexOf("start") !== -1) return "vrsta-start";
  return "";
}

async function prijaviNaDogadjaj(d) {
  var korisnik = uzmiKorisnika();
  if (!korisnik) return;
  try {
    var odgovor = await zahtev("/prijave", "POST", { volonter: korisnik.id, dogadjaj: d.id });
    prikaziGreske([odgovor.poruka + " (" + d.naziv + ")"]);
  } catch (greska) {
    prikaziGreske([greska.message]);
  }
}

function otvoriPopupDogadjaja(d) {
  izabraniDogadjaj = d;
  var popup = document.getElementById("dogadjaj-popup");
  if (!popup) return;

  document.getElementById("popup-naziv").textContent = d.naziv;
  document.getElementById("popup-datum").textContent = d.datum;
  document.getElementById("popup-vreme").textContent = d.vreme;
  document.getElementById("popup-vrsta").textContent = d.vrsta;
  document.getElementById("popup-lokacija").textContent = d.lokacija;

  var ulogovan = !!uzmiKorisnika();
  var dugmeIzaberi = document.getElementById("izaberi-dogadjaj");
  var napomenaGost = document.getElementById("popup-napomena-gost");

  if (dugmeIzaberi) {
    dugmeIzaberi.style.display = ulogovan ? "" : "none";
  }
  if (napomenaGost) {
    napomenaGost.style.display = ulogovan ? "none" : "";
  }

  if (typeof popup.showModal === "function") {
    popup.showModal();
  } else {
    popup.setAttribute("open", "");
  }

  prikaziMapuUPopupu(d);
}

function iscrtajKarticeDogadjaja() {
  var kontejner = document.getElementById("dogadjaji-kartice");
  if (!kontejner) return;
  kontejner.innerHTML = "";

  if (dogadjaji.length === 0) {
    kontejner.textContent = "Trenutno nema događaja.";
    return;
  }

  dogadjaji.forEach(function (d) {
    var kartica = document.createElement("article");
    var klasaVrste = uzmiKlasuVrste(d.vrsta);
    kartica.className = "dogadjaj-ikona" + (klasaVrste ? " " + klasaVrste : "");

    kartica.innerHTML =
      "<div>" +
        "<div class='dogadjaj-vrh'>" +
          "<span class='dogadjaj-bedz'>" + uzmiIkonicuVrste(d.vrsta) + " " + bezbedno(d.vrsta) + "</span>" +
          "<span class='dogadjaj-datum'>" + bezbedno(d.datum) + "</span>" +
        "</div>" +
        "<h3 class='dogadjaj-naziv'>" + bezbedno(d.naziv) + "</h3>" +
        "<p class='dogadjaj-meta'><strong>Vreme:</strong> " + bezbedno(d.vreme) + "</p>" +
        "<p class='dogadjaj-meta'><strong>Lokacija:</strong> " + bezbedno(d.lokacija) + "</p>" +
      "</div>";

    kartica.addEventListener("click", function () {
      otvoriPopupDogadjaja(d);
    });

    kontejner.appendChild(kartica);
  });
}

async function podesiDogadjaje() {
  var kontejner = document.getElementById("dogadjaji-kartice");
  if (!kontejner) return;

  ucitajGoogleMape();

  try {
    dogadjaji = await zahtev("/dogadjaji");
  } catch (greska) {
    dogadjaji = [];
    prikaziGreske([greska.message]);
  }

  iscrtajKarticeDogadjaja();

  var popup = document.getElementById("dogadjaj-popup");
  var dugmeZatvori = document.getElementById("zatvori-popup");
  var dugmeIzaberi = document.getElementById("izaberi-dogadjaj");

  if (dugmeIzaberi) {
    dugmeIzaberi.addEventListener("click", async function () {
      if (izabraniDogadjaj) {
        await prijaviNaDogadjaj(izabraniDogadjaj);
      }
      if (popup) popup.close();
    });
  }

  if (dugmeZatvori && popup) {
    dugmeZatvori.addEventListener("click", function () {
      popup.close();
    });
    popup.addEventListener("click", function (e) {
      if (e.target === popup) popup.close();
    });
  }
}

document.addEventListener("DOMContentLoaded", function () {
  proveriProtekciju();
  podesiOdjavu();
  podesiRegistraciju();
  podesiPrijavu();
  podesiZaboravljenuLozinku();
  podesiProfil();
  podesiDogadjaje();
  prikaziBanerKolacica();
  popuniZapamcenEmail();
});