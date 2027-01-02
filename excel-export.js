/** 三鐵課表 Excel：文字一律取自 calc.js／why.js，和畫面一致。 */
(function () {
  const isNode = typeof module !== 'undefined' && module.exports;
  const calc = isNode ? require('./calc.js') : globalThis.TriCalc;
  const why = isNode ? require('./why.js') : globalThis.TriWhy;
  const intensityApi = isNode ? require('./intensity.js') : globalThis.TriIntensity;
  const xlsx = isNode ? require('./xlsx.js') : null;

  const text = (v, style) => ({ v, style: style || 'text' });

  function displayUnits(s) {
    return [...String(s)].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 2.4 : 1), 0);
  }

  function wrappedLines(value, colWidth) {
    const width = Math.max(4, colWidth * 0.9);
    return String(value)
      .split('\n')
      .reduce((n, line) => n + Math.max(1, Math.ceil(displayUnits(line) / width)), 0);
  }

  function rowHeight(cells, cols, minHeight) {
    const lines = cells.reduce((max, cell, i) => Math.max(max, wrappedLines(cell.v, cols[i] || 12)), 1);
    return Math.max(minHeight, 8 + lines * 16);
  }

  function parseArgs(a, b, c, d) {
    if (typeof a === 'string' && calc.DISTANCES[a]) return { distance: a, count: b, chosen: c, intensity: d || null };
    return { distance: '51.5', count: a, chosen: b, intensity: c && !Array.isArray(c) ? c : d || null };
  }

  function zonesFromIntensity(intensity) {
    if (!intensity) return null;
    if (intensity.zones) return intensity.filled === false ? null : intensity.zones;
    if (intensity.swim || intensity.run || intensity.bike || intensity.runHr || intensity.bikeHr) return intensity;
    const parsed = intensityApi.parseInputs(intensity);
    return parsed.filled ? parsed.zones : null;
  }

  function filenameFor(distance) {
    const spec = calc.DISTANCES[distance] || calc.DISTANCES['51.5'];
    return distance === '226' ? '三鐵226公里賽前最後12週課表.xlsx' : `三鐵${spec.id}公里12週課表.xlsx`;
  }

  function buildSheets(a, b, c, d) {
    const { distance, count, chosen, intensity } = parseArgs(a, b, c, d);
    const zones = zonesFromIntensity(intensity);
    const spec = calc.DISTANCES[distance];
    const header = ['週次', '總時數', '游', '騎', '跑', ...calc.DAY_NAMES.map((day) => `週${day}`)];
    const scheduleCols = [18, 12, 8, 8, 8, ...Array(7).fill(zones ? 22 : 15)];
    const rows = [{ height: 24, cells: header.map((h) => text(h, 'header')) }];
    for (const w of calc.buildPlan(distance, count, chosen)) {
      const weekText = calc.weekLines(w).join('\n');
      const cells = [
        text(weekText),
        text(calc.totalText(w)),
        text(calc.formatHm(w.totals.swim)),
        text(calc.formatHm(w.totals.bike)),
        text(calc.formatHm(w.totals.run)),
        ...w.days.map((day) =>
          text(calc.dayLines(day, distance, zones).join('\n'), calc.dayKind(day) === 'easy' ? 'text' : calc.dayKind(day))
        ),
      ];
      rows.push({ height: rowHeight(cells, scheduleCols, 36), cells });
    }

    const info = [
      ['項目', '內容'],
      ['距離', spec.planName],
      ['每週天數', `${count} 天（週${calc.sortDays(chosen).join('、週')}）`],
      ['注意', why.TEXT.notice],
      ['開放水域', why.TEXT.openWater],
      ['身體狀況', why.TEXT.medical],
      ['天數與門檻', why.TEXT.longer],
      ['設計說明', why.TEXT.design],
      ['我的強度', `${why.TEXT.intensityLead}${why.TEXT.intensityEstimate}${why.TEXT.intensityStrong}${why.TEXT.intensitySources}${why.TEXT.intensityNoBikeFromRun}${why.TEXT.intensityPrivacy}`],
      ['比賽週', why.TEXT.raceWeek],
      ['少一天怎麼辦', `${why.TEXT.cutOrder}${why.TEXT.cutFloor}（頻道設計）`],
    ];
    if (distance !== '51.5') {
      info.push(['開始前基礎', distance === '113' ? why.TEXT.prereq113 : why.TEXT.prereq226]);
      info.push(['長距離提醒', why.TEXT.openWaterLong]);
      info.push(['比賽週排法', why.TEXT.designLong]);
      info.push(['少一天補充', distance === '113' ? why.TEXT.cut113 : why.TEXT.cut226]);
    }
    if (distance === '226') {
      info.push([
        '226 時數',
        why.hours226Text(calc.formatHm(Math.round(calc.planAverageMinutes('226', count, chosen))), count),
      ]);
      info.push(['226 健康檢查', why.TEXT.medical226]);
    }
    if (zones) {
      for (const line of intensityApi.zoneSummaryLines(zones)) info.push(['強度估計', line]);
    }
    info.push(
      ['為什麼：天數', why.daysWhy(distance).text],
      ...Object.values(why.WHY)
        .filter((x) => x !== why.WHY.days113 && x !== why.WHY.days226 && x !== why.WHY.days)
        .map((x) => [`為什麼：${x.title}`, x.text]),
      ...why.REFERENCES.map((p) => ['參考文獻', `${p.cite}：${p.use}。${p.url}`])
    );

    return [
      {
        name: '12週課表',
        rows,
        cols: scheduleCols,
        freeze: { xSplit: 1, ySplit: 1, topLeftCell: 'B2' },
        fitToPage: true,
        page: { landscape: true },
        printTitles: '$1:$1',
      },
      {
        name: '說明',
        rows: info.map((pair, i) => {
          const cells = [text(pair[0], i === 0 ? 'header' : 'text'), text(pair[1], i === 0 ? 'header' : 'text')];
          return { height: i === 0 ? 22 : rowHeight(cells, [22, 90], 22), cells };
        }),
        cols: [22, 90],
        fitToPage: true,
        page: { landscape: true },
      },
    ];
  }

  function buildBytes(a, b, c, d) {
    const build = xlsx ? xlsx.buildXlsxBytes : globalThis.buildXlsxBytes;
    return build(buildSheets(a, b, c, d));
  }

  function download(a, b, c, d) {
    const { distance } = parseArgs(a, b, c, d);
    const blob = new Blob([buildBytes(a, b, c, d)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a');
    el.href = url;
    el.download = filenameFor(distance);
    document.body.appendChild(el);
    el.click();
    el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  const api = { buildSheets, buildBytes, download, filenameFor, FILENAME: filenameFor('51.5') };
  if (isNode) module.exports = api;
  else globalThis.TriExcel = api;
})();
