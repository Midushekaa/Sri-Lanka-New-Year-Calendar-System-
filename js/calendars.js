/**
 * New Year Calculator - Calendar, Timezone, and Cultural New Year Engine
 * Works both in browser globals (file:// or http://) and Node.js CommonJS tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NewYearCalendars = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const ZODIAC_ANIMALS = [
    'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake',
    'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'
  ];
  const ZODIAC_ELEMENTS = ['Wood', 'Wood', 'Fire', 'Fire', 'Earth', 'Earth', 'Metal', 'Metal', 'Water', 'Water'];

  // Authoritative Chinese Lunar New Year dates (Beijing time / Purple Mountain Observatory)
  // Overrides Intl ICU approximation where new moon falls minutes before Beijing midnight (e.g. 2027).
  const CHINESE_NEW_YEAR_OVERRIDES = {
    2020: [1, 25], 2021: [2, 12], 2022: [2, 1], 2023: [1, 22], 2024: [2, 10],
    2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13],
    2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19],
    2035: [2, 8], 2036: [1, 28], 2037: [2, 15], 2038: [2, 4], 2039: [1, 24],
    2040: [2, 12]
  };

  const CURATED_TIMEZONES = [
    { id: 'Pacific/Kiritimati', city: 'Kiritimati (Line Is.)', region: 'Oceania', note: 'First inhabited place to greet New Year' },
    { id: 'Pacific/Auckland', city: 'Auckland', region: 'Oceania' },
    { id: 'Australia/Sydney', city: 'Sydney', region: 'Oceania' },
    { id: 'Asia/Tokyo', city: 'Tokyo', region: 'Asia' },
    { id: 'Asia/Shanghai', city: 'Beijing / Shanghai', region: 'Asia' },
    { id: 'Asia/Singapore', city: 'Singapore', region: 'Asia' },
    { id: 'Asia/Colombo', city: 'Colombo (Sri Lanka)', region: 'South Asia', note: 'Sri Lanka Standard Time (SLST)' },
    { id: 'Asia/Kolkata', city: 'Mumbai / Delhi', region: 'South Asia' },
    { id: 'Asia/Dubai', city: 'Dubai', region: 'Middle East' },
    { id: 'Europe/Paris', city: 'Paris / Berlin', region: 'Europe' },
    { id: 'Europe/London', city: 'London', region: 'Europe' },
    { id: 'UTC', city: 'Coordinated Universal Time', region: 'UTC' },
    { id: 'America/Sao_Paulo', city: 'Sao Paulo', region: 'South America' },
    { id: 'America/New_York', city: 'New York / Toronto', region: 'North America' },
    { id: 'America/Chicago', city: 'Chicago / Mexico City', region: 'North America' },
    { id: 'America/Los_Angeles', city: 'Los Angeles / Vancouver', region: 'North America' },
    { id: 'Pacific/Honolulu', city: 'Honolulu', region: 'Oceania', note: 'Among the last major cities to celebrate' }
  ];

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInYear(year) {
    return isLeapYear(year) ? 366 : 365;
  }

  function daysInMonth(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  function getDayOfYear(year, month, day) {
    const start = Date.UTC(year, 0, 1);
    const current = Date.UTC(year, month - 1, day);
    return Math.floor((current - start) / 86400000) + 1;
  }

  function getWeekdayName(year, month, day) {
    const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    return WEEKDAYS[d.getUTCDay()];
  }

  function formatGregorianDate(year, month, day) {
    return `${MONTHS_SHORT[month - 1]} ${day}, ${year}`;
  }

  function getLocalTimeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch (_) {
      return 'UTC';
    }
  }

  function isValidTimeZone(timeZone) {
    try {
      Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
      return true;
    } catch (_) {
      return false;
    }
  }

  function getZonedParts(date, timeZone) {
    const tz = isValidTimeZone(timeZone) ? timeZone : 'UTC';
    const dtf = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    });
    const parts = dtf.formatToParts(date);
    const map = {};
    for (let i = 0; i < parts.length; i += 1) {
      if (parts[i].type !== 'literal') {
        map[parts[i].type] = Number(parts[i].value);
      }
    }
    return {
      year: map.year,
      month: map.month,
      day: map.day,
      hour: map.hour === 24 ? 0 : map.hour,
      minute: map.minute,
      second: map.second
    };
  }

  function zonedWallTimeToUtcMs(year, month, day, hour, minute, second, timeZone) {
    const tz = isValidTimeZone(timeZone) ? timeZone : 'UTC';
    const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    let guess = targetAsUtc;

    for (let i = 0; i < 3; i += 1) {
      const p = getZonedParts(new Date(guess), tz);
      const representedAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
      const diff = targetAsUtc - representedAsUtc;
      guess += diff;
      if (diff === 0) break;
    }
    return guess;
  }

  function getTimeZoneOffsetLabel(date, timeZone) {
    const tz = isValidTimeZone(timeZone) ? timeZone : 'UTC';
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        timeZoneName: 'shortOffset'
      }).formatToParts(date);
      const tzPart = parts.find((p) => p.type === 'timeZoneName');
      if (tzPart) {
        return tzPart.value.replace('GMT', 'UTC');
      }
    } catch (_) {
      // Fallback below
    }
    return tz;
  }

  function getChineseZodiac(year) {
    const idx = ((year - 4) % 12 + 12) % 12;
    const elemIdx = ((year - 4) % 10 + 10) % 10;
    return {
      animal: ZODIAC_ANIMALS[idx],
      element: ZODIAC_ELEMENTS[elemIdx],
      label: `${ZODIAC_ELEMENTS[elemIdx]} ${ZODIAC_ANIMALS[idx]}`
    };
  }

  function getCalendarParts(date, calendarId) {
    try {
      const dtf = new Intl.DateTimeFormat(`en-u-ca-${calendarId}`, {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      const parts = dtf.formatToParts(date);
      const out = {};
      for (let i = 0; i < parts.length; i += 1) {
        if (parts[i].type !== 'literal') {
          out[parts[i].type] = parts[i].value;
        }
      }
      return out;
    } catch (_) {
      return null;
    }
  }

  function scanCalendarNewYears(gregorianYear, calendarId, matcher, rangeStart, rangeEnd) {
    const startMs = Date.UTC(gregorianYear, rangeStart.month - 1, rangeStart.day, 12, 0, 0);
    const endMs = Date.UTC(gregorianYear, rangeEnd.month - 1, rangeEnd.day, 12, 0, 0);
    const matches = [];

    for (let ms = startMs; ms <= endMs; ms += 86400000) {
      const d = new Date(ms);
      const parts = getCalendarParts(d, calendarId);
      if (parts && matcher(parts)) {
        const gMonth = d.getUTCMonth() + 1;
        const gDay = d.getUTCDate();
        matches.push({
          gregorianYear,
          gregorianMonth: gMonth,
          gregorianDay: gDay,
          formattedGregorian: formatGregorianDate(gregorianYear, gMonth, gDay),
          weekday: getWeekdayName(gregorianYear, gMonth, gDay),
          calendarYear: parts.relatedYear || parts.year || '',
          calendarYearName: parts.yearName || '',
          calendarMonth: parts.month || '',
          era: parts.era || ''
        });
      }
    }
    return matches;
  }

  function getCulturalNewYears(gregorianYear) {
    const results = [];

    // 1. Gregorian New Year
    results.push({
      id: 'gregorian',
      tradition: 'Gregorian New Year',
      region: 'International / Civil',
      dates: [{
        gregorianYear,
        gregorianMonth: 1,
        gregorianDay: 1,
        formattedGregorian: formatGregorianDate(gregorianYear, 1, 1),
        weekday: getWeekdayName(gregorianYear, 1, 1),
        calendarYear: String(gregorianYear),
        era: 'CE'
      }],
      note: isLeapYear(gregorianYear) ? `Leap Year (366 days)` : `Common Year (365 days)`
    });

    // 2. Chinese Lunar New Year
    const override = CHINESE_NEW_YEAR_OVERRIDES[gregorianYear];
    const chineseMatches = override
      ? [{
          gregorianYear,
          gregorianMonth: override[0],
          gregorianDay: override[1],
          formattedGregorian: formatGregorianDate(gregorianYear, override[0], override[1]),
          weekday: getWeekdayName(gregorianYear, override[0], override[1]),
          calendarYear: String(gregorianYear),
          era: ''
        }]
      : scanCalendarNewYears(
          gregorianYear,
          'chinese',
          (p) => p.day === '1' && /first/i.test(p.month || '') && !/leap/i.test(p.month || ''),
          { month: 1, day: 18 },
          { month: 2, day: 25 }
        );
    const zodiac = getChineseZodiac(gregorianYear);
    results.push({
      id: 'chinese',
      tradition: 'Chinese Lunar New Year',
      region: 'East & Southeast Asia',
      dates: chineseMatches,
      note: `Year of the ${zodiac.label}`
    });

    // 3. Persian Nowruz
    const persianMatches = scanCalendarNewYears(
      gregorianYear,
      'persian',
      (p) => p.day === '1' && /farvardin/i.test(p.month || ''),
      { month: 3, day: 18 },
      { month: 3, day: 23 }
    );
    results.push({
      id: 'persian',
      tradition: 'Nowruz (Persian New Year)',
      region: 'Iran, Central Asia & Caucasus',
      dates: persianMatches,
      note: 'Vernal Equinox Solar New Year'
    });

    // 4. Indian Saka New Year (Chaitra 1)
    const indianMatches = scanCalendarNewYears(
      gregorianYear,
      'indian',
      (p) => p.day === '1' && /chaitra/i.test(p.month || ''),
      { month: 3, day: 19 },
      { month: 3, day: 24 }
    );
    results.push({
      id: 'indian',
      tradition: 'Indian Saka New Year (Chaitra 1)',
      region: 'India (National Calendar)',
      dates: indianMatches,
      note: '1 Chaitra in the Saka calendar'
    });

    // 5. Islamic Hijri New Year (1 Muharram) - can occur 0, 1, or 2 times in a Gregorian year
    const islamicMatches = scanCalendarNewYears(
      gregorianYear,
      'islamic-umalqura',
      (p) => p.day === '1' && /muharram/i.test(p.month || ''),
      { month: 1, day: 1 },
      { month: 12, day: 31 }
    );
    results.push({
      id: 'islamic',
      tradition: 'Islamic (Hijri) New Year',
      region: 'Muslim World (1 Muharram)',
      dates: islamicMatches,
      note: islamicMatches.length === 0
        ? 'No 1 Muharram falls inside this Gregorian year'
        : islamicMatches.length === 2
          ? 'Occurs twice in this Gregorian year (lunar drift)'
          : 'Based on Umm al-Qura lunar calendar'
    });

    // 6. Hebrew Rosh Hashanah (1 Tishri)
    const hebrewMatches = scanCalendarNewYears(
      gregorianYear,
      'hebrew',
      (p) => p.day === '1' && /tishr/i.test(p.month || ''),
      { month: 9, day: 1 },
      { month: 10, day: 15 }
    );
    results.push({
      id: 'hebrew',
      tradition: 'Rosh Hashanah (Hebrew New Year)',
      region: 'Jewish Calendar (1 Tishrei)',
      dates: hebrewMatches,
      note: 'Begins at sundown the previous evening'
    });

    // 7. Ethiopian Enkutatash (1 Meskerem)
    const ethiopicMatches = scanCalendarNewYears(
      gregorianYear,
      'ethiopic',
      (p) => p.day === '1' && /meskerem/i.test(p.month || ''),
      { month: 9, day: 9 },
      { month: 9, day: 14 }
    );
    results.push({
      id: 'ethiopic',
      tradition: 'Enkutatash (Ethiopian New Year)',
      region: 'Ethiopia & Eritrea',
      dates: ethiopicMatches,
      note: '1 Meskerem (Ge\'ez calendar)'
    });

    return results;
  }

  function getUpcomingGregorianNewYears(startYear, count) {
    const items = [];
    for (let i = 0; i < count; i += 1) {
      const yr = startYear + i;
      items.push({
        year: yr,
        weekday: getWeekdayName(yr, 1, 1),
        isLeap: isLeapYear(yr),
        days: daysInYear(yr),
        zodiac: getChineseZodiac(yr)
      });
    }
    return items;
  }

  return {
    WEEKDAYS,
    MONTHS_SHORT,
    MONTHS_LONG,
    CURATED_TIMEZONES,
    isLeapYear,
    daysInYear,
    daysInMonth,
    getDayOfYear,
    getWeekdayName,
    formatGregorianDate,
    getLocalTimeZone,
    isValidTimeZone,
    getZonedParts,
    zonedWallTimeToUtcMs,
    getTimeZoneOffsetLabel,
    getChineseZodiac,
    getCulturalNewYears,
    getUpcomingGregorianNewYears
  };
}));
