'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const Cal = require('../js/calendars.js');
const SL = require('../js/srilanka.js');
const Calc = require('../js/calculators.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('Leap year detection follows Gregorian rules', () => {
  assert.strictEqual(Cal.isLeapYear(2024), true);
  assert.strictEqual(Cal.isLeapYear(2026), false);
  assert.strictEqual(Cal.isLeapYear(2028), true);
  assert.strictEqual(Cal.isLeapYear(1900), false);
  assert.strictEqual(Cal.isLeapYear(2000), true);
  assert.strictEqual(Cal.daysInYear(2024), 366);
  assert.strictEqual(Cal.daysInYear(2026), 365);
});

test('Day of year and weekdays are accurate', () => {
  assert.strictEqual(Cal.getDayOfYear(2026, 1, 1), 1);
  assert.strictEqual(Cal.getDayOfYear(2026, 12, 31), 365);
  assert.strictEqual(Cal.getDayOfYear(2024, 12, 31), 366);
  assert.strictEqual(Cal.getWeekdayName(2027, 1, 1), 'Friday');
  assert.strictEqual(Cal.getWeekdayName(2026, 1, 1), 'Thursday');
});

test('Timezone wall-clock to UTC conversion handles offsets accurately', () => {
  // 2027-01-01 00:00:00 in Asia/Kolkata (UTC+05:30) is 2026-12-31T18:30:00Z
  const istMs = Cal.zonedWallTimeToUtcMs(2027, 1, 1, 0, 0, 0, 'Asia/Kolkata');
  assert.strictEqual(new Date(istMs).toISOString(), '2026-12-31T18:30:00.000Z');

  // 2027-01-01 00:00:00 in America/New_York (EST, UTC-05:00) is 2027-01-01T05:00:00Z
  const nyMs = Cal.zonedWallTimeToUtcMs(2027, 1, 1, 0, 0, 0, 'America/New_York');
  assert.strictEqual(new Date(nyMs).toISOString(), '2027-01-01T05:00:00.000Z');
});

test('Countdown breakdown is exact for known timestamps', () => {
  const now = new Date('2026-12-31T22:59:55.000Z'); // 1 hour 5 seconds before UTC 2027
  const res = Calc.calculateNewYearCountdown(now, 2027, 'UTC');
  assert.strictEqual(res.isPast, false);
  assert.strictEqual(res.days, 0);
  assert.strictEqual(res.hours, 1);
  assert.strictEqual(res.minutes, 0);
  assert.strictEqual(res.seconds, 5);
});

test('Year progress calculates exact days and remaining workdays', () => {
  const now = new Date('2026-12-09T07:00:00Z'); // Dec 9, 2026 in UTC
  const prog = Calc.calculateYearProgress(now, 'UTC');
  assert.strictEqual(prog.currentYear, 2026);
  assert.strictEqual(prog.dayOfYear, 343);
  assert.strictEqual(prog.daysRemainingAfterToday, 22);
  assert.strictEqual(prog.workdaysRemaining + prog.weekendsRemaining, 22);
});

test('Date to New Year calculator computes exact days and YMD', () => {
  const diff = Calc.calculateDateToNewYear('2026-12-09', 2027);
  assert.strictEqual(diff.isPast, false);
  assert.strictEqual(diff.totalDays, 23);
  assert.strictEqual(diff.ymd.years, 0);
  assert.strictEqual(diff.ymd.months, 0);
  assert.strictEqual(diff.ymd.days, 23);
  assert.strictEqual(diff.weekdays + diff.weekends, 23);
});

test('Age & Milestone calculator computes accurate Jan 1 age', () => {
  const age = Calc.calculateNewYearAgeAndMilestones('1997-01-01', 2027);
  assert.strictEqual(age.notBornYet, false);
  assert.strictEqual(age.ageYMD.years, 30);
  assert.strictEqual(age.ageYMD.months, 0);
  assert.strictEqual(age.ageYMD.days, 0);
  assert.strictEqual(age.newYearsExperienced, 31);
  assert.ok(age.nextDayMilestone && age.nextDayMilestone.days === 15000);
});

