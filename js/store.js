/*
 * store.js - sloj za podatke.
 * Dok backend nije spreman, podaci se cuvaju u localStorage-u u obliku "tabela":
 *   users, volunteers, shifts, assignments
 * Sve stranice koriste samo funkcije iz BM.db i BM.auth, tako da se kasnije
 * telo ovih funkcija zameni fetch() pozivima ka pravom API-ju bez menjanja stranica.
 */
(function () {
  const KEY = 'bm-db-v1';
  const SESSION = 'bm-session';

  const LOCATIONS = [
    { id: 'okrepa', name: 'Okrepna stanica', tasks: ['Služenje vode i izotonika', 'Postavljanje i raspremanje stolova', 'Čišćenje trase posle prolaza trkača'] },
    { id: 'garderoba', name: 'Garderoba', tasks: ['Primanje i obeležavanje kesa', 'Izdavanje kesa trkačima', 'Vođenje evidencije predatih stvari'] },
    { id: 'cilj', name: 'Cilj', tasks: ['Deljenje medalja', 'Pomoć trkačima posle trke', 'Usmeravanje ka okrepi i garderobi'] },
    { id: 'expo', name: 'Expo', tasks: ['Izdavanje startnih brojeva', 'Informacije za učesnike', 'Održavanje reda na šalterima'] },
    { id: 'start', name: 'Start', tasks: ['Usmeravanje trkača u startne zone', 'Pomoć oko ograda', 'Informacije za posetioce'] }
  ];

  const SLOTS = [
    { id: 'sub-pre', label: 'Subota prepodne' },
    { id: 'sub-pos', label: 'Subota popodne' },
    { id: 'ned-pre', label: 'Nedelja prepodne' },
    { id: 'ned-pos', label: 'Nedelja popodne' }
  ];

  const EXPERIENCE = [
    { id: 'none', label: 'Nemam iskustva' },
    { id: 'some', label: 'Volontirao/la sam nekoliko puta' },
    { id: 'lots', label: 'Imam dosta iskustva' }
  ];

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  // Demo "heš" - samo da lozinka ne stoji čitljiva u localStorage-u. Pravi hešing radi backend.
  const hash = (s) => btoa(unescape(encodeURIComponent('bm::' + s)));
  const locName = (id) => (LOCATIONS.find((l) => l.id === id) || {}).name || id;
  const slotLabel = (id) => (SLOTS.find((s) => s.id === id) || {}).label || id;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function seed() {
    const shifts = [
      ['okrepa', 'sub-pre', '2027-04-17', '08:00', '12:00', 6, 'Km 5 i km 10'],
      ['okrepa', 'ned-pre', '2027-04-18', '07:30', '12:30', 8, 'Km 15 i km 30'],
      ['garderoba', 'ned-pre', '2027-04-18', '06:30', '11:30', 5, 'Kod starta'],
      ['cilj', 'ned-pre', '2027-04-18', '09:00', '14:00', 7, 'Cilj, deljenje medalja'],
      ['cilj', 'ned-pos', '2027-04-18', '13:00', '17:00', 4, 'Raspremanje cilja'],
      ['expo', 'sub-pre', '2027-04-17', '10:00', '14:00', 5, 'Izdavanje startnih brojeva'],
      ['expo', 'sub-pos', '2027-04-17', '14:00', '19:00', 5, 'Izdavanje startnih brojeva'],
      ['start', 'ned-pre', '2027-04-18', '07:00', '10:00', 6, 'Startne zone']
    ].map((s) => ({ id: uid(), location: s[0], slot: s[1], date: s[2], start: s[3], end: s[4], capacity: s[5], note: s[6] }));

    const vol = (i, name, email, phone, loc, slots, exp, notes) => ({
      id: uid(), userId: null, number: 100 + i, name, email, phone, location: loc, slots, experience: exp, notes, createdAt: new Date().toISOString()
    });
    const volunteers = [
      vol(1, 'Milica Jovanović', 'milica@example.com', '0641112233', 'cilj', ['ned-pre', 'ned-pos'], 'some', 'Volontirala na školskim takmičenjima.'),
      vol(2, 'Nikola Petrović', 'nikola@example.com', '0652223344', 'okrepa', ['sub-pre', 'ned-pre'], 'none', ''),
      vol(3, 'Ana Ilić', 'ana@example.com', '0663334455', 'expo', ['sub-pre', 'sub-pos'], 'lots', 'Radila na Expo sajmu prošle godine.'),
      vol(4, 'Stefan Marković', 'stefan@example.com', '0614445566', 'garderoba', ['ned-pre'], 'none', ''),
      vol(5, 'Jovana Nikolić', 'jovana@example.com', '0625556677', 'start', ['ned-pre'], 'some', '')
    ];
    return {
      users: [{ id: uid(), email: 'organizator@maraton.rs', pass: hash('organizator123'), role: 'organizer' }],
      volunteers,
      shifts,
      assignments: []
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* oštećen zapis - pravimo novi */ }
    const fresh = seed();
    save(fresh);
    return fresh;
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.error('localStorage nije dostupan', e); }
  }

  const db = {
    all(col) { return load()[col]; },
    find(col, id) { return load()[col].find((r) => r.id === id) || null; },
    insert(col, row) {
      const data = load();
      row.id = row.id || uid();
      data[col].push(row);
      save(data);
      return row;
    },
    update(col, id, patch) {
      const data = load();
      const row = data[col].find((r) => r.id === id);
      if (!row) return null;
      Object.assign(row, patch);
      save(data);
      return row;
    },
    remove(col, id) {
      const data = load();
      data[col] = data[col].filter((r) => r.id !== id);
      // povezani zapisi (strani ključevi)
      if (col === 'volunteers') data.assignments = data.assignments.filter((a) => a.volunteerId !== id);
      if (col === 'shifts') data.assignments = data.assignments.filter((a) => a.shiftId !== id);
      save(data);
    },
    reset() { localStorage.removeItem(KEY); },

    // raspoređivanje: jedan volonter ima najviše jednu smenu
    assign(volunteerId, shiftId) {
      const data = load();
      data.assignments = data.assignments.filter((a) => a.volunteerId !== volunteerId);
      if (shiftId) data.assignments.push({ id: uid(), volunteerId, shiftId, attendance: null });
      save(data);
    },
    assignmentOf(volunteerId) { return load().assignments.find((a) => a.volunteerId === volunteerId) || null; },
    setAttendance(assignmentId, value) { return db.update('assignments', assignmentId, { attendance: value }); },
    nextNumber() { return Math.max(100, ...load().volunteers.map((v) => v.number || 0)) + 1; }
  };

  const auth = {
    register(account, profile) {
      const data = load();
      const email = account.email.trim().toLowerCase();
      if (data.users.some((u) => u.email === email)) return { ok: false, error: 'Nalog sa ovom e-adresom već postoji.' };
      const user = { id: uid(), email, pass: hash(account.password), role: 'volunteer' };
      data.users.push(user);
      const volunteer = Object.assign({ id: uid(), userId: user.id, number: db.nextNumber(), email, createdAt: new Date().toISOString() }, profile);
      data.volunteers.push(volunteer);
      save(data);
      localStorage.setItem(SESSION, user.id);
      return { ok: true, user, volunteer };
    },
    login(email, password) {
      const user = load().users.find((u) => u.email === email.trim().toLowerCase());
      if (!user || user.pass !== hash(password)) return { ok: false, error: 'Pogrešna e-adresa ili lozinka.' };
      localStorage.setItem(SESSION, user.id);
      return { ok: true, user };
    },
    logout() { localStorage.removeItem(SESSION); },
    current() {
      const id = localStorage.getItem(SESSION);
      return id ? db.find('users', id) : null;
    },
    currentVolunteer() {
      const u = auth.current();
      return u ? load().volunteers.find((v) => v.userId === u.id) || null : null;
    }
  };

  window.BM = { LOCATIONS, SLOTS, EXPERIENCE, db, auth, util: { esc, locName, slotLabel } };
})();
