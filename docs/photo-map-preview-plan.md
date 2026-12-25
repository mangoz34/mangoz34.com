# Photo Map 預覽與城市標示

2026-12-25 · 接續 [個人網站下一版](personal-site-next.md) 和已合併的 [PR #6](https://github.com/mangoz34/mangoz34.com/pull/6)。規劃基準為 `plan/personal-site-next` 的 `f4f1b76`。狀態為待開發。

## 交給 Antigravity 的指令

請讀完本文件、根目錄 AGENTS.md 和現行開發紀錄，確認遠端分支與工作區狀態。從最新的 `origin/plan/personal-site-next` 建立 `fix/photo-map-preview-city`，保留其他人的變更。完成下方第一階段、執行驗證、更新 docs/development-status.md，推送後向 **plan/personal-site-next** 發 PR。請附上 PR 網址、實測結果、可提供的前後對照圖及未驗證項目，交由 Codex 審查。不要自行合併、發布或更動正式資料。

## 第一階段，讓每張預覽照片顯示正確城市

[分群邏輯](../src/components/photography/mapClusters.ts) 會合併同國相鄰地區，保留主群名稱。[CityPreview](../src/components/photography/PhotoMap.tsx) 目前輪播整群照片時固定顯示同一個名稱。用[現有測試](../scripts/globe.test.mjs)的日本資料，總覽 Tokyo 群共八張。第五張 k1 來自 Kamakura，預覽仍顯示 Tokyo。這是依程式與測試資料推得的重現案例，尚未在瀏覽器實測。

1. 先新增失敗測試。從叢集的 cities 與各城市 frames 建立預覽項目，讓照片和公開城市名稱一起傳遞。保持原有順序，避免以原始 location、檔名或 GPS 推測城市。沿用現有測試能直接匯入的純函式，避免每個動畫幀重新建立資料。
2. 預覽圖、城市名與計數共用同一個索引。地圖上的群組名稱保持不變。城市列表與單城市圖釘也要顯示正確名稱。空資料不渲染圖片，切換預覽對象從第一張開始。保留三秒輪播、背景頁暫停與減少動態效果。
3. 地圖提示要讓訪客知道群組可放大、城市可開相簿。只在有可放大群組時顯示這段提示。保留載入、失敗和空資料文案。沿用 Mango UI，檢查長地名與計數在窄螢幕下的排版。
4. 維持 200 km、2.2×／4.5× 門檻、圖釘位置、點擊行為與網址。不要改動 Flight Log、首頁、資料庫、公開 API 或新增依賴。

## 驗收與審查

- [ ] 自動測試覆蓋 Tokyo 群第 1、5、7、8 張分別對應 Tokyo、Kamakura、Yokohama、Kumagaya。補測區域層、單城市、空集合及輸入順序不變。原先分群與縮放測試應繼續通過。
- [ ] 使用 Node 22.13+，按需 npm ci。執行 `node --experimental-strip-types --test scripts/globe.test.mjs`、`npx tsc --noEmit`、`npm run lint`、`npm run verify:release`（含 build）。列出跳過的測試及原因。
- [ ] 在隔離預覽使用測試資料。桌面滑入群組、等到第五張、移出後重進、縮放切層、鍵盤聚焦城市列表。手機點群組放大，再點城市進相簿，返回後核對地點和篩選。測 375、768、1440px、明暗與系統模式、減少動態效果。無法執行的項目明列待驗。
- [ ] Codex 對照 PR 實際差異、測試和 CI，確認無誤才合併回 plan/personal-site-next。阻擋問題交回原分支修正並重跑。

## 第二階段，依實測決定是否另開 PR

用相同預覽檢查高密度地區標籤重疊、觸控誤選和海岸線在不同主題下的辨識度。記錄視窗大小、縮放倍率、預期與實際點選結果。僅在能重現問題時另提修正，先保留現有分群半徑。演出內容待本人提供，正式發布另行處理。
