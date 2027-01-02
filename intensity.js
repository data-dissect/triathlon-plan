/**
 * T027 三鐵課表：依個人成績換算配速、瓦數、心率（選填）。
 * 公式與區間依 data/clean/T027/notes.md 第 18 節；verify.md Round 4 已對原文核對。
 * 不引用 zb_talk_lt 那句，也不引用僅摘要列。全部是估計值，不是研究驗證過的個人處方。
 * 瀏覽器與 Node 共用。成績不寫進網址。
 */
(function () {
  const STORAGE_KEY = 'triathlon-plan-intensity';

  const LIMITS = {
    swimSec: { min: 10 * 60, max: 60 * 60, warnSlow: 30 * 60 },
    runSec: { min: 13 * 60, max: 60 * 60, warnSlow: 30 * 60 + 40 },
    wkg: { min: 0.8, max: 6.5, warnHigh: 5 },
    kg: { min: 35, max: 160 },
    ftp: { min: 50, max: 450 },
    runHrMax: { min: 120, max: 220 },
    bikeLthr: { min: 90, max: 200 },
  };

  const RUN_EASY = [0.59, 0.7];
  const RUN_STRONG = [0.83, 0.88];
  const BIKE_EASY = [0.56, 0.75];
  const BIKE_STRONG = [0.85, 0.95];
  const RUN_HR_EASY = [0.65, 0.79];
  const RUN_HR_STRONG = [0.88, 0.92];
  const BIKE_HR_EASY = [0.69, 0.83];
  const BIKE_HR_STRONG = [0.9, 1.0];
  const SWIM_EASY_ADD = [8, 10];

  function emptyToNull(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    return s === '' ? null : s;
  }

  function parseNumber(v) {
    const s = emptyToNull(v);
    if (s === null) return null;
    if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return NaN;
    return Number(s);
  }

  /** 分、秒 → 總秒。空白回 null；格式錯回 NaN。 */
  function parseClock(minRaw, secRaw) {
    const minS = emptyToNull(minRaw);
    const secS = emptyToNull(secRaw);
    if (minS === null && secS === null) return null;
    if (minS === null || secS === null) return NaN;
    if (!/^\d+$/.test(minS) || !/^\d+$/.test(secS)) return NaN;
    const min = Number(minS);
    const sec = Number(secS);
    if (sec > 59) return NaN;
    return min * 60 + sec;
  }

  function formatClock(totalSec) {
    const sec = Math.round(totalSec);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatPaceRange(fastSec, slowSec) {
    return `${formatClock(fastSec)}–${formatClock(slowSec)}`;
  }

  function roundHr(n) {
    return Math.round(n);
  }

  /** 取 5 的整數，下限進位、上限捨去；區間太窄會上下顛倒時，改取到 1 瓦。 */
  function wattsRange(ftp, pair) {
    const low = Math.ceil((ftp * pair[0]) / 5) * 5;
    const high = Math.floor((ftp * pair[1]) / 5) * 5;
    if (low <= high) return { low, high };
    return { low: Math.round(ftp * pair[0]), high: Math.round(ftp * pair[1]) };
  }

  function vdotFrom5kMinutes(t) {
    const v = 5000 / t;
    return (
      (-4.6 + 0.182258 * v + 0.000104 * v * v) /
      (0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t))
    );
  }

  function runPaceSec(vd, f) {
    const a = 0.000104;
    const b = 0.182258;
    const v = (-b + Math.sqrt(b * b + 4 * a * (4.6 + f * vd))) / (2 * a);
    return 60000 / v;
  }

  function runZones(sec5k) {
    const t = sec5k / 60;
    const vd = vdotFrom5kMinutes(t);
    return {
      vdot: vd,
      easy: {
        fast: runPaceSec(vd, RUN_EASY[1]),
        slow: runPaceSec(vd, RUN_EASY[0]),
      },
      strong: {
        fast: runPaceSec(vd, RUN_STRONG[1]),
        slow: runPaceSec(vd, RUN_STRONG[0]),
      },
    };
  }

  function swimZones(sec1000) {
    const base = sec1000 / 10;
    return {
      base,
      easySlowEnd: base + SWIM_EASY_ADD[1],
      easy: { fast: base + SWIM_EASY_ADD[0], slow: base + SWIM_EASY_ADD[1] },
    };
  }

  function bikePowerZones(ftp) {
    return {
      ftp,
      easy: wattsRange(ftp, BIKE_EASY),
      strong: wattsRange(ftp, BIKE_STRONG),
    };
  }

  function bikeWkgZones(wkg) {
    return {
      wkg,
      easy: { low: wkg * BIKE_EASY[0], high: wkg * BIKE_EASY[1] },
      strong: { low: wkg * BIKE_STRONG[0], high: wkg * BIKE_STRONG[1] },
    };
  }

  function hrRange(base, pair) {
    return { low: roundHr(base * pair[0]), high: roundHr(base * pair[1]) };
  }

  function inRange(n, lim) {
    return n >= lim.min && n <= lim.max;
  }

  function formatWkg(n) {
    return (Math.round(n * 100) / 100).toFixed(2);
  }

  /**
   * 讀表單。每一欄各自判斷，一欄讀不懂不影響其他欄。
   * 格式讀不懂（秒數超過 59、非數字、0 或負數）：該欄不算，回錯誤說明。
   * 超出一般範圍或落在提醒區間：仍計算，另回警告（notes.md 第 18.4 節）。
   */
  function parseInputs(raw) {
    const errors = [];
    const warnings = [];
    const zones = {
      swim: null,
      run: null,
      bike: null,
      runHr: null,
      bikeHr: null,
    };

    /** 回傳可用的值；空白或讀不懂回 null。unreadable 記下是不是讀不懂。 */
    const unreadable = {};
    function take(key, value, lim, badText, rangeText) {
      if (value === null) return null;
      if (!(value > 0)) {
        unreadable[key] = true;
        errors.push(badText);
        return null;
      }
      if (!inRange(value, lim)) warnings.push(`${rangeText}，請確認沒有打錯；仍照填的數字換算。`);
      return value;
    }

    const swimSec = take(
      'swim',
      parseClock(raw.swimMin, raw.swimSec),
      LIMITS.swimSec,
      '游泳 1 公里時間請填完整的分與秒，秒數 0–59，時間要大於 0。',
      '游泳 1 公里超出一般範圍 10:00–60:00'
    );
    if (swimSec !== null) {
      zones.swim = swimZones(swimSec);
      if (swimSec > LIMITS.swimSec.warnSlow) {
        warnings.push('游泳 1 公里慢於 30:00：先練技術，用感覺游，配速只當粗略參考。');
      }
    }

    const runSec = take(
      'run',
      parseClock(raw.runMin, raw.runSec),
      LIMITS.runSec,
      '跑步 5 公里時間請填完整的分與秒，秒數 0–59，時間要大於 0。',
      '跑步 5 公里超出一般範圍 13:00–60:00'
    );
    if (runSec !== null) {
      const run = runZones(runSec);
      if (run.vdot <= 0) {
        // 約 200 分鐘以上，公式得出負的 VDOT，區間會顛倒，沒有可顯示的數字
        errors.push('跑步 5 公里時間太長，公式算不出配速，請確認分與秒；先用說話測試。');
      } else {
        zones.run = run;
      }
      if (run.vdot > 0 && run.vdot < 30) {
        warnings.push('跑步 5 公里慢於約 30:40（VDOT 低於 30）：只當粗略參考，輕鬆可以跑走交替。');
      }
    }

    const ftpIn = take(
      'ftp',
      parseNumber(raw.ftp),
      LIMITS.ftp,
      '騎車 FTP 請填大於 0 的數字。',
      '騎車 FTP 超出一般範圍 50–450 瓦'
    );
    const wkg = take(
      'wkg',
      parseNumber(raw.wkg),
      LIMITS.wkg,
      '推力體重比（W/kg）請填大於 0 的數字。',
      '推力體重比超出一般範圍 0.8–6.5 W/kg'
    );
    const kg = take(
      'kg',
      parseNumber(raw.kg),
      LIMITS.kg,
      '體重請填大於 0 的數字。',
      '體重超出一般範圍 35–160 公斤'
    );
    if (ftpIn !== null) {
      const from20 = !!raw.ftpFrom20;
      zones.bike = {
        mode: 'watts',
        ...bikePowerZones(from20 ? ftpIn * 0.95 : ftpIn),
        from20,
        inputFtp: ftpIn,
      };
      if (from20) {
        warnings.push('已把 20 分鐘測驗功率乘 0.95 當成 FTP。第一次強段從區間低端（約 85%）開始。');
      }
    } else if (wkg !== null && kg !== null) {
      zones.bike = { mode: 'watts', ...bikePowerZones(wkg * kg), fromWkg: true, wkg, kg };
    } else if (wkg !== null) {
      zones.bike = { mode: 'wkg', ...bikeWkgZones(wkg) };
      warnings.push('只有 W/kg、沒有可用的體重：騎車顯示 W/kg 區間，不顯示瓦數。');
    } else if (kg !== null && !unreadable.ftp && !unreadable.wkg) {
      errors.push('只填體重還不能換算騎車瓦數。請再填 FTP，或填 W/kg。');
    }
    if (wkg !== null && wkg > LIMITS.wkg.warnHigh) {
      warnings.push('W/kg 高於 5：請確認填的是 FTP，不是短時間衝刺。');
    }

    const runHr = take(
      'runHr',
      parseNumber(raw.runHrMax),
      LIMITS.runHrMax,
      '跑步最大心率請填大於 0 的數字。',
      '跑步最大心率超出一般範圍 120–220（不要用年齡估，也不要拿騎車心率來代）'
    );
    if (runHr !== null) {
      zones.runHr = {
        max: runHr,
        easy: hrRange(runHr, RUN_HR_EASY),
        strong: hrRange(runHr, RUN_HR_STRONG),
      };
    }

    const bikeHr = take(
      'bikeHr',
      parseNumber(raw.bikeLthr),
      LIMITS.bikeLthr,
      '騎車閾值心率請填大於 0 的數字。',
      '騎車閾值心率超出一般範圍 90–200（不要用年齡估，也不要拿跑步最大心率來代）'
    );
    if (bikeHr !== null) {
      zones.bikeHr = {
        lthr: bikeHr,
        easy: hrRange(bikeHr, BIKE_HR_EASY),
        strong: hrRange(bikeHr, BIKE_HR_STRONG),
      };
    }

    const filled = !!(zones.swim || zones.run || zones.bike || zones.runHr || zones.bikeHr);
    return { ok: errors.length === 0, errors, warnings, zones, filled };
  }

  function swimEasyText(zones) {
    if (!zones || !zones.swim) return '';
    const z = zones.swim;
    return `${formatPaceRange(z.easy.fast, z.easy.slow)}／100 公尺（先取慢端 ${formatClock(z.easySlowEnd)}）`;
  }

  function runEasyText(zones) {
    if (!zones || !zones.run) return '';
    return `${formatPaceRange(zones.run.easy.fast, zones.run.easy.slow)}／公里`;
  }

  function runStrongText(zones) {
    if (!zones || !zones.run) return '';
    return `${formatPaceRange(zones.run.strong.fast, zones.run.strong.slow)}／公里`;
  }

  function bikeEasyText(zones) {
    if (!zones || !zones.bike) return '';
    if (zones.bike.mode === 'wkg') {
      return `${formatWkg(zones.bike.easy.low)}–${formatWkg(zones.bike.easy.high)} W/kg`;
    }
    return `${zones.bike.easy.low}–${zones.bike.easy.high} 瓦`;
  }

  function bikeStrongText(zones) {
    if (!zones || !zones.bike) return '';
    if (zones.bike.mode === 'wkg') {
      return `${formatWkg(zones.bike.strong.low)}–${formatWkg(zones.bike.strong.high)} W/kg`;
    }
    return `${zones.bike.strong.low}–${zones.bike.strong.high} 瓦`;
  }

  function hrText(range) {
    if (!range) return '';
    return `${range.low}–${range.high} 下`;
  }

  function joinBits(bits) {
    return bits.filter(Boolean).join('・');
  }

  /**
   * 一堂課的強度附註。沒填該項就回空陣列。
   * 「強」只標 15–20 分鐘短句段，不把整堂都套強的數字。
   * 騎完接跑用說話測試，不追配速。
   */
  function sessionIntensityLines(part, day, partIndex, zones) {
    if (!zones) return [];
    const brickRun = !!(day && day.brick && partIndex > 0 && part.sport === 'run');
    if (brickRun) {
      if (zones.run || zones.runHr) return ['接跑用說話測試，不追配速'];
      return [];
    }
    const lines = [];
    if (part.sport === 'swim' && zones.swim) {
      lines.push(`輕鬆 ${swimEasyText(zones)}`);
    }
    if (part.sport === 'run') {
      const easyBits = [];
      if (zones.run) easyBits.push(runEasyText(zones));
      if (zones.runHr) easyBits.push(hrText(zones.runHr.easy));
      if (easyBits.length) lines.push(`輕鬆 ${joinBits(easyBits)}`);
      if (part.strong) {
        const strongBits = [];
        if (zones.run) strongBits.push(runStrongText(zones));
        if (zones.runHr) strongBits.push(hrText(zones.runHr.strong));
        if (strongBits.length) lines.push(`強 15–20 分只能說短句 ${joinBits(strongBits)}`);
      }
    }
    if (part.sport === 'bike') {
      const easyBits = [];
      if (zones.bike) easyBits.push(bikeEasyText(zones));
      if (zones.bikeHr) easyBits.push(hrText(zones.bikeHr.easy));
      if (!zones.bike && !zones.bikeHr) {
        /* 沒填騎車資料：說話測試，下面補一句 */
      } else if (easyBits.length) {
        lines.push(`輕鬆 ${joinBits(easyBits)}`);
      }
      if (part.strong) {
        const strongBits = [];
        if (zones.bike) strongBits.push(bikeStrongText(zones));
        if (zones.bikeHr) strongBits.push(hrText(zones.bikeHr.strong));
        if (strongBits.length) lines.push(`強 15–20 分只能說短句 ${joinBits(strongBits)}`);
      }
      if (!zones.bike && (zones.swim || zones.run || zones.runHr || zones.bikeHr)) {
        lines.push('沒填騎車瓦數：用說話測試');
      }
    }
    return lines;
  }

  function zoneSummaryLines(zones) {
    if (!zones) return [];
    const lines = [];
    if (zones.swim) {
      lines.push(`游泳輕鬆 ${swimEasyText(zones)}。本工具游泳課沒有「強」。`);
    }
    if (zones.run) {
      lines.push(
        `跑步輕鬆 ${runEasyText(zones)}；強（只套 15–20 分）${runStrongText(zones)}。VDOT ${zones.run.vdot.toFixed(1)}。`
      );
    }
    if (zones.bike) {
      lines.push(`騎車輕鬆 ${bikeEasyText(zones)}；強（只套 15–20 分）${bikeStrongText(zones)}。`);
    }
    if (zones.runHr) {
      lines.push(`跑步心率：輕鬆 ${hrText(zones.runHr.easy)}；強 ${hrText(zones.runHr.strong)}。`);
    }
    if (zones.bikeHr) {
      lines.push(`騎車心率：輕鬆 ${hrText(zones.bikeHr.easy)}；強 ${hrText(zones.bikeHr.strong)}。`);
    }
    return lines;
  }

  function serializeForm(raw) {
    return {
      swimMin: emptyToNull(raw.swimMin) || '',
      swimSec: emptyToNull(raw.swimSec) || '',
      runMin: emptyToNull(raw.runMin) || '',
      runSec: emptyToNull(raw.runSec) || '',
      ftp: emptyToNull(raw.ftp) || '',
      ftpFrom20: !!raw.ftpFrom20,
      wkg: emptyToNull(raw.wkg) || '',
      kg: emptyToNull(raw.kg) || '',
      runHrMax: emptyToNull(raw.runHrMax) || '',
      bikeLthr: emptyToNull(raw.bikeLthr) || '',
    };
  }

  const api = {
    STORAGE_KEY,
    LIMITS,
    parseClock,
    parseInputs,
    vdotFrom5kMinutes,
    runPaceSec,
    runZones,
    swimZones,
    bikePowerZones,
    formatClock,
    formatPaceRange,
    sessionIntensityLines,
    zoneSummaryLines,
    serializeForm,
    swimEasyText,
    runEasyText,
    runStrongText,
    bikeEasyText,
    bikeStrongText,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.TriIntensity = api;
})();
