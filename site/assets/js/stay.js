/*! © 2026 Ahmed Elsabbagh. All rights reserved. */
// Shows what the date check handed over. A live hotel replaces this page with its booking service.
(() => {
  // Room id: name, price per night, photo
  const R = {
    courtyard: ['Courtyard room', 140, 'courtyard'],
    roof: ['Roof room', 170, 'roof'],
    sea: ['Sea room', 195, 'bed'],
  };
  // Read the room, dates and guests from the address, and ignore anything that is not valid
  const q = new URLSearchParams(location.search),
    ok = (s) => /^\d{4}-\d\d-\d\d$/.test(s || ''),
    r = R[q.get('room')],
    a = q.get('checkin'),
    b = q.get('checkout'),
    g = Math.min(3, Math.max(1, parseInt(q.get('guests')) || 2));
  const n = ok(a) && ok(b) ? Math.round((new Date(b) - new Date(a)) / 864e5) : 0;
  // Without a valid room and dates, go back to the form
  if (!r || !(n > 0)) {
    location.replace('./#book');
    return;
  }
  const d = (s) =>
    new Date(s + 'T12:00').toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  const im = document.querySelector('main img');
  im.src = `assets/img/${r[2]}.jpg`;
  im.className = r[2];
  im.alt = r[0];
  document.querySelectorAll('.again').forEach((x) => {
    x.href =
      './?' +
      new URLSearchParams({ room: q.get('room'), checkin: a, checkout: b, guests: g }) +
      '#book';
  });
  const dl = document.querySelector('dl');
  for (const [k, v] of [
    ['Room', r[0]],
    ['Arrive', d(a)],
    ['Leave', d(b)],
    ['Guests', g],
    [`${n} night${n > 1 ? 's' : ''}, breakfast included`, '€' + (n * r[1]).toLocaleString('en-GB')],
  ]) {
    const w = document.createElement('div'),
      t = document.createElement('dt'),
      e = document.createElement('dd');
    t.textContent = k;
    e.textContent = v;
    w.append(t, e);
    dl.append(w);
  }
})();
