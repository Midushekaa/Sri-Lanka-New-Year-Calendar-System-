/**
 * New Year Calculator - Sri Lankan Calendar, Holidays, Poya Days & Aluth Avurudu Engine
 * Official Sri Lanka Public, Bank, Mercantile & Full Moon Poya Days (2026 & 2027)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const cal = require('./calendars.js');
    module.exports = factory(cal);
  } else {
    root.SriLankaCalendar = factory(root.NewYearCalendars);
  }
}(typeof self !== 'undefined' ? self : this, function (Cal) {
  'use strict';

  const SL_TIMEZONE = 'Asia/Colombo';

  // Official Sri Lanka Public (P), Bank (B), Mercantile (M) & Full Moon Poya Days
  const SL_HOLIDAYS_BY_YEAR = {
    2026: [
      { date: '2026-01-03', name: 'Duruthu Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-01-15', name: 'Tamil Thai Pongal Day', types: ['Public', 'Bank', 'Mercantile'], category: 'hindu' },
      { date: '2026-02-01', name: 'Navam Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-02-04', name: 'National Day (Independence Day)', types: ['Public', 'Bank', 'Mercantile'], category: 'national' },
      { date: '2026-02-15', name: 'Maha Sivarathri Day', types: ['Public', 'Bank'], category: 'hindu' },
      { date: '2026-03-02', name: 'Medin Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-03-21', name: 'Id-Ul-Fitr (Ramazan Festival Day)', types: ['Public', 'Bank'], category: 'islamic' },
      { date: '2026-04-01', name: 'Bak Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-04-03', name: 'Good Friday', types: ['Public', 'Bank'], category: 'christian' },
      { date: '2026-04-13', name: 'Day prior to Sinhala & Tamil New Year', types: ['Public', 'Bank', 'Mercantile'], category: 'avurudu' },
      { date: '2026-04-14', name: 'Sinhala & Tamil New Year Day (Aluth Avurudu)', types: ['Public', 'Bank', 'Mercantile'], category: 'avurudu' },
      { date: '2026-05-01', name: 'Vesak Full Moon Poya Day & May Day', types: ['Poya', 'Public', 'Bank', 'Mercantile'], category: 'poya' },
      { date: '2026-05-02', name: 'Day following Vesak Full Moon Poya Day', types: ['Public', 'Bank', 'Mercantile'], category: 'buddhist' },
      { date: '2026-05-28', name: 'Id-Ul-Alha (Hadji Festival Day)', types: ['Public', 'Bank'], category: 'islamic' },
      { date: '2026-05-30', name: 'Adhi Poson Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-06-29', name: 'Poson Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-07-29', name: 'Esala Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-08-26', name: 'Milad-Un-Nabi (Holy Prophet\'s Birthday)', types: ['Public', 'Bank', 'Mercantile'], category: 'islamic' },
      { date: '2026-08-27', name: 'Nikini Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-09-26', name: 'Binara Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-10-25', name: 'Vap Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-11-08', name: 'Deepavali Festival Day', types: ['Public', 'Bank'], category: 'hindu' },
      { date: '2026-11-24', name: 'Il Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-12-23', name: 'Unduvap Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2026-12-25', name: 'Christmas Day', types: ['Public', 'Bank', 'Mercantile'], category: 'christian' }
    ],
    2027: [
      { date: '2027-01-15', name: 'Tamil Thai Pongal Day', types: ['Public', 'Bank', 'Mercantile'], category: 'hindu' },
      { date: '2027-01-22', name: 'Duruthu Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-02-04', name: 'National Day (Independence Day)', types: ['Public', 'Bank', 'Mercantile'], category: 'national' },
      { date: '2027-02-20', name: 'Navam Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-03-06', name: 'Maha Sivarathri Day', types: ['Public', 'Bank'], category: 'hindu' },
      { date: '2027-03-10', name: 'Id-Ul-Fitr (Ramazan Festival Day)', types: ['Public', 'Bank'], category: 'islamic' },
      { date: '2027-03-22', name: 'Medin Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-03-26', name: 'Good Friday', types: ['Public', 'Bank'], category: 'christian' },
      { date: '2027-04-13', name: 'Day prior to Sinhala & Tamil New Year', types: ['Public', 'Bank', 'Mercantile'], category: 'avurudu' },
      { date: '2027-04-14', name: 'Sinhala & Tamil New Year Day (Aluth Avurudu)', types: ['Public', 'Bank', 'Mercantile'], category: 'avurudu' },
      { date: '2027-04-20', name: 'Bak Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-05-01', name: 'May Day (International Workers\' Day)', types: ['Public', 'Bank', 'Mercantile'], category: 'national' },
      { date: '2027-05-17', name: 'Id-Ul-Alha (Hadji Festival Day)', types: ['Public', 'Bank'], category: 'islamic' },
      { date: '2027-05-19', name: 'Vesak Full Moon Poya Day', types: ['Poya', 'Public', 'Bank', 'Mercantile'], category: 'poya' },
      { date: '2027-05-20', name: 'Day following Vesak Full Moon Poya Day', types: ['Public', 'Bank', 'Mercantile'], category: 'buddhist' },
      { date: '2027-06-18', name: 'Poson Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-07-18', name: 'Esala Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-08-15', name: 'Milad-Un-Nabi (Holy Prophet\'s Birthday)', types: ['Public', 'Bank', 'Mercantile'], category: 'islamic' },
      { date: '2027-08-16', name: 'Nikini Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-09-15', name: 'Binara Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-10-15', name: 'Vap Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-10-28', name: 'Deepavali Festival Day', types: ['Public', 'Bank', 'Mercantile'], category: 'hindu' },
      { date: '2027-11-13', name: 'Il Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-12-13', name: 'Unduvap Full Moon Poya Day', types: ['Poya', 'Public', 'Bank'], category: 'poya' },
      { date: '2027-12-25', name: 'Christmas Day', types: ['Public', 'Bank', 'Mercantile'], category: 'christian' }
    ]
  };

  function getSupportedYears() {
    return Object.keys(SL_HOLIDAYS_BY_YEAR).map(Number).sort((a, b) => a - b);
  }

  function getHolidaysForYear(year) {
    return SL_HOLIDAYS_BY_YEAR[year] || [];
  }

  function getHolidayMapForYear(year) {
    const map = {};
    const list = getHolidaysForYear(year);
    for (let i = 0; i < list.length; i += 1) {
      map[list[i].date] = list[i];
    }
    return map;
  }

  function getBuddhistEraYear(year, month, day) {
    // In Sri Lanka, B.E. increments on Vesak Full Moon Poya Day (May)
    const holidays = getHolidaysForYear(year);
    const vesak = holidays.find((h) => /Vesak Full Moon/i.test(h.name));
    if (vesak) {
      const [, vm, vd] = vesak.date.split('-').map(Number);
      if (month > vm || (month === vm && day >= vd)) {
        return year + 544;
      }
      return year + 543;
    }
    return month >= 5 ? year + 544 : year + 543;
  }

  function getSakaYear(year, month, day) {
    // Saka year aligns with Sinhala & Tamil New Year (Apr 14)
    if (month > 4 || (month === 4 && day >= 14)) {
      return year - 78;
    }
    return year - 79;
  }

  function getAluthAvuruduDate(year) {
    // Sinhala & Tamil New Year Day is Apr 14 (Apr 13 is Parana Avurudda / Day Prior)
    return {
      year,
      month: 4,
      day: 14,
      eveDate: `${year}-04-13`,
      dayDate: `${year}-04-14`,
      weekday: Cal.getWeekdayName(year, 4, 14),
      eveWeekday: Cal.getWeekdayName(year, 4, 13),
      sakaYear: year - 78,
      buddhistEra: year + 543
    };
  }

  function getNextAluthAvurudu(nowDate, timeZone) {
    const tz = timeZone || SL_TIMEZONE;
    const parts = Cal.getZonedParts(nowDate, tz);
    let targetYear = parts.year;
    const targetThisYearMs = Cal.zonedWallTimeToUtcMs(targetYear, 4, 14, 0, 0, 0, tz);
    if (nowDate.getTime() >= targetThisYearMs) {
      targetYear += 1;
    }
    return {
      ...getAluthAvuruduDate(targetYear),
      targetUtcMs: Cal.zonedWallTimeToUtcMs(targetYear, 4, 14, 0, 0, 0, tz)
    };
  }

  function getNextPoyaDay(nowDate) {
    const parts = Cal.getZonedParts(nowDate, SL_TIMEZONE);
    const todayIso = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
    const years = getSupportedYears();
    for (let y = 0; y < years.length; y += 1) {
      const list = getHolidaysForYear(years[y]);
      for (let i = 0; i < list.length; i += 1) {
        const h = list[i];
        if (h.category === 'poya' && h.date >= todayIso) {
          const [py, pm, pd] = h.date.split('-').map(Number);
          return {
            ...h,
            year: py,
            month: pm,
            day: pd,
            weekday: Cal.getWeekdayName(py, pm, pd),
            targetUtcMs: Cal.zonedWallTimeToUtcMs(py, pm, pd, 0, 0, 0, SL_TIMEZONE)
          };
        }
      }
    }
    return null;
  }

  function countSriLankanWorkingDays(startUtcMidnightMs, endUtcMidnightMs) {
    // Counts Mon-Fri excluding official SL Public/Bank/Mercantile/Poya holidays in [start, end)
    if (endUtcMidnightMs <= startUtcMidnightMs) {
      return { totalDays: 0, workingDays: 0, holidaysOnWeekdays: 0, weekends: 0, knownYearsCovered: false };
    }
    const holidaySet = new Set();
    const supported = new Set(getSupportedYears());
    let workingDays = 0;
    let holidaysOnWeekdays = 0;
    let weekends = 0;
    let totalDays = 0;
    let allCovered = true;

    for (let ms = startUtcMidnightMs; ms < endUtcMidnightMs; ms += 86400000) {
      const d = new Date(ms);
      const yr = d.getUTCFullYear();
      if (!supported.has(yr)) {
        allCovered = false;
      } else if (holidaySet.size === 0 || !holidaySet.has(`_loaded_${yr}`)) {
        holidaySet.add(`_loaded_${yr}`);
        const list = getHolidaysForYear(yr);
        for (let i = 0; i < list.length; i += 1) {
          holidaySet.add(list[i].date);
        }
      }

      totalDays += 1;
      const dow = d.getUTCDay();
      if (dow === 0 || dow === 6) {
        weekends += 1;
      } else {
        const iso = `${yr}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
        if (holidaySet.has(iso)) {
          holidaysOnWeekdays += 1;
        } else {
          workingDays += 1;
        }
      }
    }

    return {
      totalDays,
      workingDays,
      holidaysOnWeekdays,
      weekends,
      knownYearsCovered: allCovered
    };
  }

  function buildMonthGrid(year, month) {
    // Monday-first grid (Mon=0 .. Sun=6)
    const daysCount = Cal.daysInMonth(year, month);
    const firstDowSun0 = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const firstDowMon0 = (firstDowSun0 + 6) % 7;
    const holidayMap = getHolidayMapForYear(year);

    const cells = [];
    for (let i = 0; i < firstDowMon0; i += 1) {
      cells.push({ empty: true });
    }
    for (let day = 1; day <= daysCount; day += 1) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dowSun0 = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      const holiday = holidayMap[iso] || null;
      cells.push({
        empty: false,
        year,
        month,
        day,
        iso,
        weekday: Cal.WEEKDAYS[dowSun0],
        isWeekend: dowSun0 === 0 || dowSun0 === 6,
        dayOfYear: Cal.getDayOfYear(year, month, day),
        buddhistEra: getBuddhistEraYear(year, month, day),
        sakaYear: getSakaYear(year, month, day),
        holiday
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ empty: true });
    }
    return cells;
  }

  return {
    SL_TIMEZONE,
    SL_HOLIDAYS_BY_YEAR,
    getSupportedYears,
    getHolidaysForYear,
    getHolidayMapForYear,
    getBuddhistEraYear,
    getSakaYear,
    getAluthAvuruduDate,
    getNextAluthAvurudu,
    getNextPoyaDay,
    countSriLankanWorkingDays,
    buildMonthGrid
  };
}));
