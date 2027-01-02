/** 固定文字：51.5 沿用 tool-spec.md；113／226 依 notes.md 第 17 節與 verify.md Round 3。 */
(function () {
  const WHY = {
    days: {
      title: '天數',
      text: '這次看的 15 份免費課表，按一般週排法、含選練，14 份排了 6 天，1 份排了 5 天。這次沒查到直接比較每週練幾天的三鐵試驗。3、4 天的排法是頻道設計。',
    },
    days113: {
      title: '天數',
      text: '有一家訓練平台把 113 公里最低門檻訂在每週 4 天、6 小時。這是單一業者規則，沒附研究。113 每週 4 天的逐日公開課表這次沒找到能讀全文的，4 天版是頻道設計。',
    },
    days226: {
      title: '天數',
      text: '有一家訓練平台把 226 公里最低門檻訂在每週 5 天、10 小時。這是單一業者規則，沒附研究。這次沒找到每週固定 5 天、能讀全文的 226 逐日課表，5 天版是頻道設計。',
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
    race_week: {
      title: '比賽週',
      text: '比賽週刻意減量，屬頻道設計。第 11 週對應賽前少練 41–60%；比賽週本身減得更多，用來保留體力。',
    },
  };

  function whyKeys(week, day) {
    if (!day.parts.length && !day.race) return [];
    const keys = [];
    if (week.week === 4 || week.week === 8) keys.push('recovery', 'recovery_strong');
    if (week.week === 11) keys.push('taper');
    if (week.week === 12) keys.push('taper', 'race_week');
    if (day.brick) keys.push('brick');
    if (day.parts.length) keys.push('easy');
    return keys;
  }

  const TEXT = {
    notice:
      '依據文獻和公開課表設計，不是經研究證實的課表。範本是頻道換算與設計，不是研究定案。適合健康、已經會游泳、能完成第 1 週內容的成人。',
    openWater:
      '開放水域不要一個人游：要有人陪、有救生或船隻戒護、帶浮標（浮標是讓人看得到你）。第一次先在泳池和有戒護的水域練。',
    medical: '胸痛、喘不過氣或頭暈就停下求助；有慢性病或久未運動，先諮詢醫療人員。',
    medical226: '226 公里開始前先做健康檢查。胸痛、頭暈、喘得不合比例就停。',
    longer:
      '113 建議每週至少 4 天、226 至少 5 天。有一家訓練平台把最低門檻訂在這裡，這是單一業者規則，沒附研究，不是研究結果。113 選 3 天、226 選 3 或 4 天不提供：低於我們找到的最低門檻，時間也很難塞。',
    hours226:
      '226 公里 12 週含恢復與減量週平均由實際課表計算（不含肌力），低於某業者門檻表的 10 小時，也低於實際完賽研究平均 11.1–13.9 小時。該門檻是單一業者規則、沒附研究。正常建構／高峰週仍需 10–12.5 小時、週六單日超過 5 小時。這份是已有基礎者的完賽底線設計。',
    design:
      '天數範本與 12 週的比例全部是頻道換算與設計，不是研究定案。「強」＝課中 15–20 分鐘較累（只能說短句），其餘輕鬆（能完整聊天）。「→」＝騎完接跑。',
    intensityLead:
      '我的強度是選填。填了才在課表旁附估計配速、瓦數或心率；沒填就維持原本的輕鬆／強。三項可以各自獨立填。成績只存在你的裝置，不外傳、不放進網址。',
    intensityEstimate:
      '配速、瓦數、心率都是估計值。數字和感覺不合時，照感覺放慢。輕鬆要能完整聊天，強只能說短句。說話測試優先。',
    intensityStrong:
      '「強」只指課中 15–20 分鐘，不是整堂都維持這個強度。騎車第一次從區間低端開始。心率會慢半拍，強段前幾分鐘不要追心率。',
    intensitySources:
      '跑步用 5 公里成績和公開公式換算，輕鬆上限收到 70% 是頻道設計。騎車要用自己的 FTP 或 W/kg；輕鬆 56–75% 是功率分級規則，強 85–95% 是頻道設計。游泳輕鬆是 1000 公尺時間除以 10 再慢 8–10 秒／100 公尺，這是教練規則；本工具游泳課沒有「強」，並預設先看慢端。心率請分項填跑步最大心率、騎車閾值心率，不要用年齡估，也不要互相代用。游泳不提供心率。',
    intensityNoBikeFromRun:
      '跑步成績推不出騎車瓦數。這次檢索沒找到用 5／10 公里成績推 FTP、而且驗證過的公式；沒找到不等於不存在。沒有功率計，就用說話測試：輕鬆能聊天，強只能說短句。',
    intensityPrivacy: '成績只存在這台裝置的瀏覽器裡，不會送到伺服器，也不會寫進網址。清除後就從這台裝置刪掉。',
    intensityExample: '欄位裡的灰色提示是虛構範例，不是預設成績。',
    designLong:
      '113／226 的滿週範本、12 週比例與比賽週排法是頻道換算與設計，不是研究定案。比賽週刻意減量，屬頻道設計：游騎跑三項都排；每個訓練日最多兩項不同運動的短課；單日大約不超過 75 分，賽前兩天更短；賽前一天休息；比賽日只列比賽。可練的日子太少時，以三項齊全為優先，週合計可以低於約 140 分，頁面寫實際分鐘。51.5 仍是週六休息、週日比賽。',
    raceWeek:
      '比賽週刻意減量，屬頻道設計。',
    prereq113: '113 公里 12 週課表只給已經有基礎的人。開始前要能游 1,400 公尺（可休息）、騎 2 小時、跑 60 分，分開天。',
    prereq226:
      '這是 226 公里賽前最後 12 週，不是從零開始的 12 週課表。開始前要能游 2,600 公尺（可休息）、騎 3 小時 15 分、跑 90 分，分開天。',
    openWaterLong: '賽前至少在開放水域練 2 次。超過 2 小時的騎車都練補給，比賽當天不試新東西。',
    cutOrder: '刪減順序：第 3 次輕鬆騎 → 第 2 次游泳 → 單獨長跑併到平日 → 接跑縮到 10 分鐘。',
    cutFloor: '最少留騎 2、跑 2、游 1。不熟開放水域的人先不要刪游泳。',
    cut113: '113 若某週只有約 4 小時：留長騎、長跑、一次游泳、一次短肌力。這是教練網站的做法，不是試驗。',
    cut226:
      '226 臨時縮減：本工具每週只有 2 次游泳、沒排肌力。參考教練網站（每週 3 游含肌力版）做法：若有排第三次游泳、平日輕鬆跑或肌力可先刪；長騎、長跑、磚式、一次強騎優先留。這是教練網站的做法，不是試驗。',
  };

  function daysWhy(distance) {
    if (distance === '113') return WHY.days113;
    if (distance === '226') return WHY.days226;
    return WHY.days;
  }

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
    {
      cite: 'Triathlify 訓練計畫門檻表',
      use: '單一業者規則：113 每週 4 天／6 小時，226 每週 5 天／10 小時；沒附研究',
      url: 'https://triathlify.com/triathlon-training-plan',
    },
    {
      cite: 'MyProCoach 113 公里免費課表',
      use: '12 週起點條件與公開課表時數',
      url: 'https://www.myprocoach.net/free-training-plans/half-ironman-70-3/',
    },
    {
      cite: 'MyProCoach 226 公里免費課表',
      use: '12 週起點條件；比賽週游騎跑合計用各堂加總 200 分，不用誤植的週標題',
      url: 'https://www.myprocoach.net/free-training-plans/ironman-140-6/',
    },
    {
      cite: 'Peak Tri Coaching 113 公里忙碌業餘課表',
      use: '113 約 4 小時縮減做法',
      url: 'https://blog.peaktricoaching.com/first-703-training-plan-a-busy-age-groupers-guide',
    },
    {
      cite: 'Mavr 226 公里訓練與補給',
      use: '226 臨時縮減與長課安排',
      url: 'https://www.mavr.app/blog/ironman-training-plan-with-fueling',
    },
    {
      cite: 'CorrCoach 113 公里課表',
      use: '長課排在週末；未經醫師或教練審核',
      url: 'https://corrcoach.com/plans/half-ironman-70-3',
    },
    {
      cite: 'Trievery 226 公里 24 週課表',
      use: '長課與週末安排',
      url: 'https://trievery.com/articles/24-week-ironman-training-plan',
    },
    {
      cite: 'RLSS UK 開放水域游泳提示',
      use: '開放水域不要一個人游',
      url: 'https://www.rlss.org.uk/top-tips-for-safer-open-water-swimming',
    },
    {
      cite: 'Smyth 與 Muniz-Pumares 2022，論文重印 Daniels VDOT 公式',
      use: '用 5 公里成績換算跑步配速的公式；個人會有誤差',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9701182/',
    },
    {
      cite: 'VDOT O2 官方計算器說明',
      use: '跑步輕鬆與閾值的百分比規則；商業網站規則，不是試驗',
      url: 'https://vdoto2.com/calculator',
    },
    {
      cite: 'TrainingPeaks：三鐵游泳區間',
      use: '游泳用 1000 公尺時間除以 10 當基準；教練規則',
      url: 'https://www.trainingpeaks.com/blog/how-triathletes-can-use-zones-for-swim-training/',
    },
    {
      cite: 'Coggan 功率訓練分級（TrainingPeaks）',
      use: '騎車輕鬆功率與心率區間；經驗分級',
      url: 'https://www.trainingpeaks.com/blog/power-training-levels/',
    },
    {
      cite: 'Price 等 2022，跑步與騎車心率不同',
      use: '跑步最大心率與騎車心率要分開測',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8955092/',
    },
  ];

  function hours226Text(avgText, count) {
    return `這份 226 ${count} 天、目前勾選星期的 12 週含恢復與減量週平均 ${avgText}（不含肌力），低於某業者門檻表的 10 小時，也低於實際完賽研究平均 11.1–13.9 小時。該門檻是單一業者規則、沒附研究。正常建構／高峰週仍需 10–12.5 小時、週六單日超過 5 小時。這份是已有基礎者的完賽底線設計。`;
  }

  const api = { WHY, TEXT, REFERENCES, whyKeys, daysWhy, hours226Text };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.TriWhy = api;
})();
