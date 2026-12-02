/* =========================================================
   EN•joy Home 3-Shelf Main (js/base_home_main.js)
   ・守り事厳守：ホームは「3段の棚」だけの静かな居間
     1段目：今朝の旬（本物の写真1枚＋短い一言 → タップで旬・レシピへ）
     2段目：縁から生まれた、ひと品（1品の誕生ストーリー → マルシェ/enLABへ）
     3段目：今日の参加イベント（2択アンケート＋スタンプ進捗＆特典入口）
   ・デモデータ0行（本番0件時は静かな空状態を表示）
   ========================================================= */

(function () {
  "use strict";

  const SEC = window.ENJOY_SECURITY;
  const STORE = window.ENJOY_STORE;
  const SHELL = window.ENJOY_SHELL;

  if (!SEC || !STORE || !SHELL) return;

  function buildShelf1Season(season) {
    if (!season) {
      return `
        <article class="home-shelf" aria-label="今朝の旬">
          <div class="home-shelf-head">
            <span class="home-shelf-kicker">1. 今朝の旬</span>
            <button type="button" class="home-shelf-link" data-home-go="season">旬・レシピへ ➔</button>
          </div>
          <div class="home-empty-box">
            <p class="home-empty-title">今朝の旬データを準備しています</p>
            <p class="home-empty-desc">旬の食材写真やレシピが届くと、ここに大きく表示されます。</p>
            <button type="button" class="btn btn-soft btn-sm" data-home-go="season">旬・レシピを見る</button>
          </div>
        </article>
      `;
    }

    const imgUrl = season.imageUrl ? SEC.escapeHtml(season.imageUrl) : "";
    return `
      <article class="home-shelf" aria-label="今朝の旬">
        <div class="home-shelf-head">
          <span class="home-shelf-kicker">1. 今朝の旬</span>
          <button type="button" class="home-shelf-link" data-home-go="season">旬・レシピへ ➔</button>
        </div>
        <button type="button" class="home-season-btn" data-home-go="season">
          ${
            imgUrl
              ? `
            <div class="home-season-media">
              <img src="${imgUrl}" alt="${SEC.escapeHtml(season.title)}" loading="eager" />
              <span class="home-season-tag">${SEC.escapeHtml(season.tag || "今朝の旬")}</span>
            </div>
          `
              : ""
          }
          <div class="home-season-body">
            <h2 class="home-season-title">${SEC.escapeHtml(season.title)}</h2>
            ${season.note ? `<p class="home-season-note">${SEC.escapeHtml(season.note)}</p>` : ""}
          </div>
        </button>
      </article>
    `;
  }

  function buildShelf2Story(story) {
    if (!story) {
      return `
        <article class="home-shelf" aria-label="縁から生まれた、ひと品">
          <div class="home-shelf-head">
            <span class="home-shelf-kicker">2. 縁から生まれた、ひと品</span>
            <button type="button" class="home-shelf-link" data-home-go="enlab">enLAB を見る ➔</button>
          </div>
          <div class="home-empty-box">
            <p class="home-empty-title">最初のひと品が生まれるのを待っています</p>
            <p class="home-empty-desc">enLAB で開発中の企画や、マルシェに巣立った商品の誕生ストーリーを1品ずつ紹介します。</p>
            <button type="button" class="btn btn-primary btn-sm" data-home-go="enlab">enLAB を見にいく</button>
          </div>
        </article>
      `;
    }

    const targetTab = story.targetTab === "enlab" ? "enlab" : "marche";
    const ctaLabel = targetTab === "enlab" ? "開発のようすを見る" : "マルシェで詳しく見る";
    const imgUrl = story.imageUrl ? SEC.escapeHtml(story.imageUrl) : "";

    return `
      <article class="home-shelf" aria-label="縁から生まれた、ひと品">
        <div class="home-shelf-head">
          <span class="home-shelf-kicker">2. 縁から生まれた、ひと品</span>
          <span class="pill ${targetTab === "marche" ? "pill-wood" : ""}">${SEC.escapeHtml(story.badge || "ストーリー")}</span>
        </div>
        <div class="home-story-card">
          <div class="home-story-layout">
            ${
              imgUrl
                ? `<div class="home-story-photo"><img src="${imgUrl}" alt="${SEC.escapeHtml(story.title)}" loading="lazy" /></div>`
                : `<div class="home-story-photo" style="display:flex;align-items:center;justify-content:center;color:var(--ink-sub);font-size:12px;">写真準備中</div>`
            }
            <div class="home-story-info">
              <h2 class="home-story-title">${SEC.escapeHtml(story.title)}</h2>
              ${story.makers ? `<div class="home-story-makers">${SEC.escapeHtml(story.makers)}</div>` : ""}
              <p class="home-story-text">${SEC.escapeHtml(story.storyText || "")}</p>
            </div>
          </div>
          <div class="home-story-foot">
            <span class="muted-text">みんなの声と技が繋がって形になります</span>
            <button type="button" class="btn btn-primary btn-sm" data-home-go="${targetTab}">${ctaLabel} ➔</button>
          </div>
        </div>
      </article>
    `;
  }

  function buildShelf3Event(eventData) {
    const poll = eventData?.poll || null;
    const stamp = eventData?.stamp || { current: 0, goal: 7, totalCount: 0, stampedToday: false, rewards: [] };

    let pollHtml = "";
    if (!poll) {
      pollHtml = `
        <div class="home-empty-box" style="margin:0;">
          <p class="home-empty-title">本日のアンケートは準備中です</p>
          <p class="home-empty-desc">日替わりの2択アンケートが届くと、1タップ参加でスタンプが貯まります。</p>
        </div>
      `;
    } else if (!poll.myChoice) {
      pollHtml = `
        <h2 class="home-poll-question">${SEC.escapeHtml(poll.question)}</h2>
        <div class="home-poll-options">
          ${poll.options
            .map(
              (opt) => `
              <button type="button" class="home-poll-btn" data-vote-poll="${SEC.escapeHtml(poll.id)}" data-vote-key="${SEC.escapeHtml(opt.key)}">
                ${SEC.escapeHtml(opt.label)}
              </button>
            `
            )
            .join("")}
        </div>
      `;
    } else {
      const total = poll.options.reduce((sum, o) => sum + Number(o.count || 0), 0) || 1;
      pollHtml = `
        <h2 class="home-poll-question">${SEC.escapeHtml(poll.question)}</h2>
        <div class="home-poll-results">
          ${poll.options
            .map((opt) => {
              const pct = Math.round((Number(opt.count || 0) / total) * 100);
              const picked = poll.myChoice === opt.key;
              return `
                <div class="home-poll-bar-row ${picked ? "is-picked" : ""}">
                  <div class="home-poll-bar-top">
                    <span>${picked ? "✓ " : ""}${SEC.escapeHtml(opt.label)}</span>
                    <span>${pct}%（${Number(opt.count || 0)}票）</span>
                  </div>
                  <div class="home-poll-bar-track">
                    <div class="home-poll-bar-fill" style="width:${pct}%"></div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    }

    const goal = Math.max(1, Number(stamp.goal || 7));
    const current = Math.max(0, Math.min(goal, Number(stamp.current || 0)));
    const cells = Array.from({ length: goal }, (_, idx) => {
      const filled = idx < current;
      return `<div class="home-stamp-cell ${filled ? "is-filled" : ""}" aria-label="${idx + 1}個目${filled ? "獲得済" : "未獲得"}">${filled ? "✓" : idx + 1}</div>`;
    }).join("");

    return `
      <article class="home-shelf" aria-label="今日の参加イベント">
        <div class="home-shelf-head">
          <span class="home-shelf-kicker">3. 今日の参加イベント</span>
          <span class="pill">${stamp.stampedToday ? "本日参加済" : "1タップでスタンプ"}</span>
        </div>
        <div class="home-event-body">
          ${pollHtml}

          <div class="home-stamp-box">
            <div class="home-stamp-top">
              <span class="home-stamp-title">参加スタンプ（あと ${Math.max(0, goal - current)} 回で特典）</span>
              <span class="muted-text">${current} / ${goal}</span>
            </div>
            <div class="home-stamp-dots">${cells}</div>
            <div class="home-stamp-foot">
              <span class="muted-text">獲得済み特典：${(stamp.rewards || []).length}件</span>
              <button type="button" class="btn btn-soft btn-sm" id="homeOpenRewardsBtn">特典を確認する</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  async function renderHome() {
    const container = document.getElementById("view-home");
    if (!container) return;

    const data = await STORE.getHomeData();
    container.innerHTML = `
      <div class="home-shelves">
        ${buildShelf1Season(data.season)}
        ${buildShelf2Story(data.story)}
        ${buildShelf3Event(data.event)}
      </div>
    `;

    container.querySelectorAll("[data-home-go]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.getAttribute("data-home-go");
        if (tab) SHELL.switchTab(tab);
      });
    });

    container.querySelectorAll("[data-vote-poll]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const pollId = btn.getAttribute("data-vote-poll");
        const key = btn.getAttribute("data-vote-key");
        const res = await STORE.voteDailyPoll(pollId, key);
        if (res.ok) {
          SHELL.showToast(
            res.rewardedNow
              ? "7スタンプ達成！新しい特典が届きました"
              : "投票しました！本日のスタンプを獲得しました"
          );
          await renderHome();
        }
      });
    });

    container.querySelector("#homeOpenRewardsBtn")?.addEventListener("click", () => {
      SHELL.openStampRewardsModal();
    });
  }

  SHELL.registerViewRenderer("home", renderHome);
})();