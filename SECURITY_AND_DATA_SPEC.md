# EN•joy データ保存・セキュリティ分類設計書（v1.0）

対象範囲：EN•joy Webアプリ（Stage 1 テスト版 ➔ 本番DB移行設計）
最終更新：2026-11-28

---

## 1. データ3区分ポリシー（情報漏洩・混線防止の原則）

EN•joy 内の全データは、以下の3区分（`DATA_SCOPE`）のいずれかに必ず分類し、**上位の機密区分が下位の公開画面へ自動的に流れる経路をコード＆DBレベルで遮断**する。

| 区分 | 定義 | 対象データ（具体例） | 外部公開・表示ルール |
| :--- | :--- | :--- | :--- |
| **`PUBLIC`** | 誰でも閲覧してよい公開情報 | ・活動名、トップ写真、メイン役割・兼業、得意なこと、自己紹介<br>・活動エリア（**市町村まで**・番地なし）<br>・仕事性格診断タイプ（バッジ・要約）<br>・つぶやき、コメント、公開ラボの **`publicStory`（外見え紹介文）**<br>・巣立ち公開済み商品（完成写真・売価・販路） | ・アプリ内タイムライン・リスト・外見え画面に表示OK<br>・**`mapOpen: false` のユーザーは地図ピンへ一切出力しない**（地域検索・リストのみ表示） |
| **`TEAM_ONLY`** | 特定ラボの承認済み参加者のみ閲覧可能 | ・ラボ内トーク（`roomMessages`）<br>・ラボ内決定メモ（`decisionMemos`）＆ホワイトボード<br>・やることリスト（`roomTasks`）・月間カレンダー（`calEvents`）<br>・原価計算（`cost`）・試作配合（`protos`）・食品表示（`legal`）<br>・**コラボ「ゆる約束メモ」（`promise`）**・企画書履歴（`reportHistory`） | ・**外部（外見え画面・マルシェ・SNSシェア）への自動出力を全面禁止**<br>・ラボID（`labId`）ごとに物理/論理分離し、他ラボへの混線をゼロ化<br>・外へ出す場合はユーザーが明示的に `PUBLIC` 枠（`publicStory` / `launch`）へ手動または確認付き転記 |
| **`MATCHED_ONLY`** | マッチ成立・承認後の相手のみ開示 | ・正式な会社名・屋号（`companyName`）<br>・電話番号（`phone`）・担当者直通電話<br>・マッチ限定の秘密の条件・強み（`secretPride`）<br>・詳細住所（町名・番地） | ・マッチ前はロック表示（UI出力自体を除外）<br>・LINE ID等のSNS連絡先はフォーム収集せず、承認後のトーク内交換に限定<br>・**AI API 送信前には自動マスキングで物理除去** |

---

## 2. 現在の保存先（テスト版 `localStorage`）と本番DB移行マップ

### 2-1. テスト版（ブラウザ `localStorage` キー一覧）
| キー名 | 格納データ | 主な区分 | 備考 |
| :--- | :--- | :--- | :--- |
| `en_joy_full_state_v1` | プロフィール、つぶやき、コメント、ラボ一覧、1週間献立、マルシェ出品 | `PUBLIC` / `TEAM_ONLY` | ページ終了(`pagehide`)時に即時保存 |
| `en_joy_room_pro_v2` | ラボID別の全ボード、トーク、タスク、カレンダー、ゆる約束、企画書履歴、`publicStory` | `TEAM_ONLY` / `PUBLIC` | `labId` 単位の辞書構造で完全分離 |
| `initial__enjoy_stage1_profile_v4` | 5ステップ登録フォーム原本（連絡先・チーム担当者含む） | `PUBLIC` / `MATCHED_ONLY` | 登録完了時に `enViewState` へ同期 |
| `initial__enjoy_v6_work_diag` | Step 4 仕事性格診断（簡易4問＋詳細15項目） | `PUBLIC`（結果のみ） | 回答の個別詳細は本人管理 |
| `en_joy_area_scope_v1` / `en_joy_map_radius_v1` | 47都道府県・拠点座標・半径ゲージ・職種フィルタ | `PUBLIC`（端末設定） | GPS座標は小数第3位（約100m誤差）へ丸め保存 |
| `en_joy_ai_quota_v1` | 当日のAI実行回数カウンター | システム管理 | コスト暴走防止（1日20回上限） |

