/** 三鐵課表 Excel：文字一律取自 calc.js／why.js，和畫面一致。 */
(function () {
  const isNode = typeof module !== 'undefined' && module.exports;
  const calc = isNode ? require('./calc.js') : globalThis.TriCalc;
  const why = isNode ? require('./why.js') : globalThis.TriWhy;
  const xlsx = isNode ? require('./xlsx.js') : null;
  const FILENAME = '三鐵51.5公里12週課表.xlsx';

  const text = (v, style) => ({ v, style: style || 'text' });

  function buildSheets(count, chosen) {
    const header = ['週次', '總時數', '游', '騎', '跑', ...calc.DAY_NAMES.map((d) => `週${d}`)];
    const rows = [{ height: 24, cells: header.map((h) => text(h, 'header')) }];
    for (const w of calc.buildPlan(count, chosen)) {
      const weekText = calc.weekLines(w).join('\n');
      const cells = [
        text(weekText),
        text(calc.totalText(w)),
        text(calc.formatHm(w.totals.swim)),
        text(calc.formatHm(w.totals.bike)),
        text(calc.formatHm(w.totals.run)),
        ...w.days.map((d) => text(calc.dayLines(d).join('\n'), calc.dayKind(d) === 'easy' ? 'text' : calc.dayKind(d))),
      ];
      rows.push({ height: w.note ? 54 : 38, cells });
    }

    const info = [
      ['項目', '內容'],
      ['距離', '51.5 公里'],
      ['每週天數', `${count} 天（週${calc.sortDays(chosen).join('、週')}）`],
      ['注意', why.TEXT.notice],
      ['開放水域', why.TEXT.openWater],
      ['身體狀況', why.TEXT.medical],
      ['113／226', why.TEXT.longer],
      ['設計說明', why.TEXT.design],
      ['少一天怎麼辦', `${why.TEXT.cutOrder}${why.TEXT.cutFloor}（頻道設計）`],
      ...Object.values(why.WHY).map((x) => [`為什麼：${x.title}`, x.text]),
      ...why.REFERENCES.map((p) => ['參考文獻', `${p.cite}：${p.use}。${p.url}`]),
    ];

    return [
      {
        name: '12週課表',
        rows,
        cols: [18, 12, 8, 8, 8, ...Array(7).fill(15)],
        freeze: { xSplit: 1, ySplit: 1, topLeftCell: 'B2' },
        fitToPage: true,
        page: { landscape: true },
        printTitles: '$1:$1',
      },
      {
        name: '說明',
        rows: info.map((pair, i) => ({
          height: i === 0 ? 22 : 36,
          cells: [text(pair[0], i === 0 ? 'header' : 'text'), text(pair[1], i === 0 ? 'header' : 'text')],
        })),
        cols: [22, 90],
        fitToPage: true,
        page: { landscape: true },
      },
    ];
  }

  function buildBytes(count, chosen) {
    const build = xlsx ? xlsx.buildXlsxBytes : globalThis.buildXlsxBytes;
    return build(buildSheets(count, chosen));
  }

  function download(count, chosen) {
    const blob = new Blob([buildBytes(count, chosen)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = FILENAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  const api = { buildSheets, buildBytes, download, FILENAME };
  if (isNode) module.exports = api;
  else globalThis.TriExcel = api;
})();
