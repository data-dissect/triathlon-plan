/**
 * T027 三鐵課表：51.5／113／226 範本、12 週比例、星期對應。
 * 51.5 依據 output/T027/tool-spec.md；113／226 依據 data/clean/T027/notes.md 第 17 節。
 * 全部是頻道換算與設計，不是研究驗證過的課表。瀏覽器與 Node 共用。
 */
(function () {
  const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '日'];
  const SPORT_NAMES = { swim: '游', bike: '騎', run: '跑' };
  const DISTANCE_IDS = ['51.5', '113', '226'];

  const s = (min, strong) => ({ sport: 'swim', min, strong: !!strong });
  const b = (min, strong) => ({ sport: 'bike', min, strong: !!strong });
  const r = (min, strong) => ({ sport: 'run', min, strong: !!strong });
  const day = (...parts) => ({ brick: false, parts });
  const brick = (...parts) => ({ brick: true, parts });

  const TEMPLATES_515 = {
    3: {
      days: ['二', '四', '六'],
      sessions: [day(s(45), r(40, true)), day(b(60, true)), brick(b(90), r(20))],
    },
    4: {
      days: ['二', '四', '六', '日'],
      sessions: [day(s(45), r(40, true)), day(b(60, true)), brick(b(90), r(15)), day(s(40), r(50))],
    },
    5: {
      days: ['二', '三', '四', '六', '日'],
      sessions: [day(r(40, true)), day(s(45)), day(b(60, true)), brick(b(100), r(15)), day(s(40), r(55))],
    },
    6: {
      days: ['二', '三', '四', '五', '六', '日'],
      sessions: [day(r(45, true)), day(s(45), b(45)), day(b(60, true)), day(s(45)), brick(b(110), r(15)), day(r(65))],
    },
  };

  const TEMPLATES_113 = {
    4: {
      days: ['二', '四', '六', '日'],
      sessions: [day(s(50), r(45, true)), day(b(70, true), s(40)), brick(b(165), r(20)), day(r(85))],
    },
    5: {
      days: ['二', '三', '四', '六', '日'],
      sessions: [day(r(50, true)), day(s(60)), day(b(65, true)), brick(b(180), r(30)), day(r(80), s(40))],
    },
    6: {
      days: ['二', '三', '四', '五', '六', '日'],
      sessions: [day(r(55, true)), day(s(60)), day(b(75, true)), day(s(50)), brick(b(180), r(25)), day(r(90))],
    },
  };

  const TEMPLATES_226 = {
    5: {
      days: ['二', '三', '四', '六', '日'],
      sessions: [day(s(60), r(55, true)), day(s(70)), day(b(75, true), r(40)), brick(b(300), r(15)), day(r(140))],
    },
    6: {
      days: ['二', '三', '四', '五', '六', '日'],
      sessions: [day(r(60, true)), day(s(65), r(40)), day(b(85, true)), day(s(65)), brick(b(300), r(15)), day(r(140))],
    },
  };

  const DISTANCES = {
    '51.5': {
      id: '51.5',
      kmLabel: '51.5 公里',
      planName: '51.5 公里三鐵 12 週課表',
      counts: [3, 4, 5, 6],
      defaultCount: 3,
      templates: TEMPLATES_515,
      weekPercent: [70, 80, 90, 60, 90, 100, 100, 65, 100, 100, 60, 40],
      dropWeekendOnRaceWeek: true,
      needsPrereq: false,
      prereq: '',
    },
    113: {
      id: '113',
      kmLabel: '113 公里',
      planName: '113 公里三鐵 12 週課表',
      counts: [4, 5, 6],
      defaultCount: 4,
      templates: TEMPLATES_113,
      weekPercent: [65, 75, 90, 60, 90, 95, 100, 65, 95, 80, 55, 35],
      dropWeekendOnRaceWeek: false,
      needsPrereq: true,
      prereq: '游 1,400 公尺（可休息）、騎 2 小時、跑 60 分，分開天',
    },
    226: {
      id: '226',
      kmLabel: '226 公里',
      planName: '226 公里賽前最後 12 週',
      counts: [5, 6],
      defaultCount: 5,
      templates: TEMPLATES_226,
      weekPercent: [65, 75, 85, 50, 90, 95, 100, 50, 80, 80, 60, 25],
      dropWeekendOnRaceWeek: false,
      needsPrereq: true,
      prereq: '游 2,600 公尺（可休息）、騎 3 小時 15 分、跑 90 分，分開天',
    },
  };

  /** 51.5 建構週範本（分鐘）。保留舊欄位，方便既有測試對 51.5。 */
  const TEMPLATES = TEMPLATES_515;
  const WEEK_PERCENT = DISTANCES['51.5'].weekPercent;
  const EMPTY_RACE_WEEK_NOTE = '這週以休息和比賽為主';
  const RACE_EVE_MAX_MIN = 20;
  const RACE_WEEK_SHORT_MAX = 30;
  const RACE_WEEK_DAY_MAX = 75;
  const RACE_WEEK_FRI_MAX = 45;
  const RACE_WEEK_MIN = 140;
  const RACE_WEEK_MAX = 205;
  const RACE_TARGETS = {
    113: { 4: 175, 5: 185, 6: 190 },
    226: { 5: 200, 6: 195 },
  };
  const RACE_SPORT_TARGETS = {
    113: {
      4: { swim: 35, bike: 85, run: 55 },
      5: { swim: 35, bike: 90, run: 60 },
      6: { swim: 40, bike: 90, run: 60 },
    },
    226: {
      5: { swim: 35, bike: 95, run: 70 },
      6: { swim: 30, bike: 95, run: 70 },
    },
  };

  function distanceSpec(distance) {
    return DISTANCES[distance] || null;
  }

  function templatesFor(distance) {
    const spec = distanceSpec(distance);
    return spec ? spec.templates : null;
  }

  function weekPercentFor(distance) {
    const spec = distanceSpec(distance);
    return spec ? spec.weekPercent : null;
  }

  /** 建構週分鐘 × 比例，四捨五入到 5 分鐘（中間值往上），每堂最少 10 分鐘。用整數算，避免浮點誤差。 */
  function scaleMinutes(base, percent) {
    return Math.max(10, Math.floor((base * percent + 250) / 500) * 5);
  }

  /** 第 1–2、12 週沒有「強」；第 4、8 週只留騎車強。 */
  function keepsStrong(week, sport) {
    if (week <= 2 || week === 12) return false;
    if (week === 4 || week === 8) return sport === 'bike';
    return true;
  }

  function phaseName(week) {
    if (week === 4 || week === 8) return '恢復';
    if (week === 11) return '減量';
    if (week === 12) return '比賽週';
    return '建構';
  }

  function sortDays(days) {
    return DAY_NAMES.filter((d) => days.includes(d));
  }

  function sumMinutes(days) {
    const t = { swim: 0, bike: 0, run: 0, total: 0 };
    for (const d of days) {
      for (const p of d.parts) {
        t[p.sport] += p.min;
        t.total += p.min;
      }
    }
    return t;
  }

  function dayMinutes(d) {
    return d.parts.reduce((sum, p) => sum + p.min, 0);
  }

  function raceDayCap(name) {
    return name === '五' ? RACE_WEEK_FRI_MAX : RACE_WEEK_DAY_MAX;
  }

  function fullWeekMinutes(distance, count) {
    return DISTANCES[distance].templates[count].sessions.reduce(
      (sum, session) => sum + session.parts.reduce((s, p) => s + p.min, 0),
      0
    );
  }

  function sportMinutes(days, sport) {
    return days.reduce((sum, d) => sum + d.parts.filter((p) => p.sport === sport).reduce((s, p) => s + p.min, 0), 0);
  }

  function pickRaceDay(trainable, days, sport) {
    const ranked = trainable
      .map((name) => days[DAY_NAMES.indexOf(name)])
      .filter((d) => d.parts.length < 2 && !d.parts.some((p) => p.sport === sport) && dayMinutes(d) + 10 <= raceDayCap(d.day))
      .sort((a, b) => {
        const fri = (a.day === '五') - (b.day === '五');
        if (fri) return fri;
        if (a.parts.length !== b.parts.length) return a.parts.length - b.parts.length;
        return dayMinutes(a) - dayMinutes(b);
      });
    return ranked[0] || null;
  }

  /** 113／226 比賽週：獨立排短課。三項都要有；每日最多兩項且不重複；賽前一天休息。 */
  function fillLongRaceWeek(days, picked, distance, count) {
    for (const d of days) {
      d.brick = false;
      d.parts = [];
      d.race = false;
    }
    const trainable = sortDays(picked).filter((name) => name !== '六' && name !== '日');
    if (!trainable.length) return;
    const sportTarget = { ...RACE_SPORT_TARGETS[distance][count] };
    const capacity = trainable.reduce((sum, name) => sum + raceDayCap(name), 0);
    const notesTarget = RACE_TARGETS[distance][count];
    const goal = Math.min(notesTarget, capacity, RACE_WEEK_MAX);
    const sports = ['bike', 'run', 'swim'];
    const byTarget = sports.slice().sort((a, b) => sportTarget[b] - sportTarget[a]);
    for (const sport of byTarget) {
      const empty = trainable
        .map((name) => days[DAY_NAMES.indexOf(name)])
        .filter((d) => !d.parts.length && 10 <= raceDayCap(d.day))
        .sort((a, b) => (a.day === '五') - (b.day === '五'))[0];
      const day = empty || pickRaceDay(trainable, days, sport);
      if (!day) continue;
      day.parts.push({ sport, min: 10, strong: false });
    }
    for (const d of trainable.map((name) => days[DAY_NAMES.indexOf(name)])) {
      if (d.parts.length !== 2 || !d.parts.some((p) => p.sport === 'bike')) continue;
      const extra = d.parts.find((p) => p.sport !== 'bike');
      const host = trainable
        .map((name) => days[DAY_NAMES.indexOf(name)])
        .find((other) => other !== d && other.parts.length === 1 && other.parts[0].sport !== 'bike' && dayMinutes(other) + extra.min <= raceDayCap(other.day));
      if (!host) continue;
      d.parts = d.parts.filter((p) => p.sport === 'bike');
      host.parts.push(extra);
    }
    const grow = () => {
      let best = null;
      for (const d of trainable.map((name) => days[DAY_NAMES.indexOf(name)])) {
        const room = raceDayCap(d.day) - dayMinutes(d);
        if (room < 5) continue;
        for (const p of d.parts) {
          const gap = sportTarget[p.sport] - sportMinutes(days, p.sport);
          const score = gap * 10 + (d.day === '五' ? -20 : 0) + room;
          if (!best || score > best.score) best = { part: p, score, room };
        }
      }
      if (!best) return false;
      best.part.min += 5;
      return true;
    };
    const addSlot = () => {
      const missing = sports
        .map((sport) => ({ sport, gap: sportTarget[sport] - sportMinutes(days, sport) }))
        .sort((a, b) => b.gap - a.gap);
      for (const { sport, gap } of missing) {
        if (gap < 10 && sportMinutes(days, sport) > 0) continue;
        const day = pickRaceDay(trainable, days, sport);
        if (!day) continue;
        day.parts.push({ sport, min: 10, strong: false });
        return true;
      }
      return false;
    };
    while (sumMinutes(days).total < goal) {
      if (grow()) continue;
      if (sumMinutes(days).total + 10 <= goal && addSlot()) continue;
      break;
    }
    for (const d of days) {
      d.parts.sort((a, b) => sports.indexOf(a.sport) - sports.indexOf(b.sport) || b.min - a.min);
    }
  }

  function parseBuildArgs(a, b, c, d) {
    if (typeof a === 'string' && DISTANCES[a]) {
      return { distance: a, count: b, chosen: c, week: d };
    }
    return { distance: '51.5', count: a, chosen: b, week: c };
  }

  /**
   * 51.5：buildWeek(count, chosen, week)
   * 任一距離：buildWeek(distance, count, chosen, week)
   * week 為 null＝建構週範本（100%）
   */
  function buildWeek(a, b, c, d) {
    const { distance, count, chosen, week } = parseBuildArgs(a, b, c, d);
    const spec = DISTANCES[distance];
    const template = spec.templates[count];
    const percent = week === null ? 100 : spec.weekPercent[week - 1];
    const picked = sortDays(chosen);
    const days = DAY_NAMES.map((name) => ({ day: name, brick: false, race: false, parts: [] }));
    const at = (name) => days[DAY_NAMES.indexOf(name)];
    template.sessions.forEach((session, i) => {
      const name = picked[i];
      if (!name) return;
      // 51.5 比賽週：週六休息、週日比賽，原本排在這兩天的課整堂刪掉，不補到別天
      if (week === 12 && spec.dropWeekendOnRaceWeek && (name === '六' || name === '日')) return;
      const target = at(name);
      target.brick = session.brick;
      target.parts = session.parts.map((p) => ({
        sport: p.sport,
        min: scaleMinutes(p.min, percent),
        strong: p.strong && (week === null || keepsStrong(week, p.sport)),
      }));
    });
    if (week === 12 && !spec.dropWeekendOnRaceWeek) fillLongRaceWeek(days, picked, distance, count);
    if (week === 12) {
      at('六').parts = [];
      at('六').brick = false;
      at('日').parts = [];
      at('日').brick = false;
      at('日').race = true;
    }
    const totals = sumMinutes(days);
    const fullTotal = fullWeekMinutes(distance, count);
    const displayPercent =
      distance === '51.5' || week === null ? percent : Math.round((totals.total / fullTotal) * 100);
    const shortRaceWeek =
      week === 12 && !spec.dropWeekendOnRaceWeek && totals.total < RACE_WEEK_MIN
        ? `這組日子比賽週只有 ${totals.total} 分，低於約 140 分，因為可練的平日放不下；三項仍盡量排齊。`
        : '';
    return {
      distance,
      week,
      percent,
      displayPercent,
      phase: week === null ? '建構' : phaseName(week),
      days,
      totals,
      note:
        week === 12 && days.every((d) => !d.parts.length)
          ? EMPTY_RACE_WEEK_NOTE
          : week === 12 && !spec.dropWeekendOnRaceWeek
            ? ['比賽週刻意減量，屬頻道設計', shortRaceWeek].filter(Boolean).join(' ')
            : '',
    };
  }

  function buildPlan(a, b, c) {
    const distance = typeof a === 'string' && DISTANCES[a] ? a : '51.5';
    const count = distance === a ? b : a;
    const chosen = distance === a ? c : b;
    return weekPercentFor(distance).map((_, i) => buildWeek(distance, count, chosen, i + 1));
  }

  /** 兩堂「強」是否落在相鄰兩天（含週日接下週一）。回傳 [['二','三'], …] */
  function adjacentStrongDays(a, b, c) {
    const distance = typeof a === 'string' && DISTANCES[a] ? a : '51.5';
    const count = distance === a ? b : a;
    const chosen = distance === a ? c : b;
    const idx = buildWeek(distance, count, chosen, null)
      .days.map((d, i) => (d.parts.some((p) => p.strong) ? i : -1))
      .filter((i) => i >= 0);
    const pairs = [];
    for (const i of idx) {
      const next = (i + 1) % 7;
      if (idx.includes(next)) pairs.push([DAY_NAMES[i], DAY_NAMES[next]]);
    }
    return pairs;
  }

  function validateDays(a, b, c) {
    const distance = typeof a === 'string' && DISTANCES[a] ? a : '51.5';
    const count = distance === a ? b : a;
    const chosen = distance === a ? c : b;
    const spec = DISTANCES[distance];
    if (!spec) return { ok: false, message: '距離只能選 51.5、113、226。' };
    if (!spec.templates[count]) {
      if (distance === '113') return { ok: false, message: '113 公里每週天數只能選 4、5、6。' };
      if (distance === '226') return { ok: false, message: '226 公里每週天數只能選 5、6。' };
      return { ok: false, message: '每週天數只能選 3、4、5、6。' };
    }
    const n = sortDays(chosen).length;
    if (n !== count) return { ok: false, message: `請勾滿 ${count} 天，目前勾了 ${n} 天。` };
    return { ok: true };
  }

  function canBuildPlan(distance, prereqChecked) {
    const spec = DISTANCES[distance];
    if (!spec) return { ok: false, message: '距離只能選 51.5、113、226。' };
    if (spec.needsPrereq && !prereqChecked) {
      return {
        ok: false,
        message: `${spec.kmLabel} 要先勾選已經做得到：${spec.prereq}。還沒做到的話，先練 51.5，或改比晚一點的比賽。`,
      };
    }
    return { ok: true };
  }

  function formatHm(minutes) {
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
  }

  /** 畫面與 Excel 共用的每日文字。intensityZones 有值時，在輕鬆／強旁附估計配速、瓦數或心率。 */
  function dayLines(d, distance, intensityZones) {
    const km = (DISTANCES[distance] || DISTANCES['51.5']).kmLabel;
    if (d.race) return ['比賽', km];
    if (!d.parts.length) return ['休息'];
    const intensity =
      intensityZones &&
      (typeof TriIntensity !== 'undefined'
        ? TriIntensity
        : typeof require === 'function'
          ? require('./intensity.js')
          : null);
    const lines = [];
    d.parts.forEach((p, i) => {
      const arrow = d.brick && i > 0 ? '→ 接' : '';
      lines.push(`${arrow}${SPORT_NAMES[p.sport]} ${p.min} 分${p.strong ? '・強' : ''}`);
      if (intensity && intensityZones) {
        lines.push(...intensity.sessionIntensityLines(p, d, i, intensityZones));
      }
    });
    return lines;
  }

  function dayKind(d) {
    if (d.race) return 'race';
    if (!d.parts.length) return 'rest';
    if (d.parts.some((p) => p.strong)) return 'quality';
    if (d.brick) return 'long';
    return 'easy';
  }

  function weekLines(w) {
    const pct = w.displayPercent ?? w.percent;
    const lines = [`第 ${w.week} 週`, w.week === 12 ? `${w.phase}（${pct}%＋比賽）` : `${w.phase}（${pct}%）`];
    if (w.note) lines.push(w.note);
    return lines;
  }

  function totalText(w) {
    return w.week === 12 ? `${formatHm(w.totals.total)}＋比賽` : formatHm(w.totals.total);
  }

  function planAverageMinutes(distance, count, chosen) {
    const plan = buildPlan(distance, count, chosen);
    return plan.reduce((sum, w) => sum + w.totals.total, 0) / plan.length;
  }

  const api = {
    DAY_NAMES,
    DISTANCE_IDS,
    DISTANCES,
    TEMPLATES,
    WEEK_PERCENT,
    EMPTY_RACE_WEEK_NOTE,
    RACE_EVE_MAX_MIN,
    RACE_WEEK_SHORT_MAX,
    RACE_WEEK_DAY_MAX,
    RACE_WEEK_FRI_MAX,
    RACE_WEEK_MIN,
    RACE_WEEK_MAX,
    RACE_TARGETS,
    fullWeekMinutes,
    distanceSpec,
    templatesFor,
    weekPercentFor,
    scaleMinutes,
    buildWeek,
    buildPlan,
    adjacentStrongDays,
    validateDays,
    canBuildPlan,
    formatHm,
    dayLines,
    dayKind,
    weekLines,
    totalText,
    sortDays,
    planAverageMinutes,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.TriCalc = api;
})();
