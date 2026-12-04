(function () {
  const { auth, db, ui, LOCATIONS, util } = BM;
  const { esc, locName, slotLabel } = util;
  const root = document.getElementById('profile-root');
  const msg = document.getElementById('msg');

  const user = auth.current();
  if (!user) { location.href = 'login.html'; return; }
  if (user.role === 'organizer') { location.href = 'organizatori.html'; return; }

  const NOTICES = [
    'Dođite na mesto smene 30 minuta ranije i javite se koordinatoru.',
    'Ponesite ličnu kartu, vodu i udobnu obuću.',
    'Ako ne možete da dođete, javite organizatorima što pre.'
  ];

  const fmtDate = (iso) => {
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}.`;
  };

  function render() {
    const v = auth.currentVolunteer();
    if (!v) {
      root.innerHTML = '<div class="alert alert-info">Za ovaj nalog nema volonterske prijave.</div><a class="btn" href="prijava.html">Pošalji prijavu</a>';
      return;
    }
    document.getElementById('profile-sub').textContent = v.name;

    const asg = db.assignmentOf(v.id);
    const shift = asg ? db.find('shifts', asg.shiftId) : null;
    const loc = shift ? LOCATIONS.find((l) => l.id === shift.location) : LOCATIONS.find((l) => l.id === v.location);

    const status = shift
      ? '<span class="status status-ok">Raspoređen/a</span>'
      : '<span class="status status-wait">Prijava je primljena, čeka se raspored</span>';

    const attendance = asg && asg.attendance === 'present' ? '<p class="alert alert-ok">Organizatori su vas označili kao prisutnog/u.</p>'
      : asg && asg.attendance === 'absent' ? '<p class="alert alert-bad">Organizatori su vas označili kao odsutnog/u.</p>' : '';

    root.innerHTML = `
      <div class="profile-grid">
        <section aria-labelledby="h-status">
          <h2 id="h-status">Moja prijava</h2>
          <p>${status}</p>
          <div class="bib flat">
            <div class="bib-role">Volonter</div>
            <div class="bib-number">${v.number}</div>
            <dl>
              <dt>Mesto</dt><dd>${shift ? esc(locName(shift.location)) : esc(locName(v.location)) + ' (željeno)'}</dd>
              <dt>Smena</dt><dd>${shift ? esc(slotLabel(shift.slot)) + ', ' + esc(shift.start) + '–' + esc(shift.end) : 'Još nije određena'}</dd>
              ${shift ? `<dt>Datum</dt><dd>${esc(fmtDate(shift.date))}</dd>` : ''}
            </dl>
          </div>
          ${attendance}
          <h3 style="margin-top:1.5rem">Moji zadaci</h3>
          <ul class="list-clean">${(loc ? loc.tasks : []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          ${shift && shift.note ? `<p class="muted" style="margin-top:.6rem">Napomena za smenu: ${esc(shift.note)}</p>` : ''}
          <h3 style="margin-top:1.5rem">Obaveštenja i uputstva</h3>
          <ul class="list-clean">${NOTICES.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
        </section>

        <section aria-labelledby="h-edit">
          <h2 id="h-edit">Moji podaci</h2>
          <form id="edit-form" class="form-card" novalidate>
            <div class="form-grid">
              <div class="field full" data-name="name">
                <label for="name">Ime i prezime</label>
                <input type="text" id="name" name="name" value="${esc(v.name)}">
                <p class="error" role="alert"></p>
              </div>
              ${ui.volunteerFieldsHTML(v)}
            </div>
            <p></p>
            <div class="btn-row">
              <button class="btn" type="submit">Sačuvaj izmene</button>
              <button class="btn btn-danger" type="button" id="delete-btn">Obriši prijavu</button>
            </div>
          </form>
        </section>
      </div>`;

    const form = document.getElementById('edit-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = ui.readForm(form);
      const errors = ui.volunteerErrors(d, { profileName: true });
      if (!ui.showErrors(form, errors)) return;
      db.update('volunteers', v.id, { name: d.name, phone: d.phone, location: d.location, slots: d.slots, experience: d.experience, notes: d.notes });
      render();
      ui.flash(msg, 'ok', 'Izmene su sačuvane.');
    });

    document.getElementById('delete-btn').addEventListener('click', async () => {
      if (!(await ui.confirm('Da li sigurno želite da obrišete prijavu? Biće uklonjeni i vaš nalog i raspored.', 'Obriši prijavu'))) return;
      db.remove('volunteers', v.id);
      db.remove('users', user.id);
      auth.logout();
      location.href = 'index.html';
    });
  }

  render();
  if (new URLSearchParams(location.search).get('novo')) {
    ui.flash(msg, 'ok', 'Prijava je poslata. Organizatori će vas rasporediti na smenu.');
  }
})();
