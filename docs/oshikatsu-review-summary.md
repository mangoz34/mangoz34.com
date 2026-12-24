# `feat/oshikatsu-live-archive` 變更總結與審批報告

> **供審批 Agent／維護者檢視使用。** 本分支僅在本機獨立 worktree 提交，未修改原始 checkout 或基底分支，亦未執行 merge、push 或部署。

## 1. 分支與範圍摘要

| 項目 | 內容 |
| --- | --- |
| 功能分支 | `feat/oshikatsu-live-archive`（無 upstream tracking） |
| 基底分支 / SHA | `origin/plan/personal-site-next` (`fbebb5001e2038d27faa49179fe33773436b24a0`) |
| 開發 Worktree | `../mangoz34-oshikatsu-live-archive`（原始 checkout 未變動） |
| 資料庫 Schema 變更 | **無**（推し活相簿分類存於既有 `photographs.details` JSON，維持舊版 Worker 回滾相容） |
| 正式資料狀態 | `src/data/shows.ts` 維持空陣列 `[]`；未虛構任何個人演出紀錄或照片 |
| 發布狀態 | **未合併、未推送、未部署** |

## 2. 提交紀錄（依時間順序）

| Commit | 摘要 | 對應計畫 |
| --- | --- | --- |
| `46a52f1` | Add show archive data contract, validation, and unit tests | `oshikatsu-implementation-plan.md` §1–6 |
| `aadae14` | Refine LiveArchive component, About accessibility, and container-query styles | `oshikatsu-implementation-plan.md` §4–5 |
| `5928f51` | Add LiveArchive release tests, maintenance notes, and verification log | `oshikatsu-implementation-plan.md` §6–9 |
| `bcb1347` | Add standalone `/oshikatsu/` Masonry gallery and collection support | Jerry 核准之獨立瀑布流方案 |
| `2225cff` | Support internal photo deep links in LiveArchive | `oshikatsu-implementation-plan.md` §10（站內照片連結） |
| `1461a10` | Extract shared SectionHead UI component | `v2-design-system-plan.md`（重複區塊標題抽離） |
| `75f66f4` | Run `verify:release` gate in CI and update design docs | `v2-refactor-plan.md` P0（CI 驗證閘門） |

## 3. 詳細變更內容

### A. 推し活 LiveArchive（`/about/#oshikatsu`）與站內照片深連結
- **資料契約（`src/data/shows.ts`）**：擴充 `Show` 介面（必填 `id`、`date`、`artist`、`venue`，選填 `title`、`city`、`href`）；正式 `shows` 陣列維持空陣列。
- **純函式驗證與分組（`src/app/about/showArchive.ts`）**：
  - 驗證小寫連字號唯一 `id`、真實日曆日期 `YYYY-MM-DD`（含閏年檢查，無時區偏移顯示為 `MM.DD`）、必填非空白欄位。
  - `normalizeShowHref` 支援兩種白名單連結並移除多餘追蹤參數與 fragment：
    1. 外部 Instagram `/p/<shortcode>/`、`/reel/<shortcode>/`（拒絕非 HTTPS 協定、帳密、自訂埠、協定相對路徑、子網域偽裝與非貼文路徑）。
    2. 站內照片深連結 `/oshikatsu/?photo=<id>` 與 `/photography/?photo=<id>`（驗證公開 ID 格式，拒絕路徑穿越或管理員路由）。
  - `groupShows` 不修改原陣列，依年份與日期降冪分組，同日保留來源順序以支援午／晚場。
- **元件與樣式（`src/app/about/LiveArchive.tsx`、`src/app/about/page.tsx`、`src/app/globals.css`）**：
  - 維持 Server Component；空陣列回傳 `null`（不顯示空標題或佔位文案）。
  - 使用 `show.id` 作為 key；外部連結以 `<a target="_blank" rel="noopener noreferrer">` + `↗` 開啟，站內照片連結以 Next.js `<Link>` + `→` 同分頁導覽；無障礙 `aria-label` 區分 `(opens in a new tab)` 與 `(view photo)`。
  - `.live-archive` 在 `.oshi-preview` 內以 `@container (max-width: 440px)` 切換窄欄堆疊排版，並補上可見 `:focus-visible` 樣式。
- **測試（`scripts/show-archive.test.mjs`、`package.json`）**：涵蓋空陣列、跨年排序、凍結輸入不可變、同日穩定、重複 ID 報錯、閏日與跨時區格式化、URL 白名單／拒絕規則、React SSR 跳脫與站內外連結輸出，以及 `out/about/index.html` 產物不變量檢查，並接入 `npm run verify:release`。

### B. 獨立 `/oshikatsu/` 瀑布流相簿與分類隔離
- **Worker API（`sites-worker/index.mjs`）**：
  - 於既有 `photographs.details` JSON 寫入 `collection`（`"photography"` 預設 / `"oshikatsu"`），無需 D1 migration。
  - `GET /api/gallery` 僅回傳非 `oshikatsu` 的攝影集公開照片；`GET /api/gallery?collection=oshikatsu` 僅回傳已發布的推し活照片；無效 `collection` 參數回傳 `400`。
  - `dto()` 回傳 `collection` 供後台讀取；`updatePhoto` 在未傳入 `collection` 時保留原值。
- **Photo Admin 後台（`sites-worker/admin/index.html`、`sites-worker/admin/admin.js`）**：
  - 側欄新增「推し活相簿 · Oshikatsu」外連與「攝影集／推し活」篩選按鈕。
  - 上傳對話框與右側編輯器新增 `分類` 選單；在「推し活」分頁點擊上傳會自動預設為 `oshikatsu`；列表卡片副標題標註 `推し活`。
