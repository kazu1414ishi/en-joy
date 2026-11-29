/* =========================================================
   EN•joy 役立ちコーナー完全統合モジュール（patch_tips_pro.js v3）
   1) 旬の者たち：下の月ボタン廃止 ➔ バナー中央「今月(11月)」の横スクロールダイヤル切替
   2) 1週間献立ビルダー：月〜日 × 朝・昼・夜 × [主菜 / 副菜 / みそ汁 / ご飯 / ＋もう1品]
      ・ミスマッチ防止（スロット専用フィルタ＋時間帯＆和洋テイスト相性ソート）
      ・リアルタイムPFC＆不足栄養バランス反映（選択日の1日合計 ⇄ 7日間平均切替）
   3) 自動合算買い物リスト：全曜日×朝昼夜スロットから自動合算（近所チラシ・楽天Amazon 100%運営収益・レスキュー連動）
   4) ご近所レスキュー＆合法協力ドライバー ＋ ニュース2択
   ========================================================= */

(function () {
  const TIPS_STORE_KEY = 'en_joy_tips_pro_v3';
  const DAILY_HUB_KEY  = 'en_joy_daily_hub_v1';
  let tipsProInstalled = false;

  const T_SVG = {
    leaf:    `<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,
    book:    `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
    truck:   `<rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>`,
    news:    `<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M10 6h8M10 10h8M10 14h4"/>`,
    cart:    `<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.5L22 7H6"/>`,
    branch:  `<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8.5v7M8.5 6H15a3 3 0 0 1 3 3v0"/>`,
    pin:     `<path d="M12 21s-6-5.7-6-10a6 6 0 1 1 12 0c0 4.3-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>`,
    plus:    `<path d="M12 5v14M5 12h14"/>`,
    x:       `<path d="M18 6 6 18M6 6l12 12"/>`,
    check:   `<path d="M20 6 9 17l-5-5"/>`,
    ext:     `<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>`,
    shield:  `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
    sparkle: `<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3z"/>`,
    copy:    `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`,
    lock:    `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`,
    vote:    `<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>`,
    sun:     `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`,
    moon:    `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`
  };

  function tSvg(name, cls = '') { return `<svg class="en-tp-svg ${cls}" viewBox="0 0 24 24" aria-hidden="true">${T_SVG[name] || ''}</svg>`; }
  function esc(str) { return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function cleanText(str, max = 300) { return window.EN_SECURITY ? window.EN_SECURITY.sanitizePlainText(str, max) : String(str ?? '').slice(0, max); }
  function resolveImgUrl(u, fallback = '') { const s = String(u || '').trim(); return /^(https?:\/\/|\.\/images\/|images\/)/i.test(s) ? s : fallback; }

  const MONTH_EN = ['', 'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const DAYS_JP = ['月', '火', '水', '木', '金', '土', '日'];
  const MEAL_DEFS = [
    { key: 'breakfast', label: '朝' },
    { key: 'lunch',     label: '昼' },
    { key: 'dinner',    label: '夜' }
  ];
  const SLOT_DEFS = [
    { key: 'main',   label: '主菜',   accept: ['main'] },
    { key: 'side',   label: '副菜',   accept: ['side', 'prep'] },
    { key: 'soup',   label: 'みそ汁', accept: ['soup'] },
    { key: 'staple', label: 'ご飯',   accept: ['staple'] }
  ];

  // =========================================================
  // 🥬 12ヶ月旬マスター
  // =========================================================
  function buildDefaultSeasonalMaster() {
    const imgs = (typeof EN_IMAGES !== 'undefined') ? EN_IMAGES : {};
    return [
      { id: 'daikon', cat: 'veg', catLabel: '野菜', name: '冬大根', months: [11,12,1,2], rescue: true, wastePct: 16, area: '大阪・京都・千葉',
        topNutri: 'ビタミンC・消化酵素', img: 'https://picsum.photos/seed/dec-daikon/360/360',
        desc: '寒さで甘みが凝縮する冬の主役。割れや二股の規格外ほど甘く、煮物やみぞれ鍋に最高です。',
        wasteReason: '生育中の裂根（割れ）や曲がり・二股による規格外品（農水省作物統計ベース目安）',
        wastePart: '捨てがちな「葉」はほうれん草以上のカルシウム＆ビタミンA！ごま油炒めふりかけに。',
        nutrients: [{ n: 'ビタミンC(葉)', v: 92 }, { n: '食物繊維', v: 78 }, { n: 'ジアスターゼ', v: 90 }, { n: 'カリウム', v: 74 }],
        storage: { room: '新聞紙に包み冷暗所で約1週間（葉は切り離す）', fridge: 'カット後はラップ密着で野菜室5〜7日', warm: '煮物は一度冷まして再加熱（保温調理）で味染み2倍' }
      },
      { id: 'hakusai', cat: 'veg', catLabel: '野菜', name: '霜降り白菜', months: [11,12,1,2], rescue: true, wastePct: 18, area: '茨城・長野・関西',
        topNutri: 'カリウム・ビタミンC', img: 'https://picsum.photos/seed/dec-hakusai/360/360',
        desc: '霜に当たるとデンプンが糖に変わり激甘に。1玉買いすると余りがちなので重ね蒸し＆鍋で大量消費！',
        wasteReason: '豊作期の価格下落や外葉の虫食いで圃場廃棄が増えやすい冬野菜',
        wastePart: '外葉はスープ・鍋のフタ代わりや細切り炒めにすると旨みたっぷり。',
        nutrients: [{ n: 'ビタミンC', v: 82 }, { n: 'カリウム', v: 86 }, { n: '葉酸', v: 76 }, { n: '食物繊維', v: 74 }],
        storage: { room: '丸ごとなら新聞紙で包み立てて冷暗所2〜3週間', fridge: 'カット品は芯に切れ目を入れポリ袋で野菜室1週間', warm: 'スープジャーや土鍋保温でトロトロ甘味アップ' }
      },
      { id: 'horenso', cat: 'veg', catLabel: '野菜', name: 'ちぢみほうれん草', months: [11,12,1,2], rescue: false, wastePct: 12, area: '大阪・京都・埼玉',
        topNutri: '鉄分・葉酸・βカロテン', img: 'https://picsum.photos/seed/dec-spinach/360/360',
        desc: '冬採れは夏採りの約3倍のビタミンC！冷えやすい季節の鉄分・葉酸チャージの最強野菜です。',
        wasteReason: '葉先のわずかな傷みやサイズ過大で市場出荷から外れる品が直売でお得',
        wastePart: '赤い根元が一番甘くマンガン豊富！よく洗って十字に切り込みを入れ丸ごと調理。',
        nutrients: [{ n: '鉄分', v: 94 }, { n: 'ビタミンC', v: 90 }, { n: '葉酸', v: 96 }, { n: 'βカロテン', v: 92 }],
        storage: { room: '常温NG（しおれやすいので即冷蔵）', fridge: '湿らせたペーパーで包み立てて冷蔵4〜5日', warm: '下茹では30秒！冷凍ストックなら汁物に凍ったまま投入OK' }
      },
      { id: 'broccoli', cat: 'veg', catLabel: '野菜', name: '冬ブロッコリー', months: [11,12,1,2,3], rescue: false, wastePct: 13, area: '香川・埼玉・関西',
        topNutri: 'VitC・植物たんぱく', img: 'https://picsum.photos/seed/dec-broccoli/360/360',
        desc: '野菜トップクラスのビタミンCとたんぱく質。実は「茎」のほうが甘くて栄養豊富なので丸ごと使おう！',
        wasteReason: '寒さで紫がかった品（アントシアニン増で実は激甘）が敬遠されがち',
        wastePart: '茎は外皮を厚めにむいて薄切りにするとアスパラ風の甘さに！',
        nutrients: [{ n: 'ビタミンC', v: 98 }, { n: 'たんぱく質', v: 76 }, { n: '葉酸', v: 88 }, { n: '食物繊維', v: 84 }],
        storage: { room: '常温NG（すぐ黄色くなるため冷蔵へ）', fridge: 'チルド室（0℃付近）にポリ袋で10日シャキシャキ', warm: '茹でず「少量の水で2分蒸し」でビタミンC流出ゼロ' }
      },
      { id: 'renkon', cat: 'veg', catLabel: '野菜', name: '新れんこん', months: [10,11,12,1,2], rescue: false, wastePct: 14, area: '茨城・徳島・大阪門真',
        topNutri: '食物繊維・ポリフェノール', img: 'https://picsum.photos/seed/dec-renkon/360/360',
        desc: '冬の粘り気が強いれんこんは免疫サポートに◎。ビタミンCがデンプンに守られ加熱しても壊れにくい！',
        wasteReason: '収穫時の折れ品や小さな節（小節）が規格外として安価に出回る',
        wastePart: '節と皮にポリフェノール集中！よく洗って皮ごとすりおろすと絶品とろみ汁に。',
        nutrients: [{ n: 'ビタミンC', v: 86 }, { n: '食物繊維', v: 88 }, { n: 'カリウム', v: 80 }, { n: 'ポリフェノール', v: 82 }],
        storage: { room: '泥付きなら新聞紙で包み冷暗所1週間', fridge: '洗い品は濡れペーパー＋ラップで野菜室5〜7日', warm: 'すりおろして汁物に入れるととろみ＆保温効果が長続き' }
      },
      { id: 'shungiku', cat: 'veg', catLabel: '野菜', name: '香り春菊', months: [11,12,1,2,3], rescue: false, wastePct: 11, area: '大阪泉州・千葉',
        topNutri: 'βカロテン・カルシウム', img: 'https://picsum.photos/seed/dec-shungiku/360/360',
        desc: '鍋の必須メンバー。香気成分が胃腸を温め、不足しがちなカルシウムとβカロテンが豊富です。',
        wasteReason: '大阪の「菊菜」は柔らかく生食向きだが日持ち短く見切り品になりやすい',
        wastePart: '茎の下部も細かく刻んでごま和えやみそ汁に入れるとシャキシャキ旨い。',
        nutrients: [{ n: 'βカロテン', v: 94 }, { n: 'カルシウム', v: 82 }, { n: '鉄分', v: 78 }, { n: '葉酸', v: 86 }],
        storage: { room: '常温NG（乾燥に弱い）', fridge: '濡れペーパーで包み袋に入れて立てて野菜室3〜4日', warm: '鍋の最後にサッと10秒くぐらせるだけで香りMAX' }
      },
      { id: 'mikan', cat: 'fruit', catLabel: '果物', name: '完熟みかん', months: [11,12,1], rescue: true, wastePct: 14, area: '大阪南河内・和歌山・愛媛',
        topNutri: 'VitC・βクリプト', img: imgs.citrus || 'https://picsum.photos/seed/dec-mikan/360/360',
        desc: '豊作＆サイズ不揃いの規格外が大量に出る時期！白い筋とワタごと食べると血管ケア＆食物繊維UP。',
        wasteReason: 'サイズ不揃い（S/2L過多）や風傷による非出荷品（作物統計ベース目安）',
        wastePart: '無農薬なら皮ごとレンジ加熱でホットみかん紅茶・マーマレードに！',
        nutrients: [{ n: 'ビタミンC', v: 95 }, { n: '食物繊維(筋)', v: 84 }, { n: 'βクリプト', v: 96 }, { n: 'クエン酸', v: 85 }],
        storage: { room: 'ヘタを下にして風通しの良い涼しい場所で2週間', fridge: '暖かい部屋なら野菜室へ（底から傷むので天地返し）', warm: '焼きみかん・ホットみかんで体を冷やさず甘み倍増' }
      },
      { id: 'ringo', cat: 'fruit', catLabel: '果物', name: '蜜入りりんご', months: [10,11,12,1], rescue: true, wastePct: 12, area: '長野・青森・山形',
        topNutri: 'ペクチン・ポリフェノール', img: imgs.snack || 'https://picsum.photos/seed/dec-apple/360/360',
        desc: '皮のすぐ下にポリフェノールが集中。傷あり品は皮ごとコンポートやアップルチップスに最強！',
        wasteReason: '台風・降雹キズやツル割れ品（甘みは贈答品と全く同じ！）',
        wastePart: '皮ごと薄切り乾燥またはレンジ3分のホットりんごで整腸ペクチン活性化。',
        nutrients: [{ n: '食物繊維', v: 86 }, { n: 'ポリフェノール', v: 90 }, { n: 'カリウム', v: 78 }, { n: '有機酸', v: 80 }],
        storage: { room: '寒い玄関・廊下で新聞紙包み2週間', fridge: '1個ずつポリ袋で密閉して冷蔵1ヶ月OK', warm: 'レンジ3分のホットりんごで芯までぽかぽか' }
      },
      { id: 'yuzu', cat: 'fruit', catLabel: '果物', name: '冬至ゆず', months: [11,12], rescue: true, wastePct: 15, area: '大阪箕面・高知・徳島',
        topNutri: 'VitC(皮)・リモネン', img: 'https://picsum.photos/seed/dec-yuzu/360/360',
        desc: '皮のビタミンCは果汁の約4倍！余ったゆずは千切り冷凍で1年中使えます。',
        wasteReason: 'トゲ傷がつきやすい果実のため見た目キズ品が大量に出る',
        wastePart: '搾りかすの皮と種は「ゆず湯」やジャムのとろみ付けに。',
        nutrients: [{ n: 'ビタミンC(皮)', v: 98 }, { n: 'クエン酸', v: 90 }, { n: 'リモネン', v: 95 }, { n: '食物繊維', v: 76 }],
        storage: { room: '冬場の冷暗所で1〜2週間', fridge: 'ポリ袋に入れて野菜室で約3週間', warm: 'ゆず湯＆はちみつゆず茶で体の芯までポカポカ保温' }
      },
      { id: 'buri', cat: 'fish', catLabel: '魚介', name: '寒ぶり', months: [11,12,1,2], rescue: false, wastePct: 8, area: '富山・石川・長崎',
        topNutri: 'ビタミンD・EPA/DHA', img: 'https://picsum.photos/seed/dec-buri/360/360',
        desc: '冬の日照不足で激減する「ビタミンD」の最強補給源！脂がのって旨みも栄養も1年でピークです。',
        wasteReason: '切り落としアラは旨み最強なのに売れ残りやすく超お買い得',
        wastePart: 'アラは熱湯で霜降りすれば極上のぶり大根・あら汁に！',
        nutrients: [{ n: 'ビタミンD', v: 98 }, { n: 'たんぱく質', v: 94 }, { n: 'EPA/DHA', v: 96 }, { n: '鉄分', v: 76 }],
        storage: { room: '常温NG', fridge: '水分を拭き塩少々＋ラップでチルド室2日', warm: 'ぶり大根は余熱保温20分で身がふっくら' }
      },
      { id: 'tara', cat: 'fish', catLabel: '魚介', name: '真鱈（たら）', months: [12,1,2], rescue: false, wastePct: 9, area: '北海道・東北・日本海',
        topNutri: '高たんぱく・VitD・低脂質', img: 'https://picsum.photos/seed/dec-tara/360/360',
        desc: '高たんぱく＆超低脂質でPFCバランスを整える優等生！冬に不足するビタミンDも豊富で鍋に万能。',
        wasteReason: '豊漁時に小型サイズが安く流通しやすい冬の家計の味方',
        wastePart: '皮と骨から極上の白だしが出るため鍋やスープに最適。',
        nutrients: [{ n: 'たんぱく質', v: 92 }, { n: 'ビタミンD', v: 88 }, { n: '低脂質度', v: 96 }, { n: 'ビタミンB12', v: 84 }],
        storage: { room: '常温NG', fridge: '水気を拭きチルド室1〜2日', warm: '酒と塩を振って10分置くと臭みゼロ＆ふっくら' }
      },
      { id: 'kaki', cat: 'fish', catLabel: '魚介', name: '冬牡蠣（かき）', months: [11,12,1,2,3], rescue: false, wastePct: 7, area: '広島・岡山・兵庫',
        topNutri: '亜鉛・鉄分・VitB12', img: 'https://picsum.photos/seed/dec-oyster/360/360',
        desc: '「海のミルク」と呼ばれる冬のごちそう。免疫と冷え対策に欠かせない亜鉛・鉄分が圧倒的トップクラス！',
        wasteReason: '加熱用むき身は栄養・旨みが濃厚でグラタンや鍋にコスパ抜群',
        wastePart: '旨みが出た煮汁はそのままスープやリゾットへ全量活用！',
        nutrients: [{ n: '亜鉛', v: 100 }, { n: '鉄分', v: 92 }, { n: 'ビタミンB12', v: 98 }, { n: 'たんぱく質', v: 82 }],
        storage: { room: '常温NG', fridge: '塩水ごとチルド室で消費期限内（1〜2日）', warm: '片栗粉を薄くまぶして加熱すると縮まず旨みキープ' }
      },
      { id: 'satsumaimo', cat: 'veg', catLabel: '野菜', name: '熟成さつまいも', months: [9,10,11], rescue: true, wastePct: 15, area: '徳島・茨城・鹿児島',
        topNutri: '食物繊維・加熱に強いVitC', img: imgs.snack || 'https://picsum.photos/seed/en-imo/360/360',
        desc: '収穫後2〜4週間寝かせるとデンプンが糖に変わり、ねっとり極甘になります。',
        wasteReason: '極細・特大サイズや収穫時の折れ品が干し芋・チップス加工に最適',
        wastePart: '皮と実の境目にヤラピン・食物繊維集中！皮ごと調理が鉄則。',
        nutrients: [{ n: '食物繊維', v: 90 }, { n: 'ビタミンC', v: 86 }, { n: 'カリウム', v: 88 }, { n: 'ヤラピン', v: 84 }],
        storage: { room: '新聞紙で包み13〜15℃の常温暗所', fridge: '冷蔵庫は低温障害NG！', warm: '65〜70℃でじっくり加熱すると糖度MAX' }
      },
      { id: 'ichigo', cat: 'fruit', catLabel: '果物', name: '完熟いちご', months: [1,2,3,4,5], rescue: true, wastePct: 11, area: '奈良・大阪・栃木・福岡',
        topNutri: 'ビタミンC・葉酸', img: imgs.jam || 'https://picsum.photos/seed/en-ichigo/360/360',
        desc: '先端ほど甘いためヘタ側から食べると最後まで甘みMAX。小粒の完熟品はジャムや冷凍に最強！',
        wasteReason: '完熟しすぎ・押し傷で市場輸送できない朝採れ品が地元直売で狙い目',
        wastePart: '小粒品はそのまま冷凍してスムージーや無添加クラフトジャムに！',
        nutrients: [{ n: 'ビタミンC', v: 98 }, { n: '葉酸', v: 88 }, { n: 'ポリフェノール', v: 80 }, { n: '食物繊維', v: 72 }],
        storage: { room: '常温NG', fridge: '洗わずヘタ付きのまま冷蔵2〜3日', warm: '加熱ジャムでペクチン＆香り引き立つ' }
      },
      { id: 'cabbage', cat: 'veg', catLabel: '野菜', name: '春キャベツ', months: [3,4,5], rescue: true, wastePct: 15, area: '大阪泉州・神奈川・愛知',
        topNutri: 'ビタミンC・ビタミンU', img: 'https://picsum.photos/seed/en-cabbage/360/360',
        desc: '巻きがふんわりして軽いものが良品。生食やサッと蒸しで春の甘みが弾けます。',
        wasteReason: '気温急上昇による一斉結球や割れ玉で規格外が発生しやすい',
        wastePart: '芯は薄切りにしてみそ汁やスープに入れると一番甘い出汁に！',
        nutrients: [{ n: 'ビタミンC', v: 88 }, { n: '食物繊維', v: 78 }, { n: 'ビタミンK', v: 84 }, { n: 'ビタミンU', v: 90 }],
        storage: { room: '常温NG', fridge: '芯をくり抜き濡れペーパーを詰めて野菜室1週間', warm: '強火でサッと蒸し焼きにすると甘み倍増' }
      },
      { id: 'takenoko', cat: 'veg', catLabel: '野菜', name: '朝掘りたけのこ', months: [3,4,5], rescue: true, wastePct: 19, area: '京都西山・大阪北摂・福岡',
        topNutri: '食物繊維・カリウム', img: 'https://picsum.photos/seed/en-bamboo/360/360',
        desc: '掘った瞬間からえぐみが増えるため、皮付きのまま米ぬかで即ゆでるのが鉄則。',
        wasteReason: '成長が速く穂先が伸びすぎたものが市場規格外になりやすい',
        wastePart: '硬い根元は薄切りにして炊き込みご飯やメンマ風作り置きに最高！',
        nutrients: [{ n: '食物繊維', v: 92 }, { n: 'カリウム', v: 90 }, { n: 'チロシン', v: 85 }, { n: '低脂質', v: 95 }],
        storage: { room: '常温NG（即日アク抜き）', fridge: 'ゆで後に水に浸して冷蔵（毎日水替え4〜5日）', warm: '若竹煮は余熱で味を染み込ませる' }
      },
      { id: 'tomato', cat: 'veg', catLabel: '野菜', name: '完熟露地トマト', months: [6,7,8,9,10], rescue: true, wastePct: 13, area: '大阪枚方・熊本・北海道',
        topNutri: 'リコピン・ビタミンC', img: imgs.tomato || 'https://picsum.photos/seed/en-tomato/360/360',
        desc: 'お尻の白い放射状の筋（スターマーク）が糖度の証。裂果品ほど完熟で濃厚！',
        wasteReason: '長雨や猛暑による裂果・日焼け果（味は完熟でむしろ最高！）',
        wastePart: '皮にリコピン集中！裂果品は低温乾燥チップスや無水トマトソース・みそ汁に。',
        nutrients: [{ n: 'リコピン', v: 96 }, { n: 'ビタミンC', v: 78 }, { n: 'カリウム', v: 80 }, { n: 'ビタミンA', v: 75 }],
        storage: { room: '追熟前は常温', fridge: '完熟後はヘタを下にして野菜室へ', warm: '油と一緒に加熱するとリコピン吸収率3倍' }
      },
      { id: 'nasu', cat: 'veg', catLabel: '野菜', name: '泉州水なす・夏なす', months: [6,7,8,9], rescue: true, wastePct: 14, area: '大阪泉州・高知・熊本',
        topNutri: 'ナスニン・カリウム', img: 'https://picsum.photos/seed/en-nasu/360/360',
        desc: '泉州水なすはアクが少なく手で裂いて浅漬けにするだけで瑞々しい甘みが弾けます。',
        wasteReason: '風擦れ傷（ボケなす）は見た目だけで中身は同じ品質',
        wastePart: '紫の皮「ナスニン」は強い抗酸化作用。皮ごと調理が基本！',
        nutrients: [{ n: 'ナスニン', v: 88 }, { n: 'カリウム', v: 76 }, { n: '食物繊維', v: 80 }, { n: '低カロリー', v: 94 }],
        storage: { room: '夏場は冷暗所1〜2日', fridge: '1本ずつラップし野菜室（10℃前後）', warm: 'ごま油でサッと焼くと旨み閉じ込め' }
      },
      { id: 'katsuo', cat: 'fish', catLabel: '魚介', name: '初がつお・戻りがつお', months: [4,5,6,9,10], rescue: false, wastePct: 8, area: '高知・宮崎・気仙沼',
        topNutri: '高たんぱく・鉄分・VitD', img: 'https://picsum.photos/seed/en-katsuo/360/360',
        desc: '初夏はさっぱり高たんぱく、秋は脂ののったEPA/DHA＆鉄分チャージの定番魚！',
        wasteReason: '血合い部分は鉄分・タウリン豊富なのに敬遠され安く買える',
        wastePart: '血合いは生姜醤油で竜田揚げにすると臭みゼロで絶品おつまみ！',
        nutrients: [{ n: 'たんぱく質', v: 96 }, { n: '鉄分', v: 90 }, { n: 'ビタミンD', v: 84 }, { n: 'ビタミンB12', v: 92 }],
        storage: { room: '常温NG', fridge: '水気を拭きチルド室当日〜翌日', warm: 'たたきはにんにく・玉ねぎスライスで吸収UP' }
      }
    ];
  }

  // =========================================================
  // 🍳 構造化レシピDB（主菜・副菜・みそ汁・ご飯主食・作り置き）
  //    ※mealFit（朝・昼・夜適性）＆ style（jp/west/any）でミスマッチ防止！
  //    ※栄養値は1人前実測目安（合算して1日推奨量に対する充足率を正確計算）
  // =========================================================
  function buildDefaultRecipesDb() {
    const imgs = (typeof EN_IMAGES !== 'undefined') ? EN_IMAGES : {};
    return [
      // --- 【主菜 main】 ---
      { id: 'rec-base-a', title: '大根と鶏のトロトロみぞれ煮', dishType: 'main', dishLabel: '主菜', style: 'jp', mealFit: ['lunch', 'dinner'], time: '18分', keepDays: 3,
        shunIds: ['daikon'], img: 'https://picsum.photos/seed/en-rec1/480/320',
        kcal: 340, p: 28, f: 14, c: 22, saltG: 1.8, vitD: 15, vitC: 28, iron: 20, fiber: 22, calc: 15,
        baseGroupId: 'base-daikon-chicken', branchTitle: '大根＆鶏だしの共通仕込み（主菜⇄汁物へ分岐！）',
        sharedSteps: ['大根1/2本をいちょう切り、鶏もも肉300gを一口大に切る', '鍋に水400ml・無添加だしパック・大根・鶏肉を入れ中火で10分煮る'],
        branchPoint: '【ここで半分取り分け！】半分は主菜「みぞれ煮」、残り半分は次の日の汁物「塩麹生姜スープ」へ5分分岐！',
        steps: ['しょうゆ大さじ2・本みりん大さじ2・おろし大根を加え3分絡めて完成'], arrangeLinks: ['rec-base-b'],
        ingredients: [{ name: '冬大根', qty: 0.3, unit: '本', cat: '野菜・果物' }, { name: '鶏もも肉', qty: 150, unit: 'g', cat: '魚・肉' }],
        seasonings: [{ name: '無添加だしパック', qtyText: '1袋' }, { name: 'しょうゆ', qtyText: '大さじ1' }, { name: '本みりん', qtyText: '大さじ1' }]
      },
      { id: 'rec-1', title: '寒ぶりと冬大根の余熱「ぶり大根」', dishType: 'main', dishLabel: '主菜', style: 'jp', mealFit: ['dinner'], time: '25分', keepDays: 3,
        shunIds: ['buri', 'daikon', 'yuzu'], img: 'https://picsum.photos/seed/rec-buridaikon/480/320',
        kcal: 360, p: 26, f: 18, c: 20, saltG: 2.0, vitD: 75, vitC: 18, iron: 22, fiber: 18, calc: 15,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '寒ぶり切り身', qty: 1, unit: '切れ', cat: '魚・肉' }, { name: '冬大根', qty: 0.25, unit: '本', cat: '野菜・果物' }, { name: '冬至ゆず', qty: 0.2, unit: '個', cat: '野菜・果物' }],
        seasonings: [{ name: 'しょうゆ', qtyText: '大さじ1.5' }, { name: '本みりん', qtyText: '大さじ1.5' }, { name: 'おろし生姜', qtyText: '小さじ1' }],
        steps: ['大根は2cm厚の半月切りで下茹で', 'ぶりに熱湯をかけて霜降りし臭みオフ', '煮汁で15分煮て余熱保温15分で完成']
      },
      { id: 'rec-2', title: '真鱈と白菜の「ゆず香る白だし豆乳鍋」', dishType: 'main', dishLabel: '主菜', style: 'jp', mealFit: ['dinner'], time: '15分', keepDays: 1,
        shunIds: ['tara', 'hakusai', 'shungiku', 'yuzu'], img: 'https://picsum.photos/seed/rec-taranabe/480/320',
        kcal: 290, p: 28, f: 10, c: 18, saltG: 2.1, vitD: 60, vitC: 32, iron: 28, fiber: 28, calc: 35,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '真鱈切り身', qty: 1, unit: '切れ', cat: '魚・肉' }, { name: '霜降り白菜', qty: 0.2, unit: '玉', cat: '野菜・果物' }, { name: '香り春菊', qty: 0.3, unit: '束', cat: '野菜・果物' }, { name: '無調整豆乳', qty: 150, unit: 'ml', cat: '乳製品・大豆' }],
        seasonings: [{ name: '白だし', qtyText: '大さじ2' }],
        steps: ['白菜の芯から白だしで煮る', '真鱈と豆乳を加え弱火で煮る', '春菊とゆず皮をのせて完成']
      },
      { id: 'rec-3', title: '牡蠣とほうれん草の鉄分グラタン', dishType: 'main', dishLabel: '主菜', style: 'west', mealFit: ['lunch', 'dinner'], time: '20分', keepDays: 2,
        shunIds: ['kaki', 'horenso'], img: 'https://picsum.photos/seed/rec-oystergratin/480/320',
        kcal: 380, p: 22, f: 18, c: 30, saltG: 1.7, vitD: 30, vitC: 26, iron: 55, fiber: 22, calc: 42,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '冬牡蠣（加熱用）', qty: 80, unit: 'g', cat: '魚・肉' }, { name: 'ちぢみほうれん草', qty: 0.3, unit: '束', cat: '野菜・果物' }, { name: 'ピザ用チーズ', qty: 30, unit: 'g', cat: '乳製品・大豆' }],
        seasonings: [{ name: '製菓用米粉', qtyText: '大さじ1' }, { name: '無塩バター', qtyText: '10g' }],
        steps: ['牡蠣をソテーしほうれん草と米粉ホワイトソースを絡める', 'チーズをのせてトースターで焼く']
      },
      { id: 'rec-4', title: '規格外みかんの皮ごと甘酢チキン', dishType: 'main', dishLabel: '主菜', style: 'any', mealFit: ['lunch', 'dinner'], time: '18分', keepDays: 3,
        shunIds: ['mikan', 'broccoli'], img: 'https://picsum.photos/seed/rec-mikanchicken/480/320',
        kcal: 390, p: 29, f: 17, c: 28, saltG: 1.6, vitD: 12, vitC: 55, iron: 20, fiber: 26, calc: 18,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '鶏もも肉', qty: 150, unit: 'g', cat: '魚・肉' }, { name: '完熟みかん', qty: 1, unit: '個', cat: '野菜・果物', priority: 'high' }, { name: '冬ブロッコリー', qty: 0.3, unit: '株', cat: '野菜・果物' }],
        seasonings: [{ name: 'しょうゆ', qtyText: '大さじ1' }, { name: '純米酢', qtyText: '大さじ1' }, { name: 'きび砂糖', qtyText: '大さじ0.5' }],
        steps: ['鶏肉をカリッと焼き蒸しブロッコリーを添える', 'みかん果汁＋薄切り皮＋醤油・酢で甘酢ダレを煮絡める']
      },
      { id: 'rec-6', title: '白菜と豚バラのゆずポン重ね蒸し', dishType: 'main', dishLabel: '主菜', style: 'jp', mealFit: ['lunch', 'dinner'], time: '15分', keepDays: 2,
        shunIds: ['hakusai', 'yuzu'], img: 'https://picsum.photos/seed/rec-millefeuille/480/320',
        kcal: 350, p: 21, f: 22, c: 15, saltG: 1.8, vitD: 10, vitC: 35, iron: 18, fiber: 26, calc: 20,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '霜降り白菜', qty: 0.2, unit: '玉', cat: '野菜・果物' }, { name: '豚バラ薄切り', qty: 120, unit: 'g', cat: '魚・肉' }, { name: '冬至ゆず', qty: 0.3, unit: '個', cat: '野菜・果物' }],
        seasonings: [{ name: '無添加ポン酢', qtyText: '大さじ2' }, { name: '料理酒', qtyText: '大さじ2' }],
        steps: ['白菜と豚肉を重ねて鍋に敷き詰め酒で12分蒸し、ゆずポン酢でいただく']
      },
      { id: 'rec-7', title: '鮭とブロッコリーのビタミンDクリーム煮', dishType: 'main', dishLabel: '主菜', style: 'west', mealFit: ['lunch', 'dinner'], time: '18分', keepDays: 2,
        shunIds: ['broccoli', 'horenso'], img: 'https://picsum.photos/seed/rec-salmoncream/480/320',
        kcal: 370, p: 28, f: 16, c: 24, saltG: 1.5, vitD: 85, vitC: 48, iron: 26, fiber: 24, calc: 35,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '生鮭切り身', qty: 1, unit: '切れ', cat: '魚・肉' }, { name: '冬ブロッコリー', qty: 0.3, unit: '株', cat: '野菜・果物' }, { name: '無調整豆乳', qty: 120, unit: 'ml', cat: '乳製品・大豆' }],
        seasonings: [{ name: '無添加コンソメ', qtyText: '小さじ1' }],
        steps: ['鮭とブロッコリーをソテーし豆乳とコンソメで8分煮込む']
      },
      { id: 'rec-m-morning-salmon', title: '塩鮭とふわふわだし巻き卵（朝定番）', dishType: 'main', dishLabel: '主菜', style: 'jp', mealFit: ['breakfast', 'lunch'], time: '10分', keepDays: 2,
        shunIds: [], img: 'https://picsum.photos/seed/en-msalmon/480/320',
        kcal: 245, p: 24, f: 13, c: 4, saltG: 1.4, vitD: 70, vitC: 5, iron: 20, fiber: 2, calc: 14,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '甘塩鮭', qty: 1, unit: '切れ', cat: '魚・肉' }, { name: '卵', qty: 1, unit: '個', cat: '乳製品・大豆' }],
        seasonings: [{ name: '無添加だしパック', qtyText: '少々' }],
        steps: ['鮭をグリルで7分焼き、卵1個でミニだし巻きを焼くだけ']
      },
      { id: 'rec-m-morning-egg', title: 'ほうれん草とチーズの巣ごもり卵', dishType: 'main', dishLabel: '主菜', style: 'west', mealFit: ['breakfast', 'lunch'], time: '7分', keepDays: 1,
        shunIds: ['horenso'], img: 'https://picsum.photos/seed/en-megg/480/320',
        kcal: 220, p: 15, f: 15, c: 5, saltG: 0.9, vitD: 25, vitC: 24, iron: 30, fiber: 14, calc: 26,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '卵', qty: 2, unit: '個', cat: '乳製品・大豆' }, { name: 'ちぢみほうれん草', qty: 0.25, unit: '束', cat: '野菜・果物' }, { name: 'ピザ用チーズ', qty: 15, unit: 'g', cat: '乳製品・大豆' }],
        seasonings: [{ name: 'エキストラバージンオリーブ油', qtyText: '小さじ1' }],
        steps: ['フライパンでほうれん草を炒めてくぼみに卵とチーズを落とし蓋して3分']
      },

      // --- 【副菜 side】 ---
      { id: 'rec-side-1', title: '規格外みかん＆白菜の塩麹コールスロー', dishType: 'side', dishLabel: '副菜', style: 'any', mealFit: ['breakfast', 'lunch', 'dinner'], time: '10分', keepDays: 3,
        shunIds: ['mikan', 'hakusai'], img: imgs.citrus || 'https://picsum.photos/seed/en-rec4/480/320',
        kcal: 95, p: 2, f: 5, c: 12, saltG: 0.7, vitD: 0, vitC: 42, iron: 10, fiber: 22, calc: 14,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '完熟みかん', qty: 1, unit: '個', cat: '野菜・果物', priority: 'high' }, { name: '霜降り白菜', qty: 0.1, unit: '玉', cat: '野菜・果物' }],
        seasonings: [{ name: '塩麹', qtyText: '小さじ2' }, { name: 'エキストラバージンオリーブ油', qtyText: '小さじ2' }],
        steps: ['白菜を千切りにして塩麹を揉み込み、白いワタごとみかんとオリーブ油で和える']
      },
      { id: 'rec-side-2', title: 'ちぢみほうれん草のごまおひたし', dishType: 'side', dishLabel: '副菜', style: 'jp', mealFit: ['breakfast', 'lunch', 'dinner'], time: '6分', keepDays: 3,
        shunIds: ['horenso'], img: 'https://picsum.photos/seed/dec-spinach/480/320',
        kcal: 68, p: 4, f: 3, c: 5, saltG: 0.6, vitD: 0, vitC: 35, iron: 36, fiber: 20, calc: 18,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: 'ちぢみほうれん草', qty: 0.3, unit: '束', cat: '野菜・果物' }],
        seasonings: [{ name: 'しょうゆ', qtyText: '小さじ1' }, { name: '白ごま', qtyText: '小さじ2' }],
        steps: ['ほうれん草を30秒サッと茹でて冷水にとり、醤油とすりごまで和える']
      },
      { id: 'rec-side-3', title: '新れんこんのシャキシャキきんぴら', dishType: 'side', dishLabel: '副菜', style: 'jp', mealFit: ['breakfast', 'lunch', 'dinner'], time: '10分', keepDays: 4,
        shunIds: ['renkon'], img: 'https://picsum.photos/seed/dec-renkon/480/320',
        kcal: 110, p: 2, f: 4, c: 17, saltG: 0.8, vitD: 0, vitC: 30, iron: 12, fiber: 24, calc: 10,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '新れんこん', qty: 80, unit: 'g', cat: '野菜・果物' }],
        seasonings: [{ name: '純正ごま油', qtyText: '小さじ1' }, { name: 'しょうゆ', qtyText: '小さじ1.5' }, { name: '本みりん', qtyText: '小さじ1.5' }],
        steps: ['薄切りれんこんをごま油で炒め、醤油・みりんを照りよく絡める']
      },
      { id: 'rec-side-4', title: 'ブロッコリーとゆで卵の塩麹サラダ', dishType: 'side', dishLabel: '副菜', style: 'west', mealFit: ['breakfast', 'lunch', 'dinner'], time: '8分', keepDays: 2,
        shunIds: ['broccoli'], img: 'https://picsum.photos/seed/dec-broccoli/480/320',
        kcal: 125, p: 9, f: 7, c: 6, saltG: 0.6, vitD: 15, vitC: 58, iron: 18, fiber: 22, calc: 14,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '冬ブロッコリー', qty: 0.25, unit: '株', cat: '野菜・果物' }, { name: '卵', qty: 0.5, unit: '個', cat: '乳製品・大豆' }],
        seasonings: [{ name: '塩麹', qtyText: '小さじ1' }, { name: 'エキストラバージンオリーブ油', qtyText: '小さじ1' }],
        steps: ['2分蒸しブロッコリーとゆで卵を塩麹＋オリーブ油で和える']
      },

      // --- 【みそ汁・汁物 soup】 ---
      { id: 'rec-soup-1', title: '冬大根と油揚げの定番みそ汁', dishType: 'soup', dishLabel: 'みそ汁・汁物', style: 'jp', mealFit: ['breakfast', 'lunch', 'dinner'], time: '8分', keepDays: 2,
        shunIds: ['daikon'], img: 'https://picsum.photos/seed/en-miso1/480/320',
        kcal: 78, p: 5, f: 3, c: 8, saltG: 1.2, vitD: 0, vitC: 12, iron: 14, fiber: 15, calc: 16,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '冬大根', qty: 0.1, unit: '本', cat: '野菜・果物' }, { name: '油揚げ', qty: 0.5, unit: '枚', cat: '乳製品・大豆' }],
        seasonings: [{ name: '無添加だしパック', qtyText: '1袋' }, { name: '熟成合わせみそ', qtyText: '大さじ1' }],
        steps: ['だし汁でいちょう切り大根と油揚げを5分煮て、火を止め味噌を溶く']
      },
      { id: 'rec-base-b', title: '鶏と冬大根の塩麹生姜スープ（分岐）', dishType: 'soup', dishLabel: 'みそ汁・汁物', style: 'any', mealFit: ['breakfast', 'lunch', 'dinner'], time: '10分', keepDays: 2,
        shunIds: ['daikon'], img: 'https://picsum.photos/seed/en-rec2/480/320',
        kcal: 145, p: 13, f: 5, c: 11, saltG: 1.1, vitD: 10, vitC: 20, iron: 14, fiber: 18, calc: 12,
        baseGroupId: 'base-daikon-chicken', branchTitle: '主菜の共通ベースから5分で完成！',
        sharedSteps: ['大根1/2本と鶏もも肉を無添加だしで10分煮た共通ベースを使用'],
        branchPoint: '取り分けたベースに塩麹と生姜を足すだけで翌日の汁物が完成！',
        steps: ['塩麹大さじ1・おろし生姜小さじ1・刻みネギを加えて一煮立ち'], arrangeLinks: ['rec-base-a'],
        ingredients: [{ name: '冬大根', qty: 0.15, unit: '本', cat: '野菜・果物' }, { name: '鶏もも肉', qty: 60, unit: 'g', cat: '魚・肉' }, { name: '長ねぎ', qty: 0.25, unit: '本', cat: '野菜・果物' }],
        seasonings: [{ name: '塩麹', qtyText: '大さじ1' }, { name: '無添加だしパック', qtyText: '1袋' }]
      },
      { id: 'rec-5', title: '新れんこんと豚のすりおろし保温とろみ汁', dishType: 'soup', dishLabel: 'みそ汁・汁物', style: 'jp', mealFit: ['lunch', 'dinner'], time: '15分', keepDays: 2,
        shunIds: ['renkon', 'daikon'], img: 'https://picsum.photos/seed/rec-renkonsoup/480/320',
        kcal: 195, p: 11, f: 9, c: 16, saltG: 1.3, vitD: 8, vitC: 28, iron: 16, fiber: 26, calc: 14,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '豚バラ薄切り', qty: 50, unit: 'g', cat: '魚・肉' }, { name: '新れんこん', qty: 70, unit: 'g', cat: '野菜・果物' }],
        seasonings: [{ name: '熟成合わせみそ', qtyText: '大さじ1' }, { name: '無添加だしパック', qtyText: '1袋' }],
        steps: ['豚と薄切りれんこんを煮て味噌を溶き、最後にすりおろしれんこんでとろみ保温']
      },
      { id: 'rec-soup-tomato', title: '完熟トマトと豆腐の洋風コンソメみそ汁', dishType: 'soup', dishLabel: 'みそ汁・汁物', style: 'west', mealFit: ['breakfast', 'lunch', 'dinner'], time: '8分', keepDays: 1,
        shunIds: ['tomato'], img: imgs.tomato || 'https://picsum.photos/seed/en-rec6/480/320',
        kcal: 92, p: 6, f: 4, c: 9, saltG: 1.1, vitD: 0, vitC: 22, iron: 16, fiber: 16, calc: 18,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '完熟トマト', qty: 1, unit: '個', cat: '野菜・果物' }, { name: '木綿豆腐', qty: 0.25, unit: '丁', cat: '乳製品・大豆' }],
        seasonings: [{ name: '熟成合わせみそ', qtyText: '大さじ0.8' }, { name: 'エキストラバージンオリーブ油', qtyText: '小さじ0.5' }],
        steps: ['だし汁でトマトと豆腐を3分煮て味噌を溶きオリーブ油を数滴']
      },

      // --- 【ご飯・主食 staple】 ---
      { id: 'stp-rice', title: 'ほかほか白米（茶碗1杯 150g）', dishType: 'staple', dishLabel: 'ご飯・主食', style: 'jp', mealFit: ['breakfast', 'lunch', 'dinner'], time: '0分', keepDays: 2,
        shunIds: [], img: 'https://picsum.photos/seed/en-rice/480/320',
        kcal: 234, p: 3.8, f: 0.5, c: 55.6, saltG: 0, vitD: 0, vitC: 0, iron: 4, fiber: 6, calc: 2,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: 'お米（白米）', qty: 65, unit: 'g', cat: '主食・穀物', priority: 'high' }], seasonings: [],
        steps: ['炊きたてまたは冷凍ストックを温めていただく']
      },
      { id: 'stp-zakkoku', title: '十六雑穀ごはん（150g・食物繊維UP）', dishType: 'staple', dishLabel: 'ご飯・主食', style: 'jp', mealFit: ['breakfast', 'lunch', 'dinner'], time: '0分', keepDays: 2,
        shunIds: [], img: 'https://picsum.photos/seed/en-zakkoku/480/320',
        kcal: 242, p: 5.2, f: 1.2, c: 53.5, saltG: 0, vitD: 0, vitC: 0, iron: 14, fiber: 18, calc: 8,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: 'お米（白米）', qty: 55, unit: 'g', cat: '主食・穀物', priority: 'high' }, { name: '国産雑穀ブレンド', qty: 10, unit: 'g', cat: '主食・穀物', priority: 'high' }], seasonings: [],
        steps: ['白米に雑穀を混ぜて通常炊飯するだけ']
      },
      { id: 'stp-toast', title: '全粒粉トースト（6枚切 1枚）', dishType: 'staple', dishLabel: 'ご飯・主食', style: 'west', mealFit: ['breakfast', 'lunch'], time: '3分', keepDays: 3,
        shunIds: [], img: 'https://picsum.photos/seed/en-toast/480/320',
        kcal: 165, p: 6.2, f: 2.8, c: 29.0, saltG: 0.7, vitD: 0, vitC: 0, iron: 12, fiber: 16, calc: 6,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '全粒粉食パン', qty: 1, unit: '枚', cat: '主食・穀物' }], seasonings: [],
        steps: ['トースターでこんがり焼く']
      },
      { id: 'stp-udon', title: '温かいうどん（1玉・消化◎）', dishType: 'staple', dishLabel: 'ご飯・主食', style: 'jp', mealFit: ['lunch', 'dinner'], time: '5分', keepDays: 1,
        shunIds: [], img: 'https://picsum.photos/seed/en-udon/480/320',
        kcal: 240, p: 6.5, f: 0.8, c: 51.0, saltG: 0.6, vitD: 0, vitC: 0, iron: 6, fiber: 8, calc: 4,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '冷凍さぬきうどん', qty: 1, unit: '玉', cat: '主食・穀物' }], seasonings: [],
        steps: ['レンジまたは熱湯で解凍し、鍋の〆や汁物と合わせる']
      },

      // --- 【作り置き・＋もう1品 prep】 ---
      { id: 'rec-prep-1', title: '捨てない大根の葉とじゃこのふりかけ', dishType: 'prep', dishLabel: '作り置き', style: 'jp', mealFit: ['breakfast', 'lunch', 'dinner'], time: '8分', keepDays: 5,
        shunIds: ['daikon'], img: 'https://picsum.photos/seed/en-rec3/480/320',
        kcal: 55, p: 4, f: 3, c: 4, saltG: 0.5, vitD: 22, vitC: 25, iron: 20, fiber: 14, calc: 35,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '冬大根の葉', qty: 0.3, unit: '本分', cat: '野菜・果物' }, { name: 'ちりめんじゃこ', qty: 15, unit: 'g', cat: '魚・肉', priority: 'high' }],
        seasonings: [{ name: '純正ごま油', qtyText: '小さじ1' }, { name: '白ごま', qtyText: '小さじ1' }],
        steps: ['刻んだ大根の葉をごま油で炒め、じゃこ・白ごま・醤油で炒り上げる']
      },
      { id: 'rec-prep-2', title: 'そのまま完熟みかん（デザート・VitC補給）', dishType: 'prep', dishLabel: '作り置き', style: 'any', mealFit: ['breakfast', 'lunch', 'dinner'], time: '1分', keepDays: 7,
        shunIds: ['mikan'], img: imgs.citrus || 'https://picsum.photos/seed/dec-mikan/480/320',
        kcal: 45, p: 0.7, f: 0.1, c: 11.5, saltG: 0, vitD: 0, vitC: 35, iron: 2, fiber: 14, calc: 4,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '完熟みかん', qty: 1, unit: '個', cat: '野菜・果物', priority: 'high' }], seasonings: [],
        steps: ['白い筋ごと美味しく食べて食物繊維＆ビタミンCチャージ']
      },
      { id: 'rec-prep-3', title: 'はちみつゆず＆無糖ヨーグルト', dishType: 'prep', dishLabel: '作り置き', style: 'west', mealFit: ['breakfast', 'lunch'], time: '2分', keepDays: 3,
        shunIds: ['yuzu'], img: 'https://picsum.photos/seed/dec-yuzu/480/320',
        kcal: 95, p: 4.5, f: 3.0, c: 12.0, saltG: 0.1, vitD: 0, vitC: 20, iron: 2, fiber: 4, calc: 26,
        baseGroupId: '', sharedSteps: [], branchPoint: '', arrangeLinks: [],
        ingredients: [{ name: '無糖ヨーグルト', qty: 100, unit: 'g', cat: '乳製品・大豆' }, { name: '冬至ゆず', qty: 0.2, unit: '個', cat: '野菜・果物' }],
        seasonings: [{ name: '国産純粋はちみつ', qtyText: '小さじ1' }],
        steps: ['無糖ヨーグルトにゆず皮とはちみつをかけるだけ']
      }
    ];
  }

  // =========================================================
  // 🚚 ご近所レスキュー＆協力ドライバー初期データ
  // =========================================================
  function buildDefaultRescues() {
    const imgs = (typeof EN_IMAGES !== 'undefined') ? EN_IMAGES : {};
    return [
      { id: 'rsc-1', title: '朝採れ・裂果あり完熟トマト 1.5kg（味は贈答級！）', keyword: 'トマト', seller: '山田農園',
        publicArea: '大阪府 枚方市 穂谷周辺（車で約8分）', privatePin: '枚方市穂谷2丁目 農園直売小屋前（赤い屋根が目印・駐車2台可）',
        unmannedMemo: '道路沿いの青い保冷ボックス内「EN•joy予約袋」からお名前分をお持ちください（暗証番号：2580）',
        price: 450, remain: 6, deadline: '今日 17:30 まで', photo: imgs.tomato || 'https://picsum.photos/seed/en-tomato/500/380',
        methods: ['farm', 'box', 'shop', 'bike'], shopName: '古民家カフェ en.茶寮（枚方公園駅ちかく・18時まで預かりOK）'
      },
      { id: 'rsc-2', title: 'サイズ不揃い 完熟みかん 2kg袋（皮ごとOK減農薬）', keyword: 'みかん', seller: '南河内・さとう果樹園',
        publicArea: '大阪府 寝屋川市 香里園周辺', privatePin: '寝屋川市香里南之町 協力店「ベーカリー木漏れ日」軒先マルシェ棚',
        unmannedMemo: 'レジ横のEN•joy受け取り棚にて受付番号をお伝えください',
        price: 500, remain: 9, deadline: '明日 16:00 まで', photo: imgs.citrus || 'https://picsum.photos/seed/en-mikan/500/380',
        methods: ['shop', 'bike', 'pro'], shopName: '協力店 ベーカリー木漏れ日（香里園駅 徒歩4分）'
      },
      { id: 'rsc-3', title: '葉付き冬大根 2本セット（少し曲がりあり・葉が超新鮮！）', keyword: '大根', seller: 'たなか農園',
        publicArea: '大阪府 高槻市・枚方大橋ちかく', privatePin: '高槻市大塚町 畑横の無人直売棚（白い軽トラが目印）',
        unmannedMemo: '無人棚の上段「予約済みカゴ」に入っています。受け取り後完了タップをお願いします',
        price: 250, remain: 4, deadline: '今日 18:00 まで', photo: 'https://picsum.photos/seed/dec-daikon/500/380',
        methods: ['farm', 'box', 'bike'], shopName: ''
      }
    ];
  }

  const PICKUP_METHOD_DEFS = {
    farm: { id: 'farm', name: '① 農家の軒先・対面パス受取', sub: '受付番号を見せてサッと受取（お釣り・ドタキャン0）', fee: 0, driverRate: 0 },
    box:  { id: 'box',  name: '② 無人ボックス・保冷箱セルフ', sub: '決済後に目印・暗証番号を開示（非対面OK）', fee: 0, driverRate: 0 },
    shop: { id: 'shop', name: '③ 協力店・マルシェ・古民家en.預かり', sub: '近くの協力店や週末マルシェ会場でついで受取', fee: 0, driverRate: 0 },
    bike: { id: 'bike', name: '④ 合法ご近所ドライバー（自転車/125cc）', sub: '半径3km以内を玄関先へお届け（届出不要の合法枠）', fee: 350, driverRate: 0.87 },
    pro:  { id: 'pro',  name: '④ 合法ついで便（黒・緑ナンバー）', sub: 'ルート途中のプロ車両で安全配送（保冷対応）', fee: 500, driverRate: 0.88 }
  };

  // =========================================================
  // 💾 状態保存（月〜日 × 朝・昼・夜 × 主菜/副菜/みそ汁/ご飯/＋）
  // =========================================================
  function createEmptyMeal() {
    return { main: '', side: '', soup: '', staple: '', extras: [] };
  }

  function buildPresetWeekMeals(goal) {
    const baseBreakfastJp = () => ({ main: 'rec-m-morning-salmon', side: '', soup: 'rec-soup-1', staple: 'stp-zakkoku', extras: ['rec-prep-1'] });
    const baseBreakfastWest = () => ({ main: 'rec-m-morning-egg', side: '', soup: 'rec-soup-tomato', staple: 'stp-toast', extras: ['rec-prep-3'] });

    if (goal === 'protein') {
      return [
        { breakfast: baseBreakfastJp(),   lunch: { main: 'rec-4', side: 'rec-side-4', soup: '', staple: 'stp-zakkoku', extras: [] }, dinner: { main: 'rec-2', side: 'rec-side-2', soup: 'rec-soup-1', staple: 'stp-rice', extras: ['rec-prep-2'] } },
        { breakfast: baseBreakfastWest(), lunch: createEmptyMeal(), dinner: { main: 'rec-1', side: 'rec-side-3', soup: 'rec-soup-1', staple: 'stp-zakkoku', extras: [] } },
        { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-7', side: 'rec-side-4', soup: 'rec-soup-tomato', staple: 'stp-rice', extras: [] } },
        { breakfast: baseBreakfastWest(), lunch: createEmptyMeal(), dinner: { main: 'rec-base-a', side: 'rec-side-2', soup: 'rec-soup-1', staple: 'stp-zakkoku', extras: ['rec-prep-1'] } },
        { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-3', side: 'rec-side-1', soup: 'rec-base-b', staple: 'stp-toast', extras: [] } },
        { breakfast: baseBreakfastWest(), lunch: { main: 'rec-6', side: '', soup: 'rec-5', staple: 'stp-udon', extras: [] }, dinner: { main: 'rec-4', side: 'rec-side-2', soup: 'rec-soup-1', staple: 'stp-rice', extras: [] } },
        { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-2', side: 'rec-side-3', soup: 'rec-5', staple: 'stp-zakkoku', extras: ['rec-prep-2'] } }
      ];
    }
    if (goal === 'rescue') {
      return [
        { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-base-a', side: 'rec-side-1', soup: 'rec-soup-1', staple: 'stp-zakkoku', extras: ['rec-prep-1'] } },
        { breakfast: baseBreakfastWest(), lunch: createEmptyMeal(), dinner: { main: 'rec-4', side: 'rec-side-2', soup: 'rec-base-b', staple: 'stp-rice', extras: ['rec-prep-2'] } },
        { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-6', side: 'rec-side-3', soup: 'rec-soup-tomato', staple: 'stp-zakkoku', extras: [] } },
        { breakfast: baseBreakfastWest(), lunch: createEmptyMeal(), dinner: { main: 'rec-1', side: 'rec-side-1', soup: 'rec-5', staple: 'stp-rice', extras: ['rec-prep-1'] } },
        { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-2', side: 'rec-side-2', soup: 'rec-soup-1', staple: 'stp-zakkoku', extras: ['rec-prep-2'] } },
        { breakfast: baseBreakfastWest(), lunch: { main: 'rec-base-a', side: '', soup: 'rec-base-b', staple: 'stp-udon', extras: [] }, dinner: { main: 'rec-7', side: 'rec-side-1', soup: 'rec-soup-tomato', staple: 'stp-rice', extras: [] } },
        { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-6', side: 'rec-side-4', soup: 'rec-5', staple: 'stp-zakkoku', extras: ['rec-prep-2'] } }
      ];
    }
    // immune（標準：冬の日照不足VitD＆免疫VitC重視）
    return [
      { breakfast: baseBreakfastJp(),   lunch: { main: 'rec-m-morning-egg', side: 'rec-side-1', soup: 'rec-soup-tomato', staple: 'stp-toast', extras: [] }, dinner: { main: 'rec-1', side: 'rec-side-2', soup: 'rec-soup-1', staple: 'stp-zakkoku', extras: ['rec-prep-2'] } },
      { breakfast: baseBreakfastWest(), lunch: createEmptyMeal(), dinner: { main: 'rec-base-a', side: 'rec-side-1', soup: 'rec-soup-1', staple: 'stp-rice', extras: ['rec-prep-1'] } },
      { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-7', side: 'rec-side-4', soup: 'rec-base-b', staple: 'stp-zakkoku', extras: [] } },
      { breakfast: baseBreakfastWest(), lunch: createEmptyMeal(), dinner: { main: 'rec-3', side: 'rec-side-1', soup: 'rec-soup-tomato', staple: 'stp-toast', extras: ['rec-prep-2'] } },
      { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-2', side: 'rec-side-3', soup: 'rec-5', staple: 'stp-rice', extras: [] } },
      { breakfast: baseBreakfastWest(), lunch: { main: 'rec-4', side: '', soup: 'rec-soup-1', staple: 'stp-zakkoku', extras: [] }, dinner: { main: 'rec-6', side: 'rec-side-2', soup: 'rec-5', staple: 'stp-rice', extras: ['rec-prep-2'] } },
      { breakfast: baseBreakfastJp(),   lunch: createEmptyMeal(), dinner: { main: 'rec-1', side: 'rec-side-4', soup: 'rec-soup-1', staple: 'stp-zakkoku', extras: [] } }
    ];
  }

  function createInitialStore() {
    const nowMonth = new Date().getMonth() + 1;
    return {
      activeTab: 'shun',          // 'shun' | 'recipe' | 'local' | 'news'
      selectedMonth: nowMonth,    // 実月（現在11月）をベース表示
      shunCat: 'all',
      recipeMode: 'week',         // 'week' | 'list' | 'buy'
      recipeCat: 'all',
      weekGoal: 'immune',
      selectedDayIdx: 0,          // 0=月 〜 6=日
      selectedMealKey: 'dinner',  // 'breakfast' | 'lunch' | 'dinner'
      nutScope: 'day',            // 'day'(選んだ1日の合計) | 'week'(7日間平均)
      weekMeals: buildPresetWeekMeals('immune'),
      boughtChecks: {},
      localView: 'feed',
      newsCat: 'all',
      rescues: buildDefaultRescues(),
      myReservations: [],
      driverProfile: null
    };
  }

  let tStore = (function loadStore() {
    const def = createInitialStore();
    try {
      const raw = JSON.parse(localStorage.getItem(TIPS_STORE_KEY) || 'null');
      if (raw && Array.isArray(raw.weekMeals) && raw.weekMeals.length === 7) return Object.assign(def, raw);
    } catch (e) {}
    return def;
  })();

  function saveStore() { try { localStorage.setItem(TIPS_STORE_KEY, JSON.stringify(tStore)); } catch (e) {} }

  let seasonalMaster = buildDefaultSeasonalMaster();
  let recipesDb = buildDefaultRecipesDb();
  let externalSyncNote = '12ヶ月図鑑・八訂栄養';
async function tryLoadExternalResearchJsons() {
    let smArr = null;
    let rdbArr = null;
    let fromR2 = false;

    // 1. 本番配管（ENJOY_API：Cloudflare R2 + IndexedDB）から優先取得
    if (window.ENJOY_API) {
      try {
        const [seasonal, recipes] = await Promise.all([
          window.ENJOY_API.getSeasonalItems(),
          window.ENJOY_API.getRecipesIndex()
        ]);
        if (Array.isArray(seasonal) && seasonal.length) {
          smArr = seasonal;
          fromR2 = true;
        }
        if (Array.isArray(recipes) && recipes.length) {
          rdbArr = recipes;
          fromR2 = true;
        }
      } catch (e) {
        console.warn('[EN•joy] ENJOY_API からのマスター取得スキップ:', e);
      }
    } else {
      // 2. ENJOY_API 未導入環境向けのフォールバック
      const tryFetch = async paths => {
        for (const p of paths) {
          try { const res = await fetch(p, { cache: 'no-store' }); if (res.ok) return await res.json(); } catch (e) {}
        }
        return null;
      };
      const [sm, rdb] = await Promise.all([
        tryFetch(['./enjoy_seasonal_master.json', './data/enjoy_seasonal_master.json']),
        tryFetch(['./enjoy_recipes_db.json', './data/enjoy_recipes_db.json'])
      ]);
      if (sm && Array.isArray(sm.items || sm.seasonal || sm)) smArr = sm.items || sm.seasonal || sm;
      if (rdb && Array.isArray(rdb.recipes_index || rdb.recipes || rdb)) rdbArr = rdb.recipes_index || rdb.recipes || rdb;
    }

    let synced = false;

    if (Array.isArray(smArr) && smArr.length) {
      const extSeasonal = smArr.map((it, i) => ({
        id: it.id || 'shun-ext-' + i,
        cat: it.category_code || 'veg',
        catLabel: cleanText(it.category || '野菜', 10),
        name: cleanText(it.name || '旬食材', 30),
        months: Array.isArray(it.months) ? it.months.map(Number) : [new Date().getMonth() + 1],
        rescue: Number(it.waste_info?.non_shipped_rate_pct || 0) >= 12,
        wastePct: Number(it.waste_info?.non_shipped_rate_pct || 14),
        area: cleanText((Array.isArray(it.main_areas) ? it.main_areas.join('・') : it.area) || '全国', 36),
        topNutri: cleanText(it.nutrition_summary || '八訂栄養データ', 40),
        img: resolveImgUrl(it.image_url || it.photo, 'https://picsum.photos/seed/en-s' + i + '/360/360'),
        desc: cleanText(it.trivia || '', 160),
        wasteReason: cleanText(it.waste_info?.loss_reason || '', 140),
        wastePart: cleanText(it.waste_part_tip || '', 120),
        nutrients: it.nutrients || [{ n: 'ビタミン', v: 86 }, { n: '食物繊維', v: 80 }, { n: 'ミネラル', v: 78 }, { n: '抗酸化', v: 74 }],
        storage: {
          room: cleanText(it.storage_room || it.storage_tip || '冷暗所', 80),
          fridge: cleanText(it.storage_fridge || '野菜室', 80),
          warm: cleanText(it.storage_warm || '余熱保温', 80)
        }
      }));

      if (extSeasonal.length >= 12) {
        // 本番の12ヶ月マスターが揃ったら全差し替え
        seasonalMaster = extSeasonal;
      } else {
        // テスト・部分配信時は先頭にマージし、既存データを壊さない
        const extIds = new Set(extSeasonal.map(x => x.id));
        seasonalMaster = [...extSeasonal, ...seasonalMaster.filter(x => !extIds.has(x.id))];
      }
      synced = true;
    }

    if (Array.isArray(rdbArr) && rdbArr.length) {
      const extRecipes = rdbArr.map((r, i) => ({
        id: r.id || 'rec-ext-' + i,
        title: cleanText(r.title || '旬レシピ', 60),
        dishType: r.dish_type || 'main',
        dishLabel: { main: '主菜', side: '副菜', soup: 'みそ汁・汁物', staple: 'ご飯・主食', prep: '作り置き' }[r.dish_type] || '主菜',
        style: r.style || 'any',
        mealFit: Array.isArray(r.meal_fit) ? r.meal_fit : ['breakfast', 'lunch', 'dinner'],
        time: `${r.prep_time_min || 15}分`,
        keepDays: Number(r.keep_days || 2),
        shunIds: r.linked_seasonal_ids || [],
        img: resolveImgUrl(r.image_url || r.photo, 'https://picsum.photos/seed/en-r' + i + '/480/320'),
        kcal: Number(r.nutrition_per_serving?.kcal ?? r.kcal ?? 260),
        p: Number(r.nutrition_per_serving?.p ?? r.p ?? 18),
        f: Number(r.nutrition_per_serving?.f ?? r.f ?? 10),
        c: Number(r.nutrition_per_serving?.c ?? r.c ?? 24),
        saltG: Number(r.nutrition_per_serving?.salt_g ?? r.salt_g ?? 1.2),
        vitD: Number(r.nutrition_per_serving?.vitD ?? 25),
        vitC: Number(r.nutrition_per_serving?.vitC ?? 30),
        iron: Number(r.nutrition_per_serving?.iron ?? 20),
        fiber: Number(r.nutrition_per_serving?.fiber ?? 20),
        calc: Number(r.nutrition_per_serving?.calc ?? 18),
        baseGroupId: r.base_group_id || '',
        branchTitle: cleanText(r.branch_title || '', 50),
        sharedSteps: Array.isArray(r.shared_steps) ? r.shared_steps : [],
        branchPoint: cleanText(r.branch_point || '', 120),
        steps: Array.isArray(r.finish_steps) ? r.finish_steps : [],
        arrangeLinks: Array.isArray(r.arrange_links) ? r.arrange_links : [],
        ingredients: Array.isArray(r.ingredients) ? r.ingredients.map(ig => ({
          name: cleanText(ig.name, 30),
          qty: Number(ig.amount_num || 1),
          unit: cleanText(ig.unit || '個', 10),
          cat: cleanText(ig.category || '野菜・果物', 14),
          priority: ig.net_buy_priority || 'low'
        })) : [],
        seasonings: Array.isArray(r.seasonings) ? r.seasonings.map(sg => ({
          name: cleanText(sg.name, 30),
          qtyText: cleanText(sg.amount_text || '適量', 20)
        })) : []
      }));

      // 1週間献立のプリセットIDを壊さないよう先頭にマージ
      const extIds = new Set(extRecipes.map(x => x.id));
      recipesDb = [...extRecipes, ...recipesDb.filter(x => !extIds.has(x.id))];
      synced = true;
    }

    if (synced) {
      externalSyncNote = fromR2 ? 'R2 / IndexedDB 同期済' : '夜間リサーチJSON 同期済';
      if (document.getElementById('enTipsProV3Wrap')) renderTipsProV3();
    }
  }
 
  
  // =========================================================
  // 🧮 リアルタイムPFC ＆ 栄養バランス計算（1日合計 / 7日間平均）
  // =========================================================
  function getMealRecipeIds(mealObj) {
    if (!mealObj) return [];
    return [mealObj.main, mealObj.side, mealObj.soup, mealObj.staple, ...(mealObj.extras || [])].filter(Boolean);
  }
  function getDayRecipeIds(dayObj) {
    if (!dayObj) return [];
    return [...getMealRecipeIds(dayObj.breakfast), ...getMealRecipeIds(dayObj.lunch), ...getMealRecipeIds(dayObj.dinner)];
  }
  function getMealKcal(mealObj) {
    return getMealRecipeIds(mealObj).reduce((sum, id) => sum + (recipesDb.find(r => r.id === id)?.kcal || 0), 0);
  }

  function sumNutritionForIds(ids) {
    const out = { kcal: 0, p: 0, f: 0, c: 0, saltG: 0, vitD: 0, vitC: 0, iron: 0, fiber: 0, calc: 0, count: ids.length };
    ids.forEach(id => {
      const r = recipesDb.find(x => x.id === id);
      if (!r) return;
      out.kcal  += r.kcal  || 0;
      out.p     += r.p     || 0;
      out.f     += r.f     || 0;
      out.c     += r.c     || 0;
      out.saltG += r.saltG || 0;
      out.vitD  += r.vitD  || 0;
      out.vitC  += r.vitC  || 0;
      out.iron  += r.iron  || 0;
      out.fiber += r.fiber || 0;
      out.calc  += r.calc  || 0;
    });
    return out;
  }

  function computeNutritionSummary(scope, dayIdx) {
    let acc;
    if (scope === 'day') {
      acc = sumNutritionForIds(getDayRecipeIds(tStore.weekMeals[dayIdx]));
    } else {
      const activeDays = tStore.weekMeals.map(getDayRecipeIds).filter(ids => ids.length > 0);
      const denom = Math.max(1, activeDays.length);
      const allIds = activeDays.flat();
      const raw = sumNutritionForIds(allIds);
      acc = {
        kcal: raw.kcal / denom, p: raw.p / denom, f: raw.f / denom, c: raw.c / denom, saltG: raw.saltG / denom,
        vitD: raw.vitD / denom, vitC: raw.vitC / denom, iron: raw.iron / denom, fiber: raw.fiber / denom, calc: raw.calc / denom,
        count: allIds.length
      };
    }

    const pCal = acc.p * 4, fCal = acc.f * 9, cCal = acc.c * 4, tot = pCal + fCal + cCal || 1;
    const pPct = Math.round((pCal / tot) * 100);
    const fPct = Math.round((fCal / tot) * 100);
    const cPct = Math.max(0, 100 - pPct - fPct);

    const clamp = v => Math.min(100, Math.round(v));
    const vitD = clamp(acc.vitD), vitC = clamp(acc.vitC), iron = clamp(acc.iron), fiber = clamp(acc.fiber), calc = clamp(acc.calc);

    // 栄養アドバイス自動生成
    let advice = 'PFCバランス良好！旬の食材でしっかり栄養が摂れています。';
    if (acc.kcal < 450) advice = 'まだ品数が少なめです。朝や昼の主食・みそ汁も追加すると1日の栄養が見えます！';
    else if (vitD < 60) advice = '冬に不足しがちなビタミンDが少なめ。主菜に「寒ぶり」「鮭」、＋小鉢に「じゃこふりかけ」がおすすめ！';
    else if (vitC < 65) advice = 'ビタミンCをプラスしたいところ。副菜に「みかんコールスロー」や＋小鉢に「完熟みかん」を足すと◎';
    else if (iron < 60) advice = '冷え対策の鉄分がやや不足ぎみ。「ほうれん草のおひたし」や「牡蠣グラタン」を追加してみて！';
    else if (acc.saltG > 7.5) advice = `塩分がやや高め（約${acc.saltG.toFixed(1)}g）。ゆず皮や生姜など香りを活かして減塩バランスを整えよう！`;

    return {
      kcal: Math.round(acc.kcal), p: Math.round(acc.p), f: Math.round(acc.f), c: Math.round(acc.c),
      saltG: Number(acc.saltG.toFixed(1)),
      pPct, fPct, cPct, vitD, vitC, iron, fiber, calc, advice, count: acc.count
    };
  }

  // 全7日×朝昼夜スロットから買い物リストを完全自動合算
  function buildAggregatedShoppingAll() {
    const ingMap = new Map();
    const seasMap = new Map();
    let totalDishes = 0;

    tStore.weekMeals.forEach(dayObj => {
      getDayRecipeIds(dayObj).forEach(rid => {
        const rec = recipesDb.find(x => x.id === rid);
        if (!rec) return;
        totalDishes++;
        (rec.ingredients || []).forEach(ig => {
          const key = `${ig.cat || '食材'}__${ig.name}__${ig.unit}`;
          const prev = ingMap.get(key) || { ...ig, qty: 0 };
          prev.qty = Math.round((prev.qty + (Number(ig.qty) || 0)) * 100) / 100;
          ingMap.set(key, prev);
        });
        (rec.seasonings || []).forEach(sg => {
          const prev = seasMap.get(sg.name) || { name: sg.name, uses: 0 };
          prev.uses++;
          seasMap.set(sg.name, prev);
        });
      });
    });

    const ingredients = Array.from(ingMap.values());
    const seasonings = Array.from(seasMap.values());
    const matchedRescues = (tStore.rescues || []).filter(rsc =>
      rsc.remain > 0 && ingredients.some(ig => ig.name.includes(rsc.keyword) || rsc.title.includes(ig.name))
    );
    return { ingredients, seasonings, matchedRescues, totalDishes };
  }

  function buildOpsAffUrls(keyword) {
    const q = encodeURIComponent(keyword);
    return { rakuten: `https://search.rakuten.co.jp/search/mall/${q}/`, amazon: `https://www.amazon.co.jp/s?k=${q}` };
  }
  function getUserAreaShort() {
    const raw = (typeof enViewState !== 'undefined' && enViewState.profile?.area) || '大阪府 枚方市・寝屋川市';
    return String(raw).split(/[・,、]/)[0].trim() || '大阪府 寝屋川市';
  }

  // =========================================================
  // 🎬 スクロール式・月ダイヤル付きバナー（下の月ボタン列を完全廃止！）
  // =========================================================
  function buildScrollableMonthBannerHtml(selMonth, nowMonth, itemsForBg) {
    const pool = itemsForBg.length >= 4 ? itemsForBg : seasonalMaster;
    const imgs = pool.slice(0, 12).map(s => `<img src="${s.img}" alt="">`).join('');
    return `
      <div class="en-season-banner" id="enSeasonBannerBox">
        <div class="en-season-marquee" id="enSeasonMarquee">${imgs}${imgs}</div>
        ${selMonth !== nowMonth ? `<button type="button" class="en-season-today-chip" id="enBackToNowMonthBtn">今月(${nowMonth}月)へ</button>` : ''}
        <div class="en-season-overlay">
          <div class="en-season-en" id="enSeasonEnLabel">${MONTH_EN[selMonth] || 'SEASONAL'} • EN•JOY CRAFT</div>
          <div class="en-month-dial-wrap">
            <div class="en-month-dial" id="enMonthDial" aria-label="横スクロールで月を切り替え">
              ${Array.from({ length: 12 }, (_, i) => i + 1).map(mo => `
                <button type="button" class="en-month-dial-item ${mo === selMonth ? 'active' : ''}" data-dialmo="${mo}">${mo}月</button>
              `).join('')}
            </div>
          </div>
          <div class="en-dial-hint">‹ 左右にスクロールして月を切替 ›</div>
          <div class="en-season-sub" id="enSeasonSubLabel">${selMonth}月の旬の者たち（${itemsForBg.length}品・タップで八訂栄養＆廃棄目安）</div>
        </div>
      </div>
    `;
  }

  function bindMonthDialEvents(bodyEl, nowMonth) {
    const dial = bodyEl.querySelector('#enMonthDial');
    const banner = bodyEl.querySelector('#enSeasonBannerBox');
    if (!dial) return;

    const ITEM_W = 96;
    const setScrollToMonth = (mo, smooth = false) => {
      dial.scrollTo({ left: (mo - 1) * ITEM_W, behavior: smooth ? 'smooth' : 'auto' });
    };

    // 初期表示で選択中の月をピタッと中央配置
    requestAnimationFrame(() => setScrollToMonth(tStore.selectedMonth, false));

    let snapTimer = null;
    dial.addEventListener('scroll', () => {
      const idx = Math.max(0, Math.min(11, Math.round(dial.scrollLeft / ITEM_W)));
      const mo = idx + 1;
      dial.querySelectorAll('.en-month-dial-item').forEach((btn, i) => btn.classList.toggle('active', i === idx));
      const enLbl = bodyEl.querySelector('#enSeasonEnLabel');
      if (enLbl) enLbl.textContent = `${MONTH_EN[mo]} • EN•JOY CRAFT`;

      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        if (mo !== tStore.selectedMonth) {
          tStore.selectedMonth = mo;
          tStore.shunCat = 'all';
          saveStore();
          renderTipsProV3();
        }
      }, 140);
    }, { passive: true });

    // 隣の薄文字の月をタップしてもスムーズ移動
    dial.querySelectorAll('[data-dialmo]').forEach(btn => {
      btn.onclick = () => {
        const mo = Number(btn.getAttribute('data-dialmo'));
        setScrollToMonth(mo, true);
      };
    });

    // PC向け：バナー上でマウスホイールを回すと月が切り替わる！
    banner?.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) > 4 || Math.abs(e.deltaX) > 4) {
        e.preventDefault();
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const nextMo = Math.max(1, Math.min(12, tStore.selectedMonth + (delta > 0 ? 1 : -1)));
        if (nextMo !== tStore.selectedMonth) setScrollToMonth(nextMo, true);
      }
    }, { passive: false });

    bodyEl.querySelector('#enBackToNowMonthBtn')?.addEventListener('click', () => {
      tStore.selectedMonth = nowMonth;
      tStore.shunCat = 'all';
      saveStore();
      renderTipsProV3();
    });
  }

  // =========================================================
  // 🪟 共通詳細モーダル ＆ ミスマッチ防止スロットピッカー
  // =========================================================
  function closeTipsProModal() { document.getElementById('en-tips-pro-modal')?.classList.remove('open'); }
  function openTipsProModal(title, badge, bodyHtml, onMount) {
    let modal = document.getElementById('en-tips-pro-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'en-tips-pro-modal';
      modal.onclick = e => { if (e.target === modal) closeTipsProModal(); };
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="en-tpm-shell">
        <div class="en-tpm-head">
          ${badge ? `<span class="en-pill" style="font-size:10px;">${esc(badge)}</span>` : ''}
          <strong style="font-size:13px;font-weight:900;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(title)}</strong>
          <button type="button" class="en-act-btn" style="padding:5px 9px;" id="enTpmCloseBtn">${tSvg('x','sm')}</button>
        </div>
        <div class="en-tpm-body" id="enTpmBody">${bodyHtml}</div>
      </div>
    `;
    modal.classList.add('open');
    modal.querySelector('#enTpmCloseBtn').onclick = closeTipsProModal;
    if (typeof onMount === 'function') onMount(modal.querySelector('#enTpmBody'));
  }

  // ★ミスマッチゼロのスロット専用ピッカー（役割・時間帯・和洋テイスト適合で自動ソート！）
  function openSlotPickerSheet(dayIdx, mealKey, slotKey, isExtraAdd = false) {
    const mealDef = MEAL_DEFS.find(m => m.key === mealKey) || MEAL_DEFS[2];
    const mealObj = tStore.weekMeals[dayIdx][mealKey];
    const currentMain = recipesDb.find(r => r.id === mealObj.main);
    const mealStyle = currentMain?.style || 'any';
    const usedIdsInDay = new Set(getDayRecipeIds(tStore.weekMeals[dayIdx]));

    const acceptTypes = isExtraAdd ? ['prep', 'side'] : (SLOT_DEFS.find(s => s.key === slotKey)?.accept || ['main']);
    const slotLabel = isExtraAdd ? '＋ もう1品（作り置き・小鉢）' : (SLOT_DEFS.find(s => s.key === slotKey)?.label || '');

    // ミスマッチを徹底除外：役割が完全一致するものだけ抽出し、時間帯＆和洋相性スコア順に並べる
    const candidates = recipesDb
      .filter(r => acceptTypes.includes(r.dishType))
      .map(r => {
        const fitsMeal = (r.mealFit || []).includes(mealKey);
        const fitsStyle = mealStyle === 'any' || r.style === 'any' || r.style === mealStyle;
        const alreadyUsed = usedIdsInDay.has(r.id);
        const score = (fitsMeal ? 10 : 0) + (fitsStyle ? 6 : 0) - (alreadyUsed ? 4 : 0);
        return { r, fitsMeal, fitsStyle, alreadyUsed, score };
      })
      .sort((a, b) => b.score - a.score);

    openTipsProModal(`${DAYS_JP[dayIdx]}曜・${mealDef.label}の「${slotLabel}」を選ぶ`, 'ミスマッチ防止フィルタ済', `
      <div class="en-meta" style="font-size:11px;">
        ${mealDef.label}の時間帯${mealStyle !== 'any' ? `・主菜のテイスト（${mealStyle === 'jp' ? '和食' : '洋食'}）` : ''}に合う「${esc(slotLabel)}」のみを優先表示しています。選ぶとPFC＆買い物リストへ即反映！
      </div>
      ${!isExtraAdd ? `
        <button type="button" class="en-sheet-item" id="enSlotClearBtn">
          <span><strong>なし（この枠はスキップ）</strong><br><small class="en-meta">食べない・外食・品数を減らしたい時</small></span>
          <span>外す</span>
        </button>
      ` : ''}
      ${candidates.map(({ r, fitsMeal, fitsStyle, alreadyUsed }) => `
        <button type="button" class="en-sheet-item" data-pickslot="${r.id}">
          <span style="display:flex;align-items:center;gap:9px;min-width:0;text-align:left;">
            <img src="${r.img}" style="width:44px;height:44px;border-radius:9px;object-fit:cover;flex-shrink:0;" alt="">
            <span style="min-width:0;">
              <strong style="display:block;font-size:12.5px;">${esc(r.title)}</strong>
              <small class="en-meta" style="display:block;">${r.kcal}kcal ・ P${r.p}g / F${r.f}g / C${r.c}g ・ VitD ${r.vitD}%</small>
              <span style="display:inline-flex;gap:4px;margin-top:2px;">
                ${fitsMeal && fitsStyle ? '<span class="en-pill" style="font-size:9px;padding:1px 6px;">相性◎おすすめ</span>' : ''}
                ${alreadyUsed ? '<span class="en-pill" style="font-size:9px;padding:1px 6px;opacity:0.65;">この日選択済</span>' : ''}
              </span>
            </span>
          </span>
          <span style="font-weight:900;color:var(--en-accent);">選ぶ</span>
        </button>
      `).join('')}
    `, body => {
      body.querySelector('#enSlotClearBtn')?.addEventListener('click', () => {
        tStore.weekMeals[dayIdx][mealKey][slotKey] = '';
        saveStore(); closeTipsProModal(); renderTipsProV3();
        enToast(`${DAYS_JP[dayIdx]}曜・${mealDef.label}の${slotLabel}を外しました`);
      });
      body.querySelectorAll('[data-pickslot]').forEach(b => {
        b.onclick = () => {
          const rid = b.getAttribute('data-pickslot');
          if (isExtraAdd) {
            tStore.weekMeals[dayIdx][mealKey].extras = tStore.weekMeals[dayIdx][mealKey].extras || [];
            tStore.weekMeals[dayIdx][mealKey].extras.push(rid);
          } else {
            tStore.weekMeals[dayIdx][mealKey][slotKey] = rid;
          }
          saveStore(); closeTipsProModal(); renderTipsProV3();
          enToast('献立を更新しました（PFC＆買い物リスト自動反映）');
        };
      });
    });
  }

  function openShunDetailModal(s) {
    const relRecipes = recipesDb.filter(r => (r.shunIds || []).includes(s.id));
    openTipsProModal(s.name, `${s.months.join('・')}月・${s.catLabel}`, `
      <img class="en-feed-img" style="border-radius:14px;max-height:190px;object-fit:cover;" src="${s.img}" alt="">
      <div class="en-meta">${tSvg('pin','sm')} 主産地：${esc(s.area)} ／ ${esc(s.topNutri)}</div>
      <p class="en-text">${esc(s.desc)}</p>
      <div class="en-formula">
        <strong>日本食品標準成分表（八訂）注目栄養素</strong>
        <div class="en-nutri-grid" style="margin-top:4px;">
          ${(s.nutrients || []).map((nt, i) => `<div class="en-nutri-item"><div class="en-between"><span>${esc(nt.n)}</span><span>${nt.v}%</span></div><div class="en-nutri-track"><div class="en-nutri-fill ${i%2===0?'orange':''}" style="width:${nt.v}%"></div></div></div>`).join('')}
        </div>
      </div>
      <div class="en-formula" style="border-color:rgba(245,158,11,0.5);">
        <strong>規格外・非出荷（廃棄）目安：約${s.wastePct}%</strong>
        <div style="font-size:12px;">${esc(s.wasteReason)}</div>
        <div style="font-size:11.5px;color:var(--en-accent);font-weight:800;margin-top:2px;">捨てがちな部位の活用：${esc(s.wastePart)}</div>
      </div>
      <div class="en-storage-grid">
        <div class="en-storage-box"><strong>常温保存</strong>${esc(s.storage?.room)}</div>
        <div class="en-storage-box"><strong>冷蔵保存</strong>${esc(s.storage?.fridge)}</div>
        <div class="en-storage-box"><strong>保温・コツ</strong>${esc(s.storage?.warm)}</div>
      </div>
      ${relRecipes.length ? `
        <div style="display:flex;flex-direction:column;gap:6px;">
          <strong style="font-size:12px;">${esc(s.name)}を使った旬レシピ (${relRecipes.length}品)</strong>
          ${relRecipes.map(r => `<button type="button" class="en-sheet-item" data-shunrec="${r.id}"><span><strong>${esc(r.title)}</strong><br><small class="en-meta">${esc(r.dishLabel)} ・ ${esc(r.time)} ・ ${r.kcal}kcal</small></span><span>➔</span></button>`).join('')}
        </div>
      ` : ''}
      <button type="button" class="en-act-btn primary" style="justify-content:center;" id="enShunSeedBtn">${tSvg('sparkle','sm')} この旬素材を商品開発のタネにする</button>
    `, body => {
      body.querySelectorAll('[data-shunrec]').forEach(b => { b.onclick = () => { const r = recipesDb.find(x => x.id === b.getAttribute('data-shunrec')); if (r) openRecipeDetailModal(r); }; });
      body.querySelector('#enShunSeedBtn')?.addEventListener('click', () => { closeTipsProModal(); if (typeof openSeedSheet === 'function') openSeedSheet(`${tStore.selectedMonth}月の旬「${s.name}」の規格外アップサイクル`, '旬の者たち'); });
    });
  }

  function openRecipeDetailModal(r) {
    const pCal = r.p * 4, fCal = r.f * 9, cCal = r.c * 4, tot = pCal + fCal + cCal || 1;
    const pPct = Math.round((pCal / tot) * 100), fPct = Math.round((fCal / tot) * 100), cPct = Math.max(0, 100 - pPct - fPct);
    const linked = (r.arrangeLinks || []).map(id => recipesDb.find(x => x.id === id)).filter(Boolean);
    const curDay = DAYS_JP[tStore.selectedDayIdx];
    const curMealLabel = MEAL_DEFS.find(m => m.key === tStore.selectedMealKey)?.label || '夜';

    openTipsProModal(r.title, r.dishLabel, `
      <img class="en-feed-img" style="border-radius:14px;max-height:175px;object-fit:cover;" src="${r.img}" alt="">
      <div class="en-formula">
        <div class="en-between"><strong>PFC（${r.kcal}kcal / 塩分${r.saltG}g / ${esc(r.time)}）</strong><span>P:${r.p}g / F:${r.f}g / C:${r.c}g</span></div>
        <div class="en-pfc-bar"><div class="en-pfc-p" style="width:${pPct}%"></div><div class="en-pfc-f" style="width:${fPct}%"></div><div class="en-pfc-c" style="width:${cPct}%"></div></div>
        <div class="en-pfc-legend"><span style="color:#f97316;">P ${pPct}%</span><span style="color:#eab308;">F ${fPct}%</span><span style="color:#3b82f6;">C ${cPct}%</span></div>
      </div>
      ${r.baseGroupId ? `
        <div class="en-formula" style="border:1.5px dashed var(--en-accent);">
          <strong style="color:var(--en-accent);">${tSvg('branch','sm')} ${esc(r.branchTitle)}</strong>
          ${(r.sharedSteps || []).map(s => `<div style="font-size:12px;">・${esc(s)}</div>`).join('')}
          <div style="font-size:11.5px;font-weight:900;color:var(--en-accent);">${esc(r.branchPoint)}</div>
          ${linked.map(lk => `<button type="button" class="en-act-btn" style="align-self:flex-start;font-size:11px;" data-openlk="${lk.id}">分岐アレンジを見る：${esc(lk.title)} ➔</button>`).join('')}
        </div>
      ` : ''}
      <div class="en-form-grid-2">
        <div class="en-formula"><strong>食材（合算対象）</strong>${(r.ingredients || []).map(i => `<div style="font-size:11.5px;">・${esc(i.name)} ${i.qty}${esc(i.unit)}</div>`).join('')}</div>
        <div class="en-formula"><strong>調味料（ストック確認）</strong>${(r.seasonings || []).length ? r.seasonings.map(s => `<div style="font-size:11.5px;">・${esc(s.name)} ${esc(s.qtyText)}</div>`).join('') : '<div class="en-meta">なし</div>'}</div>
      </div>
      <div class="en-formula"><strong>作り方</strong>${(r.steps || []).map((st, idx) => `<div style="font-size:12px;"><strong>${idx + 1}.</strong> ${esc(st)}</div>`).join('')}</div>
      <button type="button" class="en-act-btn primary" style="justify-content:center;height:40px;" id="enAddRecToCurMealBtn">
        ${tSvg('plus','sm')} ${curDay}曜・${curMealLabel}の「${esc(r.dishLabel)}」枠へセットする
      </button>
    `, body => {
      body.querySelectorAll('[data-openlk]').forEach(b => { b.onclick = () => { const t = recipesDb.find(x => x.id === b.getAttribute('data-openlk')); if (t) openRecipeDetailModal(t); }; });
      body.querySelector('#enAddRecToCurMealBtn')?.addEventListener('click', () => {
        const mealObj = tStore.weekMeals[tStore.selectedDayIdx][tStore.selectedMealKey];
        if (r.dishType === 'prep') { mealObj.extras = mealObj.extras || []; mealObj.extras.push(r.id); }
        else mealObj[r.dishType] = r.id;
        saveStore(); closeTipsProModal();
        tStore.activeTab = 'recipe'; tStore.recipeMode = 'week';
        renderTipsProV3();
        enToast(`${curDay}曜・${curMealLabel}へ追加しました（PFC＆買い物リスト更新）`);
      });
    });
  }

  function openRescueBookingModal(rescue) {
    let selectedMethod = rescue.methods[0] || 'farm';
    const calc = () => {
      const m = PICKUP_METHOD_DEFS[selectedMethod] || PICKUP_METHOD_DEFS.farm;
      const sellerYen = Number(rescue.price) || 0;
      const opsProductFee = Math.max(50, Math.round(sellerYen * 0.05));
      const deliveryFee = m.fee || 0;
      const driverYen = Math.round(deliveryFee * (m.driverRate || 0));
      const opsDeliveryFee = Math.max(0, deliveryFee - driverYen);
      const stripeFee = Math.round((sellerYen + opsProductFee + deliveryFee) * 0.036);
      return { m, sellerYen, opsProductFee, deliveryFee, driverYen, opsDeliveryFee, stripeFee, totalYen: sellerYen + opsProductFee + deliveryFee + stripeFee };
    };
    const renderBooking = () => {
      const b = calc();
      openTipsProModal(rescue.title, '事前決済・受取シミュレーター', `
        <div class="en-between"><span class="en-meta">${tSvg('pin','sm')} ${esc(rescue.publicArea)}</span><span class="en-pill">残り ${rescue.remain}セット</span></div>
        <div class="en-meta" style="font-size:10.5px;">${tSvg('lock','sm')} 正確な地図ピン・無人箱メモは事前決済確定後（RESERVED_ONLY）に自動開示されます</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <strong style="font-size:12px;">受け取り方法を選ぶ（4方式対応）</strong>
          ${rescue.methods.map(mid => {
            const def = PICKUP_METHOD_DEFS[mid];
            if (!def) return '';
            const extra = mid === 'shop' && rescue.shopName ? `（${rescue.shopName}）` : '';
            return `<label class="en-pickup-opt ${selectedMethod === mid ? 'active' : ''}" data-pickm="${mid}"><div><strong>${esc(def.name)}</strong><small>${esc(def.sub)}${esc(extra)}</small></div><strong style="white-space:nowrap;color:var(--en-accent);">${def.fee > 0 ? `+¥${def.fee}` : '¥0'}</strong></label>`;
          }).join('')}
        </div>
        <div class="en-fee-box">
          <strong style="font-size:12px;">透明なお金の分配内訳（買い手応援上乗せモデル）</strong>
          <div class="en-fee-row"><span>農家さん手取り（売値100%還元）</span><strong>¥${b.sellerYen.toLocaleString()}</strong></div>
          <div class="en-fee-row"><span>レスキュー応援費（EN•joy運営5%・最低50円）</span><span>¥${b.opsProductFee.toLocaleString()}</span></div>
          ${b.deliveryFee > 0 ? `<div class="en-fee-row"><span>合法ドライバー配達取り分（約${Math.round(b.m.driverRate * 100)}%）</span><strong>¥${b.driverYen.toLocaleString()}</strong></div><div class="en-fee-row"><span>配送マッチング・補償サポート費</span><span>¥${b.opsDeliveryFee.toLocaleString()}</span></div>` : ''}
          <div class="en-fee-row"><span>決済システム実費（3.6%目安）</span><span>¥${b.stripeFee.toLocaleString()}</span></div>
          <div class="en-fee-row total"><span>お支払い合計（現金やり取りゼロ）</span><span>¥${b.totalYen.toLocaleString()}</span></div>
        </div>
        <button type="button" class="en-act-btn primary" style="justify-content:center;height:42px;font-size:13px;" id="enConfirmRescuePayBtn">${tSvg('check','sm')} テスト事前決済で予約確定（詳細ピンを開示）</button>
      `, body => {
        body.querySelectorAll('[data-pickm]').forEach(el => { el.onclick = () => { selectedMethod = el.getAttribute('data-pickm'); renderBooking(); }; });
        body.querySelector('#enConfirmRescuePayBtn')?.addEventListener('click', () => {
          const passCode = 'R-' + String(Math.floor(10 + Math.random() * 89));
          const target = tStore.rescues.find(x => x.id === rescue.id);
          if (target && target.remain > 0) target.remain--;
          const ticket = { passCode, rescueId: rescue.id, title: rescue.title, seller: rescue.seller, methodName: b.m.name, totalYen: b.totalYen, sellerYen: b.sellerYen, driverYen: b.driverYen, privatePin: rescue.privatePin, unmannedMemo: rescue.unmannedMemo, done: false };
          tStore.myReservations.unshift(ticket);
          saveStore(); enToast(`予約確定！受付番号 ${passCode}`); openPickupPassModal(ticket); renderTipsProV3();
        });
      });
    };
    renderBooking();
  }

  function openPickupPassModal(ticket) {
    openTipsProModal('受け取りパス（予約確定済）', 'RESERVED_ONLY', `
      <div class="en-pass-ticket">
        <div class="en-between"><strong>${esc(ticket.title)}</strong><span class="en-pill">${ticket.done ? '受取完了' : '事前決済済'}</span></div>
        <div class="en-pass-code">${esc(ticket.passCode)}</div>
        <div style="font-size:12px;"><strong>受取方法：</strong>${esc(ticket.methodName)}</div>
        <div class="en-formula" style="background:var(--en-surface);">
          <strong>${tSvg('pin','sm')} 開示された詳細場所・目印（予約者限定）</strong>
          <div>${esc(ticket.privatePin)}</div><div class="en-meta">${esc(ticket.unmannedMemo)}</div>
        </div>
        <div class="en-meta">エスクロー保護：受取完了タップで農家（¥${ticket.sellerYen.toLocaleString()}）${ticket.driverYen ? `・ドライバー（¥${ticket.driverYen.toLocaleString()}）` : ''}へ自動確定。24時間後に住所自動マスク。</div>
        ${!ticket.done ? `<button type="button" class="en-act-btn primary" style="justify-content:center;height:40px;" id="enPassCompleteBtn">${tSvg('check','sm')} 受け取り完了をタップ（エスクロー確定）</button>` : '<div class="en-meta" style="text-align:center;color:#059669;font-weight:900;">受け取り完了・農家さんへお礼通知を送信しました</div>'}
      </div>
    `, body => {
      body.querySelector('#enPassCompleteBtn')?.addEventListener('click', () => {
        ticket.done = true; saveStore(); enToast('受け取り完了！農家さんへ売値100%が確定しました'); openPickupPassModal(ticket); renderTipsProV3();
      });
    });
  }

  // =========================================================
  // 🎯 メイン描画：renderTipsProV3
  // =========================================================
  function renderTipsProV3(embedOpts) {
    /* === TAB_RELOC_V1 === */
    if (!embedOpts && typeof enViewState !== 'undefined' && enViewState.activeMainTab === 'shop') {
      const mHost = document.getElementById('enMarcheRescueHost');
      if (mHost) return renderTipsProV3({ target: mHost, tab: 'local' });
    }
    const isEmbedded = !!(embedOpts && embedOpts.target);
    const sec = isEmbedded ? embedOpts.target : document.getElementById('view-tips');
    if (!sec) return;

    if (typeof enViewState !== 'undefined' && enViewState.tipsSubTab) {
      const legacy = enViewState.tipsSubTab;
      if (legacy === 'weekly') { tStore.activeTab = 'recipe'; tStore.recipeMode = 'week'; }
      else if (legacy === 'rescue' || legacy === 'shun') { tStore.activeTab = 'shun'; }
      else if (legacy === 'news') { tStore.activeTab = 'news'; }
      else if (legacy === 'local') { tStore.activeTab = 'local'; }
      enViewState.tipsSubTab = '';
    }

    let tab = isEmbedded ? embedOpts.tab : (tStore.activeTab || 'shun');
    if (!isEmbedded && tab === 'local') {
      tab = 'shun';
      tStore.activeTab = 'shun';
    }
    const nowMonth = new Date().getMonth() + 1;
    const selMonth = tStore.selectedMonth || nowMonth;
    const shopAgg = buildAggregatedShoppingAll();

    sec.innerHTML = isEmbedded ? `
      <div id="enTipsProBody" class="en-rescue-embed-body" style="display:flex;flex-direction:column;gap:10px;"></div>
    ` : `
      <div class="en-wrap" id="enTipsProV3Wrap">
        <div class="en-sec-head">
          <h2 class="en-sec-h2">${tSvg('leaf')} 役立ちコーナー</h2>
          <span class="en-sec-sub">${esc(externalSyncNote)}</span>
        </div>

        <div class="en-tips-tabs">
          <button type="button" class="en-tips-tab ${tab==='shun'?'active':''}" data-tptab="shun">${tSvg('leaf','sm')} 旬の者たち</button>
          <button type="button" class="en-tips-tab ${tab==='recipe'?'active':''}" data-tptab="recipe">${tSvg('book','sm')} レシピ献立</button>
          <button type="button" class="en-tips-tab ${tab==='fifty'?'active':''}" data-tptab="fifty">${tSvg('sparkle','sm')} 50:50</button>
          <button type="button" class="en-tips-tab ${tab==='news'?'active':''}" data-tptab="news">${tSvg('news','sm')} ニュース・日程</button>
        </div>

        <div id="enTipsProBody" style="display:flex;flex-direction:column;gap:10px;"></div>
      </div>
    `;

    const body = sec.querySelector('#enTipsProBody');

    // ----- TAB 1：🥬 旬の者たち（月ボタン廃止 ➔ 中央スクロールダイヤル切替） -----
    if (tab === 'shun') {
      const monthItems = seasonalMaster.filter(s => (s.months || []).includes(selMonth));
      const list = monthItems.filter(s => tStore.shunCat === 'all' || s.cat === tStore.shunCat);

      body.innerHTML = `
        ${buildScrollableMonthBannerHtml(selMonth, nowMonth, monthItems)}

        <div class="en-chip-row">
          ${[['all',`すべて (${monthItems.length})`],['veg','野菜'],['fruit','果物'],['fish','魚介']].map(([k, l]) =>
            `<button type="button" class="en-tag-chip ${tStore.shunCat === k ? 'active' : ''}" data-shuncat="${k}">${l}</button>`
          ).join('')}
        </div>

        <div class="en-shun-grid">
          ${list.map(s => `
            <div class="en-shun-card" data-openshun="${s.id}">
              <div class="en-shun-thumb">
                <img src="${s.img}" alt="" loading="lazy">
                <span class="en-shun-cat">${esc(s.catLabel)}</span>
                <span class="en-shun-waste-pill">非出荷 ${s.wastePct}%</span>
              </div>
              <div class="en-shun-info">
                <div class="en-shun-name">${esc(s.name)}</div>
                <div class="en-shun-nutri">${esc(s.topNutri)}</div>
              </div>
            </div>
          `).join('') || '<div class="en-area-empty">このカテゴリの旬食材を準備中です</div>'}
        </div>
      `;

      bindMonthDialEvents(body, nowMonth);
      body.querySelectorAll('[data-shuncat]').forEach(b => { b.onclick = () => { tStore.shunCat = b.getAttribute('data-shuncat'); saveStore(); renderTipsProV3(); }; });
      body.querySelectorAll('[data-openshun]').forEach(el => { el.onclick = () => { const s = seasonalMaster.find(x => x.id === el.getAttribute('data-openshun')); if (s) openShunDetailModal(s); }; });
    }

    // ----- TAB 2：🍳 レシピ＆1週間献立（月〜日 × 朝・昼・夜 × 主菜/副菜/みそ汁/ご飯/＋） -----
    else if (tab === 'recipe') {
      const rm = tStore.recipeMode || 'week';
      let inner = '';

      if (rm === 'week') {
        const dIdx = tStore.selectedDayIdx || 0;
        const mKey = tStore.selectedMealKey || 'dinner';
        const dayObj = tStore.weekMeals[dIdx];
        const mealObj = dayObj[mKey];
        const nut = computeNutritionSummary(tStore.nutScope || 'day', dIdx);

        inner = `
          <!-- 1) リアルタイムPFC＆不足栄養ダッシュボード（選択日合計 ⇄ 7日平均） -->
          <div class="card en-card" style="gap:8px;">
            <div class="en-between">
              <div class="en-title" style="font-size:13px;">${tSvg('sparkle','sm')} リアルタイム栄養バランス</div>
              <div class="en-nut-scope-pill">
                <button type="button" class="en-nut-scope-btn ${tStore.nutScope==='day'?'active':''}" data-nscope="day">${DAYS_JP[dIdx]}曜合計</button>
                <button type="button" class="en-nut-scope-btn ${tStore.nutScope==='week'?'active':''}" data-nscope="week">7日平均</button>
              </div>
            </div>

            <div>
              <div class="en-between" style="font-size:11.5px;font-weight:900;margin-bottom:4px;">
                <span>${nut.kcal}kcal ／ 塩分 ${nut.saltG}g</span>
                <span>P:${nut.p}g / F:${nut.f}g / C:${nut.c}g</span>
              </div>
              <div class="en-pfc-bar">
                <div class="en-pfc-p" style="width:${nut.pPct}%"></div>
                <div class="en-pfc-f" style="width:${nut.fPct}%"></div>
                <div class="en-pfc-c" style="width:${nut.cPct}%"></div>
              </div>
              <div class="en-pfc-legend">
                <span style="color:#f97316;">P(たんぱく) ${nut.pPct}%</span>
                <span style="color:#eab308;">F(脂質) ${nut.fPct}%</span>
                <span style="color:#3b82f6;">C(炭水化物) ${nut.cPct}%</span>
              </div>
            </div>

            <div class="en-nutri-grid">
              <div class="en-nutri-item"><div class="en-between"><span>ビタミンD</span><span>${nut.vitD}%</span></div><div class="en-nutri-track"><div class="en-nutri-fill orange" style="width:${nut.vitD}%"></div></div></div>
              <div class="en-nutri-item"><div class="en-between"><span>ビタミンC</span><span>${nut.vitC}%</span></div><div class="en-nutri-track"><div class="en-nutri-fill" style="width:${nut.vitC}%"></div></div></div>
              <div class="en-nutri-item"><div class="en-between"><span>鉄分</span><span>${nut.iron}%</span></div><div class="en-nutri-track"><div class="en-nutri-fill orange" style="width:${nut.iron}%"></div></div></div>
              <div class="en-nutri-item"><div class="en-between"><span>食物繊維・Ca</span><span>${Math.round((nut.fiber + nut.calc) / 2)}%</span></div><div class="en-nutri-track"><div class="en-nutri-fill" style="width:${Math.round((nut.fiber + nut.calc) / 2)}%"></div></div></div>
            </div>

            <div class="en-nut-advice">${esc(nut.advice)}</div>

            <div class="en-chip-row">
              <span class="en-meta" style="font-size:10px;align-self:center;font-weight:800;">7日自動編成：</span>
              <button type="button" class="en-tag-chip ${tStore.weekGoal==='immune'?'active':''}" data-wgoal="immune">免疫VitD/C</button>
              <button type="button" class="en-tag-chip ${tStore.weekGoal==='protein'?'active':''}" data-wgoal="protein">高たんぱく</button>
              <button type="button" class="en-tag-chip ${tStore.weekGoal==='rescue'?'active':''}" data-wgoal="rescue">レスキュー分岐</button>
            </div>
          </div>

          <!-- 2) 曜日セレクト（朝・昼・夜の入力ドットが一目で分かる） -->
          <div class="en-day-strip">
            ${DAYS_JP.map((d, idx) => {
              const obj = tStore.weekMeals[idx];
              const hasB = getMealRecipeIds(obj.breakfast).length > 0;
              const hasL = getMealRecipeIds(obj.lunch).length > 0;
              const hasD = getMealRecipeIds(obj.dinner).length > 0;
              return `
                <button type="button" class="en-day-pill ${idx === dIdx ? 'active' : ''}" data-selday="${idx}">
                  <strong>${d}</strong>
                  <span class="en-day-dots" title="左から朝・昼・夜">
                    <i class="${hasB ? 'on' : ''}"></i><i class="${hasL ? 'on' : ''}"></i><i class="${hasD ? 'on' : ''}"></i>
                  </span>
                </button>
              `;
            }).join('')}
          </div>

          <!-- 3) 朝・昼・夜 タブ ＋ 5スロット構成（主菜・副菜・みそ汁・ご飯・＋） -->
          <div class="card en-card" style="gap:9px;">
            <div class="en-meal-tabs">
              ${MEAL_DEFS.map(m => {
                const mkcal = getMealKcal(dayObj[m.key]);
                return `
                  <button type="button" class="en-meal-tab ${m.key === mKey ? 'active' : ''}" data-selmeal="${m.key}">
                    <span>${DAYS_JP[dIdx]}・${m.label}</span>
                    <span class="en-meal-kcal-tag">${mkcal > 0 ? `${mkcal}kcal` : '未設定'}</span>
                  </button>
                `;
              }).join('')}
            </div>

            <div class="en-slot-list">
              ${SLOT_DEFS.map(sl => {
                const rid = mealObj[sl.key];
                const rec = rid ? recipesDb.find(x => x.id === rid) : null;
                if (!rec) {
                  return `
                    <div class="en-slot-row is-empty" data-openslot="${sl.key}">
                      <span class="en-slot-role ${sl.key}">${sl.label}</span>
                      <div class="en-slot-info"><div class="en-meta">＋ タップして${sl.label}を選ぶ（ミスマッチ除外済）</div></div>
                      <span class="en-pill" style="font-size:9.5px;">選ぶ</span>
                    </div>
                  `;
                }
                return `
                  <div class="en-slot-row" data-openslot="${sl.key}">
                    <span class="en-slot-role ${sl.key}">${sl.label}</span>
                    <img class="en-slot-thumb" src="${rec.img}" alt="">
                    <div class="en-slot-info">
                      <div class="en-slot-title">${esc(rec.title)}</div>
                      <div class="en-slot-meta">${rec.kcal}kcal ・ P${rec.p}g / F${rec.f}g / C${rec.c}g</div>
                    </div>
                    <button type="button" class="en-del-x" data-clearslot="${sl.key}" title="この枠を外す">${tSvg('x','sm')}</button>
                  </div>
                `;
              }).join('')}

              <!-- ＋ もう1品（作り置き・デザート等） -->
              ${(mealObj.extras || []).map((rid, eIdx) => {
                const rec = recipesDb.find(x => x.id === rid);
                if (!rec) return '';
                return `
                  <div class="en-slot-row" data-openrec="${rec.id}">
                    <span class="en-slot-role extra">＋追加</span>
                    <img class="en-slot-thumb" src="${rec.img}" alt="">
                    <div class="en-slot-info">
                      <div class="en-slot-title">${esc(rec.title)}</div>
                      <div class="en-slot-meta">${rec.kcal}kcal ・ P${rec.p}g / VitC ${rec.vitC}%</div>
                    </div>
                    <button type="button" class="en-del-x" data-rmextra="${eIdx}" title="削除">${tSvg('x','sm')}</button>
                  </div>
                `;
              }).join('')}

              <button type="button" class="en-slot-add-btn" id="enAddExtraSlotBtn">
                ${tSvg('plus','sm')} もう1品追加（作り置き・小鉢・果物など）
              </button>
            </div>

            <button type="button" class="en-act-btn primary" style="justify-content:center;height:40px;" id="enGoBuyFromWeekBtn">
              ${tSvg('cart','sm')} 全7日（計${shopAgg.totalDishes}品）の買い物リストを見る
            </button>
          </div>
        `;
      } else if (rm === 'list') {
        const cat = tStore.recipeCat || 'all';
        const fList = recipesDb.filter(r => cat === 'all' || (cat === 'branch' ? !!r.baseGroupId : r.dishType === cat));
        inner = `
          <div class="en-chip-row">
            ${[['all','すべて'],['main','主菜'],['side','副菜'],['soup','みそ汁・汁物'],['staple','ご飯・主食'],['prep','作り置き・小鉢'],['branch','途中共通アレンジ']].map(([k, l]) =>
              `<button type="button" class="en-tag-chip ${cat === k ? 'active' : ''}" data-rcat="${k}">${l}</button>`
            ).join('')}
          </div>
          ${fList.map(r => `
            <div class="en-rec-card">
              <div class="en-rec-top" style="cursor:pointer;" data-openrec="${r.id}">
                <img class="en-rec-img" src="${r.img}" alt="" loading="lazy">
                <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
                  <div class="en-between">
                    <span class="en-dish-badge ${r.dishType}">${esc(r.dishLabel)}</span>
                    <span class="en-meta" style="font-size:10.5px;">${esc(r.time)} ・ 冷蔵${r.keepDays}日</span>
                  </div>
                  <div class="en-title" style="font-size:13.5px;">${esc(r.title)}</div>
                  <div class="en-meta" style="font-size:11px;">${r.kcal}kcal ・ P${r.p}g / F${r.f}g / C${r.c}g</div>
                </div>
              </div>
              ${r.baseGroupId ? `<div class="en-branch-banner" data-openrec="${r.id}" style="cursor:pointer;"><span>${tSvg('branch','sm')} ${esc(r.branchTitle)}</span><span>分岐を見る ➔</span></div>` : ''}
            </div>
          `).join('')}
        `;
      } else {
        const userArea = getUserAreaShort();
        const areaQ = encodeURIComponent(userArea);
        inner = `
          ${shopAgg.matchedRescues.length ? `
            <div class="en-rescue-alert-strip" id="enBuyGoRescueBtn">
              <span>${tSvg('truck','sm')} リストの食材（${esc(shopAgg.matchedRescues.map(x => x.keyword).join('・'))}）が近所でレスキュー出品中！</span>
              <span style="white-space:nowrap;">見る ➔</span>
            </div>
          ` : ''}

          <div class="en-flyer-bar">
            <div class="en-between">
              <strong style="font-size:12px;">${tSvg('pin','sm')} 近所のスーパー特売チラシ確認</strong>
              <span class="en-pill" style="font-size:9.5px;">${esc(userArea)}</span>
            </div>
            <div class="en-flyer-links">
              <a class="en-flyer-btn" href="https://tokubai.co.jp/search?keyword=${areaQ}" target="_blank" rel="noopener">${tSvg('ext','sm')} トクバイ</a>
              <a class="en-flyer-btn" href="https://www.shufoo.net/pntweb/search/freeword/?freeword=${areaQ}" target="_blank" rel="noopener">${tSvg('ext','sm')} Shufoo!</a>
              <a class="en-flyer-btn" href="https://www.google.com/maps/search/${encodeURIComponent(userArea + ' スーパー')}" target="_blank" rel="noopener">${tSvg('pin','sm')} 近所マップ</a>
            </div>
          </div>

          <div class="en-between" style="padding:0 2px;">
            <strong style="font-size:12.5px;">食材リスト（朝昼夜・計${shopAgg.totalDishes}品から自動合算）</strong>
            <button type="button" class="en-act-btn" style="padding:4px 8px;font-size:10.5px;" id="enCopyBuyListBtn">${tSvg('copy','sm')} コピー</button>
          </div>
          ${shopAgg.ingredients.map(ig => {
            const k = 'ing-' + ig.name + ig.unit;
            const ck = !!tStore.boughtChecks[k];
            const urls = buildOpsAffUrls(ig.priority === 'high' ? `${ig.name} 訳あり` : ig.name);
            return `
              <div class="en-buy-row ${ck ? 'is-checked' : ''}">
                <label class="en-row" style="cursor:pointer;flex:1;min-width:0;">
                  <input type="checkbox" ${ck ? 'checked' : ''} data-buyck="${esc(k)}">
                  <strong>${esc(ig.name)}</strong>
                  <span class="en-meta">${ig.qty}${esc(ig.unit)}</span>
                </label>
                <div class="en-aff-btns">
                  <a class="en-aff-mini rakuten" href="${urls.rakuten}" target="_blank" rel="noopener">楽天</a>
                  <a class="en-aff-mini amazon" href="${urls.amazon}" target="_blank" rel="noopener">Amazon</a>
                </div>
              </div>
            `;
          }).join('') || '<div class="en-area-empty">献立に料理を追加すると食材が自動合算されます</div>'}

          <div class="en-between" style="padding:4px 2px 0;">
            <strong style="font-size:12.5px;">調味料・ストック確認（切らしていたらネット注文）</strong>
            <span class="en-meta" style="font-size:10px;">${shopAgg.seasonings.length}品</span>
          </div>
          ${shopAgg.seasonings.map(sg => {
            const k = 'seas-' + sg.name;
            const ck = !!tStore.boughtChecks[k];
            const urls = buildOpsAffUrls(sg.name);
            return `
              <div class="en-buy-row ${ck ? 'is-checked' : ''}">
                <label class="en-row" style="cursor:pointer;flex:1;min-width:0;">
                  <input type="checkbox" ${ck ? 'checked' : ''} data-buyck="${esc(k)}">
                  <strong>${esc(sg.name)}</strong>
                  <span class="en-meta">(${sg.uses}品で使用)</span>
                </label>
                <div class="en-aff-btns">
                  <a class="en-aff-mini rakuten" href="${urls.rakuten}" target="_blank" rel="noopener">楽天</a>
                  <a class="en-aff-mini amazon" href="${urls.amazon}" target="_blank" rel="noopener">Amazon</a>
                </div>
              </div>
            `;
          }).join('')}

          <div class="en-pr-note">
            ※買い物リスト内の楽天・Amazonリンク経由のご購入は、EN•joyのサーバー代・運営費（100%運営収益）として大切に使わせていただきます（PR）。
          </div>
        `;
      }

      body.innerHTML = `
        <div class="en-tp-seg">
          <button type="button" class="en-tp-seg-btn ${rm==='week'?'active':''}" data-rmode="week">1週間＆栄養</button>
          <button type="button" class="en-tp-seg-btn ${rm==='list'?'active':''}" data-rmode="list">レシピ (${recipesDb.length})</button>
          <button type="button" class="en-tp-seg-btn ${rm==='buy'?'active':''}" data-rmode="buy">買物 (${shopAgg.ingredients.length})</button>
        </div>
        ${inner}
      `;

      body.querySelectorAll('[data-rmode]').forEach(b => { b.onclick = () => { tStore.recipeMode = b.getAttribute('data-rmode'); saveStore(); renderTipsProV3(); }; });
      body.querySelectorAll('[data-rcat]').forEach(b => { b.onclick = () => { tStore.recipeCat = b.getAttribute('data-rcat'); saveStore(); renderTipsProV3(); }; });
      body.querySelectorAll('[data-nscope]').forEach(b => { b.onclick = () => { tStore.nutScope = b.getAttribute('data-nscope'); saveStore(); renderTipsProV3(); }; });
      body.querySelectorAll('[data-selday]').forEach(b => { b.onclick = () => { tStore.selectedDayIdx = Number(b.getAttribute('data-selday')); saveStore(); renderTipsProV3(); }; });
      body.querySelectorAll('[data-selmeal]').forEach(b => { b.onclick = () => { tStore.selectedMealKey = b.getAttribute('data-selmeal'); saveStore(); renderTipsProV3(); }; });
      body.querySelectorAll('[data-openslot]').forEach(el => {
        el.onclick = () => openSlotPickerSheet(tStore.selectedDayIdx, tStore.selectedMealKey, el.getAttribute('data-openslot'), false);
      });
      body.querySelectorAll('[data-clearslot]').forEach(b => {
        b.onclick = e => {
          e.stopPropagation();
          tStore.weekMeals[tStore.selectedDayIdx][tStore.selectedMealKey][b.getAttribute('data-clearslot')] = '';
          saveStore(); renderTipsProV3(); enToast('スロットを外しました（栄養再計算済）');
        };
      });
      body.querySelectorAll('[data-rmextra]').forEach(b => {
        b.onclick = e => {
          e.stopPropagation();
          tStore.weekMeals[tStore.selectedDayIdx][tStore.selectedMealKey].extras.splice(Number(b.getAttribute('data-rmextra')), 1);
          saveStore(); renderTipsProV3(); enToast('追加品を外しました（栄養再計算済）');
        };
      });
      body.querySelector('#enAddExtraSlotBtn')?.addEventListener('click', () => {
        openSlotPickerSheet(tStore.selectedDayIdx, tStore.selectedMealKey, 'extra', true);
      });
      body.querySelectorAll('[data-openrec]').forEach(el => {
        el.onclick = () => { const r = recipesDb.find(x => x.id === el.getAttribute('data-openrec')); if (r) openRecipeDetailModal(r); };
      });
      body.querySelectorAll('[data-wgoal]').forEach(b => {
        b.onclick = () => {
          const g = b.getAttribute('data-wgoal');
          tStore.weekGoal = g;
          tStore.weekMeals = buildPresetWeekMeals(g);
          saveStore(); renderTipsProV3(); enToast('目標に合わせて朝・昼・夜の7日間を再編成しました！');
        };
      });
      body.querySelector('#enGoBuyFromWeekBtn')?.addEventListener('click', () => { tStore.recipeMode = 'buy'; saveStore(); renderTipsProV3(); });
      body.querySelector('#enBuyGoRescueBtn')?.addEventListener('click', () => { if (typeof enGoTab === 'function') enGoTab('shop'); else if (typeof switchView === 'function') switchView('shop'); });
      body.querySelectorAll('[data-buyck]').forEach(cb => { cb.onchange = () => { tStore.boughtChecks[cb.getAttribute('data-buyck')] = cb.checked; saveStore(); renderTipsProV3(); }; });
      body.querySelector('#enCopyBuyListBtn')?.addEventListener('click', async () => {
        const txt = '【EN•joy 1週間買い物リスト】\n' +
          shopAgg.ingredients.map(i => `□ ${i.name} ${i.qty}${i.unit}`).join('\n') +
          '\n\n【調味料ストック確認】\n' +
          shopAgg.seasonings.map(s => `□ ${s.name}`).join('\n');
        try { await navigator.clipboard.writeText(txt); enToast('買い物リストをコピーしました'); } catch { enToast('コピー完了'); }
      });
    }

    // ----- TAB 3：🚚 ご近所レスキュー ＆ 合法協力ドライバー -----
    else if (tab === 'local') {
      const lv = tStore.localView || 'feed';
      let inner = '';
      if (lv === 'feed') {
        const activePasses = (tStore.myReservations || []).filter(r => !r.done);
        inner = `
          ${activePasses.length ? `<div class="en-rescue-alert-strip" id="enOpenLatestPassBtn"><span>${tSvg('check','sm')} 予約済みの受け取りパス（${esc(activePasses[0].passCode)}：${esc(activePasses[0].title.slice(0, 14))}…）</span><span style="white-space:nowrap;">開く ➔</span></div>` : ''}
          <div class="en-meta" style="padding:0 2px;">${tSvg('pin','sm')} ${esc(getUserAreaShort())} 周辺のレスキュー速報（農家手取り100%＋買い手応援5%モデル）</div>
          ${tStore.rescues.map(r => `
            <div class="en-rescue-card">
              <div class="en-rec-top">
                <img class="en-rec-img" src="${r.photo}" alt="" loading="lazy">
                <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
                  <div class="en-between"><span class="en-pill" style="font-size:9.5px;">${esc(r.deadline)}</span><span class="en-rescue-price-tag">¥${Number(r.price).toLocaleString()}</span></div>
                  <div class="en-title" style="font-size:13.5px;">${esc(r.title)}</div>
                  <div class="en-meta">${tSvg('pin','sm')} ${esc(r.publicArea)} ・ ${esc(r.seller)}</div>
                </div>
              </div>
              <div class="en-method-chips">${r.methods.map(mid => `<span class="en-method-chip">${esc(PICKUP_METHOD_DEFS[mid]?.name.split('（')[0] || mid)}</span>`).join('')}</div>
              <div class="en-actions" style="padding-top:6px;">
                <span class="en-meta" style="font-weight:800;">残り ${r.remain}セット</span>
                <button type="button" class="en-act-btn primary" style="margin-left:auto;" data-bookrsc="${r.id}" ${r.remain <= 0 ? 'disabled' : ''}>${tSvg('check','sm')} ${r.remain > 0 ? '受取4方式で予約する' : '完売'}</button>
              </div>
            </div>
          `).join('')}
        `;
      } else if (lv === 'post') {
        inner = `
          <div class="en-rescue-card">
            <div class="en-between"><strong style="font-size:13.5px;">畑から15秒かんたんレスキュー出品</strong><span class="en-pill">農家手取り 100%</span></div>
            <div class="en-meta">詳細住所は事前決済完了者（RESERVED_ONLY）にだけ自動開示されます。</div>
            <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">品名・量（必須）</div><input id="enRscTitleIn" class="en-tp-edit-input" placeholder="例：雨上がり規格外ほうれん草 3束セット"></div>
            <div class="en-form-grid-2">
              <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">売値（円・全額手取り）</div><input id="enRscPriceIn" class="en-tp-edit-input" type="number" value="350"></div>
              <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">販売セット数</div><input id="enRscQtyIn" class="en-tp-edit-input" type="number" value="5"></div>
            </div>
            <div class="en-form-grid-2">
              <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">公開エリア目安（PUBLIC）</div><input id="enRscAreaIn" class="en-tp-edit-input" value="${esc(getUserAreaShort())} 周辺"></div>
              <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">受取締切</div><input id="enRscDeadIn" class="en-tp-edit-input" value="今日 17:30 まで"></div>
            </div>
            <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">詳細場所・無人箱メモ（RESERVED_ONLY）</div><input id="enRscPinIn" class="en-tp-edit-input" placeholder="例：畑横の青い保冷箱／暗証番号1234"></div>
            <div class="en-chip-row">
              <label class="en-tag-chip active"><input type="checkbox" name="enRscM" value="farm" checked> 軒先対面</label>
              <label class="en-tag-chip active"><input type="checkbox" name="enRscM" value="box" checked> 無人箱</label>
              <label class="en-tag-chip active"><input type="checkbox" name="enRscM" value="shop" checked> 協力店/en.</label>
              <label class="en-tag-chip active"><input type="checkbox" name="enRscM" value="bike" checked> ご近所便</label>
            </div>
            <button type="button" class="en-act-btn primary" style="justify-content:center;height:40px;" id="enRscSubmitBtn">${tSvg('plus','sm')} ご近所レスキュー速報に公開する</button>
          </div>
        `;
      } else {
        inner = `
          <div class="en-rescue-card">
            <div class="en-between"><strong style="font-size:13px;">${tSvg('shield','sm')} 法令順守：協力ドライバー4区分ルール</strong><span class="en-pill">白トラ完全防止</span></div>
            <div class="en-drv-rule-grid">
              <div class="en-drv-tier ok"><span class="en-drv-badge">🟢 合法OK</span><strong>緑・黒ナンバー</strong><br>仕事ついで便・畑→工房/en.混載の本命枠</div>
              <div class="en-drv-tier ok"><span class="en-drv-badge">🟢 合法OK</span><strong>自転車・125cc以下</strong><br>届出不要。半径3kmご近所宅配に最適</div>
              <div class="en-drv-tier warn"><span class="en-drv-badge">🟡 届出でOK</span><strong>白ナンバー軽トラ</strong><br>運輸支局の黒ナンバー届出（数千円）後に解禁</div>
              <div class="en-drv-tier ng"><span class="en-drv-badge">🔴 有償NG</span><strong>白ナンバー普通車</strong><br>法律違反のため有償登録不可（受取拠点協力を案内）</div>
            </div>
          </div>
          <div class="en-rescue-card">
            <strong style="font-size:13px;">協力ドライバー登録チェック（法令ガード体験モック）</strong>
            <select id="enDrvVehSel" class="en-tp-edit-input">
              <option value="pro">緑ナンバー / 黒ナンバー（事業用軽トラ・バン・トラック）</option>
              <option value="bike">自転車 / 原付・125cc以下バイク</option>
              <option value="white_kei">白ナンバー軽トラ（これから黒ナンバー取得予定）</option>
              <option value="white_car">白ナンバー普通車（自家用車）</option>
            </select>
            <div id="enDrvLegalGuardBox"></div>
            <div class="en-form-grid-2">
              <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">活動エリア</div><input id="enDrvAreaIn" class="en-tp-edit-input" value="${esc(getUserAreaShort())}"></div>
              <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">対応温度帯</div><select id="enDrvTempIn" class="en-tp-edit-input"><option value="normal">常温野菜のみ</option><option value="cold">保冷バッグ＋保冷剤あり（要冷蔵OK）</option></select></div>
            </div>
            <label class="en-row" style="font-size:11.5px;font-weight:800;cursor:pointer;"><input type="checkbox" id="enDrvInsChk" checked><span>事業用任意保険または個人賠償責任保険に加入済み（必須）</span></label>
            <button type="button" class="en-act-btn primary" style="justify-content:center;height:40px;" id="enDrvRegBtn">${tSvg('truck','sm')} 協力ドライバー（モック）として登録する</button>
          </div>
        `;
      }

      body.innerHTML = `
        <div class="en-tp-seg">
          <button type="button" class="en-tp-seg-btn ${lv==='feed'?'active':''}" data-lview="feed">速報・予約 (${tStore.rescues.length})</button>
          <button type="button" class="en-tp-seg-btn ${lv==='post'?'active':''}" data-lview="post">15秒出品</button>
          <button type="button" class="en-tp-seg-btn ${lv==='driver'?'active':''}" data-lview="driver">協力便(合法)</button>
        </div>
        ${inner}
      `;

      body.querySelectorAll('[data-lview]').forEach(b => { b.onclick = () => { tStore.localView = b.getAttribute('data-lview'); saveStore(); renderTipsProV3(); }; });
      body.querySelectorAll('[data-bookrsc]').forEach(b => { b.onclick = () => { const r = tStore.rescues.find(x => x.id === b.getAttribute('data-bookrsc')); if (r) openRescueBookingModal(r); }; });
      body.querySelector('#enOpenLatestPassBtn')?.addEventListener('click', () => { const a = (tStore.myReservations || []).find(r => !r.done); if (a) openPickupPassModal(a); });
      body.querySelector('#enRscSubmitBtn')?.addEventListener('click', () => {
        const title = cleanText(body.querySelector('#enRscTitleIn')?.value.trim() || '', 70);
        if (!title) return enToast('品名・量を入力してください');
        const methods = Array.from(body.querySelectorAll('input[name="enRscM"]:checked')).map(i => i.value);
        const imgs = (typeof EN_IMAGES !== 'undefined') ? EN_IMAGES : {};
        tStore.rescues.unshift({
          id: 'rsc-' + Date.now(), title, keyword: title.slice(0, 4), seller: enViewState?.profile?.name || 'マイ農園',
          publicArea: cleanText(body.querySelector('#enRscAreaIn')?.value || getUserAreaShort(), 50),
          privatePin: cleanText(body.querySelector('#enRscPinIn')?.value || '予約確定後に詳細マップを開示', 120),
          unmannedMemo: '予約確定後に受取メモを表示します', price: Math.max(100, Number(body.querySelector('#enRscPriceIn')?.value) || 350),
          remain: Math.max(1, Number(body.querySelector('#enRscQtyIn')?.value) || 5),
          deadline: cleanText(body.querySelector('#enRscDeadIn')?.value || '今日 17:30 まで', 30),
          photo: imgs.tomato || 'https://picsum.photos/seed/en-newrsc/500/380', methods: methods.length ? methods : ['farm'], shopName: '近隣協力店預かり対応'
        });
        tStore.localView = 'feed'; saveStore(); enToast('15秒レスキュー速報を公開しました'); renderTipsProV3();
      });

      const vehSel = body.querySelector('#enDrvVehSel'), guardBox = body.querySelector('#enDrvLegalGuardBox'), regBtn = body.querySelector('#enDrvRegBtn');
      const updateGuard = () => {
        if (!vehSel || !guardBox || !regBtn) return;
        const v = vehSel.value;
        if (v === 'white_car') {
          guardBox.innerHTML = `<div class="en-drv-tier ng"><strong>${tSvg('lock','sm')} 法令により有償配達の登録はロックされています</strong><br>白ナンバー普通車の有償運送は貨物自動車運送事業法違反（白トラ）です。自転車枠または「受取拠点協力」をご検討ください。</div>`;
          regBtn.disabled = true; regBtn.style.opacity = '0.45';
        } else if (v === 'white_kei') {
          guardBox.innerHTML = `<div class="en-drv-tier warn"><strong>黒ナンバー取得で合法化できます！</strong><br>軽トラは運輸支局への届出（ナンバー代約2,000円）だけで黒ナンバー化できます。取得後に本登録へ切替可能です。</div>`;
          regBtn.disabled = false; regBtn.style.opacity = '1';
        } else {
          guardBox.innerHTML = `<div class="en-drv-tier ok"><strong>${tSvg('check','sm')} 合法枠クリア！</strong><br>荷主と直接契約＋事前決済エスクローで安全に稼働できます。</div>`;
          regBtn.disabled = false; regBtn.style.opacity = '1';
        }
      };
      if (vehSel) { vehSel.onchange = updateGuard; updateGuard(); }
      regBtn?.addEventListener('click', () => {
        if (!body.querySelector('#enDrvInsChk')?.checked) return enToast('保険加入確認のチェックが必要です');
        if (vehSel?.value === 'white_car') return;
        tStore.driverProfile = { vehicleType: vehSel?.value || 'bike', area: body.querySelector('#enDrvAreaIn')?.value || '' };
        saveStore(); enToast(vehSel?.value === 'white_kei' ? '黒ナンバー準備枠として登録しました' : '合法協力ドライバー（モック）として登録しました！');
      });
    }

    // ----- TAB 3(新)：⚖️ 50:50（マルシェから引っ越し・本物連動） -----
    else if (tab === 'fifty') {
      body.innerHTML = '<div id="enTipsFiftyHost"></div>';
      const host = body.querySelector('#enTipsFiftyHost');
      if (host && typeof window.ENJOY_RENDER_MARCHE_EMBED === 'function') {
        window.ENJOY_RENDER_MARCHE_EMBED(host, 'fifty');
      } else {
        body.innerHTML = '<div class="en-area-empty">50:50モジュールを読み込み中です…</div>';
      }
    }

    // ----- TAB 4(新)：📰 ニュース ＆ 📅 マルシェ日程（2タブ切替・2択は縁へ移動済み） -----
    else {
      const sub = tStore.newsSubTab === 'events' ? 'events' : 'news';
      const subBarHtml = `
        <div class="en-tips-news-switch">
          <button type="button" class="en-tag-chip ${sub === 'news' ? 'active' : ''}" data-tnav="news">📰 農食・トレンドニュース</button>
          <button type="button" class="en-tag-chip ${sub === 'events' ? 'active' : ''}" data-tnav="events">📅 マルシェ開催日程</button>
        </div>
      `;

      if (sub === 'events') {
        body.innerHTML = `${subBarHtml}<div id="enTipsEventsHost"></div>`;
        const eHost = body.querySelector('#enTipsEventsHost');
        if (eHost && typeof window.ENJOY_RENDER_MARCHE_EMBED === 'function') {
          window.ENJOY_RENDER_MARCHE_EMBED(eHost, 'events');
        }
      } else {
        const feed = window.EN_DAILY_FEED || { trends: [], news: [] };
        const r2News = (feed.news || []).map(n => ({
          title: n.title, summary: n.summary, date: n.published || '新着',
          cat: 'agri', catLabel: n.source || 'R2農食ニュース', url: n.url || ''
        }));
        const mockNews = (typeof EN_MOCK_NEWS !== 'undefined' ? EN_MOCK_NEWS : []).map((n, i) => ({
          title: n.title, summary: n.summary, date: n.date,
          cat: i === 0 ? 'foodloss' : 'agri', catLabel: i === 0 ? 'フードロス' : '農業・地域', url: ''
        }));
        const extraTrends = (feed.trends || []).map(tr => ({
          title: tr.title, summary: tr.summary, date: tr.score || '注目',
          cat: 'trend', catLabel: tr.tag || 'トレンド', url: tr.url || ''
        }));
        const allNews = [...r2News, ...mockNews, ...extraTrends].filter(x => tStore.newsCat === 'all' || x.cat === tStore.newsCat);

        body.innerHTML = `
          ${subBarHtml}
          <div class="en-chip-row">
            ${[['all','すべて'],['agri','農業・地域'],['foodloss','フードロス'],['trend','関西トレンド']].map(([k, l]) =>
              `<button type="button" class="en-tag-chip ${tStore.newsCat === k ? 'active' : ''}" data-ncat="${k}">${l}</button>`
            ).join('')}
          </div>
          ${allNews.map(n => `
            <div class="en-rescue-card">
              <div class="en-between"><span class="en-pill" style="font-size:9.5px;">${esc(n.catLabel)}</span><span class="en-meta" style="font-size:10px;">${esc(n.date)}</span></div>
              <div class="en-title" style="font-size:13.5px;">${esc(n.title)}</div>
              <div class="en-meta" style="color:var(--en-text);">${esc(n.summary)}</div>
              <div class="en-actions" style="padding-top:4px;display:flex;align-items:center;gap:8px;">
                ${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener" class="en-act-btn" style="text-decoration:none;">記事を開く ↗</a>` : ''}
                <button type="button" class="en-act-btn primary" style="margin-left:auto;" data-nseed="${esc(n.title)}">${tSvg('sparkle','sm')} タネにする</button>
              </div>
            </div>
          `).join('')}
        `;

        body.querySelectorAll('[data-ncat]').forEach(b => { b.onclick = () => { tStore.newsCat = b.getAttribute('data-ncat'); saveStore(); renderTipsProV3(); }; });
        body.querySelectorAll('[data-nseed]').forEach(b => { b.onclick = () => { if (typeof openSeedSheet === 'function') openSeedSheet(b.getAttribute('data-nseed'), 'ニュース'); }; });
      }

      body.querySelectorAll('[data-tnav]').forEach(b => {
        b.onclick = () => {
          tStore.newsSubTab = b.getAttribute('data-tnav');
          saveStore();
          renderTipsProV3();
        };
      });
    }

    sec.querySelectorAll('[data-tptab]').forEach(b => { b.onclick = () => { tStore.activeTab = b.getAttribute('data-tptab'); saveStore(); renderTipsProV3(); }; });
    if (!isEmbedded && typeof window.ENJOY_REFRESH_PHASE4 === 'function') window.ENJOY_REFRESH_PHASE4();
    if (typeof enSyncTheme === 'function') enSyncTheme();
  }

  function installTipsProV3Once() {
    if (tipsProInstalled) return;
    tipsProInstalled = true;
    window.ENJOY_OPEN_RESCUE_POST = () => {
      try { localStorage.setItem('en_marche_rescue_empty_sim', '0'); } catch (e) {}
      tStore.localView = 'post';
      saveStore();
      if (typeof enGoTab === 'function') enGoTab('shop');
      else if (typeof switchView === 'function') switchView('shop');
      setTimeout(() => {
        if (typeof window.renderEnShop === 'function') window.renderEnShop();
        setTimeout(() => {
          const el = document.getElementById('enMarcheRescueZone') || document.getElementById('enRscTitleIn');
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          document.getElementById('enRscTitleIn')?.focus();
        }, 120);
      }, 60);
    };
    window.ENJOY_RENDER_RESCUE_EMBED = (targetEl) => {
      if (!targetEl) return;
      renderTipsProV3({ target: targetEl, tab: 'local' });
    };
    window.ENJOY_GET_RESCUE_COUNT = () => {
      const list = tStore.rescues || tStore.localRescues || tStore.rescuePosts || [];
      return Array.isArray(list) ? list.length : 0;
    };
    window.renderEnTips = renderTipsProV3;
    window.addEventListener('keydown', e => { if (e.key === 'Escape') closeTipsProModal(); });
    renderTipsProV3();
    if (typeof window.renderEnShop === 'function') window.renderEnShop();
    tryLoadExternalResearchJsons();
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(installTipsProV3Once, 620);
  });
})();