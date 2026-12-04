(function () {
  const { auth, ui } = BM;
  const form = document.getElementById('apply-form');
  const msg = document.getElementById('msg');

  if (auth.current()) { location.href = 'profil.html'; return; }

  document.getElementById('volunteer-fields').innerHTML = ui.volunteerFieldsHTML();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = ui.readForm(form);
    const errors = ui.volunteerErrors(d, { account: true, consent: true });
    if (!ui.showErrors(form, errors)) return;

    const res = auth.register(
      { email: d.email, password: d.password },
      { name: d.name, phone: d.phone, location: d.location, slots: d.slots, experience: d.experience, notes: d.notes }
    );
    if (!res.ok) {
      ui.showErrors(form, { email: res.error });
      return;
    }
    location.href = 'profil.html?novo=1';
  });
})();
