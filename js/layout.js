/* layout.js - zajednicko zaglavlje, podnožje i pomoćne funkcije za forme */
(function () {
  const { auth, LOCATIONS, SLOTS, EXPERIENCE, util } = BM;
  const { esc } = util;

  function renderChrome() {
    const page = document.body.dataset.page;
    const user = auth.current();
    const link = (href, text, id, cls) =>
      `<a href="${href}"${cls ? ` class="${cls}"` : ''}${page === id ? ' aria-current="page"' : ''}>${text}</a>`;

    let items = link('index.html', 'Početna', 'home');
    if (!user) {
      items += link('login.html', 'Prijava naloga', 'login');
      items += link('prijava.html', 'Postani volonter', 'prijava', 'nav-cta');
    } else if (user.role === 'organizer') {
      items += link('organizatori.html', 'Organizatori', 'org');
      items += '<a href="#" id="logout">Odjava</a>';
    } else {
      items += link('profil.html', 'Moj profil', 'profil');
      items += '<a href="#" id="logout">Odjava</a>';
    }

    const header = document.getElementById('site-header');
    if (header) {
      header.className = 'site-header';
      header.innerHTML = `<div class="container">
        <a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true">42</span>Volonteri Beogradskog maratona</a>
        <nav class="nav" aria-label="Glavna navigacija">${items}</nav></div>`;
    }
    const footer = document.getElementById('site-footer');
    if (footer) {
      footer.className = 'site-footer';
      footer.innerHTML = `<div class="container"><p>Volonteri Beogradskog maratona – projekat za Hakaton za srednjoškolce (HZS 9.0).</p>
        <p>Podaci se trenutno čuvaju u pregledaču (demo režim).</p></div>`;
    }
    const out = document.getElementById('logout');
    if (out) out.addEventListener('click', (e) => { e.preventDefault(); auth.logout(); location.href = 'index.html'; });
  }

  /* HTML za polja volonterske forme (koristi se na prijavi i u profilu) */
  function volunteerFieldsHTML(v = {}) {
    const slots = v.slots || [];
    return `
      <div class="field" data-name="phone">
        <label for="phone">Broj telefona</label>
        <input type="tel" id="phone" name="phone" autocomplete="tel" placeholder="npr. 064 123 4567" value="${esc(v.phone)}">
        <p class="error" role="alert"></p>
      </div>
      <div class="field" data-name="location">
        <label for="location">Gde želite da volontirate?</label>
        <select id="location" name="location">
          <option value="">Izaberite mesto</option>
          ${LOCATIONS.map((l) => `<option value="${l.id}"${v.location === l.id ? ' selected' : ''}>${esc(l.name)}</option>`).join('')}
        </select>
        <p class="error" role="alert"></p>
      </div>
      <div class="field full" data-name="slots">
        <span class="legend" id="slots-legend">Kada ste slobodni?</span>
        <div class="choices" role="group" aria-labelledby="slots-legend">
          ${SLOTS.map((s) => `<label class="choice"><input type="checkbox" name="slots" value="${s.id}"${slots.includes(s.id) ? ' checked' : ''}>${esc(s.label)}</label>`).join('')}
        </div>
        <p class="error" role="alert"></p>
      </div>
      <div class="field full" data-name="experience">
        <span class="legend" id="exp-legend">Prethodno iskustvo u volontiranju</span>
        <div class="choices" role="radiogroup" aria-labelledby="exp-legend">
          ${EXPERIENCE.map((x) => `<label class="choice"><input type="radio" name="experience" value="${x.id}"${v.experience === x.id ? ' checked' : ''}>${esc(x.label)}</label>`).join('')}
        </div>
        <p class="error" role="alert"></p>
      </div>
      <div class="field full" data-name="notes">
        <label for="notes">Želite da dodate nešto o iskustvu? <span class="muted">(nije obavezno)</span></label>
        <textarea id="notes" name="notes" maxlength="400">${esc(v.notes)}</textarea>
        <p class="hint">Najviše 400 karaktera.</p>
        <p class="error" role="alert"></p>
      </div>`;
  }

  /* validacija - sve proverava JavaScript, forme imaju novalidate */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function readForm(form) {
    const fd = new FormData(form);
    return {
      name: (fd.get('name') || '').toString().trim(),
      email: (fd.get('email') || '').toString().trim(),
      password: (fd.get('password') || '').toString(),
      phone: (fd.get('phone') || '').toString().trim(),
      location: (fd.get('location') || '').toString(),
      slots: fd.getAll('slots').map(String),
      experience: (fd.get('experience') || '').toString(),
      notes: (fd.get('notes') || '').toString().trim(),
      consent: fd.get('consent') === 'on'
    };
  }

  function volunteerErrors(d, opts = {}) {
    const e = {};
    if (opts.account) {
      if (d.name.length < 2) e.name = 'Unesite ime i prezime (bar 2 karaktera).';
      else if (!/^[A-Za-zÀ-žА-Яа-яЂђЉљЊњЋћЏџČčĆćŽžŠšĐđ' .-]+$/.test(d.name)) e.name = 'Ime sme da sadrži samo slova.';
      if (!d.email.includes('@')) e.email = 'E-adresa mora da sadrži znak @.';
      else if (!EMAIL_RE.test(d.email)) e.email = 'Unesite ispravnu e-adresu, na primer ime@domen.rs.';
      if (d.password.length < 8) e.password = 'Lozinka mora imati bar 8 karaktera.';
      else if (!/\d/.test(d.password) || !/[A-Za-z]/.test(d.password)) e.password = 'Lozinka mora sadržati i slovo i cifru.';
    }
    if (opts.profileName && d.name.length < 2) e.name = 'Unesite ime i prezime (bar 2 karaktera).';
    const digits = d.phone.replace(/[\s\-/()]/g, '');
    if (!/^(\+381|0)\d{8,10}$/.test(digits)) e.phone = 'Unesite broj u obliku 064 123 4567 ili +381 64 123 4567.';
    if (!d.location) e.location = 'Izaberite mesto na kom želite da volontirate.';
    if (!d.slots.length) e.slots = 'Izaberite bar jedan termin kada ste slobodni.';
    if (!d.experience) e.experience = 'Izaberite jednu opciju.';
    if (d.notes.length > 400) e.notes = 'Opis može imati najviše 400 karaktera.';
    if (opts.consent && !d.consent) e.consent = 'Potrebna je saglasnost za obradu podataka.';
    return e;
  }

  function showErrors(form, errors) {
    form.querySelectorAll('.field').forEach((f) => {
      const msg = errors[f.dataset.name] || '';
      const p = f.querySelector('.error');
      if (p) p.textContent = msg;
      f.classList.toggle('invalid', !!msg);
      f.querySelectorAll('input,select,textarea').forEach((i) => i.setAttribute('aria-invalid', msg ? 'true' : 'false'));
    });
    const first = Object.keys(errors)[0];
    if (first) {
      const target = form.querySelector(`[data-name="${first}"] input, [data-name="${first}"] select, [data-name="${first}"] textarea`);
      if (target) target.focus();
    }
    return !first;
  }

  function flash(el, type, text) {
    el.className = 'alert alert-' + type;
    el.textContent = text;
    el.hidden = false;
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* potvrda u stranici (umesto confirm()) - vraca Promise<boolean> */
  function confirmDialog(text, okLabel) {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'modal-backdrop';
      wrap.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="modal-text">
        <p id="modal-text">${esc(text)}</p>
        <div class="btn-row"><button class="btn btn-danger" data-ok>${esc(okLabel || 'Potvrdi')}</button><button class="btn btn-ghost" data-cancel>Odustani</button></div></div>`;
      const done = (v) => { document.removeEventListener('keydown', onKey); wrap.remove(); resolve(v); };
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      wrap.addEventListener('click', (e) => {
        if (e.target.matches('[data-ok]')) done(true);
        else if (e.target.matches('[data-cancel]') || e.target === wrap) done(false);
      });
      document.addEventListener('keydown', onKey);
      document.body.appendChild(wrap);
      wrap.querySelector('[data-cancel]').focus();
    });
  }

  window.BM.ui = { volunteerFieldsHTML, readForm, volunteerErrors, showErrors, flash, confirm: confirmDialog, EMAIL_RE };
  window.BM.renderChrome = renderChrome;
  document.addEventListener('DOMContentLoaded', () => { if (!window.BM_SPA) renderChrome(); });
})();
