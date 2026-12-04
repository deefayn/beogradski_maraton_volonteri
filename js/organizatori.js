(function () {
  const { auth, db, ui, LOCATIONS, SLOTS, util } = BM;
  const { esc, locName, slotLabel } = util;
  const root = document.getElementById('org-root');
  const msg = document.getElementById('msg');

  const user = auth.current();
  if (!user) { location.href = 'login.html'; return; }
  if (user.role !== 'organizer') { location.href = 'profil.html'; return; }

  let editingShift = null;   // id smene koja se menja (ili 'new')
  let suggestions = null;    // [{volunteerId, shiftId}]

  const fmtDate = (iso) => { const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}.`; };
  const shiftTitle = (s) => `${locName(s.location)} – ${slotLabel(s.slot)}, ${s.start}–${s.end}`;
  const countFor = (shiftId, asg) => asg.filter((a) => a.shiftId === shiftId).length;

  function render() {
    const volunteers = db.all('volunteers');
    const shifts = db.all('shifts').sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const asg = db.all('assignments');

    const assignedCount = asg.length;
    const present = asg.filter((a) => a.attendance === 'present').length;
    const absent = asg.filter((a) => a.attendance === 'absent').length;

    root.innerHTML = `
      <div class="stats">
        <div class="stat"><b>${volunteers.length}</b>prijavljenih volontera</div>
        <div class="stat"><b>${assignedCount}</b>raspoređenih</div>
        <div class="stat"><b>${volunteers.length - assignedCount}</b>čeka raspored</div>
        <div class="stat"><b>${present}</b>došlo na smenu</div>
        <div class="stat"><b>${absent}</b>nije došlo</div>
      </div>

      <section class="panel" aria-labelledby="h-shifts">
        <div class="toolbar">
          <h2 id="h-shifts">Smene</h2>
          <button class="btn" data-action="new-shift">Dodaj smenu</button>
        </div>
        ${editingShift ? shiftFormHTML() : ''}
        <div class="grid grid-auto">${shifts.map((s) => shiftCardHTML(s, volunteers, asg)).join('') || '<p>Još nema smena. Dodajte prvu.</p>'}</div>
      </section>

      <section class="panel" aria-labelledby="h-vol">
        <div class="toolbar">
          <h2 id="h-vol">Prijavljeni volonteri</h2>
          <button class="btn btn-ghost" data-action="suggest">Predloži raspored</button>
        </div>
        ${suggestionsHTML(volunteers, shifts)}
        <div class="table-wrap">
          <table>
            <thead><tr><th>Broj</th><th>Volonter</th><th>Željeno mesto</th><th>Termini</th><th>Iskustvo</th><th>Smena</th><th></th></tr></thead>
            <tbody>${volunteers.map((v) => volunteerRowHTML(v, shifts, asg)).join('') || '<tr><td colspan="7">Nema prijavljenih volontera.</td></tr>'}</tbody>
          </table>
        </div>
      </section>`;
  }

  function shiftCardHTML(s, volunteers, asg) {
    const list = asg.filter((a) => a.shiftId === s.id);
    const n = list.length;
    const full = n >= s.capacity;
    return `<article class="card shift-card">
      <div class="shift-top">
        <div><h3>${esc(locName(s.location))}</h3><div class="muted">${esc(slotLabel(s.slot))}, ${esc(fmtDate(s.date))}<br>${esc(s.start)}–${esc(s.end)}</div></div>
        <strong>${n}/${s.capacity}</strong>
      </div>
      <div class="meter${full ? ' full' : ''}" aria-hidden="true"><span style="width:${Math.min(100, Math.round((n / s.capacity) * 100))}%"></span></div>
      ${s.note ? `<p class="hint">${esc(s.note)}</p>` : ''}
      <ul class="assigned">${list.map((a) => {
        const v = volunteers.find((x) => x.id === a.volunteerId);
        if (!v) return '';
        return `<li><span>${esc(v.name)}</span>
          <span class="att" role="group" aria-label="Prisustvo: ${esc(v.name)}">
            <button class="yes" data-action="att" data-id="${a.id}" data-val="present" aria-pressed="${a.attendance === 'present'}">Došao/la</button>
            <button class="no" data-action="att" data-id="${a.id}" data-val="absent" aria-pressed="${a.attendance === 'absent'}">Nije došao/la</button>
          </span></li>`;
      }).join('') || '<li class="muted">Niko nije raspoređen.</li>'}</ul>
      <div class="btn-row">
        <button class="btn btn-ghost btn-sm" data-action="edit-shift" data-id="${s.id}">Izmeni</button>
        <button class="btn btn-danger btn-sm" data-action="delete-shift" data-id="${s.id}">Obriši</button>
      </div>
    </article>`;
  }

  function shiftFormHTML() {
    const s = editingShift === 'new' ? { location: '', slot: '', date: '', start: '', end: '', capacity: 5, note: '' } : db.find('shifts', editingShift);
    return `<form id="shift-form" class="form-card" style="margin-bottom:1.5rem" novalidate>
      <h3>${editingShift === 'new' ? 'Nova smena' : 'Izmena smene'}</h3>
      <div class="form-grid">
        <div class="field" data-name="location"><label for="s-location">Mesto</label>
          <select id="s-location" name="location"><option value="">Izaberite mesto</option>${LOCATIONS.map((l) => `<option value="${l.id}"${s.location === l.id ? ' selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
          <p class="error" role="alert"></p></div>
        <div class="field" data-name="slot"><label for="s-slot">Termin</label>
          <select id="s-slot" name="slot"><option value="">Izaberite termin</option>${SLOTS.map((x) => `<option value="${x.id}"${s.slot === x.id ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select>
          <p class="error" role="alert"></p></div>
        <div class="field" data-name="date"><label for="s-date">Datum</label>
          <input type="date" id="s-date" name="date" value="${esc(s.date)}"><p class="error" role="alert"></p></div>
        <div class="field" data-name="capacity"><label for="s-capacity">Broj mesta</label>
          <input type="number" id="s-capacity" name="capacity" min="1" max="200" value="${esc(s.capacity)}"><p class="error" role="alert"></p></div>
        <div class="field" data-name="start"><label for="s-start">Početak</label>
          <input type="time" id="s-start" name="start" value="${esc(s.start)}"><p class="error" role="alert"></p></div>
        <div class="field" data-name="end"><label for="s-end">Kraj</label>
          <input type="time" id="s-end" name="end" value="${esc(s.end)}"><p class="error" role="alert"></p></div>
        <div class="field full" data-name="note"><label for="s-note">Napomena <span class="muted">(nije obavezno)</span></label>
          <input type="text" id="s-note" name="note" maxlength="120" value="${esc(s.note)}"><p class="error" role="alert"></p></div>
      </div>
      <p></p>
      <div class="btn-row"><button class="btn" type="submit">Sačuvaj smenu</button><button class="btn btn-ghost" type="button" data-action="cancel-shift">Odustani</button></div>
    </form>`;
  }

  function volunteerRowHTML(v, shifts, asg) {
    const a = asg.find((x) => x.volunteerId === v.id);
    const expLabel = (BM.EXPERIENCE.find((x) => x.id === v.experience) || {}).label || '';
    return `<tr>
      <td>${v.number}</td>
      <td><strong>${esc(v.name)}</strong><br><span class="muted">${esc(v.email)}<br>${esc(v.phone)}</span></td>
      <td>${esc(locName(v.location))}</td>
      <td>${(v.slots || []).map((s) => esc(slotLabel(s))).join('<br>')}</td>
      <td>${esc(expLabel)}${v.notes ? `<br><span class="muted">${esc(v.notes)}</span>` : ''}</td>
      <td><div class="inline-assign">
        <select aria-label="Smena za ${esc(v.name)}" data-assign-for="${v.id}">
          <option value="">Nije raspoređen</option>
          ${shifts.map((s) => `<option value="${s.id}"${a && a.shiftId === s.id ? ' selected' : ''}>${esc(shiftTitle(s))}</option>`).join('')}
        </select></div></td>
      <td><button class="btn btn-danger btn-sm" data-action="delete-vol" data-id="${v.id}">Obriši</button></td>
    </tr>`;
  }

  /* predlog rasporeda: željeno mesto + slobodan termin + ima mesta u smeni */
  function computeSuggestions() {
    const volunteers = db.all('volunteers');
    const shifts = db.all('shifts');
    const asg = db.all('assignments');
    const free = {};
    shifts.forEach((s) => { free[s.id] = s.capacity - countFor(s.id, asg); });
    const out = [];
    volunteers.filter((v) => !asg.some((a) => a.volunteerId === v.id)).forEach((v) => {
      const match = shifts.find((s) => s.location === v.location && (v.slots || []).includes(s.slot) && free[s.id] > 0);
      if (match) { free[match.id]--; out.push({ volunteerId: v.id, shiftId: match.id }); }
    });
    return out;
  }

  function suggestionsHTML(volunteers, shifts) {
    if (!suggestions) return '';
    if (!suggestions.length) return '<div class="alert alert-info">Nema novih predloga. Svi volonteri su raspoređeni ili nema odgovarajuće smene sa slobodnim mestom.</div>';
    return `<div class="card" style="margin-bottom:1rem"><h3>Predlog rasporeda</h3>
      <ul class="suggest-list">${suggestions.map((s) => {
        const v = volunteers.find((x) => x.id === s.volunteerId);
        const sh = shifts.find((x) => x.id === s.shiftId);
        return `<li>${esc(v.name)} → ${esc(shiftTitle(sh))}</li>`;
      }).join('')}</ul>
      <div class="btn-row"><button class="btn" data-action="apply-suggestions">Primeni predlog</button><button class="btn btn-ghost" data-action="dismiss-suggestions">Odbaci</button></div></div>`;
  }

  /* događaji */
  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    switch (btn.dataset.action) {
      case 'new-shift': editingShift = 'new'; render(); document.getElementById('shift-form').scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
      case 'edit-shift': editingShift = id; render(); document.getElementById('shift-form').scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
      case 'cancel-shift': editingShift = null; render(); break;
      case 'delete-shift':
        if (await ui.confirm('Obrisati ovu smenu? Raspoređeni volonteri će ostati bez smene.', 'Obriši smenu')) { db.remove('shifts', id); render(); ui.flash(msg, 'ok', 'Smena je obrisana.'); }
        break;
      case 'delete-vol': {
        const v = db.find('volunteers', id);
        if (v && (await ui.confirm(`Obrisati prijavu volontera ${v.name}?`, 'Obriši prijavu'))) {
          if (v.userId) db.remove('users', v.userId);
          db.remove('volunteers', id); render(); ui.flash(msg, 'ok', 'Prijava je obrisana.');
        }
        break;
      }
      case 'att': {
        const a = db.find('assignments', id);
        db.setAttendance(id, a.attendance === btn.dataset.val ? null : btn.dataset.val);
        render();
        break;
      }
      case 'suggest': suggestions = computeSuggestions(); render(); break;
      case 'dismiss-suggestions': suggestions = null; render(); break;
      case 'apply-suggestions':
        suggestions.forEach((s) => db.assign(s.volunteerId, s.shiftId));
        suggestions = null; render(); ui.flash(msg, 'ok', 'Predlog je primenjen.');
        break;
    }
  });

  root.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-assign-for]');
    if (!sel) return;
    const shiftId = sel.value;
    if (shiftId) {
      const s = db.find('shifts', shiftId);
      const current = db.assignmentOf(sel.dataset.assignFor);
      const used = countFor(shiftId, db.all('assignments'));
      if (used >= s.capacity && !(current && current.shiftId === shiftId)) {
        render();
        ui.flash(msg, 'bad', 'Ta smena je popunjena. Povećajte broj mesta ili izaberite drugu smenu.');
        return;
      }
    }
    db.assign(sel.dataset.assignFor, shiftId);
    suggestions = null;
    render();
  });

  root.addEventListener('submit', (e) => {
    if (e.target.id !== 'shift-form') return;
    e.preventDefault();
    const fd = new FormData(e.target);
    const d = {
      location: fd.get('location') || '', slot: fd.get('slot') || '', date: fd.get('date') || '',
      start: fd.get('start') || '', end: fd.get('end') || '',
      capacity: parseInt(fd.get('capacity'), 10), note: (fd.get('note') || '').toString().trim()
    };
    const err = {};
    if (!d.location) err.location = 'Izaberite mesto.';
    if (!d.slot) err.slot = 'Izaberite termin.';
    if (!d.date) err.date = 'Izaberite datum.';
    if (!d.start) err.start = 'Unesite vreme početka.';
    if (!d.end) err.end = 'Unesite vreme kraja.';
    else if (d.start && d.end <= d.start) err.end = 'Kraj mora biti posle početka.';
    if (!Number.isInteger(d.capacity) || d.capacity < 1 || d.capacity > 200) err.capacity = 'Unesite broj od 1 do 200.';
    else if (editingShift !== 'new' && d.capacity < countFor(editingShift, db.all('assignments'))) err.capacity = 'Na smeni je već raspoređeno više volontera.';
    if (!ui.showErrors(e.target, err)) return;

    if (editingShift === 'new') db.insert('shifts', d); else db.update('shifts', editingShift, d);
    const wasNew = editingShift === 'new';
    editingShift = null;
    render();
    ui.flash(msg, 'ok', wasNew ? 'Smena je dodata.' : 'Smena je izmenjena.');
  });

  render();
})();
