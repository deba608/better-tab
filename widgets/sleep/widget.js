// Sleep: a moon that sleeps as well as you did. Drag the star around it to log your night.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { clamp, minsOf, hhmm, clock, dayOf, lastDays, ymd, addDays, dateOf, uid, live, dragOver, ico, gloss, big, cap, numberRow, timeRow } from '../../js/widget-kit.js';

const short = (n) => String(+n.toFixed(2)); // 7.50 → 7.5

// It sleeps as well as you did: wide awake after a rough night, nodding off after a short one, fast asleep after a good one.
const MOODS = {
  rough: ['Rough night', '<g stroke="none"><circle cx="48" cy="67" r="6.2" fill="#fff"/><circle cx="73" cy="67" r="6.2" fill="#fff"/><g class="sl-look" fill="#54406e"><circle cx="48" cy="67.5" r="2.5"/><circle cx="73" cy="67.5" r="2.5"/></g></g><path d="M43.5 77q4.5 2.2 9 0M68.5 77q4.5 2.2 9 0" stroke-width="1.6" opacity=".45"/><path d="M55.5 86.5q5-4 10 0"/>'],
  short: ['A bit short', '<path d="M42 66h11M67 66h11"/><path d="M44 66a3.6 3.6 0 0 0 7.2 0zM69 66a3.6 3.6 0 0 0 7.2 0z" fill="#54406e"/><ellipse cx="60.5" cy="80" rx="3.4" ry="4.4" fill="#54406e" class="sl-yawn"/>'],
  good: ['Slept well', '<path d="M42 66q5.5 5.5 11 0M67 66q5.5 5.5 11 0"/><path d="M54.5 76q6 5.5 12 0"/>'],
  long: ['Slept in', '<path d="M42 66q5.5 5.5 11 0M67 66q5.5 5.5 11 0"/><path d="M53.5 76q7 8.5 14 0z" fill="#54406e"/>'],
};
const moodOf = (h, goal) => (h < goal - 2 ? 'rough' : h < goal - 0.5 ? 'short' : h <= goal + 1.5 ? 'good' : 'long');
/** A small moon for one night: full when you reached your goal. */
const phase = (f) => { const x = (9 * Math.abs(1 - 2 * f)).toFixed(2); return `<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9"/>${f > 0.04 ? `<path d="M0-9A9 9 0 0 1 0 9A${x} 9 0 0 ${f > 0.5 ? 1 : 0} 0-9z"/>` : ''}</svg>`; };

