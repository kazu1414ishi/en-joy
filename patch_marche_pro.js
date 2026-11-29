/* =========================================================
   EN•joy マルシェ4本柱 本気モジュール（patch_marche_pro.js v3）
   ・標準表示を「見やすいクリーン・ギャラリー」へ変更（明るい木棚へ切替可）
   ・商品詳細モーダルへ「開発ヒストリー（年表・試作・多数決・ホワイトボード）」表示を追加
   ・window.EN_MARCHE_API を公開し、巣立ちゲートv2からのプレビュー＆直接出品に対応
   ========================================================= */

(function () {
  const MARCHE_STORE_KEY = 'en_joy_marche_pro_v1';
  const FREE_SHIP_YEN = 5000;
  let marcheHooksInstalled = false;
  let dailyFeedStatus = { loaded: false, source: 'fallback', updatedAt: '' };

  const M_SVG = {
    bag:      `<path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>`,
    sparkle:  `<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3z"/>`,
    scale:    `<path d="M12 3v18M5 7h14M6 7l-3 7h6l-3-7zm12 0-3 7h6l-3-7zM8 21h8"/>`,
    calendar: `<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>`,
    search:   `<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>`,
    sliders:  `<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>`,
    x:        `<path d="M18 6 6 18M6 6l12 12"/>`,
    plus:     `<path d="M12 5v14M5 12h14"/>`,
    bell:     `<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>`,
    eye:      `<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>`,
    cart:     `<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.5L22 7H6"/>`,
    heart:    `<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>`,
    bookmark: `<path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z"/>`,
    share:    `<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>`,
    copy:     `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`,
    image:    `<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/>`,
    chevL:    `<path d="m15 18-6-6 6-6"/>`,
    chevR:    `<path d="m9 18 6-6-6-6"/>`,
    thumb:    `<path d="M7 10v11H3V10h4Zm0 0 4-7a2 2 0 0 1 3 1.7V10h5.2a2 2 0 0 1 2 2.3l-1.1 7A2 2 0 0 1 18.1 21H7"/>`,
    check:    `<path d="M20 6 9 17l-5-5"/>`,
    pin:      `<path d="M12 21s-6-5.7-6-10a6 6 0 1 1 12 0c0 4.3-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>`,
    star:     `<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>`,
    ext:      `<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>`,
    crown:    `<path d="m2 17 2-10 5 4 3-6 3 6 5-4 2 10H2Z"/><path d="M4 20h16"/>`,
    refresh:  `<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>`,
    trash:    `<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>`,
    shield:   `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
    users:    `<circle cx="9" cy="8" r="3.5"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a4.5 4.5 0 0 1 5 4.5"/>`,
    chat:     `<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L4 20l1.1-4.2A8.5 8.5 0 1 1 21 11.5z"/>`,
    clock:    `<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`
  };

  function mSvg(name, cls = '') {
    return `<svg class="en-m-svg ${cls}" viewBox="0 0 24 24" aria-hidden="true">${M_SVG[name] || ''}</svg>`;
  }
  function esc(str) {
    return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function cleanText(str, max = 300) {
    return window.EN_SECURITY ? window.EN_SECURITY.sanitizePlainText(str, max) : String(str ?? '').slice(0, max);
  }
  function cleanUrl(u) {
    return window.EN_SECURITY ? window.EN_SECURITY.sanitizeUrl(u) : (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
  }

  const PREF_REGIONS = [
    { id: 'all', label: '全国すべて', prefs: [] },
    { id: 'hokkaido_tohoku', label: '北海道・東北', prefs: ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県'] },
    { id: 'kanto', label: '関東', prefs: ['茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県'] },
    { id: 'chubu', label: '中部', prefs: ['新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県'] },
    { id: 'kinki', label: '近畿', prefs: ['三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県'] },
    { id: 'chugoku_shikoku', label: '中国・四国', prefs: ['鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県'] },
    { id: 'kyushu_okinawa', label: '九州・沖縄', prefs: ['福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'] }
  ];

  function buildRichDefaultsForProduct(p) {
    const imgs = (typeof EN_IMAGES !== 'undefined') ? EN_IMAGES : {};
    const richById = {
      'ec-p1': {
        likes: 42, volume: '30g × 3袋', shelfLife: '製造より90日', tempZone: '常温（メール便OK）', shipDays: '3〜5営業日で発送',
        photos: [
          { src: imgs.tomato || 'https://picsum.photos/seed/en-tomato/640/480', cap: '1/4 完熟トマトの濃密チップス（3袋セット）' },
          { src: 'https://picsum.photos/seed/en-tomato-closeup/640/480', cap: '2/4 低温60℃乾燥でサクサク＆甘み凝縮' },
          { src: imgs.package || 'https://picsum.photos/seed/en-craftpkg/640/480', cap: '3/4 窓付きクラフト袋・チャック付で持ち歩き◎' },
          { src: imgs.drying || 'https://picsum.photos/seed/en-factory/640/480', cap: '4/4 枚方の農家×東大阪の低温乾燥工房で製造' }
        ],
        howToEat: [
          'そのままおやつに：砂糖・油ゼロなのでお子さまのおやつや夜の小腹満たしに',
          'チーズ＆ワインと：クリームチーズにのせて黒胡椒を少し振ると極上おつまみに',
          'スープにポンッ：砕いてコンソメスープに入れると完熟トマトの旨みが溶け出します'
        ],
        ingredients: 'トマト（大阪府枚方市産）、食塩（国内製造）',
        allergens: '特定原材料等28品目：該当なし（※同一工場で小麦・乳成分を含む製品を製造）',
        nutrition: '1袋(30g)あたり：エネルギー 98kcal / たんぱく質 3.2g / 脂質 0.4g / 炭水化物 20.4g / 食塩相当量 0.25g（推定値）',
        storage: '直射日光・高温多湿を避け常温保存（開封後はチャックを閉めお早めに）',
        makersList: [
          { name: '山田農園', role: '素材・完熟トマト栽培（大阪府枚方市）' },
          { name: 'カワチ乾燥加工所', role: '低温乾燥・袋詰め製造（大阪府東大阪市）' },
          { name: 'アトリエ木漏れ日', role: 'クラフトパッケージ・ラベル設計（大阪市）' }
        ],
        devHistory: {
          timeline: ['10月：買い手の「無添加野菜チップスがほしい」から企画誕生', '11月：低温乾燥テストVer.1→Ver.2で甘みと食感を確立', '12月：多数決でクラフト窓袋を採用し巣立ち販売開始'],
          protoStory: 'Ver.1は塩気が強かったため、Ver.2で低温じっくり乾燥へ切替え完熟トマト本来の甘みを引き出しました。',
          pollResult: 'パッケージ多数決：窓付きクラフト袋＋1色シールが最多支持で本採用！'
        },
        reviews: [
          { author: 'かな（寝屋川市）', text: '子どもが一瞬で1袋ペロリでした！砂糖ゼロなのにフルーツみたいに甘くてリピ確定です。' },
          { author: 'ゆうた（京都市）', text: 'クラフト袋がおしゃれで手土産に喜ばれました。ビールのお供にも最高です。' }
        ]
      },
      'ec-p2': {
        likes: 31, volume: '200ml（約7杯分）', shelfLife: '製造より180日', tempZone: '常温（開栓後要冷蔵）', shipDays: '2〜4営業日で発送',
        photos: [
          { src: imgs.citrus || 'https://picsum.photos/seed/en-citrus/640/480', cap: '1/4 瀬戸内レモンの皮ごと無添加シロップ' },
          { src: 'https://picsum.photos/seed/en-lemon-soda/640/480', cap: '2/4 炭酸水で4倍希釈・爽やかな大人のほろ苦さ' },
          { src: imgs.jam || 'https://picsum.photos/seed/en-jamjar/640/480', cap: '3/4 遮光・手土産映えする小瓶仕上げ' },
          { src: 'https://picsum.photos/seed/en-setouchi-farm/640/480', cap: '4/4 広島・尾道の減農薬レモンを皮ごと仕込み' }
        ],
        howToEat: ['クラフトレモンスカッシュ：氷たっぷりの強炭酸水で4〜5倍に割って', '冬のホットレモネード：お湯割り＋おろし生姜少々でポカポカに', 'ヨーグルトソースに：米麹のやさしい甘みが無糖ヨーグルトと相性抜群'],
        ingredients: 'レモン（広島県尾道市産・減農薬）、米麹甘酒、きび砂糖',
        allergens: '特定原材料等28品目：該当なし',
        nutrition: '100mlあたり：エネルギー 142kcal / たんぱく質 0.8g / 脂質 0.1g / 炭水化物 34.6g / 食塩相当量 0.01g',
        storage: '冷暗所保存（開栓後は冷蔵庫で保管し2週間を目安にお召し上がりください）',
        makersList: [{ name: 'せとうち柑橘ラボ', role: '減農薬レモン提供（広島県尾道市）' }, { name: 'みちのく発酵蔵', role: '米麹仕込み・瓶詰殺菌（宮城県仙台市）' }],
        reviews: [{ author: 'みさき（東京都）', text: '甘ったるくなく皮の香りが本物！冬のホット割りで毎日飲んでます。' }]
      },
      'ec-p3': {
        likes: 27, volume: '45g × 1袋', shelfLife: '製造より120日', tempZone: '常温', shipDays: '3〜5営業日で発送',
        photos: [
          { src: imgs.snack || 'https://picsum.photos/seed/en-snack/640/480', cap: '1/4 信州サンふじ低温アップルチップス' },
          { src: 'https://picsum.photos/seed/en-apple-slice/640/480', cap: '2/4 皮ごと薄切り・ノンフライで軽やかな食感' },
          { src: imgs.package || 'https://picsum.photos/seed/en-craftpkg/640/480', cap: '3/4 プチギフトにも渡しやすいクラフト帯' },
          { src: 'https://picsum.photos/seed/en-nagano-orchard/640/480', cap: '4/4 信州・松本の蜜入りりんごをレスキュー活用' }
        ],
        howToEat: ['紅茶に浮かべてアップルティーに', 'バニラアイスに添えてサクサク食感のアクセントに'],
        ingredients: 'りんご（長野県松本市産サンふじ）',
        allergens: '特定原材料等28品目：りんご',
        nutrition: '1袋(45g)あたり：エネルギー 154kcal / たんぱく質 0.6g / 脂質 0.3g / 炭水化物 39.2g / 食塩相当量 0g',
        storage: '直射日光・高温多湿を避け常温保存',
        makersList: [{ name: '信州フルーツ乾燥工房', role: '乾燥加工・製造（長野県松本市）' }, { name: 'TOKYOパッケージ企画室', role: 'パッケージ企画（東京都渋谷区）' }],
        reviews: [{ author: 'あおい（福岡県）', text: '原材料りんごだけとは思えない濃厚さ！紅茶に入れると最高でした。' }]
      },
      'ec-p4': {
        likes: 19, volume: '幅45×奥行28×高34cm', shelfLife: '木製クラフト什器', tempZone: '通常宅配便', shipDays: '受注後7日以内発送',
        photos: [
          { src: imgs.package || 'https://picsum.photos/seed/en-craftpkg/640/480', cap: '1/4 間伐材マルシェ3段ディスプレイ棚' },
          { src: 'https://picsum.photos/seed/en-wood-joint/640/480', cap: '2/4 工具不要のほぞ組み構造・30秒で設営完了' },
          { src: 'https://picsum.photos/seed/en-marche-booth/640/480', cap: '3/4 小瓶ジャムや焼き菓子が映える段差設計' },
          { src: 'https://picsum.photos/seed/en-wood-workshop/640/480', cap: '4/4 金沢の木工職人が1点ずつ手仕上げ' }
        ],
        howToEat: ['マルシェ・イベント出店に：畳むと厚み4cmになり軽自動車にもラクラク積載', '店舗・古民家カフェの常設棚に：温かみのある無垢木目で商品が際立ちます'],
        ingredients: '石川県産スギ間伐材・天然植物オイル仕上げ（食品陳列対応）',
        allergens: '該当なし（木製品・耐荷重 各段約4kg）',
        nutrition: '重量：約1.8kg ／ 付属品：綿キャンバス収納袋',
        storage: '水濡れ時は乾いた布で拭き取り陰干ししてください',
        makersList: [{ name: '加賀ウッドクラフト', role: '設計・木工製作（石川県金沢市）' }, { name: '古民家カフェ en.茶寮', role: 'マルシェ現場監修（京都府宇治市）' }],
        reviews: [{ author: 'たなか農園（高槻市）', text: '出店準備の時間が半分になりました！お客さんから棚自体も褒められます。' }]
      }
    };
    const def = richById[p.id];
    if (def) return Object.assign({}, def, p);

    return Object.assign({
      likes: p.likes || 1,
      volume: p.spec || '標準仕様',
      shelfLife: p.shelfLife || 'パッケージ記載',
      tempZone: p.tempZone || '常温',
      shipDays: p.shipDays || '3〜5営業日',
      photos: (Array.isArray(p.photos) && p.photos.length) ? p.photos : [{ src: p.photo || imgs.tomato, cap: p.title }],
      howToEat: p.howToEat || ['素材本来の味わいをお楽しみください'],
      ingredients: p.ingredients || '商品一括表示欄に記載',
      allergens: p.allergens || '特定原材料等28品目：商品表示をご確認ください',
      nutrition: p.nutrition || '商品裏面に記載',
      storage: p.storage || '直射日光・高温多湿を避けて保存',
      makersList: p.makersList || [{ name: p.maker || 'EN•joyコラボチーム', role: p.area || '全国' }],
      reviews: p.reviews || []
    }, p);
  }

  function createInitialMarcheStore() {
    const imgs = (typeof EN_IMAGES !== 'undefined') ? EN_IMAGES : {};
    const baseShelf = [
      { id: 'ec-p1', cat: 'food',  badge: '巣立ち第1号', title: '枚方産・完熟ドライトマトのおつまみ（3袋セット）', price: 1280, maker: '山田農園 × カワチ乾燥加工所', area: '大阪府 枚方市', photo: imgs.tomato || 'https://picsum.photos/seed/en-tomato/640/480', spec: '30g×3袋・完全無添加', story: '買い手の「無添加で子どもが食べられるチップスがほしい！」の声から、規格外完熟トマトと低温乾燥機が繋がり誕生しました。', channels: ['EN•マルシェ', '自社EC', '道の駅直売'] },
      { id: 'ec-p2', cat: 'drink', badge: '先行販売中',   title: '瀬戸内レモンの皮ごと無添加クラフトシロップ',     price: 1480, maker: 'せとうち柑橘ラボ × みちのく発酵蔵', area: '広島県 尾道市', photo: imgs.citrus || 'https://picsum.photos/seed/en-citrus/640/480', spec: '200ml小瓶・約7杯分', story: '減農薬レモンの規格外果実を皮ごと仕込み、米麹由来のやさしい甘さで仕上げた大人のクラフトシロップです。', channels: ['EN•マルシェ', '全国クール便EC'] },
      { id: 'ec-p3', cat: 'food',  badge: '冬季限定',     title: '信州サンふじの低温サクサク・アップルチップス',   price: 680,  maker: '信州フルーツ乾燥工房 × TOKYO企画室', area: '長野県 松本市', photo: imgs.snack || 'https://picsum.photos/seed/en-snack/640/480', spec: '45g・砂糖油不使用', story: '降雹でキズがついた蜜入りサンふじを丸ごとスライス。噛むほど甘みが広がる手土産仕様に仕上げました。', channels: ['EN•マルシェ', '下北沢スタンド委託'] },
      { id: 'ec-p4', cat: 'craft', badge: '作り手コラボ', title: '県産間伐材の折りたたみマルシェ3段ディスプレイ棚', price: 5800, maker: '加賀ウッドクラフト × en.茶寮', area: '石川県 金沢市', photo: imgs.package || 'https://picsum.photos/seed/en-craftpkg/640/480', spec: '幅45cm・工具不要30秒設営', story: 'マルシェ出店者の「軽くて映える棚がほしい」の声から生まれた、間伐材活用のクラフト什器です。', channels: ['EN•マルシェ', '全国発送'] }
    ].map(buildRichDefaultsForProduct);

    return {
      activeTab: 'shelf',
      shelfLayout: 'gallery', // ★標準を一番見やすい「gallery」へ！ ('gallery' | 'wood')
      savedOnly: false,
      query: '',
      shelfCat: 'all',
      fiftyCat: 'all',
      eventRegion: 'all',
      eventOfficialOnly: false,
      cart: [],
      likedProducts: {},
      savedProducts: {},
      watchedHatchIds: {},
      shelfProducts: baseShelf,
      hatchingSamples: [
        { id: 'hatch-s1', labId: 'lab-001', stageLabel: '試作完了・ラベル最終確認', pct: 85, eta: '12月中旬 発売予定', title: '無添加・濃厚ドライトマト（大人バジル味）', maker: '山田農園 × カワチ乾燥加工所', area: '大阪府 枚方市', estPrice: '予定 ¥520（単品）', photo: imgs.drying || 'https://picsum.photos/seed/en-factory/640/400', publicNote: '試作Ver.2の低温60℃仕上げが大好評！パッケージ投票を経て初回50袋テスト販売を予定しています。', cheers: 19 },
        { id: 'hatch-s2', labId: 'lab-002', stageLabel: '瓶詰め試作完了・食品表示確認中', pct: 78, eta: '1月上旬 お披露目予定', title: '地域柑橘のクラフトシロップ（初回100本）', maker: 'たなか農園 × 菓子工房ハレ', area: '大阪府 高槻市', estPrice: '予定 ¥980（150ml）', photo: imgs.jam || 'https://picsum.photos/seed/en-jamjar/640/400', publicNote: '皮のほろ苦さを残した無添加レシピが確定！ラベル入稿と賞味期限確認が終われば予約開始します。', cheers: 14 }
      ],
      fiftyItems: [
        { id: 'ff-pro-1', cat: 'gear', name: '業務用パワー家庭用真空シーラー（汁物対応モード付）', priceNote: '¥6,980目安', discoverer: 'カワチ乾燥加工所', url: 'https://www.amazon.co.jp/s?k=%E7%9C%9F%E7%A9%BA%E3%82%B7%E3%83%BC%E3%83%A9%E3%83%BC+%E6%B1%81%E7%89%A9%E5%AF%BE%E5%BF%9C', photo: imgs.gear || 'https://picsum.photos/seed/en-gear/640/400', pairing: '余った旬野菜の冷凍保存や小ロット試作サンプルの郵送に必須', stats: { op: 4, disc: 1, maker: 3 }, lastRoute: '', reviews: [{ id: 'rv-p1', author: 'カワチ乾燥加工所', text: '小ロット試作のサンプル発送で毎日使ってます。脱気が強くて割れにくい！', applied: 5 }, { id: 'rv-p2', author: '山田農園', text: 'カット野菜の冷凍テストにも使えてロスが減りました。', applied: 2 }] },
        { id: 'ff-pro-2', cat: 'pack', name: '窓付きクラフトスタンド袋 50枚＋耐水ラベル入門セット', priceNote: '¥2,480目安', discoverer: 'アトリエ木漏れ日', url: 'https://search.rakuten.co.jp/search/mall/%E7%AA%93%E4%BB%98%E3%81%8D+%E3%82%AF%E3%83%A9%E3%83%95%E3%83%88%E3%82%B9%E3%82%BF%E3%83%B3%E3%83%89%E8%A2%8B/', photo: imgs.package || 'https://picsum.photos/seed/en-craftpkg/640/400', pairing: 'チップス・焼き菓子・ドライフルーツの初回50袋テスト販売に最適', stats: { op: 2, disc: 1, maker: 2 }, lastRoute: '', reviews: [{ id: 'rv-p3', author: 'アトリエ木漏れ日', text: '初期版代ゼロで1袋あたり40円台に収まる神コスパ包材です。', applied: 6 }] },
        { id: 'ff-pro-3', cat: 'food', name: '耐熱ガラス 120g六角ジャム小瓶（24本・ツイスト蓋付）', priceNote: '¥2,880目安', discoverer: '古民家カフェ en.茶寮', url: 'https://search.rakuten.co.jp/search/mall/120g+%E5%85%AD%E8%A7%92+%E3%82%B8%E3%83%A3%E3%83%A0%E7%93%B6/', photo: imgs.jam || 'https://picsum.photos/seed/en-jamjar/640/400', pairing: '常温手土産ジャム・シロップのマルシェ陳列で一番高見えする定番瓶', stats: { op: 3, disc: 1, maker: 1 }, lastRoute: '', reviews: [{ id: 'rv-p4', author: '古民家カフェ en.茶寮', text: '棚に並べたときの光り方が綺麗でギフト買いが1.5倍になりました。', applied: 4 }] }
      ],
      events: [
        { id: 'ev-off-1', official: true, org: 'en.dress 主催（EN•joy公式）', date: '2026-12-13', dateText: '12/13(土) 11:00〜16:00', pref: '京都府', area: '京都府 京都市・古民家 en.dress 前', title: 'en.dress 冬のお披露目マルシェ ＆ 巣立ち試食会', kind: '公式マルシェ', note: 'EN•joy巣立ち商品優先出店枠あり・テスト販売＆試食ブース完備', url: '', source: '公式' },
        { id: 'ev-off-2', official: true, org: 'EN•joy コラボ企画', date: '2026-12-20', dateText: '12/20(土) 10:00〜15:30', pref: '大阪府', area: '大阪府 枚方市・ニッペパーク岡東中央', title: 'EN•joy 地域コラボ試作マーケット（北河内）', kind: '公式イベント', note: '初出店サポートあり・出店料¥3,000・電源共有OK', url: '', source: '公式' },
        { id: 'ev-jp-1', official: false, org: '全国自動収集', date: '2026-12-06', dateText: '12/6(土) 09:00〜15:00', pref: '京都府', area: '京都府 京都市左京区・岡崎公園', title: '平安蚤の市 ＆ クラフト・手づくり市', kind: '蚤の市・クラフト', note: '全国からアンティーク・焼き菓子・農産加工品が集結', url: '', source: '夜間収集' },
        { id: 'ev-jp-2', official: false, org: '全国自動収集', date: '2026-12-14', dateText: '12/14(日) 10:00〜17:00', pref: '東京都', area: '東京都 渋谷区・青山国連大学前', title: '青山ファーマーズマーケット ＆ 冬のギフト市', kind: 'ファーマーズ', note: '全国の農家・小ロット食品メーカーが出店する大型市', url: '', source: '夜間収集' },
        { id: 'ev-jp-3', official: false, org: '全国自動収集', date: '2026-12-14', dateText: '12/14(日) 09:00〜16:00', pref: '神奈川県', area: '神奈川県 湘南T-SITE', title: '湘南 蚤の市（アンティーク＆こだわり食）', kind: '蚤の市', note: '焼き菓子・ジャム・雑貨の感度の高い買い手が集まる人気市', url: '', source: '夜間収集' },
        { id: 'ev-jp-4', official: false, org: '全国自動収集', date: '2026-12-20', dateText: '12/20(土) 10:00〜15:00', pref: '福岡県', area: '福岡県 糸島市・志摩中央公園', title: '糸島ウィンター農産クラフト＆蚤の市', kind: '蚤の市・農産', note: '九州の農家・加工所・木工作家が集う週末マーケット', url: '', source: '夜間収集' },
        { id: 'ev-jp-5', official: false, org: '全国自動収集', date: '2026-12-21', dateText: '12/21(日) 10:00〜16:00', pref: '長野県', area: '長野県 松本市・あがたの森公園', title: '信州・冬のクラフト＆無添加おやつマルシェ', kind: 'クラフト市', note: 'りんご・発酵・木工クラフトの出店枠あり', url: '', source: '夜間収集' },
        { id: 'ev-jp-6', official: false, org: '全国自動収集', date: '2026-12-27', dateText: '12/27(土) 10:00〜16:00', pref: '北海道', area: '北海道 札幌市・チ・カ・ホ広場', title: '北のクラフトフード＆年末手土産マルシェ', kind: '屋内マルシェ', note: '冬でも暖かい地下歩行空間開催・乳製品＆スイーツ人気', url: '', source: '夜間収集' }
      ]
    };
  }

  let mStore = (function loadMarcheStore() {
    const def = createInitialMarcheStore();
    try {
      const raw = JSON.parse(localStorage.getItem(MARCHE_STORE_KEY) || 'null');
      if (raw && Array.isArray(raw.shelfProducts)) {
        const merged = Object.assign(def, raw);
        merged.shelfProducts = merged.shelfProducts.map(buildRichDefaultsForProduct);
        if (!Array.isArray(merged.cart)) merged.cart = [];
        if (!merged.likedProducts) merged.likedProducts = {};
        if (!merged.savedProducts) merged.savedProducts = {};
        // 旧'shelf'（暗色古民家棚）だった場合は見やすい'gallery'へ1回だけ自動移行
        if (merged.shelfLayout === 'shelf' || merged.shelfLayout === 'grid') merged.shelfLayout = 'gallery';
        return merged;
      }
    } catch (e) {}
    return def;
  })();

  function saveMarcheStore() {
    try { localStorage.setItem(MARCHE_STORE_KEY, JSON.stringify(mStore)); } catch (e) {}
  }

  // --- 共有・カート ---
  function shareToX(text) {
    const shareUrl = location.href.split('#')[0];
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}&hashtags=ENjoy,en_dress`, '_blank', 'noopener');
  }
  function shareToLine(text) {
    const shareUrl = location.href.split('#')[0];
    window.open(`https://line.me/R/msg/text/?${encodeURIComponent(`${text}\n${shareUrl}`)}`, '_blank', 'noopener');
  }
  async function shareCopyOrNative(title, text) {
    const shareUrl = location.href.split('#')[0];
    if (navigator.share) { try { await navigator.share({ title, text, url: shareUrl }); return; } catch (e) {} }
    try { await navigator.clipboard.writeText(`${text}\n${shareUrl}`); enToast('共有用の文章とリンクをコピーしました'); }
    catch { enToast('共有リンクを準備しました'); }
  }
  function openQuickShareSheet(title, text) {
    openEnSheetHtml('SNS・友だちに共有する', title, `
      <div class="en-formula" style="font-size:12px;">${esc(text)}</div>
      <div class="en-share-bar">
        <button type="button" class="en-share-btn line" id="enQsLineBtn">${mSvg('chat','sm')} LINE</button>
        <button type="button" class="en-share-btn x" id="enQsXBtn">${mSvg('ext','sm')} Xで投稿</button>
        <button type="button" class="en-share-btn" id="enQsCopyBtn">${mSvg('copy','sm')} コピー</button>
      </div>
    `);
    document.getElementById('enQsLineBtn')?.addEventListener('click', () => { closeEnSheet(); shareToLine(text); });
    document.getElementById('enQsXBtn')?.addEventListener('click', () => { closeEnSheet(); shareToX(text); });
    document.getElementById('enQsCopyBtn')?.addEventListener('click', () => { closeEnSheet(); shareCopyOrNative(title, text); });
  }

  function getCartTotalQty() { return (mStore.cart || []).reduce((s, it) => s + (Number(it.qty) || 0), 0); }
  function getCartTotalPrice() { return (mStore.cart || []).reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 0), 0); }

  function addToCart(product, qty) {
    const q = Math.max(1, Number(qty) || 1);
    const hit = mStore.cart.find(x => x.id === product.id);
    if (hit) hit.qty += q;
    else mStore.cart.push({ id: product.id, title: product.title, price: Number(product.price) || 0, photo: product.photos?.[0]?.src || product.photo, qty: q });
    saveMarcheStore();
    enToast(`「${product.title.slice(0, 14)}…」をカートに${q}点入れました`);
    renderMarchePro();
  }

  function closeCartModal() { document.getElementById('en-cart-modal')?.classList.remove('open'); }
  function openCartModal() {
    let modal = document.getElementById('en-cart-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'en-cart-modal';
      modal.onclick = e => { if (e.target === modal) closeCartModal(); };
      document.body.appendChild(modal);
    }
    const items = mStore.cart || [];
    const totalQty = getCartTotalQty();
    const totalYen = getCartTotalPrice();
    const remainFree = Math.max(0, FREE_SHIP_YEN - totalYen);
    const pct = Math.min(100, Math.round((totalYen / FREE_SHIP_YEN) * 100));

    modal.innerHTML = `
      <div class="en-ecd-shell" style="height:auto;max-height:86dvh;">
        <div class="en-ecd-head">
          <strong class="en-ecd-head-title">${mSvg('cart')} ショッピングカート（${totalQty}点）</strong>
          <button type="button" class="en-act-btn" style="padding:5px 9px;" id="enCartCloseBtn">${mSvg('x','sm')}</button>
        </div>
        <div class="en-ecd-scroll">
          ${items.length ? `
            <div class="en-ship-bar-box">
              <div>${remainFree > 0 ? `あと ¥${remainFree.toLocaleString()} で送料無料ライン（目安 ¥${FREE_SHIP_YEN.toLocaleString()}）` : '送料無料ライン達成！'}</div>
              <div class="en-ship-track"><i style="width:${pct}%"></i></div>
            </div>
            ${items.map((it, idx) => `
              <div class="en-cart-row">
                <img class="en-cart-thumb" src="${it.photo}" alt="">
                <div style="flex:1;min-width:0;">
                  <div class="en-title" style="font-size:12.5px;">${esc(it.title)}</div>
                  <div class="en-ec-price" style="font-size:13.5px;margin-top:2px;">¥${(it.price * it.qty).toLocaleString()} <span class="en-meta" style="font-weight:600;">(単価¥${it.price.toLocaleString()})</span></div>
                  <div class="en-row" style="margin-top:6px;justify-content:space-between;">
                    <div class="en-qty-box" style="height:30px;">
                      <button type="button" class="en-qty-btn" data-cqty="${idx}:-1">−</button>
                      <span class="en-qty-val" style="font-size:12px;">${it.qty}</span>
                      <button type="button" class="en-qty-btn" data-cqty="${idx}:1">＋</button>
                    </div>
                    <button type="button" class="en-del-x" data-cdel="${idx}">${mSvg('trash','sm')}</button>
                  </div>
                </div>
              </div>
            `).join('')}
          ` : '<div class="en-area-empty">カートにはまだ商品が入っていません</div>'}
        </div>
        ${items.length ? `
          <div class="en-ecd-dock" style="justify-content:space-between;">
            <div><div class="en-meta" style="font-size:10.5px;">商品合計（税込）</div><div class="en-ecd-price" style="font-size:20px;">¥${totalYen.toLocaleString()}</div></div>
            <button type="button" class="en-ecd-buy-btn" style="max-width:230px;" id="enCartCheckoutBtn">${mSvg('check','sm')} 注文手続きへ（テスト）</button>
          </div>
        ` : ''}
      </div>
    `;
    modal.classList.add('open');
    document.getElementById('enCartCloseBtn').onclick = closeCartModal;
    modal.querySelectorAll('[data-cqty]').forEach(btn => {
      btn.onclick = () => {
        const [idx, delta] = btn.getAttribute('data-cqty').split(':').map(Number);
        if (!mStore.cart[idx]) return;
        mStore.cart[idx].qty += delta;
        if (mStore.cart[idx].qty <= 0) mStore.cart.splice(idx, 1);
        saveMarcheStore(); openCartModal(); renderMarchePro();
      };
    });
    modal.querySelectorAll('[data-cdel]').forEach(btn => {
      btn.onclick = () => { mStore.cart.splice(Number(btn.getAttribute('data-cdel')), 1); saveMarcheStore(); openCartModal(); renderMarchePro(); };
    });
    document.getElementById('enCartCheckoutBtn')?.addEventListener('click', () => {
      const sum = getCartTotalPrice(), cnt = getCartTotalQty();
      mStore.cart = []; saveMarcheStore(); closeCartModal(); renderMarchePro();
      enToast(`テスト注文完了（${cnt}点・合計¥${sum.toLocaleString()}）！ご応援ありがとうございます`);
    });
  }

  // =========================================================
  // 📦 ふたを開けたら情報ぎっしり！リッチ商品詳細モーダル
  //    （巣立ちゲートからのプレビューモードにも対応）
  // =========================================================
  function closeEcDetailModal() { document.getElementById('en-ec-detail-modal')?.classList.remove('open'); }

  function openEcDetailModal(product, opts = {}) {
    const p = buildRichDefaultsForProduct(product);
    const isPreview = !!opts.previewMode;
    let modal = document.getElementById('en-ec-detail-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'en-ec-detail-modal';
      modal.onclick = e => { if (e.target === modal) closeEcDetailModal(); };
      document.body.appendChild(modal);
    }

    let photoIdx = 0;
    let pickQty = 1;

    const renderModal = () => {
      const photos = Array.isArray(p.photos) && p.photos.length ? p.photos : [{ src: p.photo, cap: p.title }];
      const curPhoto = photos[photoIdx] || photos[0];
      const liked = !!mStore.likedProducts[p.id];
      const saved = !!mStore.savedProducts[p.id];
      const likeCount = (p.likes || 0) + (liked ? 1 : 0);
      const shareText = `【EN•マルシェ】${p.title}（¥${Number(p.price).toLocaleString()}）\n${String(p.story || '').slice(0, 70)}`;

      const hist = p.devHistory || null;
      const hasHistory = !!(hist && (
        (hist.timeline && hist.timeline.length) ||
        hist.protoStory || hist.pollResult || hist.whiteboardImg
      ));

      modal.innerHTML = `
        <div class="en-ecd-shell">
          <div class="en-ecd-head">
            <span class="en-pill" style="font-size:10px;">${isPreview ? '出品プレビュー' : esc(p.badge || 'EN•マルシェ')}</span>
            <strong class="en-ecd-head-title">${esc(p.title)}</strong>
            <button type="button" class="en-act-btn" style="padding:5px 9px;" id="enEcdCloseBtn">${mSvg('x','sm')}</button>
          </div>

          <div class="en-ecd-scroll">
            <div class="en-ecd-hero-grid">
              <div class="en-ecd-gallery">
                <div class="en-ecd-main-stage" id="enEcdMainStage">
                  <img src="${curPhoto.src}" alt="">
                  <span class="en-ecd-cap">${esc(curPhoto.cap || `${photoIdx + 1}/${photos.length}`)}</span>
                  ${photos.length > 1 ? `
                    <button type="button" class="en-ecd-nav-btn prev" id="enEcdPrevPh">${mSvg('chevL')}</button>
                    <button type="button" class="en-ecd-nav-btn next" id="enEcdNextPh">${mSvg('chevR')}</button>
                  ` : ''}
                </div>
                ${photos.length > 1 ? `
                  <div class="en-ecd-thumbs">
                    ${photos.map((ph, i) => `<button type="button" class="en-ecd-thumb ${i === photoIdx ? 'active' : ''}" data-ecdph="${i}"><img src="${ph.src}" alt=""></button>`).join('')}
                  </div>
                ` : ''}
              </div>

              <div class="en-ecd-core">
                <div class="en-title" style="font-size:16.5px;line-height:1.35;">${esc(p.title)}</div>
                <div class="en-meta">${mSvg('pin','sm')} ${esc(p.area)} ／ ${esc(p.maker)}</div>
                <div class="en-ecd-price-row">
                  <span class="en-ecd-price">¥${Number(p.price).toLocaleString()}</span>
                  <span class="en-meta">税込</span>
                </div>

                <div class="en-ecd-specs">
                  <div class="en-ecd-spec-box"><small>内容量・仕様</small><strong>${esc(p.volume)}</strong></div>
                  <div class="en-ecd-spec-box"><small>賞味期限・目安</small><strong>${esc(p.shelfLife)}</strong></div>
                  <div class="en-ecd-spec-box"><small>温度帯・配送</small><strong>${esc(p.tempZone)}</strong></div>
                  <div class="en-ecd-spec-box"><small>発送の目安</small><strong>${esc(p.shipDays)}</strong></div>
                </div>

                <div class="en-row" style="flex-wrap:wrap;gap:5px;">
                  ${(p.channels || []).map(c => `<span class="en-pill">${esc(c)}</span>`).join('')}
                </div>

                ${!isPreview ? `
                  <div class="en-share-bar">
                    <button type="button" class="en-share-btn line" id="enEcdShareLine">${mSvg('chat','sm')} LINEで送る</button>
                    <button type="button" class="en-share-btn x" id="enEcdShareX">${mSvg('ext','sm')} Xで共有</button>
                    <button type="button" class="en-share-btn" id="enEcdShareCopy">${mSvg('copy','sm')} URLコピー</button>
                  </div>
                ` : ''}
              </div>
            </div>

            <div class="en-ecd-sec">
              <div class="en-ecd-sec-h"><span>${mSvg('sparkle','sm')} こだわり・誕生ストーリー</span></div>
              <p class="en-text">${esc(p.story)}</p>
            </div>

            ${hasHistory ? `
              <div class="en-ecd-sec">
                <div class="en-ecd-sec-h">
                  <span>${mSvg('clock','sm')} 開発ヒストリー（開示承認済み）</span>
                  <span class="en-scope-badge public">PUBLIC</span>
                </div>
                ${(hist.timeline && hist.timeline.length) ? `
                  <div class="en-hist-timeline">
                    ${hist.timeline.map(step => `<div class="en-hist-step">${esc(step)}</div>`).join('')}
                  </div>
                ` : ''}
                ${hist.protoStory ? `<div class="en-ecd-eat-row"><strong>試作のこだわり：</strong>${esc(hist.protoStory)}</div>` : ''}
                ${hist.pollResult ? `<div class="en-ecd-eat-row"><strong>投票で決定：</strong>${esc(hist.pollResult)}</div>` : ''}
                ${hist.whiteboardImg ? `<img class="en-hist-wb-img" src="${hist.whiteboardImg}" id="enHistWbZoom" alt="開発ラフ">` : ''}
              </div>
            ` : ''}

            <div class="en-ecd-sec">
              <div class="en-ecd-sec-h"><span>${mSvg('star','sm')} おすすめの楽しみ方・掛け合わせ</span></div>
              <div class="en-ecd-eat-list">
                ${(p.howToEat || []).map(line => `<div class="en-ecd-eat-row">${esc(line)}</div>`).join('')}
              </div>
            </div>

            <div class="en-ecd-sec">
              <div class="en-ecd-sec-h"><span>${mSvg('shield','sm')} 原材料・アレルゲン・栄養成分</span><span class="en-meta" style="font-size:10px;">確認済み情報</span></div>
              <table class="en-ecd-legal-tbl">
                <tr><th>原材料・素材</th><td>${esc(p.ingredients)}</td></tr>
                <tr><th>アレルゲン</th><td><strong>${esc(p.allergens)}</strong></td></tr>
                <tr><th>栄養成分等</th><td>${esc(p.nutrition)}</td></tr>
                <tr><th>保存方法</th><td>${esc(p.storage)}</td></tr>
              </table>
            </div>

            <div class="en-ecd-sec">
              <div class="en-ecd-sec-h"><span>${mSvg('users','sm')} この商品をつくった仲間</span></div>
              <div class="en-ecd-eat-list">
                ${(p.makersList || []).map(mk => `<div class="en-ecd-eat-row"><strong>${esc(mk.name)}</strong><div class="en-meta">${esc(mk.role)}</div></div>`).join('')}
              </div>
            </div>

            ${!isPreview ? `
              <div class="en-ecd-sec">
                <div class="en-ecd-sec-h"><span>${mSvg('chat','sm')} みんなの声・レビュー（${(p.reviews || []).length}件）</span></div>
                ${(p.reviews || []).length ? p.reviews.map(rv => `<div class="en-ecd-eat-row"><strong>${esc(rv.author)}</strong><div>${esc(rv.text)}</div></div>`).join('') : '<div class="en-meta">最初の感想を届けてみませんか？</div>'}
                <div class="en-row" style="margin-top:2px;">
                  <input id="enEcdRevIn" class="en-input-field" placeholder="食べた感想や応援コメントを書く...">
                  <button type="button" class="en-act-btn primary" id="enEcdRevSend">投稿</button>
                </div>
              </div>
            ` : ''}
          </div>

          <div class="en-ecd-dock">
            ${isPreview ? `
              <button type="button" class="en-ecd-buy-btn" id="enEcdPreviewCloseBtn">${mSvg('check','sm')} この見え方でOK（登録画面へ戻る）</button>
            ` : `
              <button type="button" class="en-ecd-dock-ico ${liked ? 'liked' : ''}" id="enEcdLikeBtn">${mSvg('heart', liked ? 'filled' : '')}<span>${likeCount}</span></button>
              <button type="button" class="en-ecd-dock-ico ${saved ? 'saved' : ''}" id="enEcdSaveBtn">${mSvg('bookmark', saved ? 'filled' : '')}<span>${saved ? '保存済' : '保存'}</span></button>
              <div class="en-qty-box">
                <button type="button" class="en-qty-btn" id="enEcdQtyMinus">−</button>
                <span class="en-qty-val">${pickQty}</span>
                <button type="button" class="en-qty-btn" id="enEcdQtyPlus">＋</button>
              </div>
              <button type="button" class="en-ecd-buy-btn" id="enEcdAddCartBtn">${mSvg('cart','sm')} <span>カートに入れる</span></button>
            `}
          </div>
        </div>
      `;

      modal.querySelector('#enEcdCloseBtn').onclick = closeEcDetailModal;
      modal.querySelector('#enEcdPreviewCloseBtn')?.addEventListener('click', closeEcDetailModal);
      modal.querySelector('#enHistWbZoom')?.addEventListener('click', () => {
        if (typeof openEnLightbox === 'function' && hist?.whiteboardImg) openEnLightbox(hist.whiteboardImg);
      });

      const stage = modal.querySelector('#enEcdMainStage');
      if (stage) {
        stage.onclick = e => { if (!e.target.closest('button') && typeof openEnLightbox === 'function') openEnLightbox(curPhoto.src); };
        let sx = 0;
        stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
        stage.addEventListener('touchend', e => {
          const dx = e.changedTouches[0].clientX - sx;
          if (Math.abs(dx) > 40 && photos.length > 1) { photoIdx = (photoIdx + (dx < 0 ? 1 : photos.length - 1)) % photos.length; renderModal(); }
        }, { passive: true });
      }
      modal.querySelector('#enEcdPrevPh')?.addEventListener('click', e => { e.stopPropagation(); photoIdx = (photoIdx + photos.length - 1) % photos.length; renderModal(); });
      modal.querySelector('#enEcdNextPh')?.addEventListener('click', e => { e.stopPropagation(); photoIdx = (photoIdx + 1) % photos.length; renderModal(); });
      modal.querySelectorAll('[data-ecdph]').forEach(b => { b.onclick = () => { photoIdx = Number(b.getAttribute('data-ecdph')); renderModal(); }; });

      modal.querySelector('#enEcdShareLine')?.addEventListener('click', () => shareToLine(shareText));
      modal.querySelector('#enEcdShareX')?.addEventListener('click', () => shareToX(shareText));
      modal.querySelector('#enEcdShareCopy')?.addEventListener('click', () => shareCopyOrNative(p.title, shareText));

      modal.querySelector('#enEcdRevSend')?.addEventListener('click', () => {
        const txt = cleanText(modal.querySelector('#enEcdRevIn')?.value.trim() || '', 240);
        if (!txt) return;
        const who = (enViewState?.profile?.name && enViewState.profile.name !== 'マイ名刺') ? enViewState.profile.name : 'あなた';
        const target = mStore.shelfProducts.find(x => x.id === p.id);
        if (target) { target.reviews = target.reviews || []; target.reviews.unshift({ author: who, text: txt }); }
        p.reviews = target ? target.reviews : [{ author: who, text: txt }, ...(p.reviews || [])];
        saveMarcheStore(); enToast('レビューを投稿しました'); renderModal();
      });

      modal.querySelector('#enEcdLikeBtn')?.addEventListener('click', () => { mStore.likedProducts[p.id] = !mStore.likedProducts[p.id]; saveMarcheStore(); renderModal(); renderMarchePro(); });
      modal.querySelector('#enEcdSaveBtn')?.addEventListener('click', () => { mStore.savedProducts[p.id] = !mStore.savedProducts[p.id]; saveMarcheStore(); enToast(mStore.savedProducts[p.id] ? 'お気に入り棚に保存しました' : '保存を解除しました'); renderModal(); renderMarchePro(); });
      modal.querySelector('#enEcdQtyMinus')?.addEventListener('click', () => { pickQty = Math.max(1, pickQty - 1); renderModal(); });
      modal.querySelector('#enEcdQtyPlus')?.addEventListener('click', () => { pickQty = Math.min(20, pickQty + 1); renderModal(); });
      modal.querySelector('#enEcdAddCartBtn')?.addEventListener('click', () => { addToCart(p, pickQty); closeEcDetailModal(); openCartModal(); });
    };

    renderModal();
    modal.classList.add('open');
  }

  // ★巣立ちゲートv2からリッチ商品をそのまま出品できるAPI
  function publishGraduatedProduct(productObj) {
    const rich = buildRichDefaultsForProduct(productObj);
    const idx = mStore.shelfProducts.findIndex(x => x.id === rich.id || (rich.sourceLabId && x.sourceLabId === rich.sourceLabId));
    if (idx >= 0) mStore.shelfProducts[idx] = rich;
    else mStore.shelfProducts.unshift(rich);
    mStore.activeTab = 'shelf';
    saveMarcheStore();
    renderMarchePro();
    return rich;
  }

  window.EN_MARCHE_API = {
    openEcDetailModal,
    publishGraduatedProduct,
    renderMarchePro
  };

 // --- 夜間JSON・50:50・イベント（ENJOY_API：R2 + IndexedDB 接続版） ---
  function applyDailyResearchFeed(json, sourceLabel) {
    if (!json || typeof json !== 'object') return;
    const incomingEvents = json?.marche_events || json?.events || json?.flea_markets || [];
    if (Array.isArray(incomingEvents)) {
      incomingEvents.forEach((ev, idx) => {
        const title = cleanText(ev.title || ev.name || '', 80);
        if (!title || mStore.events.some(x => x.title === title)) return;
        mStore.events.push({
          id: 'ev-json-' + idx + '-' + Date.now(), official: false, org: cleanText(ev.organizer || '夜間自動収集', 30),
          date: cleanText(ev.date || '2026-12-31', 16), dateText: cleanText(ev.date_text || ev.date || '日程確認', 30),
          pref: cleanText(ev.pref || ev.prefecture || '', 10), area: cleanText(ev.area || ev.location || ev.pref || '全国', 60),
          title, kind: cleanText(ev.category || '蚤の市・マルシェ', 20), note: cleanText(ev.summary || ev.note || '', 140),
          url: cleanUrl(ev.url || ''), source: '夜間JSON'
        });
      });
    }
    dailyFeedStatus = {
      loaded: true,
      source: sourceLabel,
      updatedAt: cleanText(json.updated_at || json.generated_at || '最新取得済', 30)
    };
    saveMarcheStore();
    if (typeof renderEnShop === 'function' && enViewState?.activeMainTab === 'shop') window.renderEnShop();
  }

  async function tryLoadDailyResearchFeed() {
    // 1. 本番配管（ENJOY_API：Cloudflare R2 + IndexedDB）から優先取得
    if (window.ENJOY_API) {
      try {
        const json = await window.ENJOY_API.getDailyFeed();
        if (json && typeof json === 'object') {
          applyDailyResearchFeed(json, 'R2 / IndexedDB');
        }
      } catch (e) {
        console.warn('[EN•joy] ENJOY_API からのイベント取得スキップ:', e);
      }
      return;
    }

    // 2. ENJOY_API 未導入環境向けのフォールバック
    for (const p of ['./enjoy_daily_feed.json', './data/enjoy_daily_feed.json']) {
      try {
        const res = await fetch(p, { cache: 'no-store' });
        if (!res.ok) continue;
        const json = await res.json();
        applyDailyResearchFeed(json, p);
        return;
      } catch (e) {}
    }
  }

  function registerFiftyItem({ name, url, reviewText, cat, priceNote, author }) {
    const cleanName = cleanText(name, 80).trim();
    const cleanReview = cleanText(reviewText, 240).trim();
    const safeUrl = cleanUrl(url);
    if (!cleanName) return null;
    const who = cleanText(author || (enViewState?.profile?.name !== 'マイ名刺' ? enViewState?.profile?.name : 'あなた'), 30);
    const existing = mStore.fiftyItems.find(x => x.name.trim().toLowerCase() === cleanName.toLowerCase());
    if (existing) {
      if (cleanReview) existing.reviews.unshift({ id: 'rv-' + Date.now(), author: who, text: cleanReview, applied: 0 });
      if (!existing.url && safeUrl) existing.url = safeUrl;
      saveMarcheStore(); return { merged: true, item: existing };
    }
    const imgs = (typeof EN_IMAGES !== 'undefined') ? EN_IMAGES : {};
    const photoMap = { gear: imgs.gear, pack: imgs.package, food: imgs.jam };
    const created = {
      id: 'ff-' + Date.now(), cat: cat || 'gear', name: cleanName, priceNote: cleanText(priceNote || 'リンク先で確認', 20),
      discoverer: who, url: safeUrl, photo: photoMap[cat] || imgs.gear || 'https://picsum.photos/seed/en-fifty/400/400',
      pairing: 'つぶやき・現場の声から発掘されたおすすめアイテムです', stats: { op: 0, disc: 0, maker: 0 }, lastRoute: '',
      reviews: cleanReview ? [{ id: 'rv-' + Date.now(), author: who, text: cleanReview, applied: 0 }] : []
    };
    mStore.fiftyItems.unshift(created); saveMarcheStore(); return { merged: false, item: created };
  }

  function executeFiftyLinkRotation(itemId, viaAuthor) {
    const item = mStore.fiftyItems.find(x => x.id === itemId);
    if (!item) return;
    const r = Math.random() * 100;
    let routeLabel = '';
    if (viaAuthor) {
      if (r < 50) { item.stats.op++; routeLabel = 'EN•joy運営リンク（50%枠）'; }
      else if (r < 55) { item.stats.disc++; routeLabel = `初発掘者【${item.discoverer}】先見の明ボーナス（5%枠）`; }
      else { item.stats.maker++; routeLabel = `レビュー紹介者【${viaAuthor}】リンク（45%枠）`; }
    } else {
      if (r < 50) { item.stats.op++; routeLabel = 'EN•joy運営リンク（50%枠）'; }
      else if (r < 65) { item.stats.disc++; routeLabel = `初発掘者【${item.discoverer}】先見の明ボーナス（15%枠）`; }
      else {
        item.stats.maker++;
        const revs = item.reviews || [];
        let chosen = item.discoverer;
        if (revs.length) {
          const weights = revs.map(rv => 1 + (rv.applied || 0) * 3);
          let pick = Math.random() * weights.reduce((a, b) => a + b, 0);
          for (let i = 0; i < revs.length; i++) { pick -= weights[i]; if (pick <= 0) { chosen = revs[i].author; break; } }
        }
        routeLabel = `現場愛用者【${chosen}】リンク（35%枠）`;
      }
    }
    item.lastRoute = `最新遷移先：${routeLabel}`;
    saveMarcheStore(); enToast(`50:50自動切替 → ${routeLabel}`);
    if (item.url) window.open(item.url, '_blank', 'noopener');
    window.renderEnShop();
  }

  function openAddFiftySheet() {
    openEnSheetHtml('50:50 に愛用品・おすすめ商品を登録', '最初に見つけた人は永続の先見の明ボーナス対象（同商品は1カード統合）', `
      <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">商品名・資材名（必須）</div><input id="enF50Name" class="en-input-field" placeholder="例：折りたたみ木製マルシェ棚（3段）"></div>
      <div class="en-form-grid-2">
        <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">カテゴリ</div><select id="enF50Cat" class="en-input-field"><option value="gear">現場ギア・道具</option><option value="pack">包材・容器・ラベル</option><option value="food">掛け合わせ食品</option></select></div>
        <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">価格目安（任意）</div><input id="enF50Price" class="en-input-field" placeholder="例：¥3,980目安"></div>
      </div>
      <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">楽天・Amazon等のURL（https://〜）</div><input id="enF50Url" class="en-input-field" type="url" placeholder="https://..."></div>
      <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">現場で使った一言レビュー（必須）</div><textarea id="enF50Rev" class="en-input-field" rows="2" placeholder="例：軽自動車に積めて設営30秒！"></textarea></div>
      <label class="en-row" style="font-size:12px;font-weight:700;cursor:pointer;"><input type="checkbox" id="enF50AlsoTweet" checked><span>同時につぶやきタイムラインにもシェアする</span></label>
      <button type="button" class="en-act-btn primary" style="justify-content:center;" id="enF50SubmitBtn">${mSvg('scale','sm')} 50:50 へ登録する</button>
    `);
    document.getElementById('enF50SubmitBtn')?.addEventListener('click', () => {
      const name = document.getElementById('enF50Name')?.value.trim();
      const reviewText = document.getElementById('enF50Rev')?.value.trim();
      if (!name || !reviewText) return enToast('商品名と一言レビューを入力してください');
      const res = registerFiftyItem({ name, cat: document.getElementById('enF50Cat')?.value || 'gear', priceNote: document.getElementById('enF50Price')?.value.trim() || '', url: document.getElementById('enF50Url')?.value.trim() || '', reviewText });
      if (document.getElementById('enF50AlsoTweet')?.checked && typeof enViewState !== 'undefined' && Array.isArray(enViewState.tweets)) {
        enViewState.tweets.unshift({ id: 'tw-f50-' + Date.now(), category: 'idea', author: enViewState.profile?.name || 'マイ名刺', role: '50:50 愛用品シェア', area: enViewState.profile?.area || '全国', iconType: 'design', avatar: enViewState.profile?.photo || EN_IMAGES.userFarm, time: 'たった今', text: `【50:50おすすめ】${name}：${reviewText}`, photo: '', likes: 0, comments: 0 });
      }
      closeEnSheet(); mStore.activeTab = 'fifty'; saveMarcheStore();
      enToast(res?.merged ? '既存カードに統合してレビューを追加しました' : '最初の発掘者として50:50へ登録しました');
      window.renderEnShop();
    });
  }

  function openAddEventSheet() {
    const allPrefs = PREF_REGIONS.flatMap(r => r.prefs);
    openEnSheetHtml('マルシェ・主催イベントを掲載する', '自分たちのマルシェ（en.dress主催など）を公式枠に載せられます', `
      <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">イベント名（必須）</div><input id="enEvTitleIn" class="en-input-field" placeholder="例：en.dress 春の古民家テスト販売マルシェ"></div>
      <div class="en-form-grid-2">
        <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">開催日</div><input id="enEvDateIn" class="en-input-field" type="date" value="2026-12-27"></div>
        <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">都道府県</div><select id="enEvPrefIn" class="en-input-field">${allPrefs.map(p => `<option value="${p}" ${p === '大阪府' ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
      </div>
      <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">会場・エリア詳細</div><input id="enEvAreaIn" class="en-input-field" placeholder="例：大阪府 寝屋川市・香里園駅前広場"></div>
      <div><div class="en-meta" style="font-weight:800;margin-bottom:3px;">見どころ・出店条件メモ</div><textarea id="enEvNoteIn" class="en-input-field" rows="2"></textarea></div>
      <label class="en-row" style="font-size:12px;font-weight:800;cursor:pointer;"><input type="checkbox" id="enEvOfficialChk" checked><span>EN•joy / en.dress 公式・主催イベント枠として上部ピックアップ</span></label>
      <button type="button" class="en-act-btn primary" style="justify-content:center;" id="enEvSaveBtn">${mSvg('calendar','sm')} 日程に掲載する</button>
    `);
    document.getElementById('enEvSaveBtn')?.addEventListener('click', () => {
      const title = cleanText(document.getElementById('enEvTitleIn')?.value.trim() || '', 80);
      if (!title) return enToast('イベント名を入力してください');
      const dateVal = document.getElementById('enEvDateIn')?.value || '2026-12-27';
      const pref = document.getElementById('enEvPrefIn')?.value || '大阪府';
      const area = cleanText(document.getElementById('enEvAreaIn')?.value.trim() || pref, 60);
      const note = cleanText(document.getElementById('enEvNoteIn')?.value.trim() || '参加者募集中', 140);
      const isOff = !!document.getElementById('enEvOfficialChk')?.checked;
      mStore.events.unshift({ id: 'ev-user-' + Date.now(), official: isOff, org: isOff ? 'en.dress / EN•joy 主催' : (enViewState?.profile?.name || 'ユーザー掲載'), date: dateVal, dateText: `${dateVal.slice(5).replace('-', '/')} 開催`, pref, area, title, kind: isOff ? '公式マルシェ' : '地域イベント', note, url: '', source: isOff ? '公式' : '投稿' });
      saveMarcheStore(); closeEnSheet(); mStore.activeTab = 'events'; enToast('マルシェ日程へ掲載しました'); window.renderEnShop();
    });
  }

  function collectHatchingItems() {
    const list = [];
    const seenLabIds = new Set();
    if (typeof enViewState !== 'undefined' && Array.isArray(enViewState.labs) && typeof getRoomProData === 'function') {
      enViewState.labs.filter(l => l.mode === 'my_active' && !enViewState.graduatedIds?.[l.id]).forEach(l => {
        const d = getRoomProData(l.id);
        if (d && typeof d.stage === 'number' && d.stage >= 2) {
          seenLabIds.add(l.id);
          const gate = typeof getLaunchGateStatus === 'function' ? getLaunchGateStatus(d) : { pct: 50 };
          const stNames = ['タネ', '企画原価', '試作完了間近', '食品表示・法規確認中', '巣立ちお披露目直前'];
          list.push({
            id: 'hatch-live-' + l.id, labId: l.id, stageLabel: stNames[d.stage] || '商品化準備中', pct: Math.max(60, gate.pct || 65),
            eta: '商品化寸前（ラボ連動）', title: l.title, maker: `${enViewState.profile?.name || 'マイ名刺'} × 開発チーム`,
            area: enViewState.profile?.area || '全国', estPrice: d.launch?.detailPrice ? `予定 ¥${Number(d.launch.detailPrice).toLocaleString()}` : '価格調整中',
            photo: d.launch?.photos?.[0]?.src || d.launch?.photo || l.photo || EN_IMAGES.tomato,
            publicNote: d.publicStory || '開発チームで試作を進めています！応援よろしくお願いします。', cheers: 12
          });
        }
      });
    }
    (mStore.hatchingSamples || []).forEach(h => { if (!seenLabIds.has(h.labId)) list.push(h); });
    return list;
  }

  // =========================================================
  // 🎪 メイン描画：renderMarchePro（v3）
  // =========================================================
  function renderMarchePro(embedOpts) {
    /* === TAB_RELOC_V1 === */
    const isEmbedded = !!(embedOpts && embedOpts.target);
    const sec = isEmbedded ? embedOpts.target : document.getElementById('view-shop');
    if (!sec) return;
    if (!['shelf', 'hatching', 'fifty', 'events'].includes(mStore.activeTab)) mStore.activeTab = 'shelf';
    let tab = isEmbedded ? embedOpts.tab : (mStore.activeTab || 'shelf');
    if (!isEmbedded && (tab === 'fifty' || tab === 'events')) {
      tab = 'shelf';
      mStore.activeTab = 'shelf';
    }
    const rescueEmptySim = localStorage.getItem('en_marche_rescue_empty_sim') === '1';
    const liveRescueCnt = (!rescueEmptySim && typeof window.ENJOY_GET_RESCUE_COUNT === 'function')
      ? window.ENJOY_GET_RESCUE_COUNT()
      : (rescueEmptySim ? 0 : 1);
    const hasRescueNow = liveRescueCnt > 0;
    const cartQty = getCartTotalQty();

    const searchConfigs = {
      shelf:    { ph: '商品名・作り手・素材で探す', lbl: mStore.savedOnly ? '保存済' : '条件', cur: mStore.shelfCat, chips: [['all', 'すべて'], ['food', '食品・おやつ'], ['drink', 'ドリンク'], ['craft', '什器・クラフト']] },
      hatching: { ph: 'もうすぐ巣立つ商品を検索',   lbl: '進捗', cur: 'all', chips: [] },
      fifty:    { ph: '愛用品・資材・レビューで探す', lbl: 'ジャンル', cur: mStore.fiftyCat, chips: [['all', 'すべて'], ['gear', '現場ギア'], ['pack', '包材・容器'], ['food', '掛け合わせ食品']] },
      events:   { ph: '蚤の市・マルシェ・都道府県で探す', lbl: PREF_REGIONS.find(r => r.id === mStore.eventRegion)?.label || '全国', cur: mStore.eventRegion, chips: PREF_REGIONS.map(r => [r.id, r.label]) }
    };
    const sc = searchConfigs[tab];
    const hasCond = (tab === 'shelf' && (mStore.shelfCat !== 'all' || mStore.savedOnly))
      || (tab === 'fifty' && mStore.fiftyCat !== 'all')
      || (tab === 'events' && (mStore.eventRegion !== 'all' || mStore.eventOfficialOnly));

    sec.innerHTML = `
      <div class="en-wrap" id="enMarcheProWrap">
        ${isEmbedded ? `
        <div class="en-embed-toolbar">
          <div class="en-embed-toolbar-title">
            ${tab === 'fifty' ? `${mSvg('scale','sm')} <strong>50:50 現場の愛用品・厳選アイテム</strong>` : `${mSvg('calendar','sm')} <strong>全国・関西マルシェ開催日程（R2連動）</strong>`}
          </div>
          <button type="button" class="en-act-btn primary" id="enEmbedAddBtn" style="padding:5px 11px;font-size:11.5px;">
            ${tab === 'fifty' ? '＋ 50:50登録' : '＋ 日程掲載'}
          </button>
        </div>
      ` : `
        <div class="en-sec-head">
          <h2 class="en-sec-h2">${mSvg('bag')} EN•マルシェ</h2>
          <div class="en-marche-head-acts">
            <button type="button" class="en-cart-pill-btn ${cartQty > 0 ? 'has-items' : ''}" id="enOpenCartBtn">
              ${mSvg('cart','sm')} <span>カート</span>${cartQty > 0 ? `<span class="en-cart-badge">${cartQty}</span>` : ''}
            </button>
          </div>
        </div>

        ${tab === 'shelf' ? `
          <div class="en-marche-rescue-zone ${hasRescueNow ? 'is-sos' : 'is-empty'}" id="enMarcheRescueZone">
            ${hasRescueNow ? `
              <div class="en-marche-sos-head">
                <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                  <span class="ergo-badge sos"><span class="ergo-sos-pulse"></span> レスキューSOS発生中 (${liveRescueCnt}件)</span>
                  <span style="font-size:11.5px;font-weight:800;color:#7f1d1d;">ご近所・農家手取り100%レスキュー便</span>
                </div>
                <button type="button" class="en-act-btn" id="enToggleRescueSimBtn" style="padding:3px 9px;font-size:10.5px;">無い時の見た目</button>
              </div>
              <div id="enMarcheRescueHost"></div>
            ` : `
              <div class="en-marche-sos-quiet">
                <span>🌱 <strong>レスキュー便：</strong>現在レスキュー待ちはありません（発生時は最上段にSOS表示されます）</span>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                  <button type="button" class="en-act-btn" id="enToggleRescueSimBtn" style="padding:3px 9px;font-size:10.5px;">SOS表示に戻す</button>
                </div>
              </div>
            `}
          </div>
        ` : ''}

        <div class="en-marche-shelf-bar">
          <div>
            <div class="en-marche-shelf-title">${tab === 'hatching' ? '🐣 巣立ち予定（進行中プロジェクト）' : '🛍️ 商品棚（完成・販売中）'}</div>
            <div class="en-marche-shelf-sub">${tab === 'hatching' ? '試作・テスト販売まぎわの企画をチェックできます' : '今月の推し・人気・最近販売された完成商品が並びます'}</div>
          </div>
          <button type="button" class="en-act-btn ${tab === 'hatching' ? 'primary' : ''}" data-mtab="${tab === 'hatching' ? 'shelf' : 'hatching'}" style="white-space:nowrap;">
            ${tab === 'hatching' ? '🛍️ 完成商品へ戻る' : '🐣 巣立ち予定を見る'}
          </button>
        </div>
      `}

        <div class="en-ssearch" id="enMarcheSmartSearch">
          <div class="en-ssearch-box">
            <span class="en-ssearch-ico">${mSvg('search')}</span>
            <input id="enMarcheSearchIn" class="en-ssearch-input" type="search" value="${esc(mStore.query)}" placeholder="${esc(sc.ph)}" autocomplete="off">
            <button type="button" class="en-ssearch-clear ${mStore.query ? 'show' : ''}" id="enMarcheClearQ">${mSvg('x','sm')}</button>
            ${sc.chips.length ? `<button type="button" class="en-ssearch-status ${hasCond ? 'has-cond' : ''}" id="enMarcheStatusBtn">${mSvg('sliders','sm')} <span>${esc(sc.lbl)}</span></button>` : ''}
          </div>
          ${sc.chips.length ? `
            <div class="en-ssearch-panel" id="enMarcheSearchPanel">
              <div class="en-ssearch-sec">
                <div class="en-ssearch-sec-lbl"><span>${tab === 'events' ? '地域ブロックで絞り込み（全国対応）' : 'カテゴリで絞り込み'}</span></div>
                <div class="en-ssearch-chips">${sc.chips.map(([val, lbl]) => `<button type="button" class="en-ssearch-chip ${sc.cur === val ? 'active' : ''}" data-mchip="${val}">${esc(lbl)}</button>`).join('')}</div>
              </div>
              ${tab === 'shelf' ? `<label class="en-row" style="font-size:11.5px;font-weight:800;cursor:pointer;"><input type="checkbox" id="enShelfSavedOnlyChk" ${mStore.savedOnly ? 'checked' : ''}><span>保存した商品だけ表示する</span></label>` : ''}
              ${tab === 'events' ? `<label class="en-row" style="font-size:11.5px;font-weight:800;cursor:pointer;"><input type="checkbox" id="enEvOffOnlyChk" ${mStore.eventOfficialOnly ? 'checked' : ''}><span>EN•joy / en.dress 公式・主催イベントのみ表示</span></label>` : ''}
              <div class="en-ssearch-foot">
                <button type="button" class="en-act-btn" style="padding:4px 9px;font-size:11px;" id="enMarcheResetFilter">リセット</button>
                <button type="button" class="en-act-btn primary" style="padding:4px 12px;font-size:11px;" id="enMarcheClosePanel">閉じる</button>
              </div>
            </div>
          ` : ''}
        </div>

        <div id="enMarcheBodySlot" style="display:flex;flex-direction:column;gap:10px;"></div>
      </div>
    `;

    const sBox = sec.querySelector('#enMarcheSmartSearch');
    const sInp = sec.querySelector('#enMarcheSearchIn');
    const clrBtn = sec.querySelector('#enMarcheClearQ');
    const bodySlot = sec.querySelector('#enMarcheBodySlot');

    const renderBodyOnly = () => {
      const qWords = (mStore.query || '').trim().toLowerCase().split(/[\s ]+/).filter(Boolean);
      const matchQ = text => !qWords.length || qWords.every(w => String(text || '').toLowerCase().includes(w));

      if (tab === 'shelf') {
        const gradExtra = (enViewState?.marcheItems || [])
          .filter(x => x.type === 'product' && !mStore.shelfProducts.some(sp => sp.title === x.title))
          .map(x => buildRichDefaultsForProduct({
            id: x.id, cat: 'food', badge: x.badge || '新着巣立ち', title: x.title,
            price: Number(String(x.price || '1280').replace(/[^\d]/g, '')) || 1280,
            maker: x.maker || 'EN•joyコラボ', area: '全国発送', photo: x.photo,
            spec: '開発ルームから誕生した最新コラボ商品', story: 'EN•joy開発ルームで試作・検証を経て巣立ちました。', channels: ['EN•マルシェ']
          }));
        const allProds = [...gradExtra, ...mStore.shelfProducts];
        const filtered = allProds.filter(p =>
          (mStore.shelfCat === 'all' || p.cat === mStore.shelfCat) &&
          (!mStore.savedOnly || mStore.savedProducts[p.id]) &&
          matchQ(`${p.title} ${p.maker} ${p.area} ${p.ingredients || ''} ${p.story || ''}`)
        );

        const isWood = mStore.shelfLayout === 'wood';
        const isPc = document.documentElement.classList.contains('en-pc-mode');
        const perRow = isPc ? 3 : 2;

        // 明るい木棚用：2個（PCは3個）ごとに1段の棚板を生成
        const buildWoodRows = () => {
          let html = '';
          for (let i = 0; i < filtered.length; i += perRow) {
            const chunk = filtered.slice(i, i + perRow);
            html += `
              <div class="en-light-shelf-row">
                <div class="en-light-shelf-items">
                  ${chunk.map(p => {
                    const liked = !!mStore.likedProducts[p.id];
                    const saved = !!mStore.savedProducts[p.id];
                    const phCnt = (p.photos && p.photos.length) || 1;
                    return `
                      <div class="en-light-shelf-unit" data-openec="${p.id}">
                        <div class="en-light-shelf-photo">
                          <img src="${p.photos?.[0]?.src || p.photo}" alt="" loading="lazy">
                          <span class="en-cubby-photo-cnt">${mSvg('image','sm')} ${phCnt}</span>
                          <div class="en-cubby-quick-acts" onclick="event.stopPropagation()">
                            <button type="button" class="en-cubby-icon-btn ${saved ? 'saved' : ''}" data-shsave="${p.id}">${mSvg('bookmark', saved ? 'sm filled' : 'sm')}</button>
                            <button type="button" class="en-cubby-icon-btn ${liked ? 'liked' : ''}" data-shlike="${p.id}">${mSvg('heart', liked ? 'sm filled' : 'sm')}</button>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
                <div class="en-light-plank"></div>
                <div class="en-light-shelf-meta">
                  ${chunk.map(p => {
                    const lCnt = (p.likes || 0) + (mStore.likedProducts[p.id] ? 1 : 0);
                    return `
                      <div class="en-light-meta-cell" data-openec="${p.id}">
                        <div class="en-ec-name">${esc(p.title)}</div>
                        <div class="en-ec-foot">
                          <span class="en-ec-price">¥${Number(p.price).toLocaleString()}</span>
                          <span class="en-ec-like-cnt">${mSvg('heart','sm')} ${lCnt}</span>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }
          return html;
        };

        bodySlot.innerHTML = `
          <div class="en-shelf-toolbar">
            <span class="en-meta" style="font-weight:800;">タップで複数写真・成分・詳細を見る（${filtered.length}品）</span>
            <div class="en-shelf-view-sw">
              <button type="button" class="en-shelf-view-btn ${!isWood ? 'active' : ''}" data-slayout="gallery">ギャラリー</button>
              <button type="button" class="en-shelf-view-btn ${isWood ? 'active' : ''}" data-slayout="wood">木棚</button>
            </div>
          </div>

          ${!filtered.length ? '<div class="en-area-empty">条件に合う商品がまだありません</div>' : !isWood ? `
            <div class="en-ec-grid">
              ${filtered.map(p => {
                const liked = !!mStore.likedProducts[p.id];
                const saved = !!mStore.savedProducts[p.id];
                const phCnt = (p.photos && p.photos.length) || 1;
                const lCnt = (p.likes || 0) + (liked ? 1 : 0);
                return `
                  <div class="en-ec-item" data-openec="${p.id}">
                    <div class="en-ec-thumb">
                      <img src="${p.photos?.[0]?.src || p.photo}" alt="" loading="lazy">
                      <span class="en-cubby-photo-cnt">${mSvg('image','sm')} ${phCnt}</span>
                      <div class="en-cubby-quick-acts" onclick="event.stopPropagation()">
                        <button type="button" class="en-cubby-icon-btn ${saved ? 'saved' : ''}" data-shsave="${p.id}" aria-label="保存">${mSvg('bookmark', saved ? 'sm filled' : 'sm')}</button>
                        <button type="button" class="en-cubby-icon-btn ${liked ? 'liked' : ''}" data-shlike="${p.id}" aria-label="いいね">${mSvg('heart', liked ? 'sm filled' : 'sm')}</button>
                      </div>
                    </div>
                    <div class="en-ec-body">
                      <div class="en-ec-name">${esc(p.title)}</div>
                      <div class="en-ec-area">${esc(p.area)}</div>
                      <div class="en-ec-foot">
                        <span class="en-ec-price">¥${Number(p.price).toLocaleString()}</span>
                        <span class="en-ec-like-cnt">${mSvg('heart','sm')} ${lCnt}</span>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<div class="en-light-shelf">${buildWoodRows()}</div>`}
        `;

        bodySlot.querySelectorAll('[data-slayout]').forEach(b => { b.onclick = () => { mStore.shelfLayout = b.getAttribute('data-slayout'); saveMarcheStore(); renderBodyOnly(); }; });
        bodySlot.querySelectorAll('[data-openec]').forEach(el => { el.onclick = () => { const p = allProds.find(x => x.id === el.getAttribute('data-openec')); if (p) openEcDetailModal(p); }; });
        bodySlot.querySelectorAll('[data-shlike]').forEach(btn => { btn.onclick = () => { const id = btn.getAttribute('data-shlike'); mStore.likedProducts[id] = !mStore.likedProducts[id]; saveMarcheStore(); renderBodyOnly(); }; });
        bodySlot.querySelectorAll('[data-shsave]').forEach(btn => { btn.onclick = () => { const id = btn.getAttribute('data-shsave'); mStore.savedProducts[id] = !mStore.savedProducts[id]; saveMarcheStore(); enToast(mStore.savedProducts[id] ? 'お気に入り棚に保存しました' : '保存を解除しました'); renderBodyOnly(); }; });
        return;
      }

      if (tab === 'hatching') {
        const list = collectHatchingItems().filter(h => matchQ(`${h.title} ${h.maker} ${h.area} ${h.publicNote}`));
        bodySlot.innerHTML = `
          <div class="en-meta" style="padding:0 2px;">試作が完了し商品化寸前のプロジェクトです。通知ONで発売・先行早割のお知らせが届きます。</div>
          ${list.length ? list.map(h => {
            const watched = !!mStore.watchedHatchIds[h.id];
            return `
              <div class="en-hatch-card">
                <div class="en-hatch-media"><img src="${h.photo}" alt="" loading="lazy"><span class="en-hatch-ribbon">${mSvg('sparkle','sm')} ${esc(h.stageLabel)}</span><span class="en-hatch-pct-pill">完成度 ${h.pct}%</span></div>
                <div class="en-hatch-body">
                  <div class="en-between"><span class="en-pill">${esc(h.eta)}</span><strong style="font-size:12.5px;color:var(--en-accent);">${esc(h.estPrice)}</strong></div>
                  <div class="en-title">${esc(h.title)}</div>
                  <div class="en-meta">${esc(h.maker)} ・ ${esc(h.area)}</div>
                  <div class="en-hatch-bar"><i style="width:${h.pct}%"></i></div>
                  <p class="en-text" style="font-size:12px;">${esc(h.publicNote)}</p>
                  <div class="en-actions">
                    <button type="button" class="en-act-btn ${watched ? 'primary' : ''}" data-watchhatch="${h.id}">${mSvg(watched ? 'check' : 'bell', 'sm')} <span>${watched ? '通知 ON済' : '発売通知'}</span></button>
                    <button type="button" class="en-act-btn" data-sharehatch="${h.id}">${mSvg('share','sm')} 共有</button>
                    <button type="button" class="en-act-btn" style="margin-left:auto;" data-peekhatch="${h.labId}">${mSvg('eye','sm')} 外見え</button>
                  </div>
                </div>
              </div>
            `;
          }).join('') : '<div class="en-area-empty">該当する巣立ち予定の商品はありません</div>'}
        `;
        bodySlot.querySelectorAll('[data-watchhatch]').forEach(btn => { btn.onclick = () => { const id = btn.getAttribute('data-watchhatch'); mStore.watchedHatchIds[id] = !mStore.watchedHatchIds[id]; saveMarcheStore(); enToast(mStore.watchedHatchIds[id] ? '先行早割・発売通知をONにしました' : '発売通知をOFFにしました'); renderBodyOnly(); }; });
        bodySlot.querySelectorAll('[data-sharehatch]').forEach(btn => { btn.onclick = () => { const h = list.find(x => x.id === btn.getAttribute('data-sharehatch')); if (h) openQuickShareSheet(h.title, `【もうすぐ巣立ち】${h.title}（${h.estPrice}）\n${h.publicNote}`); }; });
        bodySlot.querySelectorAll('[data-peekhatch]').forEach(btn => { btn.onclick = () => { if (typeof openEnRoomModal === 'function') openEnRoomModal(btn.getAttribute('data-peekhatch'), 'progress', true); }; });
        return;
      }

      if (tab === 'fifty') {
        const list = mStore.fiftyItems.filter(it => (mStore.fiftyCat === 'all' || it.cat === mStore.fiftyCat) && matchQ(`${it.name} ${it.discoverer} ${it.pairing} ${(it.reviews || []).map(r => r.text).join(' ')}`));
        bodySlot.innerHTML = `
          <div class="en-between"><span class="en-meta" style="font-weight:800;">現場の愛用品・掛け合わせ紹介（${list.length}件）</span><button type="button" class="en-act-btn primary" style="padding:5px 10px;font-size:11px;" id="enOpenAddFiftyBtn">${mSvg('plus','sm')} 商品を紹介登録</button></div>
          <div class="en-fifty-rule-box"><strong>50:50 リンク交互切替（つぶやき投稿からも登録OK）</strong><br>レビュー経由：<strong>初発掘者5%＋紹介者45%＋運営50%</strong> ／ 一覧直接：<strong>初発掘者15%＋現場愛用者35%＋運営50%</strong></div>
          ${list.length ? list.map(it => {
            const tot = (it.stats?.op || 0) + (it.stats?.disc || 0) + (it.stats?.maker || 0);
            return `
              <div class="en-fifty-card">
                <div class="en-fifty-top">
                  <img class="en-fifty-img" src="${it.photo}" alt="" loading="lazy">
                  <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
                    <div class="en-between"><span class="en-pill" style="font-size:9.5px;">${mSvg('crown','sm')} 発掘：${esc(it.discoverer)}</span><strong style="font-size:12px;color:var(--en-accent);">${esc(it.priceNote)}</strong></div>
                    <div class="en-title" style="font-size:13.5px;">${esc(it.name)}</div>
                    <div class="en-meta" style="font-size:11px;">${esc(it.pairing)}</div>
                  </div>
                </div>
                ${(it.reviews || []).map(rv => `
                  <div class="en-fifty-rev">
                    <div class="en-between"><strong>${esc(rv.author)} の現場レビュー</strong><button type="button" class="en-act-btn" style="padding:3px 8px;font-size:10.5px;" data-f50app="${it.id}:${rv.id}">${mSvg('thumb','sm')} 活かした (${rv.applied || 0})</button></div>
                    <div>${esc(rv.text)}</div>
                    <button type="button" class="en-act-btn primary" style="align-self:flex-start;padding:4.5px 10px;font-size:11px;" data-f50buy="${it.id}|${esc(rv.author)}">${mSvg('ext','sm')} このレビュー経由で見る</button>
                  </div>
                `).join('')}
                <div class="en-actions">
                  <button type="button" class="en-act-btn primary" data-f50buy="${it.id}|">${mSvg('scale','sm')} 購入リンク</button>
                  <button type="button" class="en-act-btn" data-f50share="${it.id}">${mSvg('share','sm')} 共有</button>
                  <button type="button" class="en-act-btn" style="margin-left:auto;" data-f50addrev="${it.id}">${mSvg('plus','sm')} レビュー</button>
                </div>
                ${tot > 0 ? `<div class="en-fifty-route-log">${esc(it.lastRoute)}<br>累計(${tot}回)：運営 ${it.stats.op} / 初発掘者 ${it.stats.disc} / 作り手 ${it.stats.maker}</div>` : ''}
              </div>
            `;
          }).join('') : '<div class="en-area-empty">該当する50:50商品はまだありません</div>'}
        `;
        bodySlot.querySelector('#enOpenAddFiftyBtn')?.addEventListener('click', openAddFiftySheet);
        bodySlot.querySelectorAll('[data-f50buy]').forEach(b => { b.onclick = () => { const [iid, via] = b.getAttribute('data-f50buy').split('|'); executeFiftyLinkRotation(iid, via || ''); }; });
        bodySlot.querySelectorAll('[data-f50share]').forEach(b => { b.onclick = () => { const it = mStore.fiftyItems.find(x => x.id === b.getAttribute('data-f50share')); if (it) openQuickShareSheet(it.name, `【EN•joy 50:50愛用品】${it.name}（${it.priceNote}）\n${it.pairing}`); }; });
        bodySlot.querySelectorAll('[data-f50app]').forEach(b => { b.onclick = () => { const [iid, rvid] = b.getAttribute('data-f50app').split(':'); const rv = mStore.fiftyItems.find(x => x.id === iid)?.reviews.find(r => r.id === rvid); if (rv) { rv.applied = (rv.applied || 0) + 1; saveMarcheStore(); enToast('現場で活かした！を記録しました'); renderBodyOnly(); } }; });
        bodySlot.querySelectorAll('[data-f50addrev]').forEach(b => {
          b.onclick = () => {
            const item = mStore.fiftyItems.find(x => x.id === b.getAttribute('data-f50addrev')); if (!item) return;
            openEnSheetHtml('現場レビューを追記する', item.name, `<textarea id="enF50ExtraRev" class="en-input-field" rows="3" placeholder="実際に現場で使ってみた感想..."></textarea><button type="button" class="en-act-btn primary" style="justify-content:center;" id="enF50ExtraSave">レビューを追加</button>`);
            document.getElementById('enF50ExtraSave')?.addEventListener('click', () => { const txt = cleanText(document.getElementById('enF50ExtraRev')?.value.trim() || '', 240); if (!txt) return enToast('レビューを入力してください'); item.reviews.unshift({ id: 'rv-' + Date.now(), author: enViewState?.profile?.name || 'あなた', text: txt, applied: 0 }); saveMarcheStore(); closeEnSheet(); enToast('レビューを追記しました'); renderBodyOnly(); });
          };
        });
        return;
      }

      const regDef = PREF_REGIONS.find(r => r.id === mStore.eventRegion);
      const regionMatch = ev => mStore.eventRegion === 'all' || !regDef || !regDef.prefs.length || regDef.prefs.some(p => (ev.pref || '').includes(p) || (ev.area || '').includes(p));
      const allEvs = [...mStore.events].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      const matched = allEvs.filter(ev => regionMatch(ev) && (!mStore.eventOfficialOnly || ev.official) && matchQ(`${ev.title} ${ev.area} ${ev.pref} ${ev.kind} ${ev.org} ${ev.note}`));
      const officialEvs = matched.filter(ev => ev.official);
      const nationEvs = matched.filter(ev => !ev.official);
      const buildEvCard = ev => `
        <div class="en-ev-card ${ev.official ? 'is-official' : ''}">
          <div class="en-between">${ev.official ? `<span class="en-ev-official-pill">${mSvg('star','sm filled')} ${esc(ev.org)}</span>` : `<span class="en-pill">${esc(ev.kind)}</span>`}<span class="en-ev-source-pill">${esc(ev.source || '全国収集')}</span></div>
          <div class="en-title" style="font-size:14px;">${esc(ev.title)}</div>
          <div class="en-meta" style="font-weight:800;color:var(--en-text);">${mSvg('calendar','sm')} ${esc(ev.dateText)}</div>
          <div class="en-meta">${mSvg('pin','sm')} ${esc(ev.area)}</div>
          <div class="en-meta">${esc(ev.note)}</div>
          <div class="en-actions" style="padding-top:6px;">
            <button type="button" class="en-act-btn ${ev.official ? 'primary' : ''}" data-evcal="${esc(ev.title)}">${mSvg('calendar','sm')} メモ</button>
            <button type="button" class="en-act-btn" data-evshare="${ev.id}">${mSvg('share','sm')} 共有</button>
            ${ev.url ? `<a class="en-act-btn" href="${esc(ev.url)}" target="_blank" rel="noopener" style="text-decoration:none;margin-left:auto;">${mSvg('ext','sm')} 詳細</a>` : ''}
          </div>
        </div>
      `;
      bodySlot.innerHTML = `
        <div class="en-ev-feed-banner"><span>${mSvg('refresh','sm')} 夜間リサーチ連動：<strong>${dailyFeedStatus.loaded ? `JSON同期済 (${dailyFeedStatus.updatedAt})` : '全国サンプル表示中'}</strong></span><button type="button" class="en-act-btn primary" style="padding:4.5px 9px;font-size:10.5px;" id="enOpenAddEvBtn">${mSvg('plus','sm')} 主催掲載</button></div>
        ${officialEvs.length ? `<div class="en-ev-official-wrap"><div class="en-sec-head"><h3 class="en-sec-h2" style="font-size:13.5px;">${mSvg('star','sm')} EN•joy / en.dress 公式・主催イベント（${officialEvs.length}件）</h3></div>${officialEvs.map(buildEvCard).join('')}</div>` : ''}
        ${!mStore.eventOfficialOnly ? `<div class="en-sec-head" style="margin-top:4px;"><h3 class="en-sec-h2" style="font-size:13.5px;">${mSvg('calendar','sm')} 全国のマルシェ・蚤の市（${nationEvs.length}件）</h3><span class="en-sec-sub">${esc(regDef?.label || '全国')}</span></div>${nationEvs.length ? nationEvs.map(buildEvCard).join('') : '<div class="en-area-empty">この地域のマルシェ日程はまだ見つかりません</div>'}` : ''}
      `;
      bodySlot.querySelector('#enOpenAddEvBtn')?.addEventListener('click', openAddEventSheet);
      bodySlot.querySelectorAll('[data-evcal]').forEach(b => { b.onclick = () => enToast(`「${b.getAttribute('data-evcal')}」をメモしました`); });
      bodySlot.querySelectorAll('[data-evshare]').forEach(b => { b.onclick = () => { const ev = matched.find(x => x.id === b.getAttribute('data-evshare')); if (ev) openQuickShareSheet(ev.title, `【マルシェ情報】${ev.title}\n日時：${ev.dateText}\n会場：${ev.area}`); }; });
    };

    sec.querySelector('#enOpenCartBtn')?.addEventListener('click', openCartModal);
    sec.querySelectorAll('[data-mtab]').forEach(btn => { btn.onclick = () => { mStore.activeTab = btn.getAttribute('data-mtab'); saveMarcheStore(); renderMarchePro(); }; });
    sec.querySelector('#enEmbedAddBtn')?.addEventListener('click', () => {
      if (tab === 'fifty') openAddFiftySheet();
      else openAddEventSheet();
    });
    sec.querySelector('#enToggleRescueSimBtn')?.addEventListener('click', () => {
      const next = localStorage.getItem('en_marche_rescue_empty_sim') === '1' ? '0' : '1';
      localStorage.setItem('en_marche_rescue_empty_sim', next);
      renderMarchePro();
    });
    if (!isEmbedded && tab === 'shelf' && hasRescueNow) {
      const rHost = sec.querySelector('#enMarcheRescueHost');
      if (rHost && typeof window.ENJOY_RENDER_RESCUE_EMBED === 'function') {
        window.ENJOY_RENDER_RESCUE_EMBED(rHost);
      }
    }
    sInp?.addEventListener('focus', () => { if (sc.chips.length) sBox.classList.add('is-open'); });
    sec.querySelector('#enMarcheStatusBtn')?.addEventListener('click', () => sBox.classList.toggle('is-open'));
    sec.querySelector('#enMarcheClosePanel')?.addEventListener('click', () => sBox.classList.remove('is-open'));
    const onOut = e => { if (!document.body.contains(sBox)) { document.removeEventListener('pointerdown', onOut); return; } if (!sBox.contains(e.target)) sBox.classList.remove('is-open'); };
    document.addEventListener('pointerdown', onOut);

    if (sInp) {
      let comp = false;
      const runQ = v => { mStore.query = v; clrBtn?.classList.toggle('show', !!v.trim()); renderBodyOnly(); };
      sInp.addEventListener('compositionstart', () => { comp = true; });
      sInp.addEventListener('compositionend', e => { comp = false; runQ(e.target.value); });
      sInp.addEventListener('input', e => { if (!comp) runQ(e.target.value); });
    }
    clrBtn?.addEventListener('click', () => { if (sInp) { sInp.value = ''; sInp.focus(); } mStore.query = ''; clrBtn.classList.remove('show'); renderBodyOnly(); });
    sec.querySelectorAll('[data-mchip]').forEach(b => {
      b.onclick = () => {
        const val = b.getAttribute('data-mchip');
        if (tab === 'shelf') mStore.shelfCat = val; else if (tab === 'fifty') mStore.fiftyCat = val; else if (tab === 'events') mStore.eventRegion = val;
        saveMarcheStore(); sBox.classList.remove('is-open'); renderMarchePro();
      };
    });
    sec.querySelector('#enShelfSavedOnlyChk')?.addEventListener('change', e => { mStore.savedOnly = e.target.checked; saveMarcheStore(); renderMarchePro(); });
    sec.querySelector('#enEvOffOnlyChk')?.addEventListener('change', e => { mStore.eventOfficialOnly = e.target.checked; saveMarcheStore(); renderMarchePro(); });
    sec.querySelector('#enMarcheResetFilter')?.addEventListener('click', () => {
      mStore.query = '';
      if (tab === 'shelf') { mStore.shelfCat = 'all'; mStore.savedOnly = false; }
      else if (tab === 'fifty') mStore.fiftyCat = 'all';
      else if (tab === 'events') { mStore.eventRegion = 'all'; mStore.eventOfficialOnly = false; }
      saveMarcheStore(); renderMarchePro();
    });

    renderBodyOnly();
  }

  function enhanceTweetModalWithFifty() {
    const content = document.getElementById('en-sheet-content');
    const txtArea = document.getElementById('enNewTweetText');
    if (!content || !txtArea || content.querySelector('#enTw50Box')) return;
    const box = document.createElement('div');
    box.id = 'enTw50Box'; box.className = 'en-tw50-box';
    box.innerHTML = `
      <label class="en-row" style="font-size:12px;font-weight:800;cursor:pointer;"><input type="checkbox" id="enTw50EnableChk"><span>${mSvg('scale','sm')} このつぶやきで「50:50おすすめ商品」も一緒に登録する（任意）</span></label>
      <div class="en-tw50-fields">
        <input id="enTw50Name" class="en-input-field" placeholder="商品名・資材名（例：120g六角ジャム小瓶）">
        <input id="enTw50Url" class="en-input-field" type="url" placeholder="楽天・Amazon等のURL（https://〜）">
        <select id="enTw50Cat" class="en-input-field"><option value="gear">現場ギア・道具</option><option value="pack">包材・容器・ラベル</option><option value="food">掛け合わせ食品</option></select>
      </div>
    `;
    txtArea.after(box);
    box.querySelector('#enTw50EnableChk')?.addEventListener('change', e => box.classList.toggle('open', e.target.checked));
  }

  function installMarcheHooksOnce() {
    if (marcheHooksInstalled) return;
    marcheHooksInstalled = true;
    window.ENJOY_RENDER_MARCHE_EMBED = (targetEl, tabName) => {
      if (!targetEl) return;
      renderMarchePro({ target: targetEl, tab: tabName });
    };
    window.ENJOY_OPEN_FIFTY_SHEET = openAddFiftySheet;
    window.ENJOY_OPEN_EVENT_SHEET = openAddEventSheet;
    window.renderEnShop = function (embedOpts) {
      if (!embedOpts && typeof enViewState !== 'undefined' && enViewState.activeMainTab === 'tips') {
        if (typeof window.renderEnTips === 'function') window.renderEnTips();
      }
      return renderMarchePro(embedOpts);
    };
    window.addEventListener('keydown', e => { if (e.key === 'Escape') { closeEcDetailModal(); closeCartModal(); } });

    // 右下FABの文脈連動は patch_ergo_master.js に一本化（役立ち全タブ上書きを撤去）

    if (typeof window.openCreateTweetSheet === 'function') {
      const origOpenTw = window.openCreateTweetSheet;
      window.openCreateTweetSheet = function () { const res = origOpenTw.apply(this, arguments); enhanceTweetModalWithFifty(); return res; };
    }
    if (typeof window.submitNewTweet === 'function') {
      const origSubTw = window.submitNewTweet;
      window.submitNewTweet = function () {
        const chk = document.getElementById('enTw50EnableChk')?.checked;
        const pName = document.getElementById('enTw50Name')?.value.trim() || '';
        const pUrl = document.getElementById('enTw50Url')?.value.trim() || '';
        const pCat = document.getElementById('enTw50Cat')?.value || 'gear';
        const twText = document.getElementById('enNewTweetText')?.value.trim() || '';
        if (chk && pName) {
          registerFiftyItem({ name: pName, url: pUrl, cat: pCat, reviewText: twText || `${pName}を現場で愛用中です！` });
          const txtEl = document.getElementById('enNewTweetText');
          if (txtEl && !txtEl.value.includes(pName)) txtEl.value = `【50:50紹介：${pName}】\n${txtEl.value}`;
        }
        const res = origSubTw.apply(this, arguments);
        if (chk && pName) enToast(`つぶやき投稿＆50:50へ「${pName}」を自動登録しました`);
        return res;
      };
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      installMarcheHooksOnce();
      renderMarchePro();
      tryLoadDailyResearchFeed();
    }, 420);
  });
})();