/* global TriCalc, TriWhy, TriExcel */
(function () {
  const SUBSCRIBE_URL = 'https://www.youtube.com/@datadissect?sub_confirmation=1';
  const state = { count: 3, days: [...TriCalc.TEMPLATES[3].days] };
  const $ = (id) => document.getElementById(id);

  const el = (tag, className, textContent) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (textContent !== undefined) node.textContent = textContent;
    return node;
  };

  function syncButtons() {
    $('count').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.value) === state.count));
    });
    $('weekdays').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(state.days.includes(b.dataset.value)));
    });
  }

  function openWhy(title, keys) {
    $('why-modal-title').textContent = title;
    const body = $('why-modal-body');
    body.replaceChildren();
    for (const key of keys) {
      const item = TriWhy.WHY[key];
      body.append(el('h4', '', item.title), el('p', '', item.text));
    }
    $('why-modal').classList.add('open');
    $('why-close').focus();
  }

  function closeWhy() {
    $('why-modal').classList.remove('open');
  }

  function cell(tag, className, lines, label) {
    const td = el(tag, className);
    if (label) td.dataset.label = label;
    const box = el('div', 'cell-box');
    lines.forEach((line, i) => box.append(el('div', i === 0 ? 'cell-line cell-title' : 'cell-line', line)));
    td.append(box);
    return td;
  }

  function renderTable(weeks) {
    const table = el('table', 'master-table tri-table');
    table.id = 'master-schedule';
    const head = el('tr');
    ['週次', '總時數', '游／騎／跑', ...TriCalc.DAY_NAMES.map((d) => `週${d}`)].forEach((h, i) => {
      const th = el('th', i === 0 ? 'col-week' : i < 3 ? 'col-total' : '', h);
      th.scope = 'col';
      head.append(th);
    });
    const thead = el('thead');
    thead.append(head);
    const tbody = el('tbody');
    for (const w of weeks) {
      const tr = el('tr', w.phase === '恢復' ? 'row-recovery' : w.week === 11 ? 'row-taper' : w.week === 12 ? 'row-race-week' : '');
      tr.dataset.week = String(w.week);
      tr.append(cell('td', 'col-week', TriCalc.weekLines(w)));
      tr.append(cell('td', 'col-total mono', [TriCalc.totalText(w)], '總時數'));
      const split = ['swim', 'bike', 'run'].map(
        (k) => `${{ swim: '游', bike: '騎', run: '跑' }[k]} ${TriCalc.formatHm(w.totals[k])}`
      );
      const splitCell = el('td', 'col-split mono');
      split.forEach((line) => splitCell.append(el('div', 'cell-line', line)));
      tr.append(splitCell);
      for (const d of w.days) {
        const keys = TriWhy.whyKeys(w, d);
        const td = cell('td', `day-cell kind-${TriCalc.dayKind(d)}`, TriCalc.dayLines(d), `週${d.day}`);
        if (keys.length) {
          td.tabIndex = 0;
          td.setAttribute('role', 'button');
          td.title = '點一下看為什麼這樣排';
          td.dataset.why = keys.join(',');
          const open = () => openWhy(`第 ${w.week} 週・週${d.day}`, keys);
          td.addEventListener('click', open);
          td.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              open();
            }
          });
        }
        tr.append(td);
      }
      tbody.append(tr);
    }
    table.append(thead, tbody);
    $('weeks-container').replaceChildren(table);
  }

  function renderSummary(build) {
    const items = [
      ['建構週合計', TriCalc.formatHm(build.totals.total)],
      ['游', TriCalc.formatHm(build.totals.swim)],
      ['騎', TriCalc.formatHm(build.totals.bike)],
      ['跑', TriCalc.formatHm(build.totals.run)],
    ];
    const grid = el('div', 'summary-grid');
    for (const [label, value] of items) {
      const card = el('div', 'summary-card');
      card.append(el('span', 'summary-label', label), el('span', 'summary-value mono', value));
      grid.append(card);
    }
    $('summary-strip').replaceChildren(grid, el('p', 'hint summary-note', '時數寫法是「時:分」。'));
  }

  function render() {
    syncButtons();
    const check = TriCalc.validateDays(state.count, state.days);
    $('input-alert').textContent = check.ok ? '' : check.message;
    $('input-alert').classList.toggle('hidden', check.ok);
    $('results').classList.toggle('hidden', !check.ok);
    if (!check.ok) return;

    const pairs = TriCalc.adjacentStrongDays(state.count, state.days);
    const warn = $('adjacent-warning');
    warn.textContent = pairs.length
      ? `提醒：兩堂「強」排在相鄰兩天（${pairs.map((p) => `週${p[0]}、週${p[1]}`).join('；')}）。可以的話，換個日子讓中間隔一天。`
      : '';
    warn.classList.toggle('hidden', !pairs.length);

    renderSummary(TriCalc.buildWeek(state.count, state.days, null));
    renderTable(TriCalc.buildPlan(state.count, state.days));
    $('print-summary').textContent = `51.5 公里・每週 ${state.count} 天（週${TriCalc.sortDays(state.days).join('、週')}）。${TriWhy.TEXT.notice}${TriWhy.TEXT.openWater}${TriWhy.TEXT.medical}`;
  }

  function init() {
    document.querySelectorAll('[data-text]').forEach((node) => {
      node.textContent = TriWhy.TEXT[node.dataset.text];
    });
    $('days-why').textContent = TriWhy.WHY.days.text;
    $('references-list').replaceChildren(
      ...TriWhy.REFERENCES.map((p) => {
        const li = el('li', '', `${p.cite}：${p.use}。`);
        const a = el('a', '', p.url);
        a.href = p.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        li.append(a);
        return li;
      })
    );
    $('subscribe-link').href = SUBSCRIBE_URL;

    $('count').querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        state.count = Number(b.dataset.value);
        state.days = [...TriCalc.TEMPLATES[state.count].days];
        render();
      });
    });
    $('weekdays').querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        const d = b.dataset.value;
        state.days = state.days.includes(d) ? state.days.filter((x) => x !== d) : [...state.days, d];
        render();
      });
    });
    $('btn-print').addEventListener('click', () => window.print());
    $('btn-excel').addEventListener('click', () => TriExcel.download(state.count, state.days));
    $('why-close').addEventListener('click', closeWhy);
    $('why-modal').addEventListener('click', (e) => {
      if (e.target === $('why-modal')) closeWhy();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeWhy();
    });
    render();
  }

  init();
})();
