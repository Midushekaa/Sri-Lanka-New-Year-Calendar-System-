/**
 * New Year Calculator - Main Interactive Application Controller
 */
(function () {
  'use strict';

  const Cal = window.NewYearCalendars;
  const SL = window.SriLankaCalendar;
  const Calc = window.NewYearCalculators;
  const Fireworks = window.NewYearFireworks;

  const STORAGE_KEY = 'ny_calc_srilanka_prefs_v1';

  const state = {
    theme: 'dark',
    timeZone: SL.SL_TIMEZONE,
    activeTab: 'countdown',
    targetMode: 'gregorian', // 'gregorian' | 'avurudu' | 'poya' | 'custom'
    customYear: 2030,
    customEvent: 'jan1',
    calYear: 2026,
    calMonth: 12,
    selectedIso: null,
    slFilter: 'all',
    traditionYear: 2027,
    lastCelebratedKey: null
  };

  function el(id) {
    return document.getElementById(id);
  }

  function formatNumber(n) {
    return Number(n).toLocaleString('en-US');
  }

  function showToast(msg) {
    const toast = el('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.theme === 'light' || saved.theme === 'dark') state.theme = saved.theme;
      if (saved.timeZone && Cal.isValidTimeZone(saved.timeZone)) state.timeZone = saved.timeZone;
      if (saved.birthDate && el('age-birth-date')) el('age-birth-date').value = saved.birthDate;
    } catch (_) {
      // Ignore storage errors
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        theme: state.theme,
        timeZone: state.timeZone,
        birthDate: el('age-birth-date') ? el('age-birth-date').value : '1997-05-15'
      }));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const icon = el('theme-icon');
    if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  function populateTimeZones() {
    const select = el('timezone-select');
    if (!select) return;
    const localTz = Cal.getLocalTimeZone();
    const seen = new Set();
    const options = [];

    // Always put Sri Lanka Standard Time first as the base system
    options.push({ id: SL.SL_TIMEZONE, label: '🇱🇰 Colombo, Sri Lanka (SLST)' });
    seen.add(SL.SL_TIMEZONE);

    if (localTz && !seen.has(localTz)) {
      options.push({ id: localTz, label: `📍 Local (${localTz})` });
      seen.add(localTz);
    }

    for (let i = 0; i < Cal.CURATED_TIMEZONES.length; i += 1) {
      const tz = Cal.CURATED_TIMEZONES[i];
      if (!seen.has(tz.id)) {
        options.push({ id: tz.id, label: `${tz.city} (${tz.id})` });
        seen.add(tz.id);
      }
    }

    select.innerHTML = '';
    for (let i = 0; i < options.length; i += 1) {
      const opt = document.createElement('option');
      opt.value = options[i].id;
      opt.textContent = options[i].label;
      select.appendChild(opt);
    }
    select.value = state.timeZone;
  }

  function getActiveCountdownTarget(nowDate) {
    const localParts = Cal.getZonedParts(nowDate, state.timeZone);
    const offsetLabel = Cal.getTimeZoneOffsetLabel(nowDate, state.timeZone);

    if (state.targetMode === 'avurudu') {
      const av = SL.getNextAluthAvurudu(nowDate, state.timeZone);
      return {
        key: `avurudu-${av.year}-${state.timeZone}`,
        targetYear: av.year,
        targetUtcMs: av.targetUtcMs,
        badge: `${state.timeZone} · ${offsetLabel}`,
        heading: `Aluth Avurudu ${av.year}`,
        subtitle: `${av.weekday}, April 14, ${av.year} · Saka ${av.sakaYear} · Sinhala & Tamil New Year`
      };
    }

    if (state.targetMode === 'poya') {
      const poya = SL.getNextPoyaDay(nowDate);
      if (poya) {
        return {
          key: `poya-${poya.date}`,
          targetYear: poya.year,
          targetUtcMs: poya.targetUtcMs,
          badge: `Sri Lanka SLST · UTC+05:30`,
          heading: poya.name,
          subtitle: `${poya.weekday}, ${Cal.formatGregorianDate(poya.year, poya.month, poya.day)} · Full Moon Poya Day`
        };
      }
    }

    if (state.targetMode === 'custom') {
      const yr = Math.min(2150, Math.max(1900, Number(state.customYear) || 2030));
      const isApr = state.customEvent === 'apr14';
      const m = isApr ? 4 : 1;
      const d = isApr ? 14 : 1;
      const utcMs = Cal.zonedWallTimeToUtcMs(yr, m, d, 0, 0, 0, state.timeZone);
      const weekday = Cal.getWeekdayName(yr, m, d);
      return {
        key: `custom-${yr}-${m}-${d}-${state.timeZone}`,
        targetYear: yr,
        targetUtcMs: utcMs,
        badge: `${state.timeZone} · ${offsetLabel}`,
        heading: isApr ? `Aluth Avurudu ${yr}` : `New Year ${yr}`,
        subtitle: `${weekday}, ${Cal.MONTHS_LONG[m - 1]} ${d}, ${yr} at 00:00:00`
      };
    }

    // Default: Gregorian Next New Year
    const nextYear = localParts.year + 1;
    const utcMs = Cal.zonedWallTimeToUtcMs(nextYear, 1, 1, 0, 0, 0, state.timeZone);
    const weekday = Cal.getWeekdayName(nextYear, 1, 1);
    return {
      key: `gregorian-${nextYear}-${state.timeZone}`,
      targetYear: nextYear,
      targetUtcMs: utcMs,
      badge: `${state.timeZone} · ${offsetLabel}`,
      heading: `Countdown to ${nextYear}`,
      subtitle: `${weekday}, January 1, ${nextYear} at 00:00:00`
    };
  }

  function renderCountdownAndProgress(nowDate) {
    const target = getActiveCountdownTarget(nowDate);
    const cd = Calc.calculateCountdownToUtcMs(nowDate, target.targetUtcMs);

    el('countdown-badge').textContent = target.badge;
    if (cd.isNewYearDay && state.targetMode !== 'custom') {
      el('countdown-heading').textContent = `Happy ${target.heading}!`;
      el('countdown-sub').textContent = `Celebration in progress (${target.subtitle})`;
      if (state.lastCelebratedKey !== target.key) {
        state.lastCelebratedKey = target.key;
        Fireworks.launch(6);
      }
    } else if (cd.isPast) {
      el('countdown-heading').textContent = `Time Since ${target.heading}`;
      el('countdown-sub').textContent = `${target.subtitle} (Elapsed)`;
    } else {
      el('countdown-heading').textContent = target.heading;
      el('countdown-sub').textContent = target.subtitle;
    }

    el('cd-days').textContent = String(cd.days).padStart(2, '0');
    el('cd-hours').textContent = Calc.pad2(cd.hours);
    el('cd-minutes').textContent = Calc.pad2(cd.minutes);
    el('cd-seconds').textContent = Calc.pad2(cd.seconds);

    el('cd-weeks-extra').textContent = `${formatNumber(cd.weeks)}w ${cd.extraDays}d`;
    el('cd-total-hours').textContent = formatNumber(cd.totalHours);
    el('cd-total-minutes').textContent = formatNumber(cd.totalMinutes);
    el('cd-total-seconds').textContent = formatNumber(cd.totalSeconds);

    // Header B.E. / Saka badge in SLST
    const slParts = Cal.getZonedParts(nowDate, SL.SL_TIMEZONE);
    const beYear = SL.getBuddhistEraYear(slParts.year, slParts.month, slParts.day);
    const sakaYear = SL.getSakaYear(slParts.year, slParts.month, slParts.day);
    el('header-era-badge').textContent = `B.E. ${beYear} · Saka ${sakaYear}`;
    if (el('sl-be-year')) el('sl-be-year').textContent = `${beYear} B.E.`;
    if (el('sl-saka-year')) el('sl-saka-year').textContent = String(sakaYear);

    // Year Progress
    const prog = Calc.calculateYearProgress(nowDate, state.timeZone);
    el('prog-subtitle').textContent = `${prog.currentYear} · ${Cal.MONTHS_SHORT[prog.localParts.month - 1]} ${prog.localParts.day} (${prog.offsetLabel})`;
    el('prog-leap-badge').textContent = prog.isLeap ? 'Leap Year (366d)' : 'Common Year (365d)';
    el('prog-pct-done').textContent = `${prog.percentCompleted.toFixed(2)}% completed`;
    el('prog-pct-left').textContent = `${prog.percentRemaining.toFixed(2)}% left`;
    el('prog-fill').style.width = `${prog.percentCompleted.toFixed(2)}%`;
    el('prog-track').setAttribute('aria-valuenow', prog.percentCompleted.toFixed(1));
    el('prog-day-of-year').textContent = `${prog.dayOfYear} / ${prog.totalDaysInYear}`;
    el('prog-days-left').textContent = String(prog.daysRemainingAfterToday);
    el('prog-sl-workdays').textContent = String(prog.slWorkingDaysRemaining);
    el('prog-weekends').textContent = String(prog.weekendsRemaining);
    el('prog-sl-note').textContent = prog.slWeekdayHolidaysRemaining > 0
      ? `Includes ${prog.slWeekdayHolidaysRemaining} Sri Lankan weekday Poya/Public holiday(s) deducted from remaining Mon–Fri days.`
      : `Mon–Fri working days remaining in ${prog.currentYear} (Sri Lankan calendar).`;

    // World Tracker
    const worldYear = prog.nextYear;
    el('world-target-label').textContent = `Target: Jan 1, ${worldYear}`;
    const wave = Calc.calculateWorldNewYearStatus(nowDate, worldYear);
    const grid = el('world-tracker-grid');
    grid.innerHTML = wave.map((w) => {
      const activeCls = w.id === state.timeZone ? ' is-active' : '';
      const slCls = w.id === SL.SL_TIMEZONE ? ' is-sl' : '';
      return `
        <button type="button" class="world-card${activeCls}${slCls}" data-pick-tz="${w.id}" title="Switch active timezone to ${w.city}">
          <div class="world-top">
            <span class="world-city">${w.city}</span>
            <span class="world-time">${w.localTimeStr}</span>
          </div>
          <div class="world-meta">
            <span>${w.localDateStr} (${w.offsetLabel})</span>
            <strong>${w.statusLabel}</strong>
          </div>
        </button>
      `;
    }).join('');
  }

  function renderQuickMilestones(nowDate) {
    const container = el('sl-quick-milestones');
    if (!container) return;

    const slParts = Cal.getZonedParts(nowDate, SL.SL_TIMEZONE);
    const todayIso = `${slParts.year}-${Calc.pad2(slParts.month)}-${Calc.pad2(slParts.day)}`;
    const nextAv = SL.getNextAluthAvurudu(nowDate, SL.SL_TIMEZONE);
    const nextPoya = SL.getNextPoyaDay(nowDate);

    if (el('sl-next-avurudu-short')) {
      el('sl-next-avurudu-short').textContent = `Apr 14, ${nextAv.year}`;
    }

    const items = [];
    if (nextPoya) {
      const cd = Calc.calculateCountdownToUtcMs(nowDate, nextPoya.targetUtcMs);
      items.push({
        title: nextPoya.name,
        sub: `${nextPoya.weekday}, ${Cal.formatGregorianDate(nextPoya.year, nextPoya.month, nextPoya.day)}`,
        badge: cd.isPast ? 'Today' : `${cd.days}d ${cd.hours}h`
      });
    }

    const avCd = Calc.calculateCountdownToUtcMs(nowDate, nextAv.targetUtcMs);
    items.push({
      title: `Aluth Avurudu ${nextAv.year} (Saka ${nextAv.sakaYear})`,
      sub: `${nextAv.weekday}, April 14, ${nextAv.year} · Day prior Apr 13`,
      badge: `${avCd.days}d ${avCd.hours}h`
    });

    // Next upcoming non-poya holiday in 2026/2027
    const allYears = SL.getSupportedYears();
    let nextHoliday = null;
    for (let y = 0; y < allYears.length && !nextHoliday; y += 1) {
      const list = SL.getHolidaysForYear(allYears[y]);
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].date >= todayIso && list[i].category !== 'poya') {
          nextHoliday = list[i];
          break;
        }
      }
    }
    if (nextHoliday) {
      const [hy, hm, hd] = nextHoliday.date.split('-').map(Number);
      const hUtc = Cal.zonedWallTimeToUtcMs(hy, hm, hd, 0, 0, 0, SL.SL_TIMEZONE);
      const hCd = Calc.calculateCountdownToUtcMs(nowDate, hUtc);
      items.push({
        title: nextHoliday.name,
        sub: `${Cal.getWeekdayName(hy, hm, hd)}, ${Cal.formatGregorianDate(hy, hm, hd)} · ${nextHoliday.types.join(', ')}`,
        badge: hCd.isPast ? 'Today' : `${hCd.days}d ${hCd.hours}h`
      });
    }

    container.innerHTML = items.map((item) => `
      <div class="milestone-item">
        <div>
          <strong>${item.title}</strong>
          <small>${item.sub}</small>
        </div>
        <span class="milestone-badge">${item.badge}</span>
      </div>
    `).join('');
  }

  function renderSriLankaCalendar() {
    const nowDate = new Date();
    const slParts = Cal.getZonedParts(nowDate, SL.SL_TIMEZONE);
    const todayIso = `${slParts.year}-${Calc.pad2(slParts.month)}-${Calc.pad2(slParts.day)}`;

    const monthSelect = el('cal-month-select');
    const yearSelect = el('cal-year-select');
    if (monthSelect && monthSelect.options.length === 0) {
      Cal.MONTHS_LONG.forEach((mName, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx + 1);
        opt.textContent = mName;
        monthSelect.appendChild(opt);
      });
    }
    if (monthSelect) monthSelect.value = String(state.calMonth);
    if (yearSelect) yearSelect.value = String(state.calYear);

    const cells = SL.buildMonthGrid(state.calYear, state.calMonth);
    const grid = el('sl-month-grid');
    grid.innerHTML = cells.map((cell) => {
      if (cell.empty) {
        return '<div class="cal-cell empty" aria-hidden="true"></div>';
      }
      const classes = ['cal-cell'];
      if (cell.isWeekend) classes.push('weekend');
      if (cell.iso === todayIso) classes.push('today');
      if (cell.iso === state.selectedIso) classes.push('selected');
      if (cell.holiday) {
        classes.push('has-holiday');
        classes.push(`cat-${cell.holiday.category}`);
      }
      const marker = cell.holiday
        ? (cell.holiday.category === 'poya' ? '🌕 Poya' : cell.holiday.category === 'avurudu' ? '☀ Avurudu' : '★ Holiday')
        : '';
      return `
        <button type="button" class="${classes.join(' ')}" data-cal-iso="${cell.iso}" aria-label="${cell.iso}${cell.holiday ? ' ' + cell.holiday.name : ''}">
          <span class="cal-day-num">${cell.day}</span>
          ${marker ? `<span class="cal-marker">${marker}</span>` : ''}
        </button>
      `;
    }).join('');

    // Selected day detail box
    const chosenIso = state.selectedIso && state.selectedIso.startsWith(`${state.calYear}-${Calc.pad2(state.calMonth)}`)
      ? state.selectedIso
      : `${state.calYear}-${Calc.pad2(state.calMonth)}-01`;
    const chosenCell = cells.find((c) => !c.empty && c.iso === chosenIso) || cells.find((c) => !c.empty);
    const detailBox = el('cal-selected-detail');
    if (chosenCell && detailBox) {
      const diff = Calc.calculateDateToNewYear(todayIso, chosenCell.year, chosenCell.month, chosenCell.day);
      const relLabel = diff.isSameDay
        ? 'Today (SLST)'
        : diff.isPast
          ? `${diff.totalDays} day(s) ago`
          : `In ${diff.totalDays} day(s)`;
      const holidayHtml = chosenCell.holiday
        ? `<div style="margin-top:6px;"><strong>${chosenCell.holiday.name}</strong> <span class="muted">(${chosenCell.holiday.types.join(' · ')})</span></div>`
        : `<div class="muted" style="margin-top:4px;">Regular ${chosenCell.isWeekend ? 'Weekend' : 'Working Day'} in Sri Lanka</div>`;

      detailBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong>${chosenCell.weekday}, ${Cal.formatGregorianDate(chosenCell.year, chosenCell.month, chosenCell.day)}</strong>
          <span class="mono-strong">${relLabel}</span>
        </div>
        <div class="muted" style="font-size:0.8rem;margin-top:3px;">
          Day ${chosenCell.dayOfYear} of ${Cal.daysInYear(chosenCell.year)} · Buddhist Era ${chosenCell.buddhistEra} B.E. · Saka ${chosenCell.sakaYear}
        </div>
        ${holidayHtml}
      `;
    }

    // Filterable holiday list
    const holidays = SL.getHolidaysForYear(state.calYear).filter((h) => (
      state.slFilter === 'all' ? true : h.types.includes(state.slFilter)
    ));
    el('sl-list-sub').textContent = `${state.calYear} · ${holidays.length} holiday(s) shown`;
    el('sl-holiday-list').innerHTML = holidays.map((h) => {
      const [hy, hm, hd] = h.date.split('-').map(Number);
      const isPast = h.date < todayIso;
      const diff = Calc.calculateDateToNewYear(todayIso, hy, hm, hd);
      const badgeText = diff.isSameDay ? 'Today' : isPast ? 'Passed' : `In ${diff.totalDays}d`;
      return `
        <div class="holiday-row${isPast ? ' past' : ''}">
          <div>
            <div class="holiday-date">${Cal.formatGregorianDate(hy, hm, hd)} (${Cal.getWeekdayName(hy, hm, hd).slice(0, 3)})</div>
            <div class="holiday-name">${h.name}</div>
            <div class="badge-strip">
              ${h.types.map((t) => `<span class="mini-badge${t === 'Poya' ? ' poya' : ''}">${t}</span>`).join('')}
            </div>
          </div>
          <span class="milestone-badge">${badgeText}</span>
        </div>
      `;
    }).join('');

    // Aluth Avurudu 5-year table
    const tbody = el('avurudu-schedule-body');
    if (tbody) {
      const rows = [];
      for (let yr = 2026; yr <= 2030; yr += 1) {
        const av = SL.getAluthAvuruduDate(yr);
        rows.push(`
          <tr>
            <td><strong>${av.year}</strong></td>
            <td>Apr 13, ${av.year} (${av.eveWeekday})</td>
            <td><strong>Apr 14, ${av.year} (${av.weekday})</strong></td>
            <td>Saka ${av.sakaYear}</td>
            <td>${av.buddhistEra} B.E.</td>
          </tr>
        `);
      }
      tbody.innerHTML = rows.join('');
    }
  }

  function renderCalculatorsTab() {
    const nowDate = new Date();
    const fromInput = el('diff-from-date');
    const typeSelect = el('diff-target-type');
    const yearInput = el('diff-target-year');

    if (fromInput && !fromInput.value) {
      const slParts = Cal.getZonedParts(nowDate, SL.SL_TIMEZONE);
      fromInput.value = `${slParts.year}-${Calc.pad2(slParts.month)}-${Calc.pad2(slParts.day)}`;
    }

    // 1. Date to New Year
    const isApr = typeSelect && typeSelect.value === 'apr14';
    const targetYr = Math.min(2150, Math.max(1900, Number(yearInput.value) || 2027));
    const diff = Calc.calculateDateToNewYear(fromInput.value, targetYr, isApr ? 4 : 1, isApr ? 14 : 1);
    const diffBox = el('diff-result');

    if (!diff) {
      diffBox.innerHTML = '<p class="muted">Enter a valid start date to calculate.</p>';
    } else {
      const label = isApr ? `Aluth Avurudu (Apr 14, ${diff.targetYear})` : `New Year (Jan 1, ${diff.targetYear})`;
      const headline = diff.isSameDay
        ? `Selected date IS ${label}!`
        : diff.isPast
          ? `${formatNumber(diff.totalDays)} days since ${label}`
          : `${formatNumber(diff.totalDays)} days until ${label}`;
      diffBox.innerHTML = `
        <div class="result-headline">${headline}</div>
        <div class="muted" style="font-size:0.84rem;">
          ${diff.ymd.years}y ${diff.ymd.months}m ${diff.ymd.days}d · Falls on a <strong>${diff.targetWeekday}</strong>
        </div>
        <div class="result-kpi-grid">
          <div class="kpi-tile"><span>Weeks + Days</span><strong>${diff.weeks}w ${diff.extraDays}d</strong></div>
          <div class="kpi-tile"><span>Mon–Fri Days</span><strong>${formatNumber(diff.weekdays)}</strong></div>
          <div class="kpi-tile"><span>SL Workdays</span><strong>${diff.slWorkingDays !== null ? formatNumber(diff.slWorkingDays) : '2026–27 only'}</strong></div>
          <div class="kpi-tile"><span>Weekend Days</span><strong>${formatNumber(diff.weekends)}</strong></div>
          <div class="kpi-tile"><span>Total Hours</span><strong>${formatNumber(diff.totalHours)}</strong></div>
          <div class="kpi-tile"><span>Total Minutes</span><strong>${formatNumber(diff.totalMinutes)}</strong></div>
        </div>
      `;
    }

    // 2. Age & Milestone Calculator
    const birthStr = el('age-birth-date').value;
    const refYr = Math.min(2150, Math.max(1900, Number(el('age-ref-year').value) || 2027));
    const age = Calc.calculateNewYearAgeAndMilestones(birthStr, refYr);
    const ageBox = el('age-result');

    if (!age) {
      ageBox.innerHTML = '<p class="muted">Select a valid birth date.</p>';
    } else if (age.notBornYet) {
      ageBox.innerHTML = `<p class="muted">Jan 1, ${refYr} is before the selected birth date.</p>`;
    } else {
      const milestoneText = age.nextDayMilestone
        ? `${formatNumber(age.nextDayMilestone.days)} days on ${age.nextDayMilestone.dateStr}`
        : 'All 35,000+ day milestones reached!';
      ageBox.innerHTML = `
        <div class="result-headline">Age on Jan 1, ${age.referenceNewYear}: ${age.ageYMD.years} yrs, ${age.ageYMD.months} mos, ${age.ageYMD.days} days</div>
        <div class="result-kpi-grid">
          <div class="kpi-tile"><span>New Years Celebrated</span><strong>${age.newYearsExperienced}</strong></div>
          <div class="kpi-tile"><span>Days Lived by Jan 1</span><strong>${formatNumber(age.daysLivedByJan1)}</strong></div>
          <div class="kpi-tile"><span>Next Day Milestone</span><strong>${milestoneText}</strong></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Jan 1 Year</th><th>Weekday</th><th>Your Age</th></tr></thead>
            <tbody>
              ${age.upcomingList.map((u) => `
                <tr>
                  <td><strong>${u.year}</strong>${u.isLeap ? ' (Leap)' : ''}</td>
                  <td>${u.weekday}</td>
                  <td>${u.ageLabel}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  function renderTraditionsTab() {
    const yr = Math.min(2060, Math.max(1950, Number(state.traditionYear) || 2027));
    el('trad-year-input').value = String(yr);

    const av = SL.getAluthAvuruduDate(yr);
    const globalList = Cal.getCulturalNewYears(yr);

    // Prepend Sinhala & Tamil New Year (Aluth Avurudu) prominently
    const cards = [
      {
        id: 'avurudu',
        highlight: true,
        tradition: 'Sinhala & Tamil New Year (Aluth Avurudu)',
        region: 'Sri Lanka (Colombo SLST)',
        dateText: `Apr 14, ${yr} (${av.weekday})`,
        subText: `Day Prior: Apr 13 · Saka ${av.sakaYear} · ${av.buddhistEra} B.E.`
      },
      ...globalList.map((item) => ({
        id: item.id,
        highlight: false,
        tradition: item.tradition,
        region: item.region,
        dateText: item.dates.length
          ? item.dates.map((d) => `${d.formattedGregorian} (${d.weekday.slice(0, 3)})`).join(' & ')
          : 'None in this Gregorian year',
        subText: item.note
      }))
    ];

    el('traditions-grid').innerHTML = cards.map((c) => `
      <div class="tradition-card${c.highlight ? ' highlight' : ''}">
        <span class="muted" style="font-size:0.75rem;">${c.region}</span>
        <div class="tradition-title">${c.tradition}</div>
        <div class="tradition-date">${c.dateText}</div>
        <div class="muted" style="font-size:0.8rem;">${c.subText}</div>
      </div>
    `).join('');

    const upcoming = Cal.getUpcomingGregorianNewYears(yr, 10);
    el('upcoming-years-body').innerHTML = upcoming.map((u) => {
      const avRow = SL.getAluthAvuruduDate(u.year);
      return `
        <tr>
          <td><strong>${u.year}</strong></td>
          <td>${u.weekday}</td>
          <td>${u.days} days${u.isLeap ? ' (Leap)' : ''}</td>
          <td>Apr 14 (${avRow.weekday.slice(0, 3)}) · Saka ${avRow.sakaYear}</td>
          <td>${u.zodiac.label}</td>
        </tr>
      `;
    }).join('');
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      const active = panel.id === `tab-${tabId}`;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });

    if (tabId === 'srilanka') renderSriLankaCalendar();
    if (tabId === 'calculators') renderCalculatorsTab();
    if (tabId === 'traditions') renderTraditionsTab();
  }

  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
    });

    el('timezone-select').addEventListener('change', (e) => {
      state.timeZone = e.target.value;
      savePrefs();
      tick();
    });

    el('theme-toggle-btn').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      savePrefs();
    });

    el('preview-celebration-btn').addEventListener('click', () => {
      Fireworks.launch(6);
      showToast('Happy New Year celebration preview!');
    });

    document.querySelectorAll('[data-target-mode]').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.targetMode = pill.dataset.targetMode;
        document.querySelectorAll('[data-target-mode]').forEach((p) => {
          p.classList.toggle('active', p === pill);
        });
        el('custom-year-bar').classList.toggle('hidden', state.targetMode !== 'custom');
        tick();
      });
    });

    el('custom-year-input').addEventListener('input', (e) => {
      state.customYear = Number(e.target.value) || 2030;
      tick();
    });

    el('custom-event-select').addEventListener('change', (e) => {
      state.customEvent = e.target.value;
      tick();
    });

    el('world-tracker-grid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-pick-tz]');
      if (!card) return;
      state.timeZone = card.dataset.pickTz;
      el('timezone-select').value = state.timeZone;
      savePrefs();
      tick();
      showToast(`Switched timezone to ${state.timeZone}`);
    });

    el('copy-snapshot-btn').addEventListener('click', async () => {
      const nowDate = new Date();
      const target = getActiveCountdownTarget(nowDate);
      const cd = Calc.calculateCountdownToUtcMs(nowDate, target.targetUtcMs);
      const summary = `${target.heading} (${target.badge}): ${cd.days}d ${Calc.pad2(cd.hours)}h ${Calc.pad2(cd.minutes)}m ${Calc.pad2(cd.seconds)}s remaining.`;
      try {
        await navigator.clipboard.writeText(summary);
        showToast('Countdown summary copied!');
      } catch (_) {
        showToast(summary);
      }
    });

    // Sri Lanka Calendar controls
    el('cal-month-select').addEventListener('change', (e) => {
      state.calMonth = Number(e.target.value);
      renderSriLankaCalendar();
    });
    el('cal-year-select').addEventListener('change', (e) => {
      state.calYear = Number(e.target.value);
      renderSriLankaCalendar();
    });
    el('cal-prev-month').addEventListener('click', () => {
      if (state.calMonth === 1) {
        if (state.calYear > 2026) {
          state.calYear -= 1;
          state.calMonth = 12;
        }
      } else {
        state.calMonth -= 1;
      }
      renderSriLankaCalendar();
    });
    el('cal-next-month').addEventListener('click', () => {
      if (state.calMonth === 12) {
        if (state.calYear < 2027) {
          state.calYear += 1;
          state.calMonth = 1;
        }
      } else {
        state.calMonth += 1;
      }
      renderSriLankaCalendar();
    });
    el('cal-today-btn').addEventListener('click', () => {
      const p = Cal.getZonedParts(new Date(), SL.SL_TIMEZONE);
      const supported = SL.getSupportedYears();
      state.calYear = supported.includes(p.year) ? p.year : supported[0];
      state.calMonth = p.month;
      state.selectedIso = `${state.calYear}-${Calc.pad2(state.calMonth)}-${Calc.pad2(p.day)}`;
      renderSriLankaCalendar();
    });
    el('sl-month-grid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-cal-iso]');
      if (!cell) return;
      state.selectedIso = cell.dataset.calIso;
      renderSriLankaCalendar();
    });
    document.querySelectorAll('[data-sl-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.slFilter = chip.dataset.slFilter;
        document.querySelectorAll('[data-sl-filter]').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
        renderSriLankaCalendar();
      });
    });

    // Calculators Tab bindings
    ['diff-from-date', 'diff-target-type', 'diff-target-year', 'age-birth-date', 'age-ref-year'].forEach((id) => {
      const node = el(id);
      if (node) {
        node.addEventListener('input', () => {
          savePrefs();
          renderCalculatorsTab();
        });
        node.addEventListener('change', () => {
          savePrefs();
          renderCalculatorsTab();
        });
      }
    });

    // Traditions Tab bindings
    el('trad-year-input').addEventListener('input', (e) => {
      state.traditionYear = Number(e.target.value) || 2027;
      renderTraditionsTab();
    });
    el('trad-prev-year').addEventListener('click', () => {
      state.traditionYear = Math.max(1950, state.traditionYear - 1);
      renderTraditionsTab();
    });
    el('trad-next-year').addEventListener('click', () => {
      state.traditionYear = Math.min(2060, state.traditionYear + 1);
      renderTraditionsTab();
    });
  }

  function tick() {
    const nowDate = new Date();
    renderCountdownAndProgress(nowDate);
    renderQuickMilestones(nowDate);
  }

  function init() {
    loadPrefs();
    applyTheme(state.theme);
    populateTimeZones();

    // Initialize Sri Lankan Calendar to current SLST month/year if supported (2026-2027)
    const slNow = Cal.getZonedParts(new Date(), SL.SL_TIMEZONE);
    const supported = SL.getSupportedYears();
    state.calYear = supported.includes(slNow.year) ? slNow.year : supported[0];
    state.calMonth = slNow.month;
    state.selectedIso = `${state.calYear}-${Calc.pad2(state.calMonth)}-${Calc.pad2(slNow.day)}`;
    state.traditionYear = slNow.year + 1;

    bindEvents();
    tick();
    renderSriLankaCalendar();
    renderCalculatorsTab();
    renderTraditionsTab();

    setInterval(tick, 250);
  }

  document.addEventListener('DOMContentLoaded', init);
}());
