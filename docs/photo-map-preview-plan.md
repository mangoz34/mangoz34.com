# Photo Map 設計決策與 P0 驗收

2026-12-25 · [PR #6](https://github.com/mangoz34/mangoz34.com/pull/6) 已合併，原先逐張改名的提案已撤銷。使用者確認輪播時保留群組標題。這是目前的設計依據。

## 地圖行為

- 總覽先按行政區分組，再把同國 200 km 內的鄰近區域併入照片最多的主群。群組輪播所有成員的照片，標題維持主群名稱。例如 Tokyo 第五張 k1 仍標示 Tokyo。城市列表保留各城市名稱。
- 2.2× 進入區域層，日本展開到都道府縣，其他國家直接顯示城市。4.5× 起顯示個別城市。保留圖釘位置、點擊放大、城市篩選、網址與 Flight Log 行為。

## P0 工作單

> [PR #7](https://github.com/mangoz34/mangoz34.com/pull/7) 已合併。以下是當時的驗收步驟，無須重建分支。上方地圖行為仍適用。實機與託管環境的待驗項目請見[發布前驗收](v2-refactor-plan.md#phase-5-release-readiness)。

從最新 origin/plan/personal-site-next 建立 test/p0-map-release，開 PR 回原分支。保留既有改動，不部署、不改 main、正式資料、依賴、工作流程或產品設計。

1. 在 scripts/globe.test.mjs 補齊群組標題與成員照片順序、密集圖釘標籤碰撞和邊緣點選的回歸測試。測試實際函式，包含無空間放標籤的圖釘。若發現錯誤先記錄可重現案例。
2. 整理 docs/v2-refactor-plan.md、v2-agent-handoff.md、v2-design-system-plan.md、photo-release-checkpoint.md 及 development-status.md 的現況。辨別歷史與待辦，核對 Journal、Projects、既有 SectionHead、CI、遷移清單與管理功能。保留發布限制，另列託管前置條件。
3. 執行型別檢查、lint 和 npm run verify:release。Codex 另外用獨立建置驗證 Worker 回滾、手勢、照片返回與焦點。記錄真實測試及未驗項目，區分模擬與實機。
4. 本機預覽只從工作區根目錄執行 node preview.mjs，管理員 4441、訪客 4442。使用隔離資料。檢查 375、768、1440px，明暗與系統模式、縮放切層、觸控、城市相簿開圖後返回。無法執行時說明阻礙，禁止另開伺服器。

P0 驗收後再進行 Mango UI。先盤點現有元件及共用樣式，維持使用者已確認的地圖行為。
