// Weather: now, the next hours and days. Reads it with js/weather.js.
import { fetchForecast, searchCities, currentPosition, iconColor, skyOf, describe } from '../../js/weather.js';
import { fmtTime as fmtClock } from '../../js/timefmt.js';

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const I = {
  wx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="8" cy="9" r="3"/><path d="M8 3.5v1.2M3.2 9H4.4M4.6 5.2l.8.8"/><path d="M7 18.5h10.2a3.6 3.6 0 0 0 .4-7.18 5.2 5.2 0 0 0-10 .9A3.1 3.1 0 0 0 7 18.5z"/></svg>',
};
const wxCache = new Map();

export default {
  name: 'Weather',
  description: 'Now, the hours and days ahead, and how it feels outside.',
  icon: I.wx,
  theme: {}, // its own look ("Default"): a sky that follows the weather
  hideName: true,
  size: '2x2', // new ones start small
  sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ mode: 'today' }),
  mount(body, w, api) {
    const d = w.data;
    const card = body.closest('.widget');
    body.innerHTML = `
        <div class="wx2">
          <div class="wx2-top">
            <div class="wx2-left">
              <div class="wx2-place"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.6 3.4 3.9 10.2c-.8.3-.7 1.4.1 1.6l6.6 1.6 1.6 6.6c.2.8 1.3.9 1.6.1l6.8-16.7a.3.3 0 0 0 0-.4z"/></svg><span class="wx2-name">Weather</span></div>
              <div class="wx2-temp">–°</div>
            </div>
            <div class="wx2-right">
              <span class="wx2-icon"></span>
              <div class="wx2-cond"></div>
              <div class="wx2-hl"></div>
            </div>
          </div>
          <div class="wx2-hours"></div>
          <div class="wx2-details"></div>
          <div class="wx2-days"></div>
        </div>
        <div class="wx2-empty" hidden><span class="wx2-icon"></span><p>Pick a city, or allow location.</p><button type="button">Choose a city</button></div>`;
    const box = body.querySelector('.wx2');
    const empty = body.querySelector('.wx2-empty');
    empty.querySelector('button').addEventListener('click', () => api.openSettings?.());
    const hours = body.querySelector('.wx2-hours'), details = body.querySelector('.wx2-details'), days = body.querySelector('.wx2-days');
    const unit = () => (api.settings?.().weatherUnit === 'fahrenheit' ? 'fahrenheit' : 'celsius');
    const deg = (n) => (n == null ? '–' : `${Math.round(n)}°`);
    const hourLabel = (iso) => fmtClock(new Date(iso), { minutes: false });
    async function place() {
      if (d.place) return d.place;
      const saved = api.settings?.().weatherLoc;
      if (saved && !saved.auto) return saved; // a city picked in Settings → Weather
      const pos = await currentPosition();
      return { ...pos, name: 'My location' };
    }
    const big = w.size === '4x4', tall = w.size === '2x4', wide = w.size === '4x2';

    function paint(fx, name) {
      box.hidden = false; empty.hidden = true;
      const sky = skyOf(fx.code, fx.isDay);
      card?.setAttribute('data-sky', sky);
      body.querySelector('.wx2-name').textContent = name || 'Weather';
      body.querySelector('.wx2-place svg').style.display = d.place || (api.settings?.().weatherLoc && !api.settings().weatherLoc.auto) ? 'none' : '';
      body.querySelector('.wx2-temp').textContent = deg(fx.temp);
      body.querySelector('.wx2-icon').innerHTML = iconColor(fx.code, fx.isDay);
      body.querySelector('.wx2-cond').textContent = describe(fx.code);
      const today = fx.daily[0];
      body.querySelector('.wx2-hl').textContent = today ? `H:${deg(today.high)}  L:${deg(today.low)}` : '';

      // hours ahead (wide and big), or the days strip when the wide size is set to Days
      hours.innerHTML = '';
      const daysStrip = wide && d.mode === 'days';
      if (wide || big) {
        if (daysStrip) {
          for (const day of fx.daily.slice(0, 6)) hours.append(col(dayName(day.date), iconColor(day.code, true), deg(day.high), day.rain));
        } else {
          const now = Date.now();
          const next = fx.hourly.filter((h) => new Date(h.time).getTime() >= now - 30 * 60 * 1000).slice(0, big ? 7 : 6);
          const sunset = today?.sunset && new Date(today.sunset), sunrise = fx.daily[1]?.sunrise && new Date(fx.daily[1].sunrise);
          next.forEach((h, i) => {
            const at = new Date(h.time);
            hours.append(col(i === 0 ? 'Now' : hourLabel(h.time), iconColor(h.code, h.isDay), deg(i === 0 ? fx.temp : h.temp), h.rain));
            const nx = next[i + 1] && new Date(next[i + 1].time);
            for (const [t, label] of [[sunset, 'Sunset'], [sunrise, 'Sunrise']]) {
              if (t && nx && t > at && t <= nx && hours.children.length < next.length) {
                hours.append(col(fmtClock(t), SUNMARK[label], label, null, 'mark'));
              }
            }
          });
          while (hours.children.length > next.length) hours.lastChild.remove();
        }
      }

      // how it feels (tall and big)
      details.innerHTML = '';
      if (tall || big) {
        const uv = today?.uv;
        const tiles = [
          ['Feels like', deg(fx.feels), fx.feels != null && Math.round(fx.feels) !== Math.round(fx.temp) ? (fx.feels < fx.temp ? 'Feels cooler' : 'Feels warmer') : 'Same as actual'],
          ['Humidity', fx.humidity == null ? '–' : `${Math.round(fx.humidity)}%`, fx.humidity >= 70 ? 'Muggy' : fx.humidity <= 30 ? 'Dry' : 'Comfortable'],
          ['Wind', fx.wind == null ? '–' : `${Math.round(fx.wind)}`, fx.windUnit],
          ['UV index', uv == null ? '–' : String(Math.round(uv)), uv == null ? '' : uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : 'Very high'],
        ];
        for (const [label, value, sub] of tiles) {
          const t = document.createElement('div');
          t.className = 'wx2-tile';
          t.innerHTML = '<span class="wx2-tl"></span><b></b><small></small>';
          t.querySelector('.wx2-tl').textContent = label;
          t.querySelector('b').textContent = value;
          t.querySelector('small').textContent = sub;
          details.append(t);
        }
      }

      // the days ahead, with a bar for each day's range (tall and big)
      days.innerHTML = '';
      if (tall || big) {
        const list = fx.daily.slice(0, 4);
        const lo = Math.min(...list.map((x) => x.low)), hi = Math.max(...list.map((x) => x.high));
        const span = Math.max(1, hi - lo);
        for (const day of list) {
          const r = document.createElement('div');
          r.className = 'wx2-day';
          r.innerHTML = `<span class="wx2-dn"></span><span class="wx2-di">${iconColor(day.code, true)}</span><span class="wx2-dr"></span><span class="wx2-lo"></span><span class="wx2-bar"><i></i></span><span class="wx2-hi"></span>`;
          r.querySelector('.wx2-dn').textContent = dayName(day.date);
          r.querySelector('.wx2-dr').textContent = day.rain >= 30 ? `${day.rain}%` : '';
          r.querySelector('.wx2-lo').textContent = deg(day.low);
          r.querySelector('.wx2-hi').textContent = deg(day.high);
          const bar = r.querySelector('.wx2-bar i');
          bar.style.left = `${((day.low - lo) / span) * 100}%`;
          bar.style.right = `${((hi - day.high) / span) * 100}%`;
          days.append(r);
        }
      }
    }
    const SUNMARK = {
      Sunset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17a6 6 0 0 1 12 0z" fill="#FFB627"/><path d="M3 17h18M12 3.5V8M10 6l2 2 2-2" stroke="#FFD27A" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
      Sunrise: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17a6 6 0 0 1 12 0z" fill="#FFC93C"/><path d="M3 17h18M12 3.5V8M10 5.5l2-2 2 2" stroke="#FFD27A" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    };
    function dayName(date) {
      const at = new Date(date + 'T12:00:00');
      return dayKey(at) === dayKey(new Date()) ? 'Today' : at.toLocaleDateString(undefined, { weekday: 'short' });
    }
    function col(top, icon, temp, rain, extra = '') {
      const c = document.createElement('div');
      c.className = 'wx2-hour' + (extra ? ' ' + extra : '');
      c.innerHTML = `<span class="wx2-hh"></span><span class="wx2-rain"></span><span class="wx2-ico">${icon}</span><span class="wx2-ht"></span>`;
      c.querySelector('.wx2-hh').textContent = top;
      c.querySelector('.wx2-rain').textContent = rain >= 30 ? `${rain}%` : '';
      c.querySelector('.wx2-ht').textContent = temp;
      return c;
    }
    async function load() {
      if (api.sample) { paint(api.sample, api.sample.name); return; }
      try {
        const p = await place();
        const key = `${p.lat.toFixed(2)},${p.lon.toFixed(2)},${unit()}`;
        let fx = wxCache.get(key);
        if (!fx || Date.now() - fx.at > 15 * 60 * 1000) {
          fx = { at: Date.now(), data: await fetchForecast(p.lat, p.lon, unit()) };
          wxCache.set(key, fx);
        }
        if (body.isConnected) paint(fx.data, p.name);
      } catch {
        if (!body.isConnected) return;
        box.hidden = true;
        empty.hidden = false;
        empty.querySelector('.wx2-icon').innerHTML = iconColor(2, true);
      }
    }
    load();
  },
  settings: (w) => [
    ...(w.size === '4x2' ? [{ label: 'Forecast', hint: 'What the row under the temperature shows', choice: [['today', 'Hours'], ['days', 'Days']], get: () => w.data.mode || 'today', set: (v) => { w.data.mode = v; } }] : []),
    {
      label: 'Location',
      hint: w.data.place ? w.data.place.name : 'Same as the weather next to the date',
      custom(box, changed, redrawMenu) {
        box.className = 'wxw-loc';
        const input = document.createElement('input');
        input.type = 'search';
        input.className = 'w-input';
        input.placeholder = 'Search a city';
        input.maxLength = 40;
        input.setAttribute('aria-label', 'Search a city');
        const list = document.createElement('div');
        list.className = 'wc-results';
        list.hidden = true;
        let timer;
        input.addEventListener('input', () => {
          clearTimeout(timer);
          const q = input.value.trim();
          list.innerHTML = '';
          list.hidden = q.length < 2;
          if (q.length < 2) return;
          timer = setTimeout(async () => {
            const found = await searchCities(q).catch(() => []);
            list.innerHTML = found.length ? '' : '<div class="wc-none">No city found.</div>';
            for (const c of found.slice(0, 5)) {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'wc-result';
              b.innerHTML = '<span class="wc-r-name"></span><span class="wc-r-sub"></span>';
              b.firstChild.textContent = c.name;
              b.lastChild.textContent = c.detail || '';
              b.addEventListener('click', () => { w.data.place = { name: c.name, lat: c.lat, lon: c.lon }; changed(); redrawMenu(); });
              list.append(b);
            }
          }, 280);
        });
        box.append(input, list);
        if (w.data.place) {
          const mine = document.createElement('button');
          mine.type = 'button';
          mine.className = 'w-chip';
          mine.textContent = 'Use the page’s location';
          mine.addEventListener('click', () => { delete w.data.place; changed(); redrawMenu(); });
          box.append(mine);
        }
      },
    },
  ],
};
