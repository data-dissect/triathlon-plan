/**
 * T027 51.5 公里三鐵課表：範本、12 週比例、星期對應。
 * 依據 output/T027/tool-spec.md（頻道設計，不是研究驗證過的課表）。瀏覽器與 Node 共用。
 */
(function () {
  const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '日'];
  const SPORT_NAMES = { swim: '游', bike: '騎', run: '跑' };

  const s = (min, strong) => ({ sport: 'swim', min, strong: !!strong });
  const b = (min, strong) => ({ sport: 'bike', min, strong: !!strong });
  const r = (min, strong) => ({ sport: 'run', min, strong: !!strong });
  const day = (...parts) => ({ brick: false, parts });
  const brick = (...parts) => ({ brick: true, parts });

  /** 建構週範本（分鐘）。順序即「照順序放進勾選的日子」的順序。 */
  const TEMPLATES = {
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

  const WEEK_PERCENT = [70, 80, 90, 60, 90, 100, 100, 65, 100, 100, 60, 40];
  const EMPTY_RACE_WEEK_NOTE = '這週以休息和比賽為主';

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

  /**
   * @param {number} count 3–6
   * @param {string[]} chosen 勾選的星期
   * @param {number|null} week 1–12；null＝建構週範本（100%）
   */
  function buildWeek(count, chosen, week) {
    const template = TEMPLATES[count];
    const percent = week === null ? 100 : WEEK_PERCENT[week - 1];
    const picked = sortDays(chosen);
    const days = DAY_NAMES.map((name) => ({ day: name, brick: false, race: false, parts: [] }));
    const at = (name) => days[DAY_NAMES.indexOf(name)];
    template.sessions.forEach((session, i) => {
      const name = picked[i];
      if (!name) return;
      // 比賽週：週六休息、週日比賽，原本排在這兩天的課整堂刪掉，不補到別天
      if (week === 12 && (name === '六' || name === '日')) return;
      const target = at(name);
      target.brick = session.brick;
      target.parts = session.parts.map((p) => ({
        sport: p.sport,
        min: scaleMinutes(p.min, percent),
        strong: p.strong && (week === null || keepsStrong(week, p.sport)),
      }));
    });
    if (week === 12) at('日').race = true;
    return {
      week,
      percent,
      phase: week === null ? '建構' : phaseName(week),
      days,
      totals: sumMinutes(days),
      note: week === 12 && days.every((d) => !d.parts.length) ? EMPTY_RACE_WEEK_NOTE : '',
    };
  }

  function buildPlan(count, chosen) {
    return WEEK_PERCENT.map((_, i) => buildWeek(count, chosen, i + 1));
  }

  /** 兩堂「強」是否落在相鄰兩天（含週日接下週一）。回傳 [['二','三'], …] */
  function adjacentStrongDays(count, chosen) {
    const idx = buildWeek(count, chosen, null)
      .days.map((d, i) => (d.parts.some((p) => p.strong) ? i : -1))
      .filter((i) => i >= 0);
    const pairs = [];
    for (const i of idx) {
      const next = (i + 1) % 7;
      if (idx.includes(next)) pairs.push([DAY_NAMES[i], DAY_NAMES[next]]);
    }
    return pairs;
  }

  function validateDays(count, chosen) {
    if (!TEMPLATES[count]) return { ok: false, message: '每週天數只能選 3、4、5、6。' };
    const n = sortDays(chosen).length;
    if (n !== count) return { ok: false, message: `請勾滿 ${count} 天，目前勾了 ${n} 天。` };
    return { ok: true };
  }

  function formatHm(minutes) {
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
  }

  /** 畫面與 Excel 共用的每日文字 */
  function dayLines(d) {
    if (d.race) return ['比賽', '51.5 公里'];
    if (!d.parts.length) return ['休息'];
    return d.parts.map((p, i) => {
      const arrow = d.brick && i > 0 ? '→ 接' : '';
      return `${arrow}${SPORT_NAMES[p.sport]} ${p.min} 分${p.strong ? '・強' : ''}`;
    });
  }

  function dayKind(d) {
    if (d.race) return 'race';
    if (!d.parts.length) return 'rest';
    if (d.parts.some((p) => p.strong)) return 'quality';
    if (d.brick) return 'long';
    return 'easy';
  }

  function weekLines(w) {
    const lines = [`第 ${w.week} 週`, w.week === 12 ? `${w.phase}（${w.percent}%＋比賽）` : `${w.phase}（${w.percent}%）`];
    if (w.note) lines.push(w.note);
    return lines;
  }

  function totalText(w) {
    return w.week === 12 ? `${formatHm(w.totals.total)}＋比賽` : formatHm(w.totals.total);
  }

  const api = {
    DAY_NAMES,
    TEMPLATES,
    WEEK_PERCENT,
    EMPTY_RACE_WEEK_NOTE,
    scaleMinutes,
    buildWeek,
    buildPlan,
    adjacentStrongDays,
    validateDays,
    formatHm,
    dayLines,
    dayKind,
    weekLines,
    totalText,
    sortDays,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.TriCalc = api;
})();
