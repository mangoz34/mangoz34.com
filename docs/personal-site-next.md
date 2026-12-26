# Jerry 的個人網站，下一版

> **歷史提案，保留當時的驗收案例。** 下方勾選狀態只反映提案當時的進度。首頁現在以 Photography 和 Journal 為主，航班與推し活已移至 Journal。分享、Shuffle、城市與機場互連都已實作。
>
> [整合實作計畫](v2-refactor-plan.md)是目前的工作清單。先依 [Mango UI 的 PR 順序](v2-design-system-plan.md#implementation-order)統一複製連結與重試回饋，再做照片和相簿的分享預覽。Journal 與後台改進另列後續階段，[發布前驗收](v2-refactor-plan.md#phase-5-release-readiness)可同步進行。

提案起點為 `feat/mango-ui-about-v22` 的 `38028c4`。這份計畫安排訪客體驗的改動順序。照片發布與上線前檢查仍沿用[原有清單](v2-refactor-plan.md)。

我希望朋友打開首頁，看見一張喜歡的照片，順手多翻幾張，最後傳一張給我說「這裡我也去過」。第一輪先把這段體驗做好。

## 第一輪，首頁和相簿

### 1. 首頁少說幾句

在 [Home](../src/app/page.tsx) 試這版英文。先在手機上看首張照片出現的位置，再決定要不要留第二行。

> Hey, I’m Jerry.
>
> I live in Seattle. I write code and take photos.

- [ ] 保留社群連結和交錯排列的 Photography、Coding。拿掉開場標語、重複的興趣描述和頁尾自我總結。頁尾只留 About 連結。重構公告等原有發布檢查完成再撤。
- [ ] Photography 保留動態封面，入口用「Browse photos」。Coding 把 `while (curious)` 換成相簿實際使用的短程式片段，優先試 [galleryLayout.ts](../src/components/photography/galleryLayout.ts)，入口用「View projects」。片段若需要長篇說明就換一段。
- [ ] Coding 頁拿掉泛用開場白，讓 Selected Projects 提早出現。把 mangoz34.com 的簡介改成照片地圖的具體用途，附上可操作的地圖連結和原本的 GitHub 連結。
- [ ] 保留 About 雪地照下的玩笑。首頁不用再講一次學經歷。

驗收時，第一次來的人應能直接找到照片、作品和 About。兩個主入口在窄螢幕上都要看得清楚，程式片段不能撐寬頁面。

### 2. 先讓單張照片能分享

[PhotographyGallery](../src/components/photography/PhotographyGallery.tsx) 已處理地點網址和瀏覽器返回。[PhotoGallery](../src/components/photography/PhotoGallery.tsx) 管理開啟中的照片。先讓兩者共用選取狀態，再加 Shuffle。

- [ ] 確認公開 PhotoItem.id 在相簿改名和照片移動後仍穩定。分享網址採用 `/photography/?photo=<id>`，只帶公開照片 ID。保留既有的 `?place=`、`#gallery` 和 `#photo-map`。
- [ ] 在 [PhotoLightbox](../src/components/photography/PhotoLightbox.tsx) 加「Copy link」。複製成功後短暫顯示「Copied」，失敗時提供可選取的網址。
- [ ] 從相簿開圖時新增一筆瀏覽紀錄，換圖只更新這一筆。返回時還原原本的城市、相簿、版面、位置和焦點。外部連結直接開圖時，關閉後留在相簿。
- [ ] 等公開清單載入完成才判斷照片是否存在。已撤下或無效的連結顯示「Photo unavailable」並保留相簿。網路失敗沿用重試流程。

驗收時，在另一個未登入的視窗貼上連結，確認直接看到同一張。再測重新整理、上一頁、下一頁及撤下照片後的舊連結。

### 3. 隨手翻一張

- [ ] 在相簿工具列加一個小的「Shuffle」，兩種排列共用。抽選範圍限目前地點和相簿篩選後的公開照片。
- [ ] 沿用 Lightbox。每輪隨機排序，全部看過再重新洗牌，跨輪避免連續同一張。切換篩選就重置。零張或一張時隱藏 Shuffle，單張仍可分享。
- [ ] 隨機模式的上一張回到剛看過的照片。一般模式維持原順序。關閉後焦點回到 Shuffle。先保留既有方向鍵和滑動操作。

驗收時用三張照片走完一輪，複製第二張的網址。收件人能直接看到第二張，接下來依一般順序瀏覽。

## 第二輪，從航班逛到照片

[Flight Log](../src/components/globe/FlightLog.tsx) 目前的公開資料有航線和航班資訊，沒有旅行日期或行程 ID。同一座機場也可能只是轉機。先做城市連結，等有明確的行程資料再做旅行頁。

- [ ] 挑一個有公開照片的目的地，手動核對機場代碼與 Photo Map 地點 ID。在航班詳情試放「Photos in …」，連到現有的城市相簿。文案只說城市，避免讓人以為照片都拍於該次航班。
- [ ] 無照片、地點對應不確定或清單載入失敗時省略連結。多個機場可指向同一城市。只用公開城市資料。
- [ ] 實測手機從 About 進入城市相簿、開圖、返回到原航班。若要做單次旅行，再規劃由 Jerry 指定航段和相簿的方式，不從航班號推算日期。

## 後續兩個獨立小改版

### 4. 推し活 / Live Archive

先在 About 現有的推し活區塊試排幾場願意公開的活動。每列放日期、演出者、場地與可選的照片或貼文連結。依年份倒序，保留 Instagram 入口。只用本人提供的紀錄，資料不足就維持現況。檢查長日文團名、沒有照片的場次，以及 Instagram 無法載入時的閱讀體驗。

### 5. /versions

從頁尾放一個小連結。每版選一張可確認來源的首頁截圖，配上日期與一句當時改了什麼。先盤點舊截圖與 Git 歷史，區分公開版本和原型。缺圖的版本先略過。檢查手機上的截圖可放大，也看得清楚版本順序。

## 每輪怎麼收尾

- [ ] 每個編號獨立提交。沿用 [Mango UI](design-system.md)，第一輪不更動資料庫或引入依賴。
- [ ] 實作後跑 TypeScript、lint、建置與相關測試。相簿補上網址解析、篩選後抽選、跨輪去重和返回行為測試。
- [ ] 從工作區根目錄依工作區 AGENTS.md 在背景執行 `node preview.mjs`。用訪客 4442 和管理員 4441 檢查公開範圍。在 375、768、1440px 檢查明暗色、系統偏好、鍵盤、觸控與減少動態效果。
- [ ] 把實測結果記在[開發紀錄](development-status.md)。合併與發布另行確認。

## 本機成品

以上是最初的規劃清單。[驗證紀錄](development-status.md#personal-site-preview--planpersonal-site-next--2026-12-23-pst) 記載實作與測試範圍。分享和 Shuffle 一起交付。航班兩端都可以連到公開的城市照片。演出紀錄等有確實資料才顯示。歷代頁面用 Git 原始碼重繪，保留原始版本編號。

## 第二輪預覽

- [x] 首頁封面可直達單張照片。Coding 示範如何排列照片，使用正式相簿的函式。
- [x] Contact Sheet 依年份分段。Shuffle 關閉再打開會接續目前順序，切換相簿或地點時重設。
- [x] 照片、城市與機場可雙向瀏覽。只顯示公開資料能對應的城市與機場，不推算單次行程。
- [x] 手機直向瀏覽時，上一張和下一張按鈕移到照片下方。Site history 可放大檢視。
- [ ] 尚無本人提供的演出場次，推し活維持 Instagram 入口。正式發布與內容審閱另行處理。