export default {
  name: 'Sleep',
  description: 'A moon that sleeps as well as you did. Drag the star to log your night.',
  icon: ico('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ wake: '07:00', goal: 8, days: {} }),
  mount(body, w, api) {
    const d = w.data, S = w.size, LO = 3, HI = 11, R = 53, FROM = 225, SPAN = 270, id = 'm' + uid(); // the ring is open at the bottom
    const h = () => dayOf(d).h ?? d.goal; // not logged yet: the star waits at your goal
    const at = (f) => { const a = ((FROM - f * SPAN) * Math.PI) / 180; return `${(60 + Math.cos(a) * R).toFixed(1)} ${(60 - Math.sin(a) * R).toFixed(1)}`; };
    const arc = (f) => `M${at(0)}A${R} ${R} 0 ${f * SPAN > 180 ? 1 : 0} 1 ${at(f)}`;
    const v = live(body, w, api, () => {
      const x = h(), f = clamp((x - LO) / (HI - LO), 0, 1), mood = moodOf(x, d.goal), [say, face] = MOODS[mood], told = dayOf(d).h != null, [sx, sy] = at(f).split(' ');
      const times = `${clock(hhmm(minsOf(d.wake) - x * 60))} to ${clock(d.wake)}`, zz = mood === 'good' || mood === 'long';
      const dial = `<div class="sl-moon sl-${mood}${told ? '' : ' sl-ask'}" data-nodrag role="slider" tabindex="0" aria-label="Hours slept" aria-valuemin="${LO}" aria-valuemax="${HI}" aria-valuenow="${x}" aria-valuetext="${told ? `${short(x)} hours, ${say}` : 'Not logged yet'}" title="Drag the star to change"><svg viewBox="0 0 120 120" aria-hidden="true">
        <path class="sl-hit" d="${arc(1)}"/><path class="sl-trk" d="${arc(1)}"/><path class="sl-on" d="${told ? arc(Math.max(f, 0.004)) : ''}"/>
        <radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop stop-color="#fff4d2"/><stop offset=".5" stop-color="#fbe0a0"/><stop offset="1" stop-color="#e6b55e"/></radialGradient>
        ${S === '2x2' ? '<g transform="translate(60 60) scale(.74) translate(-61 -60)">' : '<g>'}<g class="sl-body"><circle cx="60" cy="63" r="35" fill="url(#${id})" class="sl-ball"/><g fill="#b98a3a" opacity=".2"><circle cx="82" cy="80" r="5"/><circle cx="38" cy="81" r="3.4"/><circle cx="73" cy="91" r="2.6"/></g>
          <g fill="#ff8d6b" opacity=".42" class="sl-chk"><ellipse cx="42" cy="74.5" rx="4.6" ry="2.8"/><ellipse cx="78" cy="74.5" rx="4.6" ry="2.8"/></g>
          <g class="sl-mf" data-k="${mood}" fill="none" stroke="#54406e" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${face}</g>
          <g class="sl-cap"><path d="M31 47C35 25 55 15 73 21C89 26 97 39 97 52C91 43 86 42 84 46C68 38 47 39 31 47z" fill="${gloss('#6d7ff0', 'body')}"/><path d="M31 49Q57 34 85 47" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="97" cy="54" r="5.6" fill="#fff"/></g></g></g>
        <g class="sl-zz ${zz ? 'sl-on' : ''}"><path d="M100 22h7l-7 8h7"/><path d="M110 6h9l-9 10h9"/></g>
        <g class="sl-star" style="transform:translate(${sx}px,${sy}px)"><circle r="8.5"/><path d="M0-5.4L1.6-1.9 5.3-1.6 2.5.9 3.3 4.5 0 2.6-3.3 4.5-2.5.9-5.3-1.6-1.6-1.9z"/></g></svg></div>`;
      const sky = `<svg class="sl-stars" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[[8, 44, 0.5], [30, 14, 0.7], [47, 34, 0.4], [55, 8, 0.5], [92, 22, 0.5], [95, 70, 0.7], [70, 92, 0.4], [40, 84, 0.5], [15, 70, 0.35]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</svg>`;
      const week = `<div class="sl-nights">${lastDays(7).map((k) => { const n = d.days[k]?.h; return `<div class="${k === ymd() ? 'now' : ''}" title="${n ? `${short(n)} h` : 'Nothing logged'}">${phase(n ? clamp((n - d.goal * 0.4) / (d.goal * 0.6), 0, 1) : 0)}${S === '4x2' ? '' : `<span>${dateOf(k).toLocaleDateString(undefined, { weekday: 'narrow' })}</span>`}</div>`; }).join('')}</div>`;
      const top = '<div class="dw-top"><span class="dw-t">Sleep</span></div>', num = told ? big(short(x), 'hours') + (S === '4x4' ? `<p class="sl-say">${say}</p>${cap(times)}` : cap(say)) : `<p class="sl-say">Drag the star</p>${cap('to log last night')}`;
      if (S === '2x2') return `${sky}${dial}${told ? `<p class="sl-hrs">${short(x)}<small>h</small></p>` : '<p class="sl-hrs sl-ask">Drag the star</p>'}`; // only the moon, its ring and the hours
      if (S === '4x2') return `${sky}<div class="sl-main"><div class="sl-col">${top}<div class="dw-gap"></div>${num}${week}</div>${dial}</div>`;
      if (S === '2x4') return `${sky}${top}${dial}<div class="dw-gap"></div>${num}${week}`;
      return `${sky}${top}<div class="sl-main"><div class="sl-col">${num}</div>${dial}</div>${week}`;
    }, {}, { every: 0 });
    const set = (x) => { dayOf(d).h = clamp(Math.round(x * 4) / 4, LO, HI); v.draw(); };
    let last = 0, held = false;
    dragOver(v.root, '.sl-moon svg', (x, y, done) => {
      let a = (Math.atan2(60 - y * 120, x * 120 - 60) * 180) / Math.PI; // degrees, anticlockwise from the right
      let f = ((FROM - a + 720) % 360) / SPAN;
      if (f > 1) f = f > 1 + (360 / SPAN - 1) / 2 ? 0 : 1; // in the gap: the nearer end
      if (held && Math.abs(f - last) > 0.6) f = last > 0.5 ? 1 : 0; // don't jump across the gap
      last = f; held = !done;
      set(LO + f * (HI - LO));
      if (done) api.save();
    });
    v.root.addEventListener('keydown', (e) => { const s = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key]; if (s && e.target.closest('.sl-moon')) { e.preventDefault(); set(h() + s); api.save(); } });
  },
  settings: (w) => [timeRow('Wake-up time', w.data, 'wake'), numberRow('Goal, in hours', w.data, 'goal', undefined, { min: 4, max: 11, step: 0.5 })],
};
