/**
 * New Year Calculator - Core Calculation Engines
 * Pure, testable functions for countdowns, year progress, date diffs, age milestones, and goal pacing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const cal = require('./calendars.js');
    const sl = require('./srilanka.js');
    module.exports = factory(cal, sl);
  } else {
    root.NewYearCalculators = factory(root.NewYearCalendars, root.SriLankaCalendar);
  }
}(typeof self !== 'undefined' ? self : this, function (Cal, SL) {
  'use strict';

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDurationShort(ms) {
    const abs = Math.abs(ms);
    const totalSec = Math.floor(abs / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (d > 0) return `${d}d ${pad2(h)}h ${pad2(m)}m`;
    return `${pad2(h)}h ${pad2(m)}m ${pad2(s)}s`;
  }

  function countDayTypesBetween(startUtcMidnightMs, endUtcMidnightMs) {
    // Counts days in [startUtcMidnightMs, endUtcMidnightMs)
    if (endUtcMidnightMs <= startUtcMidnightMs) {
      return { totalDays: 0, weekdays: 0, weekends: 0 };
    }
    const totalDays = Math.round((endUtcMidnightMs - startUtcMidnightMs) / 86400000);
    const fullWeeks = Math.floor(totalDays / 7);
    let weekdays = fullWeeks * 5;
    let weekends = fullWeeks * 2;
    const remainder = totalDays % 7;
    const startDay = new Date(startUtcMidnightMs).getUTCDay();

    for (let i = 0; i < remainder; i += 1) {
      const dow = (startDay + i) % 7;
      if (dow === 0 || dow === 6) {
        weekends += 1;
      } else {
        weekdays += 1;
      }
    }
    return { totalDays, weekdays, weekends };
  }

  function breakdownMs(diffMs) {
    const isPast = diffMs <= 0;
    const isNewYearDay = diffMs <= 0 && diffMs > -86400000;
    const absMs = Math.abs(diffMs);

    const totalSeconds = Math.floor(absMs / 1000);
    const totalMinutes = Math.floor(absMs / 60000);
    const totalHours = Math.floor(absMs / 3600000);

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor(absMs % 1000);

    return {
      diffMs,
      isPast,
      isNewYearDay,
      days,
      hours,
      minutes,
      seconds,
      milliseconds,
      weeks: Math.floor(days / 7),
      extraDays: days % 7,
      totalHours,
      totalMinutes,
      totalSeconds
    };
  }

  function calculateCountdownToUtcMs(nowDate, targetUtcMs) {
    return breakdownMs(targetUtcMs - nowDate.getTime());
  }

  function calculateNewYearCountdown(nowDate, targetYear, timeZone) {
    const targetUtcMs = Cal.zonedWallTimeToUtcMs(targetYear, 1, 1, 0, 0, 0, timeZone);
    const b = breakdownMs(targetUtcMs - nowDate.getTime());
    return {
      targetYear,
      timeZone,
      targetUtcMs,
      targetWeekday: Cal.getWeekdayName(targetYear, 1, 1),
      ...b
    };
  }

  function calculateYearProgress(nowDate, timeZone) {
    const parts = Cal.getZonedParts(nowDate, timeZone);
    const currentYear = parts.year;
    const yearStartUtcMs = Cal.zonedWallTimeToUtcMs(currentYear, 1, 1, 0, 0, 0, timeZone);
    const nextYearStartUtcMs = Cal.zonedWallTimeToUtcMs(currentYear + 1, 1, 1, 0, 0, 0, timeZone);

    const totalMs = Math.max(1, nextYearStartUtcMs - yearStartUtcMs);
    const elapsedMs = Math.min(totalMs, Math.max(0, nowDate.getTime() - yearStartUtcMs));
    const ratio = elapsedMs / totalMs;
    const percentCompleted = ratio * 100;
    const percentRemaining = Math.max(0, 100 - percentCompleted);

    const dayOfYear = Cal.getDayOfYear(currentYear, parts.month, parts.day);
    const totalDaysInYear = Cal.daysInYear(currentYear);
    const daysRemainingAfterToday = Math.max(0, totalDaysInYear - dayOfYear);

    const tomorrowUtc = Date.UTC(currentYear, parts.month - 1, parts.day) + 86400000;
    const jan1NextUtc = Date.UTC(currentYear + 1, 0, 1);
    const remainingCounts = countDayTypesBetween(tomorrowUtc, jan1NextUtc);
    const slCounts = SL ? SL.countSriLankanWorkingDays(tomorrowUtc, jan1NextUtc) : null;

    return {
      currentYear,
      nextYear: currentYear + 1,
      localParts: parts,
      offsetLabel: Cal.getTimeZoneOffsetLabel(nowDate, timeZone),
      isLeap: Cal.isLeapYear(currentYear),
      dayOfYear,
      totalDaysInYear,
      daysRemainingAfterToday,
      workdaysRemaining: remainingCounts.weekdays,
      slWorkingDaysRemaining: slCounts && slCounts.knownYearsCovered ? slCounts.workingDays : remainingCounts.weekdays,
      slWeekdayHolidaysRemaining: slCounts && slCounts.knownYearsCovered ? slCounts.holidaysOnWeekdays : 0,
      weekendsRemaining: remainingCounts.weekends,
      weeksRemaining: Number((remainingCounts.totalDays / 7).toFixed(1)),
      percentCompleted,
      percentRemaining
    };
  }

  function calculateWorldNewYearStatus(nowDate, targetYear) {
    const nowMs = nowDate.getTime();
    return Cal.CURATED_TIMEZONES.map((entry) => {
      const parts = Cal.getZonedParts(nowDate, entry.id);
      const targetUtcMs = Cal.zonedWallTimeToUtcMs(targetYear, 1, 1, 0, 0, 0, entry.id);
      const diffMs = targetUtcMs - nowMs;
      const reached = diffMs <= 0;
      return {
        id: entry.id,
        city: entry.city,
        region: entry.region,
        note: entry.note || '',
        localTimeStr: `${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`,
        localDateStr: `${Cal.MONTHS_SHORT[parts.month - 1]} ${parts.day}, ${parts.year}`,
        offsetLabel: Cal.getTimeZoneOffsetLabel(nowDate, entry.id),
        diffMs,
        reached,
        statusLabel: reached ? `Entered ${targetYear}` : `In ${formatDurationShort(diffMs)}`
      };
    });
  }

  function parseIsoDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!m) return null;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (month < 1 || month > 12) return null;
    const maxDay = Cal.daysInMonth(year, month);
    if (day < 1 || day > maxDay) return null;
    return { year, month, day };
  }

  function diffCalendarYMD(start, end) {
    // Assumes start <= end
    let years = end.year - start.year;
    let months = end.month - start.month;
    let days = end.day - start.day;

    if (days < 0) {
      months -= 1;
      const prevMonth = end.month === 1 ? 12 : end.month - 1;
      const prevMonthYear = end.month === 1 ? end.year - 1 : end.year;
      days += Cal.daysInMonth(prevMonthYear, prevMonth);
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    return { years, months, days };
  }

  function calculateDateToNewYear(fromDateStr, targetYear, targetMonth, targetDay) {
    const parsed = parseIsoDate(fromDateStr);
    if (!parsed) return null;

    const tMonth = targetMonth || 1;
    const tDay = targetDay || 1;
    const fromUtc = Date.UTC(parsed.year, parsed.month - 1, parsed.day);
    const targetUtc = Date.UTC(targetYear, tMonth - 1, tDay);
    const isPast = targetUtc < fromUtc;
    const isSameDay = targetUtc === fromUtc;

    const startUtc = isPast ? targetUtc : fromUtc;
    const endUtc = isPast ? fromUtc : targetUtc;
    const counts = countDayTypesBetween(startUtc, endUtc);
    const slCounts = SL ? SL.countSriLankanWorkingDays(startUtc, endUtc) : null;

    const startObj = isPast ? { year: targetYear, month: tMonth, day: tDay } : parsed;
    const endObj = isPast ? parsed : { year: targetYear, month: tMonth, day: tDay };
    const ymd = diffCalendarYMD(startObj, endObj);

    return {
      fromDateStr,
      targetYear,
      targetMonth: tMonth,
      targetDay: tDay,
      targetWeekday: Cal.getWeekdayName(targetYear, tMonth, tDay),
      isPast,
      isSameDay,
      totalDays: counts.totalDays,
      weeks: Math.floor(counts.totalDays / 7),
      extraDays: counts.totalDays % 7,
      weekdays: counts.weekdays,
      slWorkingDays: slCounts && slCounts.knownYearsCovered ? slCounts.workingDays : null,
      slWeekdayHolidays: slCounts && slCounts.knownYearsCovered ? slCounts.holidaysOnWeekdays : 0,
      weekends: counts.weekends,
      totalHours: counts.totalDays * 24,
      totalMinutes: counts.totalDays * 1440,
      totalSeconds: counts.totalDays * 86400,
      ymd
    };
  }

  function calculateNewYearAgeAndMilestones(birthDateStr, referenceNewYear) {
    const birth = parseIsoDate(birthDateStr);
    if (!birth) return null;

    const birthUtc = Date.UTC(birth.year, birth.month - 1, birth.day);
    const refUtc = Date.UTC(referenceNewYear, 0, 1);
    const notBornYet = refUtc < birthUtc;

    let ageYMD = { years: 0, months: 0, days: 0 };
    let daysLivedByJan1 = 0;
    let newYearsExperienced = 0;

    if (!notBornYet) {
      ageYMD = diffCalendarYMD(birth, { year: referenceNewYear, month: 1, day: 1 });
      daysLivedByJan1 = Math.round((refUtc - birthUtc) / 86400000);
      // Number of Jan 1 dates strictly after birth (or including Jan 1 if born on Jan 1)
      newYearsExperienced = referenceNewYear - birth.year + (birth.month === 1 && birth.day === 1 ? 1 : 0);
    }

    const upcomingList = [];
    for (let i = 0; i < 6; i += 1) {
      const yr = referenceNewYear + i;
      const yrUtc = Date.UTC(yr, 0, 1);
      const age = yrUtc >= birthUtc ? diffCalendarYMD(birth, { year: yr, month: 1, day: 1 }) : null;
      upcomingList.push({
        year: yr,
        weekday: Cal.getWeekdayName(yr, 1, 1),
        isLeap: Cal.isLeapYear(yr),
        ageYears: age ? age.years : null,
        ageLabel: age ? `${age.years}y ${age.months}m ${age.days}d` : 'Before birth'
      });
    }

    // Next 10,000-day or 5,000-day milestone
    const dayMilestones = [1000, 5000, 10000, 15000, 20000, 25000, 30000, 35000];
    let nextDayMilestone = null;
    for (let i = 0; i < dayMilestones.length; i += 1) {
      const mDays = dayMilestones[i];
      if (mDays > daysLivedByJan1) {
        const milestoneDate = new Date(birthUtc + mDays * 86400000);
        nextDayMilestone = {
          days: mDays,
          dateStr: Cal.formatGregorianDate(
            milestoneDate.getUTCFullYear(),
            milestoneDate.getUTCMonth() + 1,
            milestoneDate.getUTCDate()
          ),
          year: milestoneDate.getUTCFullYear()
        };
        break;
      }
    }

    return {
      birthDateStr,
      referenceNewYear,
      notBornYet,
      ageYMD,
      daysLivedByJan1,
      newYearsExperienced,
      nextDayMilestone,
      upcomingList
    };
  }

  return {
    pad2,
    formatDurationShort,
    countDayTypesBetween,
    breakdownMs,
    calculateCountdownToUtcMs,
    calculateNewYearCountdown,
    calculateYearProgress,
    calculateWorldNewYearStatus,
    parseIsoDate,
    diffCalendarYMD,
    calculateDateToNewYear,
    calculateNewYearAgeAndMilestones
  };
}));
