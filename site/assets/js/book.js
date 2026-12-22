/*! © 2026 Ahmed Elsabbagh. All rights reserved. */
// Date check: season, rooms that fit, total per room. The chosen room and dates go to the hotel's external booking service:
// set data-booking-url on the form to connect it.
(() => {
  const ROOMS = [
    { id: 'courtyard', name: 'Courtyard room', price: 140, sleeps: 2, img: 'courtyard' },
    { id: 'roof', name: 'Roof room', price: 170, sleeps: 2, img: 'roof' },
    { id: 'sea', name: 'Sea room', price: 195, sleeps: 3, img: 'bed' },
  ];
  // f = the form, a = the box that shows the answer
  const f = document.querySelector('.book form'),
    a = f.querySelector('.answer');
  // Date helpers: iso = YYYY-MM-DD, day = a date plus n days, nice = date for reading
  const iso = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const day = (s, n) => {
    const d = new Date(s + 'T12:00');
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const nice = (d) =>
    new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  // i = arrival field, o = departure field, wish = the room the visitor picked on the page
  const i = f.elements.in,
    o = f.elements.out;
  let wish = '';
  i.min = iso(new Date());
  o.min = day(i.min, 1);
  i.addEventListener('change', () => {
    if (!i.value) return;
    o.min = day(i.value, 1);
    if (!o.value || o.value < o.min) o.value = day(i.value, 3);
  });
  // The hotel is open from April to October, inside one year
  const open = (from, to) =>
    from.slice(0, 4) === to.slice(0, 4) && from.slice(5) >= '04-01' && to.slice(5) <= '11-01'; // first night 1 April, last night 31 October
  const show = () =>
    a.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  const tag = f.querySelector('.for'),
    fold = f.querySelector('.fold'),
    clear = () => {
      a.innerHTML = '';
      f.classList.remove('folded');
      fold.hidden = true;
    };
  // Remember the chosen room and show its name above the form
  const want = (id) => {
    wish = id;
    const r = ROOMS.find((x) => x.id === id);
    tag.hidden = !r;
    tag.innerHTML = '';
    if (r) {
      tag.append(`For the ${r.name}. `);
      const b = Object.assign(document.createElement('button'), {
        type: 'button',
        className: 'back',
        textContent: 'Show all rooms',
      });
      b.onclick = () => {
        want('');
        if (a.innerHTML) f.requestSubmit();
      };
      tag.append(b);
    }
  };
  document.querySelectorAll('a[href="#book"]').forEach((l) =>
    l.addEventListener('click', () => {
      clear();
      want(l.dataset.room || '');
    }),
  );
  f.addEventListener('input', clear);
  fold.querySelector('button').addEventListener('click', () => {
    clear();
    i.focus();
  });

  // Check the dates, list the rooms that fit, then build the booking link for the chosen one
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Math.round((new Date(o.value) - new Date(i.value)) / 864e5),
      g = +f.elements.guests.value,
      stay = `${nice(i.value)} to ${nice(o.value)}`;
    clear();
    if (n > 21) {
      a.innerHTML =
        '<p class="lead">That is a long and lovely stay. Online we take up to 21 nights, so please choose shorter dates.</p>';
      return show();
    }
    if (!open(i.value, o.value)) {
      a.innerHTML =
        '<p class="lead">We are closed from November to March. The first night is 1 April, the last is 31 October.</p>';
      return show();
    }
    const fit = ROOMS.filter((r) => r.sleeps >= g).sort(
      (x, y) => (y.id === wish) - (x.id === wish),
    );
    a.innerHTML =
      `<p class="lead">${stay}, ${n} night${n > 1 ? 's' : ''}, breakfast included</p><ul>` +
      fit
        .map(
          (r) =>
            `<li class="${r.id}"><img src="assets/img/${r.img}.jpg" alt="" width="160" height="120"><div><strong>${r.name}${r.id === wish ? '<em>Your choice</em>' : ''}</strong><span>${n} × €${r.price}</span></div><b>€${(n * r.price).toLocaleString('en-GB')}</b><button type="button" class="cta" data-pick="${r.id}">Choose<span class="far"> this room</span></button></li>`,
        )
        .join('') +
      '</ul>';
    a.querySelectorAll('[data-pick]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = ROOMS.find((x) => x.id === b.dataset.pick),
          url = f.dataset.bookingUrl;
        const go =
          url +
          (url.includes('?') ? '&' : '?') +
          new URLSearchParams({ room: r.id, checkin: i.value, checkout: o.value, guests: g });
        fold.querySelector('span').textContent = `${stay}, ${g} guest${g > 1 ? 's' : ''}.`;
        fold.hidden = false;
        f.classList.add('folded');
        a.innerHTML = `<div class="done ${r.id}"><img src="assets/img/${r.img}.jpg" alt="" width="320" height="240"><div><h3 tabindex="-1">${r.name}, €${(n * r.price).toLocaleString('en-GB')}</h3><p>${n} night${n > 1 ? 's' : ''}, breakfast included. Free to cancel until seven days before.</p><div class="acts"><a class="cta" href="${go}">Continue to booking</a><button type="button" class="back other">Choose another room</button></div></div></div>`;
        a.querySelector('h3').focus({ preventScroll: true });
        a.querySelector('.other').addEventListener('click', () => f.requestSubmit());
        const top =
          f.getBoundingClientRect().top - document.querySelector('.bar').offsetHeight - 14;
        if (top < 0 || innerWidth < 820) scrollBy({ top });
      }),
    );
    show();
  });

  // Back from the booking page: the dates, guests and room are still there.
  const q = new URLSearchParams(location.search),
    ok = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '');
  if (
    ok(q.get('checkin')) &&
    ok(q.get('checkout')) &&
    q.get('checkin') >= i.min &&
    q.get('checkout') > q.get('checkin')
  ) {
    i.value = q.get('checkin');
    o.min = day(i.value, 1);
    o.value = q.get('checkout');
    if (['1', '2', '3'].includes(q.get('guests'))) f.elements.guests.value = q.get('guests');
    want(q.get('room') || '');
    history.replaceState(null, '', location.pathname + location.hash);
    addEventListener('load', () => f.requestSubmit());
  }
})();