test('Cultural New Year finder locates 2026 and 2027 dates via Intl', () => {
  const list2026 = Cal.getCulturalNewYears(2026);
  const chinese2026 = list2026.find((x) => x.id === 'chinese');
  assert.ok(chinese2026.dates.length === 1);
  assert.strictEqual(chinese2026.dates[0].formattedGregorian, 'Feb 17, 2026');

  const list2027 = Cal.getCulturalNewYears(2027);
  const chinese2027 = list2027.find((x) => x.id === 'chinese');
  assert.ok(chinese2027.dates.length === 1);
  assert.strictEqual(chinese2027.dates[0].formattedGregorian, 'Feb 6, 2027');

  const persian2027 = list2027.find((x) => x.id === 'persian');
  assert.ok(persian2027.dates.length === 1);
  assert.ok(['Mar 20, 2027', 'Mar 21, 2027'].includes(persian2027.dates[0].formattedGregorian));

  const hebrew2027 = list2027.find((x) => x.id === 'hebrew');
  assert.ok(hebrew2027.dates.length === 1);

  const islamic2027 = list2027.find((x) => x.id === 'islamic');
  assert.ok(islamic2027.dates.length >= 1);
});

test('Sri Lanka calendar handles Poya days, Aluth Avurudu, B.E., and Saka Era', () => {
  const holidays2026 = SL.getHolidaysForYear(2026);
  const poyas2026 = holidays2026.filter((h) => h.category === 'poya');
  assert.strictEqual(poyas2026.length, 13); // 2026 has Adhi Poson (13 Poya days)

  const holidays2027 = SL.getHolidaysForYear(2027);
  const poyas2027 = holidays2027.filter((h) => h.category === 'poya');
  assert.strictEqual(poyas2027.length, 12);

  assert.strictEqual(SL.getBuddhistEraYear(2026, 4, 14), 2569);
  assert.strictEqual(SL.getBuddhistEraYear(2026, 5, 1), 2570); // Vesak 2026 is May 1
  assert.strictEqual(SL.getSakaYear(2026, 4, 13), 1947);
  assert.strictEqual(SL.getSakaYear(2026, 4, 14), 1948);

  const nowDec = new Date('2026-12-09T07:00:00Z'); // 12:30 SLST
  const nextPoya = SL.getNextPoyaDay(nowDec);
  assert.strictEqual(nextPoya.date, '2026-12-23');
  assert.ok(/Unduvap/i.test(nextPoya.name));

  const nextAv = SL.getNextAluthAvurudu(nowDec, 'Asia/Colombo');
  assert.strictEqual(nextAv.dayDate, '2027-04-14');
  assert.strictEqual(nextAv.sakaYear, 1949);

  // SL working days from Dec 10 to Dec 31, 2026 includes Unduvap (Dec 23, Wed) & Christmas (Dec 25, Fri)
  const slWork = SL.countSriLankanWorkingDays(Date.UTC(2026, 11, 10), Date.UTC(2027, 0, 1));
  assert.strictEqual(slWork.knownYearsCovered, true);
  assert.strictEqual(slWork.holidaysOnWeekdays, 2);
  assert.strictEqual(slWork.workingDays + slWork.holidaysOnWeekdays + slWork.weekends, slWork.totalDays);

  const grid = SL.buildMonthGrid(2026, 4);
  assert.strictEqual(grid.length % 7, 0);
  const avuruduCell = grid.find((c) => !c.empty && c.iso === '2026-04-14');
  assert.ok(avuruduCell && avuruduCell.holiday && avuruduCell.holiday.category === 'avurudu');
});

test('All DOM element IDs referenced in app.js exist in index.html', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  const idMatches = [...appJs.matchAll(/\bel\(['"]([a-z0-9-]+)['"]\)/g)].map((m) => m[1]);
  const uniqueIds = [...new Set(idMatches)];
  assert.ok(uniqueIds.length > 20);
  for (const id of uniqueIds) {
    assert.ok(html.includes(`id="${id}"`), `Missing id="${id}" in index.html`);
  }
});

console.log(`\nAll ${passed} tests passed.`);
