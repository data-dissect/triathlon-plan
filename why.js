/** 固定文字：只用 output/T027/tool-spec.md 的句子（恢復週另註明頻道設計，統籌 2026-12-26 指示）。 */
(function () {
  const WHY = {
    days: {
      title: '天數',
      text: '這次看的 15 份免費課表，按一般週排法、含選練，14 份排了 6 天，1 份排了 5 天。這次沒查到直接比較每週練幾天的三鐵試驗。3、4 天的排法是頻道設計。',
    },
    easy: {
      title: '八成輕鬆',
      text: '13 名業餘選手的兩種練法，都有約八成是輕鬆的（Selles-Pérez 2019）。',
    },
    brick: {
      title: '騎完接跑',
      text: '22 人中，18 人下車後跑步動作有一段適應期，這些人平均約 700 公尺才穩定（Weich 2022）；接跑訓練只找到一個試驗，換項變順，整體沒有變快（Walsh 2019 回顧）。',
    },
    recovery: {
      title: '恢復週',
      text: '公開課表的慣例，沒找到比較試驗。',
    },
    recovery_strong: {
      title: '恢復週只留一堂強',
      text: '留騎車強、跑步改輕鬆，是頻道設計。',
    },
    taper: {
      title: '減量',
      text: '其他耐力選手的研究，賽前少練 41–60% 平均沒有變慢（Wang 2023）；不是三鐵試驗。',
    },
  };

  /** 一堂課（某週某天）要顯示哪幾段 */
  function whyKeys(week, day) {
    if (!day.parts.length && !day.race) return [];
    const keys = [];
    if (week.week === 4 || week.week === 8) keys.push('recovery', 'recovery_strong');
    if (week.week === 11 || week.week === 12) keys.push('taper');
    if (day.brick) keys.push('brick');
    if (day.parts.length) keys.push('easy');
    return keys;
  }

  const TEXT = {
    notice: '依據文獻和公開課表設計，不是經研究證實的課表。適合健康、已經會游泳、能完成第 1 週內容的成人。',
    openWater: '開放水域不要一個人游：要有人陪、有救生或船隻戒護、帶浮標。',
    medical: '胸痛、喘不過氣或頭暈就停下求助；有慢性病或久未運動，先諮詢醫療人員。',
    longer: '這裡不提供 113、226：113 建議每週至少 4 天、226 至少 5 天，這是用公開課表時數換算的判斷。',
    design: '天數範本與 12 週的比例全部是頻道設計。「強」＝課中 15–20 分鐘較累（只能說短句），其餘輕鬆（能完整聊天）。「→」＝騎完接跑。',
    cutOrder: '刪減順序：第 3 次輕鬆騎 → 第 2 次游泳 → 單獨長跑併到平日 → 接跑縮到 10 分鐘。',
    cutFloor: '最少留騎 2、跑 2、游 1。不熟開放水域的人先不要刪游泳。',
  };

  const REFERENCES = [
    {
      cite: 'Selles-Pérez 等 2019，Journal of Sports Science and Medicine 18(4): 708',
      use: '兩種練法都約八成輕鬆',
      url: 'https://www.jssm.org/',
    },
    {
      cite: 'Weich 等 2022，Frontiers in Sports and Active Living 4: 1065741',
      use: '騎完接跑的跑步動作',
      url: 'https://doi.org/10.3389/fspor.2022.1065741',
    },
    { cite: 'Walsh 2019，Sports 7: 99', use: '接跑訓練的回顧', url: 'https://doi.org/10.3390/sports7050099' },
    {
      cite: 'Wang 等 2023，PLOS ONE 18(5): e0282838',
      use: '賽前減量',
      url: 'https://doi.org/10.1371/journal.pone.0282838',
    },
  ];

  const api = { WHY, TEXT, REFERENCES, whyKeys };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.TriWhy = api;
})();