- **前端頁面與元件（`src/app/oshikatsu/page.tsx`、`src/components/oshikatsu/OshikatsuGallery.tsx`、`src/components/photography/usePublicPhotos.ts`、`src/app/about/page.tsx`、`src/app/sitemap.ts`）**：
  - 維持主導覽列不變（Photography / Coding / About），於 `/about/#oshikatsu` 的 `.about-links` 新增 `Gallery →` 連至 `/oshikatsu/`。
  - `/oshikatsu/` 沿用 1000px shell、`PhotoGallery`（Masonry / Contact Sheet / 篩選 / Shuffle / `PhotoLightbox`）與 `ModeSwitch`，透過 `usePublicPhotos(..., "/api/gallery?collection=oshikatsu")` 載入資料；當 `shows.length > 0` 時頁面下方會同步呈現 `LiveArchive`。
  - `/oshikatsu` 已加入 `sitemap.ts`。
- **測試（`scripts/photo-release.test.mjs`、`scripts/worker-smoke.test.mjs`）**：驗證 `/oshikatsu/` 與深連結路由、未登入權限邊界、`collection=oshikatsu` 與主相簿隔離、PATCH 保留分類、非法參數 `400`，以及舊版 Worker 回滾相容。

### C. 共用 UI 元件抽離（Mango UI）
- 新增 `src/components/ui/SectionHead.tsx`（無 `"use client"`，Server／Client 元件皆可使用），統一既有 `.section-head` 標記而不更動任何視覺樣式。
- 套用於 `src/app/coding/page.tsx`、`src/components/photography/PhotographyGallery.tsx`、`src/components/oshikatsu/OshikatsuGallery.tsx` 與 `src/app/design/preview-gallery.tsx`。

### D. CI 驗證閘門與文件更新
- 更新 `.github/workflows/ci.yml`：納入 `plan/personal-site-next` 的 push／PR 觸發，並將最終步驟由 `npm run build` 升級為 `npm run verify:release`。既有 `.github/workflows/deploy.yml` 依 `docs/photo-release-checkpoint.md` 規定維持未改動。
- 同步更新 `docs/design-system.md` 與 `docs/development-status.md`。

## 4. 變更檔案清單（截至 `75f66f4`，不含本報告）

共 **23 個檔案**（`+1006 / -53`）：
- **前端路由與元件**：`src/app/about/page.tsx`、`src/app/about/LiveArchive.tsx`、`src/app/about/showArchive.ts`、`src/app/oshikatsu/page.tsx`、`src/app/coding/page.tsx`、`src/app/design/preview-gallery.tsx`、`src/app/globals.css`、`src/app/sitemap.ts`、`src/components/oshikatsu/OshikatsuGallery.tsx`、`src/components/photography/PhotographyGallery.tsx`、`src/components/photography/usePublicPhotos.ts`、`src/components/ui/SectionHead.tsx`、`src/data/shows.ts`
- **Worker 與後台**：`sites-worker/index.mjs`、`sites-worker/admin/index.html`、`sites-worker/admin/admin.js`
- **測試與設定**：`package.json`、`scripts/show-archive.test.mjs`、`scripts/photo-release.test.mjs`、`scripts/worker-smoke.test.mjs`、`.github/workflows/ci.yml`
- **文件**：`docs/design-system.md`、`docs/development-status.md`

## 5. 驗證結果

本機環境：macOS + Node `v26.11.1`（rollback 測試使用原基底分支建置出的 `dist/server/index.js` 作為 `PHOTO_ROLLBACK_WORKER`）。

| 檢查項目 | 指令 | 結果 |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | 通過（0 錯誤） |
| ESLint | `npm run lint` | 通過（0 警告、0 錯誤） |
| 建置＋完整發行測試 | `PHOTO_ROLLBACK_WORKER=<base-checkout>/dist/server/index.js npm run verify:release` | **55 passed / 0 failed / 0 skipped** |
| Diff 格式檢查 | `git diff --check origin/plan/personal-site-next...HEAD` | 通過 |
| 無頭 Chromium 排版檢查 | 離線建置檔＋合成 fixture 掃描（320–1440px、淺／深色、IG 封鎖狀態） | 全部 `0px` 水平溢位，焦點環可見 |

## 6. 尚未驗證與待決定事項（供審批留意）

1. **未驗證項目**：
   - Node 22 CI 實際執行環境（本機為 Node 26.11.1）。
   - 線上瀏覽器實際載入 Instagram profile iframe 與慢網速／未登入情境。
   - 實體手機（特別是 iOS Safari）觸控手勢與 `/about/#oshikatsu` 錨點位移。
   - 獨立 hosted preview（全新 D1／R2）完整上傳、發布與回滾演練。
2. **後續待 Jerry 確認或另開分支的項目**：
   - 填入本人核准的公開演出場次至 `src/data/shows.ts`，並於 `/photo-admin/` 上傳真實推し活照片。
   - 舊版 `.github/workflows/deploy.yml`（GitHub Pages）停用或調整決策。
   - 未來選配：演出清單後台管理（需另開 Drizzle D1 migration）、單次旅行頁。

## 7. 給審批 Agent 的快速複核指令

```sh
cd /Users/jchung/Documents/ChatGPT/Mangoz39.com/mangoz34-oshikatsu-live-archive
git status --short --branch
git log --oneline origin/plan/personal-site-next..HEAD
git diff --stat origin/plan/personal-site-next...HEAD
npx tsc --noEmit && npm run lint
PHOTO_ROLLBACK_WORKER=<base-checkout>/dist/server/index.js npm run verify:release
```
