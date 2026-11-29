/* =========================================================
   EN•joy STEP 5 Supabase Cloud & Auth Engine (patch_step5_cloud.js)
   ・パスワードレス認証（メールMagic Link / 6桁OTP / Google）
   ・Supabase DB & Storage (enjoy-media) 実データ読み書き＆オフライン耐性
   ・Trust & Safety Center（通報3件自動非表示・管理人審査・公式写真配信）
   ========================================================= */

(function () {
  if (window.__ENJOY_STEP5_CLOUD__) return;
  window.__ENJOY_STEP5_CLOUD__ = true;

  const BUCKET = 'enjoy-media';

  const cloud = {
    user: null,
    profile: null,
    isAdmin: false,
    syncedOnce: false,
    officialImageUrls: {}
  };

  function getSb() {
    return window.ENJOY_API?.sb || null;
  }

  function esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function toast(msg) {
    if (typeof window.enToast === 'function') window.enToast(msg);
    else if (typeof window.showToast === 'function') window.showToast(msg);
  }

  // data:image/webp;base64,... を Blob へ変換
  function dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl || '').split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/webp';
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  async function uploadWebpDataUrl(dataUrl, path) {
    const sb = getSb();
    if (!sb || !cloud.user || !dataUrl || !String(dataUrl).startsWith('data:image/')) {
      return dataUrl || '';
    }
    const blob = dataUrlToBlob(dataUrl);
    if (!blob) return dataUrl;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, {
      contentType: 'image/webp',
      upsert: true,
      cacheControl: '3600'
    });
    if (error) {
      console.warn('[EN•joy Cloud] Storage upload error:', error.message);
      throw error;
    }
    const { data } = sb.storage.from(BUCKET).getPublicUrl(path);
    return data?.publicUrl ? `${data.publicUrl}?t=${Date.now()}` : '';
  }

  // =========================================================
  // 1. 認証セッション同期 ＆ プロフィール読込
  // =========================================================
  async function loadCloudProfile() {
    const sb = getSb();
    if (!sb || !cloud.user) {
      cloud.profile = null;
      cloud.isAdmin = false;
      return;
    }
    const uid = cloud.user.id;
    let { data: prof } = await sb
      .from('users_profiles')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();

    if (!prof) {
      const localName = (typeof state !== 'undefined' && state.profile?.displayName) ||
                        (typeof enViewState !== 'undefined' && enViewState.profile?.name) ||
                        (cloud.user.email || 'メンバー').split('@')[0];
      const { data: inserted } = await sb
        .from('users_profiles')
        .upsert({ user_id: uid, display_name: localName }, { onConflict: 'user_id' })
        .select('*')
        .maybeSingle();
      prof = inserted || null;
    }

    cloud.profile = prof;
    cloud.isAdmin = !!prof?.is_admin;

    if (prof) {
      if (typeof enViewState !== 'undefined' && enViewState.profile) {
        if (prof.display_name) enViewState.profile.name = prof.display_name;
        if (prof.public_area) enViewState.profile.area = prof.public_area;
        if (prof.avatar_url) enViewState.profile.photo = prof.avatar_url;
      }
      if (typeof window.ENJOY_P4_BRIDGE?.syncProfileMeta === 'function') {
        window.ENJOY_P4_BRIDGE.syncProfileMeta({
          priorityPoints: Number(prof.priority_points || 0),
          stamps: Array.isArray(prof.season_stamps) ? prof.season_stamps : []
        });
      }
    }
  }

  async function saveProfileToCloud() {
    const sb = getSb();
    if (!sb || !cloud.user) return false;
    const uid = cloud.user.id;
    const sp = (typeof state !== 'undefined' && state.profile) ? state.profile : {};
    const ep = (typeof enViewState !== 'undefined' && enViewState.profile) ? enViewState.profile : {};

    let avatarUrl = cloud.profile?.avatar_url || '';
    if (sp.photoDataUrl && sp.photoDataUrl.startsWith('data:image/')) {
      try {
        avatarUrl = await uploadWebpDataUrl(sp.photoDataUrl, `${uid}/avatar.webp`);
      } catch (e) {}
    }

    const pubPayload = {
      user_id: uid,
      display_name: (sp.displayName || ep.name || 'メンバー').trim() || 'メンバー',
      public_area: sp.area || ep.area || '',
      bio: sp.profileBio || ep.bio || '',
      map_visible: sp.mapOpen !== false,
      avatar_url: avatarUrl
    };
    const { error: e1 } = await sb.from('users_profiles').upsert(pubPayload, { onConflict: 'user_id' });
    if (e1) console.warn('[EN•joy Cloud] users_profiles upsert:', e1.message);

    if (sp.companyName || sp.phone) {
      const { error: e2 } = await sb.from('users_private').upsert({
        user_id: uid,
        legal_name: sp.companyName || '',
        phone: sp.phone || ''
      }, { onConflict: 'user_id' });
      if (e2) console.warn('[EN•joy Cloud] users_private upsert:', e2.message);
    }
    return !e1;
  }

  // =========================================================
  // 2. クラウド実データ取得（レシピ・旬写真・公式画像・つぶやき）
  // =========================================================
  async function pullCloudDataToUI() {
    const sb = getSb();
    if (!sb) return;

    try {
      // A) ユーザー投稿レシピ
      const { data: recipes } = await sb
        .from('user_recipes')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(40);

      // B) 旬写真ギャラリー＆公式採用写真
      const { data: photos } = await sb
        .from('season_photos')
        .select('*')
        .neq('status', 'hidden')
        .order('votes_count', { ascending: false })
        .limit(40);

      let myVotedPhotoIds = new Set();
      if (cloud.user && photos?.length) {
        const { data: myVotes } = await sb
          .from('season_photo_votes')
          .select('photo_id')
          .eq('user_id', cloud.user.id);
        (myVotes || []).forEach(v => myVotedPhotoIds.add(v.photo_id));
      }

      const officialMap = {};
      (photos || []).forEach(ph => {
        if (ph.status === 'official' && ph.target_id && ph.image_url) {
          officialMap[ph.target_id] = ph.image_url;
        }
      });
      cloud.officialImageUrls = officialMap;

      if (window.ENJOY_P4_BRIDGE?.mergeCloudData) {
        window.ENJOY_P4_BRIDGE.mergeCloudData({
          recipes: (recipes || []).map(r => ({
            id: r.id,
            cloudId: r.id,
            source: 'user',
            author: r.author_name || 'メンバー',
            authorId: r.author_id,
            title: r.title,
            photo: r.photo_url || '',
            seasonTag: r.season_tag || '旬食材',
            steps: r.steps,
            baseItems: Array.isArray(r.base_items) ? r.base_items : [],
            hasBranch: !!r.has_branch,
            splitPctA: Number(r.split_pct_a || 50),
            branchAName: r.branch_a_name || 'A案',
            branchBName: r.branch_b_name || 'B案',
            extraA: Array.isArray(r.extra_a) ? r.extra_a : [],
            extraB: Array.isArray(r.extra_b) ? r.extra_b : [],
            aff50Id: r.aff50_id || '',
            cookedCount: Number(r.cooked_count || 0),
            certified: !!r.certified,
            createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString('ja-JP') : '新着'
          })),
          photos: (photos || []).map(ph => ({
            id: ph.id,
            cloudId: ph.id,
            targetId: ph.target_id,
            targetName: ph.target_name,
            season: ph.season_label || '2026冬',
            author: ph.author_name || 'メンバー',
            caption: ph.caption || '',
            dataUrl: ph.image_url,
            votes: Number(ph.votes_count || 0),
            votedByMe: myVotedPhotoIds.has(ph.id),
            reports: Number(ph.reports_count || 0),
            status: ph.status
          })),
          officialMap
        });
      }

      // C) つぶやき（クラウド新着をローカル先頭へ重複排除マージ）
      const { data: tws } = await sb
        .from('tweets')
        .select('tweet_id, user_id, category, body, image_urls, public_area, created_at')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(20);

      if (Array.isArray(tws) && tws.length && typeof enViewState !== 'undefined' && Array.isArray(enViewState.tweets)) {
        tws.forEach(tw => {
          const cid = 'cloud-tw-' + tw.tweet_id;
          if (!enViewState.tweets.some(x => x.id === cid)) {
            enViewState.tweets.unshift({
              id: cid,
              category: ['want', 'trouble', 'idea'].includes(tw.category) ? tw.category : 'idea',
              author: 'クラウド会員',
              role: 'EN•joyメンバー',
              area: tw.public_area || '全国',
              iconType: 'farm',
              avatar: (typeof EN_IMAGES !== 'undefined' && EN_IMAGES.userFarm) || '',
              time: new Date(tw.created_at).toLocaleDateString('ja-JP'),
              text: tw.body,
              photo: Array.isArray(tw.image_urls) ? (tw.image_urls[0] || '') : '',
              likes: 0,
              comments: 0
            });
          }
        });
        if (typeof window.renderEnFeed === 'function') window.renderEnFeed();
      }

      cloud.syncedOnce = true;
    } catch (err) {
      console.warn('[EN•joy Cloud] pull skipped:', err);
    }
  }

  // =========================================================
  // 3. 各機能からのクラウド書き込みAPI（未ログイン時は優しく案内しつつローカル継続）
  // =========================================================
  async function publishRecipeToCloud(rec) {
    const sb = getSb();
    if (!sb || !cloud.user) return null;
    const uid = cloud.user.id;
    let photoUrl = rec.photo || '';
    if (photoUrl.startsWith('data:image/')) {
      try {
        photoUrl = await uploadWebpDataUrl(photoUrl, `${uid}/recipes/${Date.now()}.webp`);
      } catch (e) {
        photoUrl = '';
      }
    }
    const { data, error } = await sb.from('user_recipes').insert({
      author_id: uid,
      author_name: rec.author || cloud.profile?.display_name || 'メンバー',
      title: rec.title,
      photo_url: photoUrl,
      season_tag: rec.seasonTag || '',
      steps: rec.steps,
      base_items: rec.baseItems || [],
      has_branch: !!rec.hasBranch,
      split_pct_a: Number(rec.splitPctA || 50),
      branch_a_name: rec.branchAName || '',
      branch_b_name: rec.branchBName || '',
      extra_a: rec.extraA || [],
      extra_b: rec.extraB || [],
      aff50_id: rec.aff50Id || ''
    }).select('id').single();

    if (error) {
      console.warn('[EN•joy Cloud] recipe insert error:', error.message);
      return null;
    }
    // 旬スタンプをプロフィールへ同期
    if (rec.seasonTag) {
      const curStamps = Array.isArray(cloud.profile?.season_stamps) ? [...cloud.profile.season_stamps] : [];
      if (!curStamps.includes(rec.seasonTag)) {
        curStamps.push(rec.seasonTag);
        await sb.from('users_profiles').update({ season_stamps: curStamps }).eq('user_id', uid);
      }
    }
    toast('☁️ レシピをクラウドに保存しました！');
    return data?.id || null;
  }

  async function certifyRecipeInCloud(recipeId) {
    const sb = getSb();
    if (!sb || !cloud.user || !recipeId || String(recipeId).startsWith('ur-')) return null;
    const { data, error } = await sb.rpc('certify_user_recipe', { p_recipe_id: recipeId });
    if (error) {
      if (error.message.includes('cannot_self_certify')) {
        toast('自分のレシピにはつくり手認定できません');
      } else {
        console.warn('[EN•joy Cloud] certify error:', error.message);
      }
      return { error: error.message };
    }
    return data;
  }

  async function publishSeasonPhotoToCloud(ph) {
    const sb = getSb();
    if (!sb || !cloud.user) return null;
    const uid = cloud.user.id;
    let imageUrl = ph.dataUrl || '';
    if (imageUrl.startsWith('data:image/')) {
      imageUrl = await uploadWebpDataUrl(imageUrl, `${uid}/season/${ph.targetId}_${Date.now()}.webp`);
    }
    const { data, error } = await sb.from('season_photos').insert({
      author_id: uid,
      author_name: ph.author || cloud.profile?.display_name || 'メンバー',
      target_id: ph.targetId,
      target_name: ph.targetName,
      season_label: ph.season || '2026冬',
      image_url: imageUrl,
      caption: ph.caption || ''
    }).select('id, image_url').single();

    if (error) {
      console.warn('[EN•joy Cloud] season_photo insert:', error.message);
      return null;
    }
    toast('☁️ 旬写真をクラウドへ応募しました！');
    return data;
  }

  async function toggleSeasonPhotoVoteInCloud(photoId, voted) {
    const sb = getSb();
    if (!sb || !cloud.user || !photoId || String(photoId).startsWith('ph-')) return;
    if (voted) {
      await sb.from('season_photo_votes').upsert({ photo_id: photoId, user_id: cloud.user.id });
    } else {
      await sb.from('season_photo_votes').delete().eq('photo_id', photoId).eq('user_id', cloud.user.id);
    }
  }

  async function submitContentReportToCloud(targetType, targetId, reason) {
    const sb = getSb();
    if (!sb || !cloud.user) return false;
    const { error } = await sb.from('content_reports').insert({
      target_type: targetType,
      target_id: String(targetId),
      reporter_id: cloud.user.id,
      reason: String(reason || '')
    });
    if (error && !error.message.includes('duplicate')) {
      console.warn('[EN•joy Cloud] report error:', error.message);
      return false;
    }
    toast('🛡️ クラウドのTrust & Safetyキューへ送信しました');
    return true;
  }

  async function approveSeasonPhotoInCloud(photoId) {
    const sb = getSb();
    if (!sb || !cloud.user || !cloud.isAdmin) return null;
    const { data, error } = await sb.rpc('approve_season_photo', { p_photo_id: photoId });
    if (error) {
      toast('公式採用エラー: ' + error.message);
      return null;
    }
    await pullCloudDataToUI();
    return data;
  }

  async function uploadOfficialMediaToCloud(targetId, dataUrl) {
    const sb = getSb();
    if (!sb || !cloud.user || !cloud.isAdmin) return null;
    const url = await uploadWebpDataUrl(dataUrl, `official/${targetId}.webp`);
    // 公式レコードとして season_photos にも登録して全端末へ即配信
    const { error } = await sb.from('season_photos').insert({
      author_id: cloud.user.id,
      author_name: 'EN•joy公式',
      target_id: targetId,
      target_name: targetId,
      season_label: '2026冬',
      image_url: url,
      caption: '管理人公式アップロード',
      status: 'candidate'
    }).select('id').single().then(async ({ data, error: insErr }) => {
      if (!insErr && data?.id) {
        await sb.rpc('approve_season_photo', { p_photo_id: data.id });
      }
      return { error: insErr };
    });
    if (error) console.warn('[EN•joy Cloud] official upload note:', error.message);
    toast('☁️ 公式WebP画像を全ユーザーへ配信しました！');
    return url;
  }

  async function saveResearchVoteToCloud(pollId, choiceKey, freeComment) {
    const sb = getSb();
    if (!sb || !cloud.user) return;
    await sb.from('research_votes').upsert({
      poll_id: String(pollId),
      user_id: cloud.user.id,
      choice_key: String(choiceKey || 'comment'),
      free_comment: String(freeComment || '')
    }, { onConflict: 'poll_id,user_id' });
  }

  async function publishTweetToCloud(cat, text) {
    const sb = getSb();
    if (!sb || !cloud.user || !text) return;
    const area = (typeof enViewState !== 'undefined' && enViewState.profile?.area) || '';
    const { error } = await sb.from('tweets').insert({
      user_id: cloud.user.id,
      category: cat || 'idea',
      body: text,
      public_area: area,
      status: 'published'
    });
    if (!error) toast('☁️ つぶやきをクラウドへ保存しました');
  }

  // =========================================================
  // 4. パスワードレス認証モーダル（Magic Link / 6桁コード / Google）
  // =========================================================
  function openAuthModal() {
    let bd = document.getElementById('enAuthModal');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enAuthModal';
      bd.addEventListener('click', e => { if (e.target === bd) bd.classList.remove('open'); });
      document.body.appendChild(bd);
    }

    let sentEmail = '';
    const render = () => {
      const loggedIn = !!cloud.user;
      bd.innerHTML = `
        <div class="en-auth-card">
          <div class="en-auth-head">
            <div>
              <h3 class="en-auth-title">${loggedIn ? '☁️ クラウド連携アカウント' : '🔐 パスワード不要ログイン'}</h3>
              <div class="en-auth-sub">${loggedIn ? 'あなたの投稿・レシピ・優先ポイントがSupabaseに安全保存されます' : 'メールに届くワンタップリンク（または6桁コード）だけで安全にログインできます'}</div>
            </div>
            <button type="button" class="p4-btn" id="enAuthClose" style="padding:5px 10px;">✕</button>
          </div>

          ${loggedIn ? `
            <div class="en-auth-status">
              <div><strong>ログイン中：</strong>${esc(cloud.user.email || cloud.user.id)}</div>
              <div style="margin-top:3px;"><strong>活動名：</strong>${esc(cloud.profile?.display_name || '未設定')} ${cloud.isAdmin ? ' ／ <strong>👑 管理人権限ON</strong>' : ''}</div>
              <div style="margin-top:3px;"><strong>先行優先ポイント：</strong>${Number(cloud.profile?.priority_points || 0)}pt</div>
            </div>
            <button type="button" class="en-auth-btn primary" id="enAuthSyncNowBtn">🔄 今すぐクラウドと最新同期する</button>
            <button type="button" class="en-auth-btn" id="enAuthSaveProfBtn">☁️ 今の名刺・設定をクラウドへ保存</button>
            ${cloud.isAdmin ? `<button type="button" class="en-auth-btn" id="enAuthOpenTsBtn">🛡️ Trust & Safety Center（通報管理）を開く</button>` : ''}
            <button type="button" class="en-auth-btn danger" id="enAuthLogoutBtn">ログアウトする</button>
          ` : `
            <div class="en-auth-status is-guest">
              現在は<strong>ゲスト（この端末のみ保存）</strong>で利用中です。ログインするとスマホとPCで同期され、レシピ・旬写真の公開投稿が有効になります。
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              <label style="font-size:12px;font-weight:800;">メールアドレス
                <input type="email" id="enAuthEmailIn" value="${esc(sentEmail)}" placeholder="you@example.com" style="width:100%;margin-top:4px;padding:10px 12px;box-sizing:border-box;">
              </label>
              <button type="button" class="en-auth-btn primary" id="enAuthSendMagicBtn">✉️ ログインリンク＆コードを送信</button>
            </div>

            ${sentEmail ? `
              <div style="padding:11px;border-radius:12px;background:#f8fafc;border:1px solid rgba(15,23,42,0.10);display:flex;flex-direction:column;gap:7px;">
                <div style="font-size:11.5px;font-weight:800;color:#26633d;">メールのリンクを押すか、届いた6桁コードを入力：</div>
                <div style="display:flex;gap:6px;">
                  <input type="text" id="enAuthOtpIn" inputmode="numeric" maxlength="8" placeholder="6桁コード" style="flex:1;padding:8px 10px;">
                  <button type="button" class="p4-btn primary" id="enAuthVerifyOtpBtn">確認</button>
                </div>
              </div>
            ` : ''}

            <div class="en-auth-divider">または</div>
            <button type="button" class="en-auth-btn" id="enAuthGoogleBtn">🌐 Googleアカウントで続ける</button>
          `}
          <div class="en-auth-msg" id="enAuthMsg"></div>
        </div>
      `;

      const setMsg = (text, cls = '') => {
        const el = bd.querySelector('#enAuthMsg');
        if (!el) return;
        el.textContent = text;
        el.className = `en-auth-msg show ${cls}`;
      };

      bd.querySelector('#enAuthClose')?.addEventListener('click', () => bd.classList.remove('open'));

      bd.querySelector('#enAuthSendMagicBtn')?.addEventListener('click', async () => {
        const email = (bd.querySelector('#enAuthEmailIn')?.value || '').trim();
        if (!email || !email.includes('@')) return setMsg('正しいメールアドレスを入力してください', 'err');
        const sb = getSb();
        if (!sb) return setMsg('Supabase接続が初期化されていません', 'err');
        setMsg('送信中…');
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
        if (error) return setMsg('送信エラー：' + error.message, 'err');
        sentEmail = email;
        render();
        setMsg(`✅ ${email} へログインメールを送りました！メール内リンクをクリックするか6桁コードを入力してください`, 'ok');
      });

      bd.querySelector('#enAuthVerifyOtpBtn')?.addEventListener('click', async () => {
        const token = (bd.querySelector('#enAuthOtpIn')?.value || '').trim();
        if (!token) return setMsg('コードを入力してください', 'err');
        const sb = getSb();
        const { error } = await sb.auth.verifyOtp({ email: sentEmail, token, type: 'email' });
        if (error) return setMsg('コード確認エラー：' + error.message, 'err');
        bd.classList.remove('open');
        toast('🎉 ログインしました！クラウドデータを同期中…');
      });

      bd.querySelector('#enAuthGoogleBtn')?.addEventListener('click', async () => {
        const sb = getSb();
        if (!sb) return;
        const { error } = await sb.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin + window.location.pathname }
        });
        if (error) setMsg('Googleログイン設定を確認してください：' + error.message, 'err');
      });

      bd.querySelector('#enAuthSyncNowBtn')?.addEventListener('click', async () => {
        setMsg('クラウドと同期しています…');
        await loadCloudProfile();
        await pullCloudDataToUI();
        setMsg('✅ 最新のクラウドデータと同期しました！', 'ok');
      });

      bd.querySelector('#enAuthSaveProfBtn')?.addEventListener('click', async () => {
        const ok = await saveProfileToCloud();
        setMsg(ok ? '✅ 名刺・プロフィールをクラウドへ保存しました！' : '保存時にエラーが発生しました', ok ? 'ok' : 'err');
      });

      bd.querySelector('#enAuthOpenTsBtn')?.addEventListener('click', () => {
        bd.classList.remove('open');
        openTrustSafetyCenter();
      });

      bd.querySelector('#enAuthLogoutBtn')?.addEventListener('click', async () => {
        if (!window.confirm('ログアウトしますか？')) return;
        if (window.ENJOY_API?.secureLogout) await window.ENJOY_API.secureLogout();
        else await getSb()?.auth.signOut();
      });
    };

    bd.classList.add('open');
    render();
  }

  // =========================================================
  // 5. Trust & Safety Center（管理人向け：通報一覧・解決・自動非表示復帰）
  // =========================================================
  async function openTrustSafetyCenter() {
    if (!cloud.isAdmin) {
      toast('Trust & Safety Centerは管理人アカウント専用です');
      openAuthModal();
      return;
    }
    let bd = document.getElementById('enTsCenterModal');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enTsCenterModal';
      bd.addEventListener('click', e => { if (e.target === bd) bd.classList.remove('open'); });
      document.body.appendChild(bd);
    }
    bd.classList.add('open');
    bd.innerHTML = `<div class="p4-modal-sheet"><div class="p4-modal-head"><div class="p4-title">🛡️ Trust & Safety Center</div><button type="button" class="p4-btn" id="tsClose">✕</button></div><div class="p4-modal-body">読み込み中…</div></div>`;
    bd.querySelector('#tsClose')?.addEventListener('click', () => bd.classList.remove('open'));

    const sb = getSb();
    const { data: reports } = await sb
      .from('content_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    const { data: hiddenPhotos } = await sb
      .from('season_photos')
      .select('*')
      .eq('status', 'hidden')
      .limit(20);

    const openReports = (reports || []).filter(r => !r.resolved);
    const body = bd.querySelector('.p4-modal-body');
    body.innerHTML = `
      <div class="p4-panel" style="margin:0;">
        <div class="p4-title" style="font-size:14px;">🚩 未対応の通報・写真ズレ報告（${openReports.length}件）</div>
        <div style="margin-top:8px;display:flex;flex-direction:column;gap:8px;">
          ${openReports.length ? openReports.map(r => `
            <div style="padding:9px 11px;border-radius:11px;background:#f8fafc;border:1px solid rgba(15,23,42,0.08);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div style="font-size:12px;">
                <span class="p4-badge warn">${esc(r.target_type)}</span>
                <strong style="margin-left:5px;">ID: ${esc(r.target_id)}</strong>
                <div style="color:#52606d;margin-top:3px;">理由：${esc(r.reason || '報告')} ／ ${new Date(r.created_at).toLocaleString('ja-JP')}</div>
              </div>
              <button type="button" class="p4-btn primary" data-tsresolve="${esc(r.id)}" style="padding:5px 10px;font-size:11.5px;">✓ 対応済みにする</button>
            </div>
          `).join('') : '<div style="font-size:12.5px;color:#52606d;">未対応の通報はありません！健全に運用されています。</div>'}
        </div>
      </div>

      <div class="p4-panel" style="margin:0;">
        <div class="p4-title" style="font-size:14px;">🚫 通報3件で自動非表示になった旬写真（${(hiddenPhotos || []).length}件）</div>
        <div style="margin-top:8px;display:grid;gap:8px;">
          ${(hiddenPhotos || []).length ? hiddenPhotos.map(ph => `
            <div style="display:flex;align-items:center;gap:10px;padding:8px;border-radius:11px;background:#fff5f5;">
              <img src="${esc(ph.image_url)}" style="width:72px;height:54px;object-fit:cover;border-radius:8px;">
              <div style="flex:1;font-size:12px;"><strong>${esc(ph.target_name)}</strong> by ${esc(ph.author_name)} (🚩${ph.reports_count})<div>${esc(ph.caption)}</div></div>
              <button type="button" class="p4-btn" data-tsrestore="${esc(ph.id)}" style="padding:5px 9px;font-size:11px;">候補へ復帰</button>
            </div>
          `).join('') : '<div style="font-size:12.5px;color:#52606d;">自動隔離中の写真はありません。</div>'}
        </div>
      </div>
    `;

    body.querySelectorAll('[data-tsresolve]').forEach(b => {
      b.onclick = async () => {
        await sb.from('content_reports').update({ resolved: true }).eq('id', b.getAttribute('data-tsresolve'));
        toast('通報を対応済みにしました');
        openTrustSafetyCenter();
      };
    });
    body.querySelectorAll('[data-tsrestore]').forEach(b => {
      b.onclick = async () => {
        await sb.from('season_photos').update({ status: 'candidate', reports_count: 0 }).eq('id', b.getAttribute('data-tsrestore'));
        toast('写真を候補へ復帰しました');
        await pullCloudDataToUI();
        openTrustSafetyCenter();
      };
    });
  }

  // =========================================================
  // 6. ☰メニュー ＆ 登録Step 5 へのログイン入口注入
  // =========================================================
  function injectAuthIntoMenuDrawer() {
    const body = document.getElementById('enHdrDrawerBody');
    if (!body || body.querySelector('#enMenuCloudAuthSec')) return;
    const loggedIn = !!cloud.user;
    const sec = document.createElement('div');
    sec.id = 'enMenuCloudAuthSec';
    sec.innerHTML = `
      <div class="en-hdr-d-sec-title">☁️ クラウド同期・アカウント</div>
      <div class="en-hdr-d-group">
        <button type="button" class="en-hdr-d-item highlight" id="enMenuOpenAuthBtn">
          <span class="en-hdr-d-ico">${loggedIn ? '☁️' : '🔐'}</span>
          <span class="en-hdr-d-txt">
            <strong>${loggedIn ? esc(cloud.profile?.display_name || cloud.user.email) : 'ログイン / 新規登録（パスワード不要）'}</strong>
            <small>${loggedIn ? `クラウド同期ON${cloud.isAdmin ? '・👑管理人' : ''}（優先 ${Number(cloud.profile?.priority_points || 0)}pt）` : 'ログインするとスマホ・PC同期＆公開投稿が可能になります'}</small>
          </span>
          <span class="en-hdr-d-arrow">${loggedIn ? '管理' : 'ログイン'}</span>
        </button>
        ${cloud.isAdmin ? `
          <button type="button" class="en-hdr-d-item" id="enMenuOpenTsCenter">
            <span class="en-hdr-d-ico">🛡️</span>
            <span class="en-hdr-d-txt">
              <strong>Trust & Safety Center</strong>
              <small>通報キュー・自動非表示の審査・解決管理</small>
            </span>
            <span class="en-hdr-d-arrow">開く ➔</span>
          </button>
        ` : ''}
      </div>
    `;
    body.prepend(sec);
    sec.querySelector('#enMenuOpenAuthBtn')?.addEventListener('click', () => {
      document.getElementById('enHdrDrawerClose')?.click();
      openAuthModal();
    });
    sec.querySelector('#enMenuOpenTsCenter')?.addEventListener('click', () => {
      document.getElementById('enHdrDrawerClose')?.click();
      openTrustSafetyCenter();
    });
  }

  function enhanceStep5AuthBanner() {
    const banner = document.querySelector('#view-register .auth-note-banner');
    if (!banner || banner.dataset.enCloudBound) return;
    banner.dataset.enCloudBound = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'p4-btn primary';
    btn.style.marginTop = '8px';
    btn.textContent = '🔐 今すぐメール / Googleでクラウドログインする';
    btn.onclick = openAuthModal;
    banner.appendChild(btn);
  }

  // 既存関数へのクラウド書き込みフック（つぶやき・登録完了）
  function hookExistingMutations() {
    if (typeof window.submitNewTweet === 'function' && !window.submitNewTweet.__cloudHooked) {
      const orig = window.submitNewTweet;
      const wrapped = function () {
        const cat = document.getElementById('enNewTweetCat')?.value || 'idea';
        const txt = document.getElementById('enNewTweetText')?.value?.trim() || '';
        const res = orig.apply(this, arguments);
        if (txt && cloud.user) publishTweetToCloud(cat, txt);
        return res;
      };
      wrapped.__cloudHooked = true;
      window.submitNewTweet = wrapped;
    }

    if (typeof window.finishRegistrationAndReveal === 'function' && !window.finishRegistrationAndReveal.__cloudHooked) {
      const orig = window.finishRegistrationAndReveal;
      const wrapped = function () {
        const res = orig.apply(this, arguments);
        if (cloud.user) saveProfileToCloud();
        return res;
      };
      wrapped.__cloudHooked = true;
      window.finishRegistrationAndReveal = wrapped;
    }
  }

  // =========================================================
  // 7. 公開API（Phase 4・リサーチ・管理人室から呼び出し）
  // =========================================================
  window.ENJOY_CLOUD = {
    get state() { return cloud; },
    isLoggedIn: () => !!cloud.user,
    isAdmin: () => !!cloud.isAdmin,
    openAuthModal,
    openTrustSafetyCenter,
    pullCloudDataToUI,
    saveProfileToCloud,
    publishRecipeToCloud,
    certifyRecipeInCloud,
    publishSeasonPhotoToCloud,
    toggleSeasonPhotoVoteInCloud,
    submitContentReportToCloud,
    approveSeasonPhotoInCloud,
    uploadOfficialMediaToCloud,
    saveResearchVoteToCloud,
    publishTweetToCloud
  };

  async function initCloudAuth() {
    const sb = getSb();
    if (!sb) return;

    const { data: { session } } = await sb.auth.getSession();
    cloud.user = session?.user || null;
    if (cloud.user) await loadCloudProfile();
    await pullCloudDataToUI();

    sb.auth.onAuthStateChange(async (_event, nextSession) => {
      const prevId = cloud.user?.id || null;
      cloud.user = nextSession?.user || null;
      if (cloud.user) {
        await loadCloudProfile();
        if (prevId !== cloud.user.id) await pullCloudDataToUI();
      } else {
        cloud.profile = null;
        cloud.isAdmin = false;
      }
      if (typeof window.renderEnHome === 'function') window.renderEnHome();
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    enhanceStep5AuthBanner();
    document.addEventListener('click', e => {
      if (e.target.closest('#enUnifiedBurgerBtn')) {
        setTimeout(injectAuthIntoMenuDrawer, 50);
      }
    });
    setTimeout(() => {
      hookExistingMutations();
      initCloudAuth();
    }, 520);
  });
})();