### 2-2. 本番DB設計（Supabase / PostgreSQL + RLS 移行時のテーブル分割案）
本番運用では、**1つのテーブルに `PUBLIC` と `MATCHED_ONLY` を同居させず、テーブル単位で分離して Row Level Security (RLS) を強制**する。

1. **`profiles_public`**（`PUBLIC`）：`user_id`, `display_name`, `role`, `area_city`, `area_lat_coarse`, `area_lng_coarse`, `map_open`, `diag_type`
   * RLS：`SELECT` は全認証ユーザー許可（地図取得クエリは `WHERE map_open = true` を必須化）。
2. **`profiles_private`**（`MATCHED_ONLY`）：`user_id`, `company_name`, `phone`, `secret_pride`, `team_members`
   * RLS：`SELECT` は「本人」または「`matches` テーブルで `status = 'approved'` の相手」のみ許可。
3. **`labs`**（`PUBLIC` メタ）：`lab_id`, `title`, `fan_public`, `public_story`, `stage`
4. **`lab_members`**（権限制御テーブル）：`lab_id`, `user_id`, `role`, `joined_at`
5. **`lab_workspace_data`**（`TEAM_ONLY`）：`lab_id`, `messages`, `tasks`, `calendar`, `boards_json`, `promise_json`, `reports_json`
   * RLS：`SELECT / INSERT / UPDATE` すべて `EXISTS (SELECT 1 FROM lab_members WHERE lab_id = target AND user_id = auth.uid())` を強制。

---

## 3. セキュリティ防御 ＆ 誤漏洩防止ガード

1. **入力サニタイズ＆XSS防止（`window.EN_SECURITY`）**
   * 全自由入力テキストから制御文字・`< >`・`javascript:` スキームを除去。
   * 外部URLは `http://` / `https://` のみ許可し、不正プロトコルを破棄。
2. **地図プライバシー保護**
   * 登録 Step 5 および設定画面に「🗺️ マップ掲載 ON/OFF」を独立配置。
   * 掲載ONの場合も **市町村代表座標のみ** を使用し、自宅・工房のピンポイント特定を防止。
3. **バックアップ＆データ移行のスコープ分離**
   * 書き出し時に **「🔒 完全版JSON（本人端末移行用・取扱注意）」** と **「🌐 PUBLICのみJSON（機密自動除外）」** を明確に分離。
   * 復元時はプロトタイプ汚染キー（`__proto__`, `constructor`, `prototype`）を検証して不正ファイルを拒否。
4. **コラボ「ゆる約束メモ」の改ざん検知**
   * 試作費・利益分配・権利・終了ルールを編集すると自動でリビジョン（`v1 → v2`）が上がり、既存メンバーの合意ステータスを「🔄 再確認待ち」へ自動リセット。

---

## 4. AI安全運用ルール（Human-in-the-Loop）

1. **送信前PII自動マスキング（`EN_AI_GUARD.maskSensitiveInfo`）**
   * AI API へ送る直前に、電話番号・メールアドレス・郵便番号・番地を正規表現で `[非公開]` に置換。
2. **食品表示・アレルゲンの「人間承認必須ロック」**
   * AIが生成した食品表示・法規メモには `aiDraft: true, humanApproved: false` を強制付与。
   * 未承認のAI下書きが残っている場合、**商品完成登録（巣立ち公開）をシステム側でブロック**し、必ず人間が目視確認＆承認ボタンを押してから公開する。
3. **障害フォールバック ＆ レート制限**
   * 1日上限（20回）＋連続実行クールダウン（3秒）を実装。
   * 通信障害やAPI異常レスポンス時は例外を捕捉し、アプリ本体を止めずに手動入力モードへ安全退避。
4. **本番API移行時の鉄則**
   * Gemini / LLM の APIキーはフロントエンド（JS）へ絶対に記載せず、必ずサーバー側（Supabase Edge Functions / Cloudflare Workers 等）に配置し、認証済みユーザー単位でレート制限を掛ける。