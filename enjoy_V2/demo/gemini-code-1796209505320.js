/* =========================================================
   EN•joy Demo Virtual Memory DB (demo/demo_db.js)
   ・ブラウザのメモリ上だけで動作する仮想DB（localStorage / Supabase 書込ゼロ）
   ・リロードするたびに綺麗な初期デモ状態へリセットされる
   ・本番 index.html からは絶対に読み込まない
   ========================================================= */

(function () {
  "use strict";

  // オフラインでも絶対に画像切れしないデモ専用SVGカード画像
  function makeSvgPhoto(bgTop, bgBottom, accent, title, sub) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bgTop}"/>
            <stop offset="100%" stop-color="${bgBottom}"/>
          </linearGradient>
        </defs>
        <rect width="800" height="500" fill="url(#g)"/>
        <circle cx="640" cy="110" r="150" fill="${accent}" opacity="0.22"/>
        <circle cx="150" cy="420" r="180" fill="#FFFFFF" opacity="0.16"/>
        <rect x="48" y="340" width="704" height="112" rx="18" fill="rgba(31,28,24,0.42)"/>
        <text x="80" y="392" font-family="sans-serif" font-size="34" font-weight="800" fill="#FFFFFF">${title}</text>
        <text x="80" y="430" font-family="sans-serif" font-size="20" font-weight="600" fill="#F6F3EE">${sub}</text>
      </svg>
    `.trim();
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function todayYmd() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // メモリ上の仮想データベース初期状態
  const mem = {
    prefs: {
      font: "normal",
      enchan: "lively" // 確定仕様：標準ON
    },
    userMode: "maker",
    user: {
      id: "demo-user-001",
      email: "demo@enjoy-marche-lab.com"
    },
    profile: {
      user_id: "demo-user-001",
      display_name: "ねやがわ農園 佐藤（デモ）",
      public_area: "大阪府 寝屋川市",
      bio: "北河内で旬の果実と野菜を栽培しています。規格外素材の小ロット試作コラボ募集中です。",
      map_visible: true,
      is_admin: true,
      diag_type: "スピード推進タイプ"
    },
    // 下5タブのテラコッタドット（ホームは常に false・各タブを開くと消灯）
    tabDots: {
      home: false,
      community: true,
      enlab: true,
      season: false,
      marche: true
    },
    // お知らせドロワー用の時系列履歴
    notifications: [
      {
        id: "demo-n-1",
        category: "マルシェ・レスキュー",
        text: "枚方市から「キズあり完熟みかん 3kg」のご近所レスキュー便が届きました",
        time: "10分前",
        unread: true,
        targetTab: "marche"
      },
      {
        id: "demo-n-2",
        category: "enLAB",
        text: "『規格外みかんの大人クラフトジャム』にデザイン室キノさんから新着コメントがあります",
        time: "42分前",
        unread: true,
        targetTab: "enlab"
      },
      {
        id: "demo-n-3",
        category: "みんな",
        text: "あなたのつぶやきに「種にする」が2件つきました",
        time: "2時間前",
        unread: true,
        targetTab: "community"
      },
      {
        id: "demo-n-4",
        category: "旬・レシピ",
        text: "12月の旬食材（春菊・みかん・大根）の栄養データを更新しました",
        time: "昨日",
        unread: false,
        targetTab: "season"
      }
    ],
    // ホーム1段目：今朝の旬
    morningSeason: {
      id: "demo-season-12",
      tag: "12月の旬・北河内",
      title: "霜にあたって甘みが増す「冬みかん」",
      note: "白いワタごと使うと食物繊維とビタミンCがしっかり摂れます。皮は乾燥させて紅茶やジャムの香りづけに。",
      imageUrl: makeSvgPhoto("#D97A36", "#8E4B20", "#FDE047", "12月の旬：完熟冬みかん", "白いワタごと活かして冬のおやつ＆常備菜に")
    },
    // ホーム2段目：縁から生まれた、ひと品（1品だけの誕生ストーリー）
    featuredStory: {
      id: "demo-story-01",
      statusType: "product",
      badge: "マルシェで販売中",
      title: "規格外みかんの大人クラフトジャム（120g）",
      makers: "高槻みかん農園 × 菓子工房ハレ × デザイン室キノ",
      storyText: "強風で小さなキズがついた完熟みかん50kgの「もったいない」から始まったコラボ。砂糖を控えて皮のほろ苦さを残し、手土産にも喜ばれる小瓶に仕上げました。",
      imageUrl: makeSvgPhoto("#3D5245", "#24332A", "#E89B54", "大人クラフトジャム", "農家 × 加工工房 × デザインの縁から誕生"),
      targetTab: "marche"
    },
    // ホーム3段目：今日の参加イベント（2択＋スタンプ）
    poll: {
      id: "demo-poll-today",
      question: "冬のマルシェで手土産にするなら、どちらが気になりますか？",
      options: [
        { key: "A", label: "皮ごと炊いた無添加みかんジャム", count: 18 },
        { key: "B", label: "完熟トマトのサクサク乾燥チップス", count: 14 }
      ],
      myChoice: null
    },
    stamp: {
      current: 6, // あと1回で7スタンプ達成特典を体験できる状態
      goal: 7,
      totalCount: 13,
      lastStampDate: "",
      rewards: [
        {
          id: "demo-rw-1",
          title: "7スタンプ達成特典（枚方マルシェ試食チケット）",
          date: "2026-11-24",
          status: "利用可能"
        }
      ]
    },
    // 50:50アフィリエイト設定
    affiliate50: {
      rakutenId: "demo-rakuten-001",
      amazonTag: "enjoy-demo-22",
      totalClicks: 28,
      totalEarnedYen: 1420
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function buildEventSnapshot() {
    return {
      poll: clone(mem.poll),
      stamp: {
        current: mem.stamp.current,
        goal: mem.stamp.goal,
        totalCount: mem.stamp.totalCount,
        stampedToday: mem.stamp.lastStampDate === todayYmd(),
        rewards: clone(mem.stamp.rewards)
      }
    };
  }

  window.ENJOY_DEMO_DB = Object.freeze({
    getPreferences() {
      return clone(mem.prefs);
    },
    setFontSize(size) {
      mem.prefs.font = size === "large" ? "large" : "normal";
      return mem.prefs.font;
    },
    setEnchanMode(mode) {
      mem.prefs.enchan = ["lively", "nest_only", "simple"].includes(mode) ? mode : "lively";
      return mem.prefs.enchan;
    },
    getTabDots() {
      return { ...clone(mem.tabDots), home: false };
    },
    clearTabDot(tabId) {
      if (tabId && tabId !== "home" && Object.prototype.hasOwnProperty.call(mem.tabDots, tabId)) {
        mem.tabDots[tabId] = false;
      }
      return { ...clone(mem.tabDots), home: false };
    },
    getSessionUser() {
      return clone(mem.user);
    },
    getProfile() {
      return clone(mem.profile);
    },
    getUserMode() {
      return mem.userMode;
    },
    updateProfile(patch) {
      if (patch && typeof patch === "object") {
        if (typeof patch.map_visible === "boolean") mem.profile.map_visible = patch.map_visible;
        if (typeof patch.display_name === "string") mem.profile.display_name = patch.display_name;
        if (typeof patch.public_area === "string") mem.profile.public_area = patch.public_area;
        if (patch.user_mode === "buyer" || patch.user_mode === "maker") mem.userMode = patch.user_mode;
      }
      return clone(mem.profile);
    },
    async getHomeData() {
      return {
        season: clone(mem.morningSeason),
        story: clone(mem.featuredStory),
        event: buildEventSnapshot()
      };
    },
    async voteDailyPoll(pollId, choiceKey) {
      if (mem.poll.id === pollId && !mem.poll.myChoice) {
        mem.poll.myChoice = choiceKey;
        const opt = mem.poll.options.find((o) => o.key === choiceKey);
        if (opt) opt.count += 1;
      }

      const today = todayYmd();
      let rewardedNow = false;
      if (mem.stamp.lastStampDate !== today) {
        mem.stamp.lastStampDate = today;
        mem.stamp.totalCount += 1;
        mem.stamp.current += 1;
        if (mem.stamp.current >= mem.stamp.goal) {
          mem.stamp.current = 0;
          mem.stamp.rewards.unshift({
            id: "demo-rw-" + Date.now(),
            title: "7スタンプ達成特典（新商品・優先試食枠）",
            date: today,
            status: "たった今獲得"
          });
          rewardedNow = true;
        }
      }

      return { ok: true, rewardedNow, event: buildEventSnapshot() };
    },
    getNotifications() {
      return clone(mem.notifications);
    },
    markNotificationRead(id) {
      const target = mem.notifications.find((n) => n.id === id);
      if (target) target.unread = false;
      return clone(mem.notifications);
    },
    markAllNotificationsRead() {
      mem.notifications.forEach((n) => {
        n.unread = false;
      });
      return clone(mem.notifications);
    },
    getAffiliate50() {
      return clone(mem.affiliate50);
    },
    saveAffiliate50(clean) {
      mem.affiliate50.rakutenId = clean.rakutenId || "";
      mem.affiliate50.amazonTag = clean.amazonTag || "";
      return clone(mem.affiliate50);
    }
  });
})();