/* =========================================================
   EN•joy Phase 4 Pro Engine (patch_phase4_pro.js)
   1) 楽しいレシピ投稿（WEB×ユーザー2本柱 / 八訂リアルタイム栄養計算 / 分岐厳密按分 / 50:50紐づけ / 薬機法チェック / 音声入力 / 図鑑スタンプ）
   2) ユーザー写真シーズン採用（自動WebP・EXIF除去・投票・ズレ通報自動非表示・＋1pt付与）
   3) 管理人Webメディア室（ブラウザ内WebP圧縮＆即時反映・審査・ズレ対応・ダウンロード書き出し）
   4) つくり手認定👏ポイント連動
   ========================================================= */

(function () {
  if (window.__ENJOY_PHASE4_PRO__) return;
  window.__ENJOY_PHASE4_PRO__ = true;

  const STORE_KEY = 'en_phase4_pro_v1';
  const ADMIN_PIN = 'enjoy';

  // 日本食品標準成分表（八訂）ベース 100gあたり代表値マスター
  const MEXT8_DB = [
    { id: 'daikon',   name: '冬大根（根・皮つき）', unitG: 100, kcal: 15,  p: 0.4,  f: 0.1,  c: 4.1,  salt: 0.0, vc: 12,  fiber: 1.3, fe: 0.2 },
    { id: 'hakusai',  name: '白菜',                 unitG: 100, kcal: 13,  p: 0.8,  f: 0.1,  c: 3.2,  salt: 0.0, vc: 19,  fiber: 1.3, fe: 0.3 },
    { id: 'horenso',  name: 'ほうれん草（冬採り）', unitG: 100, kcal: 18,  p: 2.2,  f: 0.4,  c: 3.1,  salt: 0.0, vc: 60,  fiber: 2.8, fe: 2.0 },
    { id: 'mikan',    name: '温州みかん（完熟）',   unitG: 100, kcal: 49,  p: 0.7,  f: 0.1,  c: 12.0, salt: 0.0, vc: 35,  fiber: 1.0, fe: 0.1 },
    { id: 'renkon',   name: 'れんこん',             unitG: 100, kcal: 66,  p: 1.9,  f: 0.1,  c: 15.5, salt: 0.1, vc: 48,  fiber: 2.0, fe: 0.5 },
    { id: 'satsuma',  name: 'さつまいも',           unitG: 100, kcal: 127, p: 1.2,  f: 0.2,  c: 31.9, salt: 0.1, vc: 29,  fiber: 2.2, fe: 0.6 },
    { id: 'yuzu',     name: 'ゆず（果皮・果汁）',   unitG: 30,  kcal: 21,  p: 0.5,  f: 0.1,  c: 5.8,  salt: 0.0, vc: 40,  fiber: 1.5, fe: 0.2 },
    { id: 'ichigo',   name: 'いちご',               unitG: 100, kcal: 31,  p: 0.9,  f: 0.1,  c: 8.5,  salt: 0.0, vc: 62,  fiber: 1.4, fe: 0.3 },
    { id: 'chicken',  name: '鶏もも肉（皮つき）',   unitG: 100, kcal: 190, p: 16.6, f: 14.2, c: 0.0,  salt: 0.2, vc: 1,   fiber: 0.0, fe: 0.7 },
    { id: 'pork',     name: '豚こま切れ肉',         unitG: 100, kcal: 216, p: 19.7, f: 15.1, c: 0.2,  salt: 0.1, vc: 1,   fiber: 0.0, fe: 0.7 },
    { id: 'buri',     name: '寒ぶり',               unitG: 100, kcal: 222, p: 21.4, f: 17.6, c: 0.3,  salt: 0.1, vc: 2,   fiber: 0.0, fe: 1.3 },
    { id: 'tofu',     name: '木綿豆腐',             unitG: 150, kcal: 73,  p: 7.0,  f: 4.9,  c: 1.5,  salt: 0.0, vc: 0,   fiber: 1.1, fe: 1.5 },
    { id: 'egg',      name: '鶏卵（1個約50g）',     unitG: 50,  kcal: 142, p: 12.2, f: 10.2, c: 0.4,  salt: 0.4, vc: 0,   fiber: 0.0, fe: 1.5 },
    { id: 'shoyu',    name: '濃口しょうゆ（大1=18g）', unitG: 18, kcal: 76, p: 7.7, f: 0.0,  c: 7.9,  salt: 14.5, vc: 0,  fiber: 0.0, fe: 1.7 },
    { id: 'miso',     name: '米みそ（大1=18g）',    unitG: 18,  kcal: 192, p: 12.5, f: 6.0,  c: 21.9, salt: 12.4, vc: 0,  fiber: 4.9, fe: 4.0 },
    { id: 'shiokoji', name: '塩麹（大1=18g）',      unitG: 18,  kcal: 140, p: 2.5,  f: 0.4,  c: 31.0, salt: 10.5, vc: 0,  fiber: 0.4, fe: 0.2 },
    { id: 'kibisato', name: 'きび砂糖（大1=9g）',   unitG: 9,   kcal: 382, p: 0.1,  f: 0.0,  c: 98.5, salt: 0.0, vc: 0,   fiber: 0.0, fe: 0.3 },
    { id: 'sesameoil',name: 'ごま油（大1=12g）',    unitG: 12,  kcal: 894, p: 0.0,  f: 100,  c: 0.0,  salt: 0.0, vc: 0,   fiber: 0.0, fe: 0.0 },
    { id: 'curry',    name: '無添加カレー粉（小1=2g）', unitG: 2, kcal: 377, p: 11.0, f: 11.6, c: 63.1, salt: 0.2, vc: 3, fiber: 26.8, fe: 15.0 }
  ];

  // 安全な50:50厳選カタログ（レシピ内から1タップ紐づけ）
  const AFF50_CATALOG = [
    { id: 'aff-shoyu', name: '木桶仕込み・国産丸大豆しょうゆ（無添加）', price: '¥780', tag: '定番調味料' },
    { id: 'aff-koji',  name: '北河内・生塩麹（米麹100%）', price: '¥620', tag: '発酵ベース' },
    { id: 'aff-miso',  name: '天然醸造・無添加合わせみそ', price: '¥840', tag: '汁物・豚汁' },
    { id: 'aff-sealer',name: '汁物対応・家庭用真空シーラー', price: '¥6,980', tag: 'レスキュー保存' },
    { id: 'aff-bag',   name: '窓付きクラフトスタンド袋（50枚小ロット）', price: '¥2,480', tag: 'マルシェ資材' }
  ];

  const NG_MEDICAL_WORDS = ['病気が治る', 'がんが消える', '糖尿病が治る', '絶対痩せる', '医療効果', '薬がいらない', '完治する'];

  function esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function r1(v) { return Math.round((Number(v) || 0) * 10) / 10; }

  function calcNutrition(items) {
    const t = { kcal: 0, p: 0, f: 0, c: 0, salt: 0, vc: 0, fiber: 0, fe: 0 };
    (items || []).forEach(it => {
      const m = MEXT8_DB.find(x => x.id === it.ingId);
      if (!m) return;
      const ratio = (Number(it.grams) || 0) / 100;
      t.kcal  += m.kcal * ratio;
      t.p     += m.p * ratio;
      t.f     += m.f * ratio;
      t.c     += m.c * ratio;
      t.salt  += m.salt * ratio;
      t.vc    += m.vc * ratio;
      t.fiber += m.fiber * ratio;
      t.fe    += m.fe * ratio;
    });
    return {
      kcal: Math.round(t.kcal),
      p: r1(t.p), f: r1(t.f), c: r1(t.c),
      salt: r1(t.salt), vc: Math.round(t.vc), fiber: r1(t.fiber), fe: r1(t.fe)
    };
  }

  // 分岐レシピの厳密按分計算（共通ベース × 比率 + 分岐追加分）
  function calcBranchedNutrition(baseItems, splitPctA, extraA, extraB) {
    const base = calcNutrition(baseItems);
    const addA = calcNutrition(extraA);
    const addB = calcNutrition(extraB);
    const rA = Math.max(0.1, Math.min(0.9, (Number(splitPctA) || 50) / 100));
    const rB = 1 - rA;
    const merge = (ratio, add) => ({
      kcal: Math.round(base.kcal * ratio + add.kcal),
      p: r1(base.p * ratio + add.p),
      f: r1(base.f * ratio + add.f),
      c: r1(base.c * ratio + add.c),
      salt: r1(base.salt * ratio + add.salt),
      vc: Math.round(base.vc * ratio + add.vc),
      fiber: r1(base.fiber * ratio + add.fiber),
      fe: r1(base.fe * ratio + add.fe)
    });
    return { base, a: merge(rA, addA), b: merge(rB, addB), pctA: Math.round(rA * 100), pctB: Math.round(rB * 100) };
  }

  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (raw && typeof raw === 'object') return raw;
    } catch (e) {}
    return {
      priorityPoints: 2,
      stamps: ['冬大根', '温州みかん'],
      recipeSourceFilter: 'all', // all | user | web
      userRecipes: [
        {
          id: 'ur-demo-1',
          source: 'user',
          author: '枚方キッチン（さちこ）',
          title: '冬大根×鶏もも「ベース一鍋 ➔ 柚子みそ＆スパイシー」2分岐',
          photo: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/daikon.webp',
          seasonTag: '冬大根',
          steps: '1. 皮つき大根と鶏もも肉を鍋で12分やわらかく蒸し煮（共通ベース）。\n2. 半分を取り分けて、Aはゆず＋米みそでほっこり和風、Bはカレー粉＋しょうゆでスパイシーに！',
          baseItems: [
            { ingId: 'daikon', grams: 300 },
            { ingId: 'chicken', grams: 240 }
          ],
          hasBranch: true,
          splitPctA: 50,
          branchAName: 'A：子ども＆ほっこり柚子みそ',
          branchBName: 'B：大人スパイシー和カレー',
          extraA: [{ ingId: 'miso', grams: 18 }, { ingId: 'yuzu', grams: 15 }],
          extraB: [{ ingId: 'curry', grams: 4 }, { ingId: 'shoyu', grams: 12 }],
          aff50Id: 'aff-miso',
          cookedCount: 6,
          certified: true,
          createdAt: '昨日'
        }
      ],
      photoSubmissions: [
        {
          id: 'ph-1',
          targetId: 'daikon',
          targetName: '冬大根',
          season: '2026冬',
          author: '寝屋川ベジ農園',
          caption: '朝露つきの採れたて冬大根！みずみずしさが違います',
          dataUrl: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/daikon.webp',
          votes: 14,
          votedByMe: false,
          reports: 0,
          status: 'candidate' // candidate | official | hidden
        },
        {
          id: 'ph-2',
          targetId: 'mikan',
          targetName: '温州みかん',
          season: '2026冬',
          author: '交野みかん園',
          caption: '皮まで使える無農薬・完熟みかんの収穫直後ショット',
          dataUrl: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/mikan.webp',
          votes: 19,
          votedByMe: false,
          reports: 0,
          status: 'official'
        }
      ],
      officialOverrides: {}, // { targetId: dataUrl }
      mismatchReports: {}    // { targetId: count }
    };
  }

  let p4 = loadStore();
  let adminUnlocked = false;
  let adminTab = 'upload';

  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(p4)); } catch (e) {}
  }

  // ブラウザ内Canvasで自動WebP圧縮＆EXIF完全削除（悪意メタデータ除去＋超軽量化）
  function compressImageToWebP(file, maxW = 800, quality = 0.80) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('画像ファイルを選んでください'));
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxW / Math.max(1, img.width));
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const webp = cv.toDataURL('image/webp', quality);
          const kb = Math.round((webp.length * 3) / 4 / 1024);
          resolve({ dataUrl: webp, width: w, height: h, kb });
        };
        img.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('ファイル読み込みに失敗しました'));
      reader.readAsDataURL(file);
    });
  }

  function applyOfficialImageOverrides() {
    const ov = p4.officialOverrides || {};
    Object.entries(ov).forEach(([id, url]) => {
      if (!url) return;
      document.querySelectorAll(`[data-openshun="${id}"] img`).forEach(img => {
        if (img.src !== url) img.src = url;
      });
    });
  }

  function getEnchanCheerText(nutri) {
    if (nutri.kcal === 0) return 'エンちゃん「まずは旬の食材を1つ選んでみよう！栄養ゲージがグンと伸びるよ」';
    if (nutri.vc >= 40) return `エンちゃん「ビタミンCが ${nutri.vc}mg！冬の元気チャージに最強のひと皿だね！」`;
    if (nutri.fe >= 2.0) return `エンちゃん「鉄分 ${nutri.fe}mg たっぷり！からだ想いの素敵なレシピだよ！」`;
    if (nutri.p >= 20) return `エンちゃん「たんぱく質 ${nutri.p}g しっかり！食べごたえも栄養バランスもバッチリ！」`;
    if (nutri.fiber >= 4.0) return `エンちゃん「食物繊維 ${nutri.fiber}g！お腹にやさしくて毎日食べたいね！」`;
    return `エンちゃん「いい感じ！エネルギー ${nutri.kcal}kcal・食塩 ${nutri.salt}g。もう1品足してバランスを見てみよう！」`;
  }

  /* =========================================================
     1. 役立ち：レシピ献立タブへ「楽しい投稿UX＆WEB/ユーザー2本柱」統合
     ========================================================= */
  function injectRecipeProHub() {
    const tipsBody = document.getElementById('enTipsProBody');
    const isRecipeTab = document.querySelector('#view-tips .en-tips-tab.active[data-tptab="recipe"]');
    if (!tipsBody || !isRecipeTab) return;

    const segBar = tipsBody.querySelector('.en-tp-seg');
    const activeSub = segBar?.querySelector('.en-tp-seg-btn.active')?.getAttribute('data-rmode') || 'week';

    // 買物リスト表示時は邪魔をしない
    if (activeSub === 'buy') {
      document.getElementById('enP4RecipeHub')?.remove();
      return;
    }

    let host = document.getElementById('enP4RecipeHub');
    if (!host) {
      host = document.createElement('section');
      host.id = 'enP4RecipeHub';
      host.className = 'p4-panel';
      if (segBar) segBar.after(host);
      else tipsBody.prepend(host);
    }

    // 1週間＆栄養モード：画面を圧迫しないコンパクト投稿＆スタンプバー
    if (activeSub === 'week') {
      host.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="min-width:0;flex:1;">
            <div style="font-size:14px;font-weight:900;color:#172026;">👩‍🍳 あなたの旬レシピを投稿しよう</div>
            <div style="font-size:11.5px;color:#52606d;margin-top:2px;">食材タップで八訂PFC＆分岐按分を自動計算 ・ 旬スタンプ ${p4.stamps.length}個 ／ 優先 ${p4.priorityPoints}pt</div>
          </div>
          <div class="p4-row">
            <button type="button" class="p4-btn soft" id="enP4GoUserRecipesBtn" style="padding:7px 11px;font-size:12px;">みんなの投稿 (${p4.userRecipes.length})</button>
            <button type="button" class="p4-btn primary" id="enP4OpenRecipeForm" style="padding:7px 12px;font-size:12px;">✨ 30秒パシャッと投稿</button>
          </div>
        </div>
      `;
      host.querySelector('#enP4OpenRecipeForm')?.addEventListener('click', openRecipeComposerModal);
      host.querySelector('#enP4GoUserRecipesBtn')?.addEventListener('click', () => {
        p4.recipeSourceFilter = 'all';
        saveStore();
        tipsBody.querySelector('.en-tp-seg-btn[data-rmode="list"]')?.click();
      });
      return;
    }

    // レシピ一覧モード：WEB公式 × ユーザー投稿 2本柱（.en-tp-seg は絶対に隠さない）
    Array.from(tipsBody.children).forEach(child => {
      if (child.id === 'enP4RecipeHub' || child.classList.contains('en-tp-seg')) {
        child.style.display = '';
        return;
      }
      child.style.display = p4.recipeSourceFilter === 'user' ? 'none' : '';
    });

    const userCardsHtml = (p4.recipeSourceFilter === 'web') ? '' : `
      <div class="p4-card-grid" style="margin-top:10px;">
        ${p4.userRecipes.map(r => {
          const calc = r.hasBranch
            ? calcBranchedNutrition(r.baseItems, r.splitPctA, r.extraA, r.extraB)
            : { base: calcNutrition(r.baseItems) };
          const aff = AFF50_CATALOG.find(a => a.id === r.aff50Id);
          return `
            <article class="p4-recipe-card">
              <div class="p4-recipe-thumb">
                <img src="${esc(r.photo || 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/daikon.webp')}" alt="${esc(r.title)}">
                <span class="p4-badge user" style="position:absolute;top:8px;left:8px;">👩‍🍳 ユーザー投稿</span>
                ${r.certified ? '<span class="p4-badge pts" style="position:absolute;top:8px;right:8px;">👏 認定済み (+1pt)</span>' : ''}
              </div>
              <div class="p4-recipe-body">
                <div style="font-size:14px;font-weight:900;line-height:1.35;">${esc(r.title)}</div>
                <div style="font-size:11.5px;color:#52606d;">投稿者：${esc(r.author)} ／ ${esc(r.createdAt || '新着')}</div>
                <div style="font-size:11.5px;background:#f4fbf5;padding:7px 9px;border-radius:9px;font-weight:800;color:#166534;">
                  八訂ベース合計：${calc.base.kcal}kcal ／ P:${calc.base.p}g F:${calc.base.f}g C:${calc.base.c}g ／ 塩${calc.base.salt}g ／ VC:${calc.base.vc}mg
                </div>
                ${r.hasBranch ? `
                  <div class="p4-branch-compare">
                    <div class="p4-branch-box">
                      <strong>${esc(r.branchAName)}（${calc.pctA}%按分）</strong>
                      <div>${calc.a.kcal}kcal / P${calc.a.p} F${calc.a.f} C${calc.a.c} / 塩${calc.a.salt}g</div>
                    </div>
                    <div class="p4-branch-box">
                      <strong>${esc(r.branchBName)}（${calc.pctB}%按分）</strong>
                      <div>${calc.b.kcal}kcal / P${calc.b.p} F${calc.b.f} C${calc.b.c} / 塩${calc.b.salt}g</div>
                    </div>
                  </div>
                ` : ''}
                <div style="font-size:12px;color:#334155;white-space:pre-line;line-height:1.45;">${esc(r.steps)}</div>
                ${aff ? `
                  <div style="padding:7px 9px;border-radius:9px;background:#fffbeb;border:1px solid #fde68a;font-size:11.5px;font-weight:700;color:#92400e;">
                    🤝 50:50おすすめ：${esc(aff.name)}（${esc(aff.price)}）
                  </div>
                ` : ''}
                <div class="p4-row" style="margin-top:auto;padding-top:6px;border-top:1px dashed rgba(15,23,42,0.08);">
                  <button type="button" class="p4-btn soft" data-cooked="${esc(r.id)}" style="padding:5px 10px;font-size:11.5px;">🍳 作ったよ (${r.cookedCount || 0})</button>
                  <button type="button" class="p4-btn ${r.certified ? 'amber' : ''}" data-certrec="${esc(r.id)}" style="padding:5px 10px;font-size:11.5px;margin-left:auto;">
                    ${r.certified ? '👏 つくり手認定済み' : '👏 参考になった認定 (+1pt)'}
                  </button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    host.innerHTML = `
      <div class="p4-head">
        <div>
          <h3 class="p4-title">みんなの旬レシピ</h3>
          <div class="p4-sub">食材を選ぶだけで八訂栄養＆分岐按分を自動計算。投稿で旬スタンプが貯まります</div>
        </div>
        <div class="p4-row">
          <span class="p4-badge pts">🎟️ 優先 ${p4.priorityPoints}pt</span>
          <button type="button" class="p4-btn primary" id="enP4OpenRecipeForm">✨ 30秒パシャッと投稿</button>
        </div>
      </div>

      <div class="p4-stamp-strip" title="投稿すると旬スタンプが増えます">
        <span style="font-size:11.5px;font-weight:900;color:#92400e;flex-shrink:0;">🏅 旬図鑑スタンプ (${p4.stamps.length}個)：</span>
        ${p4.stamps.map(st => `<span class="p4-stamp">🌸 ${esc(st)}</span>`).join('')}
      </div>

      <div class="p4-scroll">
        <button type="button" class="p4-chip ${p4.recipeSourceFilter === 'all' ? 'active' : ''}" data-rsrc="all">🌐＋👩‍🍳 すべて表示</button>
        <button type="button" class="p4-chip ${p4.recipeSourceFilter === 'user' ? 'active' : ''}" data-rsrc="user">👩‍🍳 ユーザー投稿のみ (${p4.userRecipes.length})</button>
        <button type="button" class="p4-chip ${p4.recipeSourceFilter === 'web' ? 'active' : ''}" data-rsrc="web">🌐 編集部・WEB公式のみ</button>
      </div>

      ${userCardsHtml}
    `;

    host.querySelector('#enP4OpenRecipeForm')?.addEventListener('click', openRecipeComposerModal);
    host.querySelectorAll('[data-rsrc]').forEach(b => {
      b.addEventListener('click', () => {
        p4.recipeSourceFilter = b.getAttribute('data-rsrc');
        saveStore();
        injectRecipeProHub();
      });
    });
    host.querySelectorAll('[data-cooked]').forEach(b => {
      b.addEventListener('click', () => {
        const rec = p4.userRecipes.find(x => x.id === b.getAttribute('data-cooked'));
        if (!rec) return;
        rec.cookedCount = (rec.cookedCount || 0) + 1;
        saveStore();
        injectRecipeProHub();
        if (window.ENJOY_NOTIFY) {
          window.ENJOY_NOTIFY({ type: 'feed', title: `「${rec.title}」に作ったよ！を送りました`, detail: '投稿者へエンちゃんからお知らせが届きます', targetTab: 'tips' });
        }
      });
    });
    host.querySelectorAll('[data-certrec]').forEach(b => {
      b.addEventListener('click', () => {
        const rec = p4.userRecipes.find(x => x.id === b.getAttribute('data-certrec'));
        if (!rec || rec.certified) return;
        if (window.ENJOY_CLOUD?.isLoggedIn() && rec.cloudId) {
          window.ENJOY_CLOUD.certifyRecipeInCloud(rec.cloudId).then(r => {
            if (r && r.error) return;
            rec.certified = true;
            p4.priorityPoints += 1;
            saveStore();
            injectRecipeProHub();
          });
          return;
        }
        rec.certified = true;
        p4.priorityPoints += 1;
        saveStore();
        injectRecipeProHub();
        if (window.ENJOY_NOTIFY) {
          window.ENJOY_NOTIFY({ type: 'feed', title: '👏 つくり手認定！先行販売優先ポイント +1pt', detail: `現在の保有ポイント：${p4.priorityPoints}pt`, targetTab: 'tips' });
        }
      });
    });
  }

  function openRecipeComposerModal() {
    let bd = document.getElementById('enP4RecipeModal');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enP4RecipeModal';
      bd.addEventListener('click', e => { if (e.target === bd) bd.classList.remove('open'); });
      document.body.appendChild(bd);
    }

    const draft = {
      title: '',
      photo: '',
      seasonTag: '冬大根',
      steps: '',
      baseItems: [{ ingId: 'daikon', grams: 200 }, { ingId: 'chicken', grams: 150 }],
      proOpen: false,
      hasBranch: false,
      splitPctA: 50,
      branchAName: 'A：やさしい和風',
      branchBName: 'B：しっかり大人味',
      extraA: [{ ingId: 'miso', grams: 18 }],
      extraB: [{ ingId: 'curry', grams: 3 }, { ingId: 'shoyu', grams: 12 }],
      aff50Id: '',
      originalConfirmed: true
    };

    const renderComposer = () => {
      const baseN = calcNutrition(draft.baseItems);
      const branchN = draft.hasBranch ? calcBranchedNutrition(draft.baseItems, draft.splitPctA, draft.extraA, draft.extraB) : null;
      const ngHit = NG_MEDICAL_WORDS.find(w => (draft.title + draft.steps).includes(w));

      bd.innerHTML = `
        <div class="p4-modal-sheet">
          <div class="p4-modal-head">
            <div>
              <div class="p4-kicker">STRESS-FREE RECIPE STUDIO（八訂リアルタイム計算）</div>
              <div class="p4-title">👩‍🍳 30秒パシャッとレシピ投稿</div>
            </div>
            <button type="button" class="p4-btn" id="rcClose">✕ 閉じる</button>
          </div>
          <div class="p4-modal-body">
            <!-- 写真アップ（自動WebP圧縮） -->
            <label class="p4-dropzone">
              <input type="file" id="rcPhotoFile" accept="image/*" style="display:none;">
              ${draft.photo
                ? `<img src="${draft.photo}" style="max-height:130px;border-radius:10px;margin-bottom:6px;"><div style="font-size:11.5px;font-weight:800;color:#246a36;">✅ 自動WebP軽量化＆EXIF削除済み（タップで差し替え）</div>`
                : `<div style="font-size:13px;font-weight:900;color:#246a36;">📸 料理写真を1枚選ぶ（自動で軽量WebPに変換）</div><div style="font-size:11.5px;color:#52606d;margin-top:2px;">写真なしでも投稿できます</div>`
              }
            </label>

            <label style="font-size:12px;font-weight:800;">料理名（必須）
              <input type="text" id="rcTitle" value="${esc(draft.title)}" placeholder="例：皮ごと冬大根のほっこり塩麹スープ" style="width:100%;margin-top:4px;padding:10px 12px;box-sizing:border-box;">
            </label>

            <!-- 食材チップ選択（八訂マスター自動計算） -->
            <div>
              <div style="font-size:12px;font-weight:800;margin-bottom:6px;">🥬 使った食材をタップで追加（日本食品標準成分表・八訂で即計算）</div>
              <div class="p4-scroll" style="margin-bottom:8px;">
                ${MEXT8_DB.map(m => `<button type="button" class="p4-chip" data-adding="${m.id}">＋ ${esc(m.name.split('（')[0])}</button>`).join('')}
              </div>
              <div style="display:grid;gap:6px;">
                ${draft.baseItems.map((it, idx) => {
                  const m = MEXT8_DB.find(x => x.id === it.ingId);
                  return `
                    <div class="p4-row" style="justify-content:space-between;background:#f8fafc;padding:7px 10px;border-radius:10px;">
                      <span style="font-size:12.5px;font-weight:800;">${esc(m?.name || it.ingId)}</span>
                      <div class="p4-row">
                        <input type="number" data-ingg="${idx}" value="${it.grams}" min="1" max="3000" style="width:74px;padding:5px 7px;font-size:12.5px;">
                        <span style="font-size:12px;font-weight:700;">g</span>
                        <button type="button" class="p4-btn soft" data-deling="${idx}" style="padding:3px 8px;font-size:11px;">✕</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- リアルタイム栄養ゲージ＆エンちゃん相づち -->
            <div class="p4-nutri-box">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:12.5px;color:#166534;">📊 リアルタイム八訂栄養ゲージ（ベース合計）</strong>
                <span style="font-size:13px;font-weight:900;">${baseN.kcal} kcal / 塩分 ${baseN.salt}g</span>
              </div>
              <div class="p4-gauge-grid">
                ${[
                  ['たんぱく質 (P)', `${baseN.p}g`, Math.min(100, baseN.p * 3), '#246a36'],
                  ['ビタミンC', `${baseN.vc}mg`, Math.min(100, baseN.vc * 1.2), '#d97706'],
                  ['食物繊維', `${baseN.fiber}g`, Math.min(100, baseN.fiber * 12), '#0284c7'],
                  ['鉄分', `${baseN.fe}mg`, Math.min(100, baseN.fe * 25), '#be123c']
                ].map(([lbl, val, pct, col]) => `
                  <div class="p4-gauge-item">
                    <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;"><span>${lbl}</span><span>${val}</span></div>
                    <div class="p4-gauge-bar-bg"><div class="p4-gauge-bar-fill" style="width:${pct}%;background:${col};"></div></div>
                  </div>
                `).join('')}
              </div>
              <div class="p4-enchan-cheer">🕊️ <span>${esc(getEnchanCheerText(baseN))}</span></div>
            </div>

            <!-- ざっくり手順＋音声入力 -->
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <label style="font-size:12px;font-weight:800;">ざっくり手順（必須）</label>
                <button type="button" class="p4-btn soft" id="rcVoiceBtn" style="padding:4px 9px;font-size:11px;">🎙️ 音声で入力</button>
              </div>
              <textarea id="rcSteps" rows="3" placeholder="1. 大根をいちょう切りにして鍋へ…&#10;2. 塩麹と水で10分煮たら完成！" style="width:100%;padding:9px 11px;box-sizing:border-box;">${esc(draft.steps)}</textarea>
            </div>

            ${ngHit ? `<div class="p4-badge warn" style="padding:8px 11px;border-radius:10px;white-space:normal;">⚠️ 薬機法ガイド警告：「${esc(ngHit)}」のような医療効能表現は避け、「からだにやさしい」「元気チャージ」等へ言い換えてください。</div>` : ''}

            <!-- 2層目：プロ設定（分岐レシピ厳密按分 ＆ 50:50紐づけ） -->
            <div>
              <button type="button" class="p4-btn soft" id="rcTogglePro" style="width:100%;justify-content:space-between;">
                <span>⚙️ ＋ 詳細・プロ設定を開く（厳密分岐按分 ／ 50:50おすすめ調味料紐づけ）</span>
                <span>${draft.proOpen ? '▲ 閉じる' : '▼ 開く'}</span>
              </button>
              ${draft.proOpen ? `
                <div class="p4-panel" style="margin-top:8px;background:#fcfdf9;">
                  <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:800;margin-bottom:10px;">
                    <input type="checkbox" id="rcHasBranch" ${draft.hasBranch ? 'checked' : ''}> 共通ベースからの「2分岐レシピ」を設定する（按分で栄養ズレゼロ）
                  </label>
                  ${draft.hasBranch ? `
                    <div style="display:grid;gap:8px;margin-bottom:12px;">
                      <label style="font-size:12px;font-weight:800;">取り分け比率（A：${draft.splitPctA}% ／ B：${100 - draft.splitPctA}%）
                        <input type="range" id="rcSplitPct" min="20" max="80" step="5" value="${draft.splitPctA}" style="width:100%;margin-top:4px;">
                      </label>
                      <div class="p4-branch-compare">
                        <div class="p4-branch-box">
                          <input type="text" id="rcBrA" value="${esc(draft.branchAName)}" style="width:100%;padding:6px 8px;font-size:12px;box-sizing:border-box;margin-bottom:5px;">
                          <div>追加：米みそ18g</div>
                          <strong style="color:#246a36;">厳密算出：${branchN.a.kcal}kcal / P${branchN.a.p} F${branchN.a.f} C${branchN.a.c} / 塩${branchN.a.salt}g</strong>
                        </div>
                        <div class="p4-branch-box">
                          <input type="text" id="rcBrB" value="${esc(draft.branchBName)}" style="width:100%;padding:6px 8px;font-size:12px;box-sizing:border-box;margin-bottom:5px;">
                          <div>追加：カレー粉3g＋しょうゆ12g</div>
                          <strong style="color:#246a36;">厳密算出：${branchN.b.kcal}kcal / P${branchN.b.p} F${branchN.b.f} C${branchN.b.c} / 塩${branchN.b.salt}g</strong>
                        </div>
                      </div>
                    </div>
                  ` : ''}

                  <label style="font-size:12px;font-weight:800;">🤝 レシピ内 50:50おすすめ調味料・道具（運営厳選カタログから1タップ）
                    <select id="rcAff50" style="width:100%;margin-top:4px;padding:8px 10px;box-sizing:border-box;">
                      <option value="">紐づけない</option>
                      ${AFF50_CATALOG.map(a => `<option value="${a.id}" ${draft.aff50Id === a.id ? 'selected' : ''}>${esc(a.name)}（${esc(a.price)}）</option>`).join('')}
                    </select>
                  </label>
                </div>
              ` : ''}
            </div>

            <label style="font-size:11.5px;color:#475569;display:flex;align-items:center;gap:6px;">
              <input type="checkbox" id="rcOrigChk" ${draft.originalConfirmed ? 'checked' : ''}> 他サイトの丸写しではないオリジナル（またはアレンジ）レシピであることを確認しました
            </label>

            <div class="p4-row" style="justify-content:flex-end;">
              <button type="button" class="p4-btn" id="rcCancel">キャンセル</button>
              <button type="button" class="p4-btn primary" id="rcSubmit" ${ngHit ? 'disabled' : ''}>✨ レシピを公開して旬スタンプをもらう</button>
            </div>
          </div>
        </div>
      `;

      bd.querySelector('#rcClose')?.addEventListener('click', () => bd.classList.remove('open'));
      bd.querySelector('#rcCancel')?.addEventListener('click', () => bd.classList.remove('open'));
      bd.querySelector('#rcTitle')?.addEventListener('input', e => { draft.title = e.target.value; });
      bd.querySelector('#rcSteps')?.addEventListener('input', e => { draft.steps = e.target.value; });
      bd.querySelector('#rcOrigChk')?.addEventListener('change', e => { draft.originalConfirmed = e.target.checked; });
      bd.querySelector('#rcPhotoFile')?.addEventListener('change', async e => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          const res = await compressImageToWebP(f, 800, 0.8);
          draft.photo = res.dataUrl;
          renderComposer();
        } catch (err) { alert(err.message); }
      });
      bd.querySelectorAll('[data-adding]').forEach(b => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-adding');
          const m = MEXT8_DB.find(x => x.id === id);
          draft.baseItems.push({ ingId: id, grams: m?.unitG || 100 });
          if (m) draft.seasonTag = m.name.split('（')[0];
          renderComposer();
        });
      });
      bd.querySelectorAll('[data-ingg]').forEach(inp => {
        inp.addEventListener('change', () => {
          const idx = Number(inp.getAttribute('data-ingg'));
          draft.baseItems[idx].grams = Math.max(1, Number(inp.value) || 100);
          renderComposer();
        });
      });
      bd.querySelectorAll('[data-deling]').forEach(b => {
        b.addEventListener('click', () => {
          draft.baseItems.splice(Number(b.getAttribute('data-deling')), 1);
          renderComposer();
        });
      });
      bd.querySelector('#rcTogglePro')?.addEventListener('click', () => { draft.proOpen = !draft.proOpen; renderComposer(); });
      bd.querySelector('#rcHasBranch')?.addEventListener('change', e => { draft.hasBranch = e.target.checked; renderComposer(); });
      bd.querySelector('#rcSplitPct')?.addEventListener('input', e => { draft.splitPctA = Number(e.target.value); renderComposer(); });
      bd.querySelector('#rcBrA')?.addEventListener('input', e => { draft.branchAName = e.target.value; });
      bd.querySelector('#rcBrB')?.addEventListener('input', e => { draft.branchBName = e.target.value; });
      bd.querySelector('#rcAff50')?.addEventListener('change', e => { draft.aff50Id = e.target.value; });

      bd.querySelector('#rcVoiceBtn')?.addEventListener('click', () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { alert('このブラウザは音声入力に未対応です（Chrome/Edgeで動作します）'); return; }
        const rec = new SR();
        rec.lang = 'ja-JP';
        rec.onresult = (ev) => {
          const txt = ev.results?.[0]?.[0]?.transcript || '';
          if (txt) {
            draft.steps = (draft.steps ? draft.steps + '\n' : '') + txt;
            renderComposer();
          }
        };
        rec.start();
      });

      bd.querySelector('#rcSubmit')?.addEventListener('click', () => {
        if (!draft.title.trim() || !draft.steps.trim()) {
          alert('料理名と手順を入力してください');
          return;
        }
        if (!draft.originalConfirmed) {
          alert('オリジナル確認のチェックを入れてください');
          return;
        }
        const myName = (typeof state !== 'undefined' && state.profile?.displayName) ? state.profile.displayName : 'あなた';
        const newRecObj = {
          id: 'ur-' + Date.now(),
          source: 'user',
          author: myName,
          title: draft.title.trim(),
          photo: draft.photo || 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/hakusai.webp',
          seasonTag: draft.seasonTag,
          steps: draft.steps.trim(),
          baseItems: draft.baseItems,
          hasBranch: draft.hasBranch,
          splitPctA: draft.splitPctA,
          branchAName: draft.branchAName,
          branchBName: draft.branchBName,
          extraA: draft.extraA,
          extraB: draft.extraB,
          aff50Id: draft.aff50Id,
          cookedCount: 0,
          certified: false,
          createdAt: 'たった今'
        };
        p4.userRecipes.unshift(newRecObj);
        if (window.ENJOY_CLOUD?.isLoggedIn()) {
          window.ENJOY_CLOUD.publishRecipeToCloud(newRecObj).then(cid => {
            if (cid) { newRecObj.id = cid; newRecObj.cloudId = cid; saveStore(); }
          });
        }
        if (draft.seasonTag && !p4.stamps.includes(draft.seasonTag)) {
          p4.stamps.push(draft.seasonTag);
        }
        saveStore();
        bd.classList.remove('open');
        p4.recipeSourceFilter = 'all';
        injectRecipeProHub();
        if (window.ENJOY_NOTIFY) {
          window.ENJOY_NOTIFY({
            type: 'feed',
            title: `レシピ公開＆「${draft.seasonTag}」スタンプ獲得！`,
            detail: 'つくり手認定👏がつくと先行販売優先ポイント+1が貯まります',
            targetTab: 'tips'
          });
        }
      });
    };

    bd.classList.add('open');
    renderComposer();
  }

  /* =========================================================
     2. 役立ち：旬の者たちタブへ「ユーザー写真シーズン採用＆ズレ報告」統合
     ========================================================= */
  function injectShunPhotoContest() {
    const tipsBody = document.getElementById('enTipsProBody');
    const isShunTab = document.querySelector('#view-tips .en-tips-tab.active[data-tptab="shun"]');
    if (!tipsBody || !isShunTab) return;

    applyOfficialImageOverrides();

    let box = document.getElementById('enP4ShunPhotoContest');
    if (!box) {
      box = document.createElement('section');
      box.id = 'enP4ShunPhotoContest';
      box.className = 'p4-panel';
      tipsBody.appendChild(box);
    }

    const visibleSubs = p4.photoSubmissions.filter(x => x.status !== 'hidden');

    box.innerHTML = `
      <div class="p4-head">
        <div>
          <div class="p4-kicker">SEASONAL USER PHOTO CONTEST（毎シーズン1枚採用）</div>
          <h3 class="p4-title">📸 みんなの旬写真ギャラリー</h3>
          <div class="p4-sub">毎シーズン上位1枚を公式写真に採用（採用で先行優先ポイント＋1）</div>
        </div>
        <div class="p4-row">
          <button type="button" class="p4-btn soft" id="enP4ReportMismatchBtn">🚩 WEB写真のズレ報告</button>
          <button type="button" class="p4-btn primary" id="enP4OpenPhotoPost">📸 旬写真を投稿する</button>
        </div>
      </div>

      <div class="p4-photo-grid">
        ${visibleSubs.map(ph => `
          <div class="p4-photo-card ${ph.status === 'official' ? 'is-official' : ''}">
            <img class="p4-photo-img" src="${esc(ph.dataUrl)}" alt="${esc(ph.targetName)}">
            <div style="padding:10px;display:flex;flex-direction:column;gap:5px;flex:1;">
              <div class="p4-row" style="justify-content:space-between;">
                <span class="p4-badge ${ph.status === 'official' ? 'pts' : 'user'}">
                  ${ph.status === 'official' ? '👑 今シーズン公式採用 (+1pt)' : `🥬 ${esc(ph.targetName)} 候補`}
                </span>
                <span style="font-size:11px;color:#64748b;">${esc(ph.author)}</span>
              </div>
              <div style="font-size:12px;color:#334155;line-height:1.4;">${esc(ph.caption)}</div>
              <div class="p4-row" style="margin-top:auto;padding-top:6px;">
                <button type="button" class="p4-btn ${ph.votedByMe ? 'primary' : 'soft'}" data-phvote="${esc(ph.id)}" style="padding:4px 9px;font-size:11.5px;">
                  👍 おいしそう (${ph.votes})
                </button>
                <button type="button" class="p4-btn soft" data-phrep="${esc(ph.id)}" style="padding:4px 8px;font-size:11px;margin-left:auto;" title="不適切・ズレ写真を通報">🚩</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    box.querySelector('#enP4OpenPhotoPost')?.addEventListener('click', openUserPhotoModal);
    box.querySelector('#enP4ReportMismatchBtn')?.addEventListener('click', () => {
      const target = window.prompt('写真と食材がズレていると感じた食材名を入力してください（例：冬大根 / 白菜 / れんこん）');
      if (!target || !target.trim()) return;
      const k = target.trim();
      p4.mismatchReports[k] = (p4.mismatchReports[k] || 0) + 1;
      saveStore();
      if (window.ENJOY_CLOUD?.isLoggedIn()) {
        window.ENJOY_CLOUD.submitContentReportToCloud('mismatch', k, 'WEB写真の食材ズレ報告');
      }
      if (window.ENJOY_NOTIFY) {
        window.ENJOY_NOTIFY({ type: 'feed', title: `「${k}」の写真ズレ報告を受け付けました`, detail: '管理人メディア室の優先差し替えリストへ自動登録されました', targetTab: 'tips' });
      }
    });
    box.querySelectorAll('[data-phvote]').forEach(b => {
      b.addEventListener('click', () => {
        const ph = p4.photoSubmissions.find(x => x.id === b.getAttribute('data-phvote'));
        if (!ph) return;
        ph.votedByMe = !ph.votedByMe;
        ph.votes += ph.votedByMe ? 1 : -1;
        saveStore();
        if (window.ENJOY_CLOUD?.isLoggedIn() && ph.cloudId) {
          window.ENJOY_CLOUD.toggleSeasonPhotoVoteInCloud(ph.cloudId, ph.votedByMe);
        }
        injectShunPhotoContest();
      });
    });
    box.querySelectorAll('[data-phrep]').forEach(b => {
      b.addEventListener('click', () => {
        const ph = p4.photoSubmissions.find(x => x.id === b.getAttribute('data-phrep'));
        if (!ph) return;
        if (!window.confirm('この写真を「不適切・食材違い」として通報しますか？（3件で自動非表示になります）')) return;
        ph.reports = (ph.reports || 0) + 1;
        if (ph.reports >= 3) ph.status = 'hidden';
        saveStore();
        if (window.ENJOY_CLOUD?.isLoggedIn()) {
          window.ENJOY_CLOUD.submitContentReportToCloud('season_photo', ph.cloudId || ph.id, '不適切・食材違い報告');
        }
        injectShunPhotoContest();
      });
    });
  }

  function openUserPhotoModal() {
    let bd = document.getElementById('enP4PhotoModal');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enP4PhotoModal';
      bd.addEventListener('click', e => { if (e.target === bd) bd.classList.remove('open'); });
      document.body.appendChild(bd);
    }
    let uploadedWebp = '';

    bd.innerHTML = `
      <div class="p4-modal-sheet" style="width:min(520px,100%);">
        <div class="p4-modal-head">
          <div>
            <div class="p4-kicker">USER PHOTO SUBMISSION</div>
            <div class="p4-title">📸 旬食材・料理の写真を応募する</div>
          </div>
          <button type="button" class="p4-btn" id="upClose">✕</button>
        </div>
        <div class="p4-modal-body">
          <label style="font-size:12px;font-weight:800;">対象の旬食材
            <select id="upTarget" style="width:100%;margin-top:4px;padding:9px 10px;box-sizing:border-box;">
              <option value="daikon:冬大根">冬大根</option>
              <option value="hakusai:白菜">白菜</option>
              <option value="horenso:ほうれん草">ほうれん草</option>
              <option value="mikan:温州みかん">温州みかん</option>
              <option value="renkon:れんこん">れんこん</option>
              <option value="ichigo:いちご">いちご</option>
              <option value="yuzu:ゆず">ゆず</option>
            </select>
          </label>
          <label class="p4-dropzone" id="upZone">
            <input type="file" id="upFile" accept="image/*" style="display:none;">
            <div id="upPreviewArea" style="font-size:12.5px;font-weight:800;color:#246a36;">📸 写真を選択（自動WebP軽量化・EXIF除去）</div>
          </label>
          <label style="font-size:12px;font-weight:800;">ひとこと（産地やおすすめの食べ方）
            <input type="text" id="upCap" placeholder="例：今朝とれたての甘い白菜です！" style="width:100%;margin-top:4px;padding:9px 11px;box-sizing:border-box;">
          </label>
          <div style="font-size:11.5px;color:#52606d;">※毎シーズン1枚が公式採用され、採用者には先行販売優先ポイント＋1が付与されます。</div>
          <div class="p4-row" style="justify-content:flex-end;">
            <button type="button" class="p4-btn" id="upCancel">閉じる</button>
            <button type="button" class="p4-btn primary" id="upSubmit">応募する</button>
          </div>
        </div>
      </div>
    `;
    bd.classList.add('open');
    bd.querySelector('#upClose')?.addEventListener('click', () => bd.classList.remove('open'));
    bd.querySelector('#upCancel')?.addEventListener('click', () => bd.classList.remove('open'));
    bd.querySelector('#upFile')?.addEventListener('change', async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const res = await compressImageToWebP(f, 800, 0.8);
        uploadedWebp = res.dataUrl;
        bd.querySelector('#upPreviewArea').innerHTML = `<img src="${uploadedWebp}" style="max-height:140px;border-radius:10px;display:block;margin:0 auto 6px;"><span>✅ WebP変換完了 (${res.width}x${res.height} / 約${res.kb}KB・EXIF削除済)</span>`;
      } catch (err) { alert(err.message); }
    });
    bd.querySelector('#upSubmit')?.addEventListener('click', () => {
      if (!uploadedWebp) { alert('写真を選んでください'); return; }
      const [tid, tname] = (bd.querySelector('#upTarget')?.value || 'daikon:冬大根').split(':');
      const cap = (bd.querySelector('#upCap')?.value || '').trim() || `${tname}の旬ショット！`;
      const myName = (typeof state !== 'undefined' && state.profile?.displayName) ? state.profile.displayName : 'あなた';
      const newPhObj = {
        id: 'ph-' + Date.now(),
        targetId: tid,
        targetName: tname,
        season: '2026冬',
        author: myName,
        caption: cap,
        dataUrl: uploadedWebp,
        votes: 1,
        votedByMe: true,
        reports: 0,
        status: 'candidate'
      };
      p4.photoSubmissions.unshift(newPhObj);
      if (window.ENJOY_CLOUD?.isLoggedIn()) {
        window.ENJOY_CLOUD.publishSeasonPhotoToCloud(newPhObj).then(res => {
          if (res?.id) { newPhObj.id = res.id; newPhObj.cloudId = res.id; if (res.image_url) newPhObj.dataUrl = res.image_url; saveStore(); injectShunPhotoContest(); }
        });
      }
      saveStore();
      bd.classList.remove('open');
      injectShunPhotoContest();
      if (window.ENJOY_NOTIFY) {
        window.ENJOY_NOTIFY({ type: 'feed', title: `「${tname}」の旬写真を応募しました！`, detail: 'みんなのおいしそう👍が集まると今シーズン公式写真に採用されます', targetTab: 'tips' });
      }
    });
  }

  /* =========================================================
     3. 管理人専用「Webメディア＆写真WebPアップローダー室」
     ========================================================= */
  window.ENJOY_OPEN_ADMIN_MEDIA = openAdminMediaModal;
  function ensureAdminFab() {
    let fab = document.getElementById('enP4AdminFab');
    if (!fab) {
      fab = document.createElement('button');
      fab.id = 'enP4AdminFab';
      fab.type = 'button';
      fab.innerHTML = '🛠️ <span>管理人メディア室</span>';
      fab.addEventListener('click', openAdminMediaModal);
      document.body.appendChild(fab);
    }
  }

  function openAdminMediaModal() {
    if (!adminUnlocked && window.ENJOY_CLOUD?.isAdmin()) adminUnlocked = true;
    if (!adminUnlocked) {
      const pin = window.prompt('管理人PINを入力してください（Supabase管理人ログイン時はPIN不要／開発PIN：enjoy）');
      if (pin !== ADMIN_PIN) {
        if (pin !== null) alert('PINが一致しません');
        return;
      }
      adminUnlocked = true;
    }

    let bd = document.getElementById('enP4AdminModal');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enP4AdminModal';
      bd.addEventListener('click', e => { if (e.target === bd) bd.classList.remove('open'); });
      document.body.appendChild(bd);
    }

    let pendingWebp = null;

    const renderAdmin = () => {
      const pendingCands = p4.photoSubmissions.filter(x => x.status === 'candidate');
      const mismatchList = Object.entries(p4.mismatchReports || {});

      bd.innerHTML = `
        <div class="p4-modal-sheet">
          <div class="p4-modal-head">
            <div>
              <div class="p4-kicker">ADMIN WEB MEDIA UPLOADER（自動WebP圧縮＆即時反映）</div>
              <div class="p4-title">🛠️ 管理人メディア・写真採用コントロール室</div>
            </div>
            <button type="button" class="p4-btn" id="adClose">✕ 閉じる</button>
          </div>
          <div class="p4-modal-body">
            <div class="p4-scroll">
              <button type="button" class="p4-chip ${adminTab === 'upload' ? 'active' : ''}" data-adtab="upload">📤 Web写真アップローダー</button>
              <button type="button" class="p4-chip ${adminTab === 'review' ? 'active' : ''}" data-adtab="review">👑 シーズン採用審査 (${pendingCands.length})</button>
              <button type="button" class="p4-chip ${adminTab === 'mismatch' ? 'active' : ''}" data-adtab="mismatch">🚩 ズレ報告リスト (${mismatchList.length})</button>
            </div>

            ${adminTab === 'upload' ? `
              <div class="p4-panel" style="margin:0;background:#fcfdf9;">
                <div style="font-size:12.5px;font-weight:800;margin-bottom:8px;">農家さん写真・野菜写真・メニュー写真をブラウザから直接WebP化＆即時適用</div>
                <div style="display:grid;gap:9px;">
                  <label style="font-size:12px;font-weight:800;">カテゴリ＆反映先ID
                    <select id="adTargetId" style="width:100%;margin-top:4px;padding:8px 10px;box-sizing:border-box;">
                      <option value="daikon">旬の食材：冬大根 (daikon)</option>
                      <option value="hakusai">旬の食材：白菜 (hakusai)</option>
                      <option value="horenso">旬の食材：ほうれん草 (horenso)</option>
                      <option value="mikan">旬の食材：温州みかん (mikan)</option>
                      <option value="renkon">旬の食材：れんこん (renkon)</option>
                      <option value="ichigo">旬の食材：いちご (ichigo)</option>
                      <option value="yuzu">旬の食材：ゆず (yuzu)</option>
                      <option value="farmer_hero">農家・つくり手ギャラリー写真</option>
                      <option value="menu_hero">料理メニュー・レシピ写真</option>
                    </select>
                  </label>

                  <label class="p4-dropzone">
                    <input type="file" id="adFile" accept="image/*" style="display:none;">
                    ${pendingWebp
                      ? `<img src="${pendingWebp.dataUrl}" style="max-height:150px;border-radius:10px;display:block;margin:0 auto 6px;"><div style="font-size:12px;font-weight:800;color:#246a36;">✅ WebP変換済み：${pendingWebp.width}×${pendingWebp.height}px ／ 約${pendingWebp.kb}KB（EXIF除去済）</div>`
                      : `<div style="font-size:13px;font-weight:900;color:#246a36;">📸 クリックして写真を選択（スマホ撮影写真そのままOK）</div><div style="font-size:11.5px;color:#52606d;margin-top:2px;">自動で幅800px以下・軽量WebPに変換します</div>`
                    }
                  </label>

                  <div class="p4-row">
                    <button type="button" class="p4-btn primary" id="adApplyLive" ${!pendingWebp ? 'disabled' : ''}>🚀 サイト公式写真に即時反映</button>
                    <button type="button" class="p4-btn" id="adDownloadWebp" ${!pendingWebp ? 'disabled' : ''}>⬇️ R2用 .webp ファイルとして保存</button>
                  </div>
                  <div style="font-size:11.5px;color:#52606d;">※「R2用 .webp 保存」で落としたファイルを <code>C:\\ENjoy_Research\\assets\\custom_images\\</code> へ入れてバッチ実行（またはSTEP 5でSupabase Storage直結）すれば全ユーザーへ配信できます。</div>
                </div>
              </div>
            ` : adminTab === 'review' ? `
              <div style="display:grid;gap:10px;">
                ${p4.photoSubmissions.map(ph => `
                  <div class="p4-panel" style="margin:0;display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
                    <img src="${esc(ph.dataUrl)}" style="width:96px;height:72px;object-fit:cover;border-radius:10px;">
                    <div style="flex:1;min-width:160px;">
                      <div class="p4-row">
                        <span class="p4-badge ${ph.status === 'official' ? 'pts' : ph.status === 'hidden' ? 'warn' : 'user'}">${esc(ph.status)}</span>
                        <strong>${esc(ph.targetName)}</strong>
                        <span style="font-size:11.5px;color:#64748b;">by ${esc(ph.author)} / 👍${ph.votes} / 🚩${ph.reports}</span>
                      </div>
                      <div style="font-size:12px;margin-top:4px;">${esc(ph.caption)}</div>
                    </div>
                    <div class="p4-row">
                      <button type="button" class="p4-btn primary" data-adapprove="${esc(ph.id)}" style="padding:6px 10px;font-size:11.5px;">👑 公式採用 (+1pt)</button>
                      <button type="button" class="p4-btn danger" data-adhide="${esc(ph.id)}" style="padding:6px 10px;font-size:11.5px;">🚫 非表示</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div class="p4-panel" style="margin:0;">
                ${mismatchList.length ? mismatchList.map(([name, cnt]) => `
                  <div class="p4-row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(15,23,42,0.08);">
                    <span>🚩 <strong>${esc(name)}</strong>（ズレ報告 ${cnt}件）</span>
                    <button type="button" class="p4-btn soft" data-adclearmm="${esc(name)}" style="padding:4px 9px;font-size:11px;">差し替え完了</button>
                  </div>
                `).join('') : '<div style="font-size:12.5px;color:#52606d;">現在、写真ズレ報告はありません！メンテナンス不要です。</div>'}
              </div>
            `}
          </div>
        </div>
      `;

      bd.querySelector('#adClose')?.addEventListener('click', () => bd.classList.remove('open'));
      bd.querySelectorAll('[data-adtab]').forEach(b => {
        b.addEventListener('click', () => { adminTab = b.getAttribute('data-adtab'); renderAdmin(); });
      });
      bd.querySelector('#adFile')?.addEventListener('change', async e => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          pendingWebp = await compressImageToWebP(f, 800, 0.82);
          renderAdmin();
        } catch (err) { alert(err.message); }
      });
      bd.querySelector('#adApplyLive')?.addEventListener('click', () => {
        if (!pendingWebp) return;
        const tid = bd.querySelector('#adTargetId')?.value || 'daikon';
        p4.officialOverrides[tid] = pendingWebp.dataUrl;
        saveStore();
        applyOfficialImageOverrides();
        if (window.ENJOY_CLOUD?.isAdmin()) {
          window.ENJOY_CLOUD.uploadOfficialMediaToCloud(tid, pendingWebp.dataUrl).then(url => {
            if (url) { p4.officialOverrides[tid] = url; saveStore(); applyOfficialImageOverrides(); }
          });
        } else {
          alert(`「${tid}」の公式写真をこの端末へ反映しました！（全ユーザー配信は管理人ログインで自動実行）`);
        }
      });
      bd.querySelector('#adDownloadWebp')?.addEventListener('click', () => {
        if (!pendingWebp) return;
        const tid = bd.querySelector('#adTargetId')?.value || 'custom';
        const a = document.createElement('a');
        a.download = `${tid}.webp`;
        a.href = pendingWebp.dataUrl;
        a.click();
      });
      bd.querySelectorAll('[data-adapprove]').forEach(b => {
        b.addEventListener('click', () => {
          const ph = p4.photoSubmissions.find(x => x.id === b.getAttribute('data-adapprove'));
          if (!ph) return;
          // 同じ食材の旧公式を候補に戻して新採用
          p4.photoSubmissions.forEach(x => {
            if (x.targetId === ph.targetId && x.status === 'official') x.status = 'candidate';
          });
          ph.status = 'official';
          p4.officialOverrides[ph.targetId] = ph.dataUrl;
          p4.priorityPoints += 1;
          if (window.ENJOY_CLOUD?.isAdmin() && ph.cloudId) {
            window.ENJOY_CLOUD.approveSeasonPhotoInCloud(ph.cloudId);
          }
          saveStore();
          applyOfficialImageOverrides();
          injectShunPhotoContest();
          renderAdmin();
          if (window.ENJOY_NOTIFY) {
            window.ENJOY_NOTIFY({ type: 'feed', title: `👑 「${ph.targetName}」のシーズン公式写真を更新！`, detail: `${ph.author} さんへ先行販売優先ポイント +1pt を付与しました`, targetTab: 'tips' });
          }
        });
      });
      bd.querySelectorAll('[data-adhide]').forEach(b => {
        b.addEventListener('click', () => {
          const ph = p4.photoSubmissions.find(x => x.id === b.getAttribute('data-adhide'));
          if (!ph) return;
          ph.status = 'hidden';
          saveStore();
          injectShunPhotoContest();
          renderAdmin();
        });
      });
      bd.querySelectorAll('[data-adclearmm]').forEach(b => {
        b.addEventListener('click', () => {
          delete p4.mismatchReports[b.getAttribute('data-adclearmm')];
          saveStore();
          renderAdmin();
        });
      });
    };

    bd.classList.add('open');
    renderAdmin();
  }

  /* =========================================================
     4. 初期化＆役立ち再描画フック
     ========================================================= */
  function refreshPhase4() {
    ensureAdminFab();
    injectRecipeProHub();
    injectShunPhotoContest();
    applyOfficialImageOverrides();
  }

  /* === STEP5_CLOUD_BRIDGE === */
  window.ENJOY_P4_BRIDGE = {
    syncProfileMeta({ priorityPoints, stamps }) {
      if (typeof priorityPoints === 'number' && priorityPoints > p4.priorityPoints) p4.priorityPoints = priorityPoints;
      if (Array.isArray(stamps)) {
        stamps.forEach(st => { if (st && !p4.stamps.includes(st)) p4.stamps.push(st); });
      }
      saveStore();
      refreshPhase4();
    },
    mergeCloudData({ recipes, photos, officialMap }) {
      if (Array.isArray(recipes) && recipes.length) {
        const ids = new Set(recipes.map(r => r.id));
        const localOnly = p4.userRecipes.filter(r => !ids.has(r.id));
        p4.userRecipes = [...recipes, ...localOnly];
      }
      if (Array.isArray(photos) && photos.length) {
        const ids = new Set(photos.map(x => x.id));
        const localOnly = p4.photoSubmissions.filter(x => !ids.has(x.id));
        p4.photoSubmissions = [...photos, ...localOnly];
      }
      if (officialMap && typeof officialMap === 'object') {
        Object.assign(p4.officialOverrides, officialMap);
      }
      saveStore();
      refreshPhase4();
    }
  };
  window.ENJOY_REFRESH_PHASE4 = refreshPhase4;
  window.ENJOY_OPEN_RECIPE_FORM = openRecipeComposerModal;
  window.ENJOY_OPEN_USER_PHOTO_FORM = openUserPhotoModal;
  window.ENJOY_OPEN_ADMIN_MEDIA = openAdminMediaModal;

  function installHooks() {
    ['renderEnTips', 'switchView'].forEach(fnName => {
      const orig = window[fnName];
      if (typeof orig === 'function' && !orig.__p4Hooked) {
        const wrapped = function (...args) {
          const res = orig.apply(this, args);
          requestAnimationFrame(refreshPhase4);
          return res;
        };
        wrapped.__p4Hooked = true;
        window[fnName] = wrapped;
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      installHooks();
      refreshPhase4();
    }, 380);
    setTimeout(() => {
      installHooks();
      refreshPhase4();
    }, 750);
  });
})();
