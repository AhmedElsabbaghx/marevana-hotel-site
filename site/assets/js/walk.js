/*! © 2026 Ahmed Elsabbagh. All rights reserved. */
// Scroll-driven walk. Frames download as files, coarse to fine; only the ones near the visitor are kept decoded,
// and decoding happens off the main thread, so scrolling never waits for an image.
(() => {
  const sec = document.querySelector('.walk'),
    cv = sec.querySelector('canvas'),
    cx = cv.getContext('2d', { alpha: false });
  const says = [...sec.querySelectorAll('.say')],
    bar = sec.querySelector('.rail b');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tall = innerWidth / innerHeight < 0.8,
    set = tall ? sec.dataset.tall : sec.dataset.wide; // "path|count|ext"
  const [path, count, ext] = set.split('|'),
    n = +count,
    AHEAD = tall ? 11 : 16,
    BACK = tall ? 4 : 6;
  // cur = position shown now, want = position the scroll asks for (both 0..1), dir = scroll direction
  let cur = 0,
    want = 0,
    drawn = null,
    last = 0,
    dir = 1;

  // blob = downloaded files, small = low-size previews, full = decoded frames, busy = frames being decoded
  const blob = new Array(n),
    small = new Array(n),
    full = new Map(),
    busy = new Set();
  // Download order: every 16th frame first, then the gaps, so the whole walk is usable early
  const order = [],
    tries = {},
    seen = new Set();
  for (const step of [16, 8, 4, 2, 1])
    for (let i = 0; i < n; i += step)
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
  let at = 0;
  // One download worker. Several run at the same time, see the end of this block.
  const next = async () => {
    while (at < order.length) {
      const i = order[at++];
      try {
        const r = await fetch(path + String(i).padStart(4, '0') + ext);
        if (!r.ok) throw r.status;
        blob[i] = await r.blob();
        if (i % 8 === 0)
          small[i] = await createImageBitmap(blob[i], {
            resizeWidth: tall ? 360 : 960,
            resizeQuality: 'medium',
          });
        fill();
        kick();
      } catch {
        if ((tries[i] = (tries[i] || 0) + 1) < 4) {
          order.push(i);
          await new Promise((r) => setTimeout(r, 250 * tries[i]));
        }
      } // retry, meanwhile its neighbour is shown
    }
  };

  // Decode the frames around the visitor and free the ones that are far away
  function fill() {
    const f = Math.round(cur * (n - 1)),
      lo = f - (dir > 0 ? BACK : AHEAD),
      hi = f + (dir > 0 ? AHEAD : BACK);
    for (const [i, bm] of full)
      if (i < lo - 4 || i > hi + 4) {
        if (bm !== drawn) {
          bm.close();
          full.delete(i);
        }
      }
    for (let d = 0; d <= AHEAD && busy.size < 6; d++)
      for (const i of [f + d * dir, f - d * dir]) {
        if (
          i < Math.max(0, lo) ||
          i > Math.min(n - 1, hi) ||
          !blob[i] ||
          full.has(i) ||
          busy.has(i) ||
          busy.size >= 6
        )
          continue;
        busy.add(i);
        createImageBitmap(blob[i])
          .then(
            (bm) => {
              full.set(i, bm);
            },
            () => {
              blob[i] = undefined;
            },
          )
          .finally(() => {
            busy.delete(i);
            fill();
            kick();
          });
      }
  }
  // Best image available for frame f: the exact one, a close neighbour, or a preview
  function pick(f) {
    if (full.has(f)) return full.get(f);
    for (let d = 1; d < 4; d++) {
      if (full.has(f - d * dir)) return full.get(f - d * dir);
      if (full.has(f + d * dir)) return full.get(f + d * dir);
    }
    for (let d = 0; d < n; d++) {
      if (small[f - d]) return small[f - d];
      if (small[f + d]) return small[f + d];
    }
    return null;
  }
  // Draw the frame for position p so that it covers the canvas
  function draw(p) {
    const im = pick(Math.round(p * (n - 1)));
    if (!im || im === drawn) return;
    drawn = im;
    const W = cv.width,
      H = cv.height,
      s = Math.max(W / im.width, H / im.height),
      w = im.width * s,
      h = im.height * s;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }
  // Fade each caption in and out between its data-from and data-to positions
  function captions(p) {
    for (const el of says) {
      const a = +el.dataset.from,
        b = +el.dataset.to,
        e = 0.022;
      const o = Math.max(0, Math.min(1, (p - a) / e, (b - p) / e));
      el.style.opacity = o;
      el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      el.style.transform = calm ? '' : `translateY(${(p < (a + b) / 2 ? 1 : -1) * (1 - o) * 26}px)`;
    }
    bar.style.transform = `scaleY(${p})`;
  }
  let raf = 0;
  // Start the animation loop only when there is something to move
  const kick = () => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  // One animation step: ease towards the wanted position, then stop when it is reached
  function tick(t) {
    const dt = Math.min(0.12, (t - last) / 1000);
    last = t;
    cur = calm ? want : cur + (want - cur) * (1 - Math.exp(-dt * 8));
    if (Math.abs(want - cur) < 0.00005) cur = want;
    draw(cur);
    captions(cur);
    fill();
    raf = cur === want ? 0 : requestAnimationFrame(tick);
  }
  // Turn the page scroll into a position between 0 and 1
  const read = () => {
    const w = Math.max(
      0,
      Math.min(1, (scrollY - sec.offsetTop) / (sec.offsetHeight - innerHeight)),
    );
    if (w !== want) dir = w > want ? 1 : -1;
    want = w;
    kick();
  };
  // Match the canvas to its size on screen, never above the size of the source frames
  const size = () => {
    const cw = cv.clientWidth,
      ch = cv.clientHeight,
      src = tall ? [1080, 1920] : [1920, 1080],
      d = Math.min(devicePixelRatio || 1, 1 / Math.max(cw / src[0], ch / src[1]));
    cv.width = Math.round(cw * d);
    cv.height = Math.round(ch * d);
    drawn = null;
    read();
  };
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', size);
  size();
  cur = want;
  captions(cur);
  for (let k = 0; k < 6; k++) next();
})();
// The bar gets a solid background once the walk is over.
(() => {
  const b = document.querySelector('.bar'),
    w = document.querySelector('.walk');
  const f = () => b.classList.toggle('solid', scrollY > w.offsetTop + w.offsetHeight - 80);
  addEventListener('scroll', f, { passive: true });
  f();
})();

// The photo beside the rooms follows the room being read.
(() => {
  const im = [...document.querySelectorAll('.shot img')],
    ar = [...document.querySelectorAll('.list article')];
  let was = -1,
    wait = 0;
  const near = () => {
    wait = 0;
    const m = innerHeight * 0.5,
      d = ar.map((a) => {
        const b = a.getBoundingClientRect();
        return Math.abs((b.top + b.bottom) / 2 - m);
      }),
      k = d.indexOf(Math.min(...d));
    if (k !== was) {
      was = k;
      im.forEach((x, j) => x.classList.toggle('on', j === k));
    }
  };
  const ask = () => {
    wait ||= requestAnimationFrame(near);
  };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  near();
})();

// Pointing at a kind of room lights up its rooms on the plan.
(() => {
  const plan = document.querySelector('.plan');
  document.querySelectorAll('.words [data-kind]').forEach((l) => {
    for (const [e, on] of [
      ['mouseenter', 1],
      ['focus', 1],
      ['mouseleave', 0],
      ['blur', 0],
    ])
      l.addEventListener(e, () => plan.classList.toggle(l.dataset.kind, !!on));
  });
})();
