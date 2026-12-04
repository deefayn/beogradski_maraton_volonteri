(function () {
  const { auth, ui } = BM;
  const form = document.getElementById('login-form');
  const msg = document.getElementById('msg');

  const user = auth.current();
  if (user) { location.href = user.role === 'organizer' ? 'organizatori.html' : 'profil.html'; return; }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = ui.readForm(form);
    const errors = {};
    if (!d.email.includes('@')) errors.email = 'E-adresa mora da sadrži znak @.';
    if (!d.password) errors.password = 'Unesite lozinku.';
    if (!ui.showErrors(form, errors)) return;

    const res = auth.login(d.email, d.password);
    if (!res.ok) { ui.flash(msg, 'bad', res.error); return; }
    location.href = res.user.role === 'organizer' ? 'organizatori.html' : 'profil.html';
  });
})();
