import test from 'node:test';
import assert from 'node:assert/strict';
import { readMoney, amount, guessCat, cleanMoney, billsBetween, paidId, monthOf, monthBy, asSheet } from '../js/money-core.js';

const T = '2027-01-10';
test('money: reading a line', () => {
  assert.deepEqual(readMoney('chai 20', T), { n: 'Chai', v: 20, in: false, day: T });
  assert.deepEqual(readMoney('20 chai', T), { n: 'Chai', v: 20, in: false, day: T });
  assert.deepEqual(readMoney('salary 1,20,000', T), { n: 'Salary', v: 120000, in: true, day: T });
  assert.deepEqual(readMoney('sold lamp +₹1.5k', T), { n: 'Sold lamp', v: 1500, in: true, day: T });
  assert.deepEqual(readMoney('bus 40 yesterday', T), { n: 'Bus', v: 40, in: false, day: '2027-01-09' });
  assert.deepEqual(readMoney('99', T), { n: 'Something', v: 99, in: false, day: T });
  for (const t of ['chai', '', 'room 0']) assert.equal(readMoney(t, T), null);
  assert.deepEqual([amount('₹1,200.50'), amount('2k'), amount('x'), amount('-')], [1200.5, 2000, 0, 0]);
});
test('money: categories come from the name, or from last time', () => {
  assert.deepEqual(['Chai', 'Blinkit order', 'Uber', 'Uber Eats', 'Rent', 'Zorp'].map((n) => guessCat(n)), ['food', 'groceries', 'transport', 'food', 'home', 'other']);
  assert.equal(guessCat('chai', [{ n: 'Chai', cat: 'groceries' }]), 'groceries');
});
test('money: junk is dropped', () => {
  assert.deepEqual(cleanMoney(null), { cur: '', limit: 0, budgets: {}, list: [], bills: [], goals: [] });
  const m = cleanMoney({ cur: '<b>', limit: -4, budgets: { food: 100, nope: 5 }, list: [{ id: 'a', day: T, n: 'x', v: 5 }, { id: 'a', day: T, n: 'twice', v: 5 }, { id: 'b', day: 'x', v: 5 }, { id: 'c', day: T, v: 'NaN' }], goals: [{ id: 'g', n: 'Goa', of: 100 }] });
  assert.deepEqual([m.cur, m.limit, m.budgets, m.list.map((x) => x.id), m.goals], ['', 0, { food: 100 }, ['a'], [{ id: 'g', n: 'Goa', of: 100, have: 0 }]]);
  assert.deepEqual(cleanMoney(m), m);
});
test('money: bills, paid ones and what is left a day', () => {
  const rent = { id: 'r', n: 'Rent', v: 1000, in: false, cat: 'home', day: '2026-08-31', repeat: 'month' }, m = cleanMoney({ limit: 3200, bills: [rent], list: [{ id: 'a', day: '2027-01-02', n: 'x', v: 100, cat: 'food' }] });
  assert.deepEqual(billsBetween(m, '2027-01-01', '2027-02-28').map((x) => x.day), ['2027-01-31', '2027-02-28']);
  const a = monthOf(m, '2027-01', T);
  assert.deepEqual([a.out, a.due, a.left, a.togo, Math.round(a.aday)], [100, 1000, 2100, 22, 95]);
  m.list.push({ id: paidId(rent, '2027-01-31'), day: T, n: 'Rent', v: 1000, in: false, cat: 'home' });
  const b = monthOf(m, '2027-01', T);
  assert.deepEqual([b.out, b.due, b.left, b.cats.home], [1100, 0, 2100, 1000]);
  assert.equal(monthBy('2027-01', -1), '2026-12');
});
test('money: as a sheet, nothing runs as a formula', () => {
  assert.equal(asSheet([{ day: T, n: '=HYPER("x")', v: 5, in: false, cat: 'food' }, { day: '2027-01-01', n: 'Pay', v: 9, in: true, cat: 'in' }]), 'Date,Name,Category,Amount\r\n2027-01-01,Pay,Income,9\r\n2027-01-10,"\'=HYPER(""x"")",Eating out,-5');
});
