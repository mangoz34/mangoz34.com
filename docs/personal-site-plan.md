# mangoz34.com｜個人網站改版計畫

> 歷史提案，已封存。現行方向請見[個人網站下一版](personal-site-next.md)。下方連結指向提案當時的版本。

提案，尚未實作。沿用現在的黑底、金黃色、左側個人卡和右側分頁。這次想改的是，點進來第一眼可以看到 Jerry 最近拍了什麼、寫了什麼。想看履歷的人，從 About 點一次就能開 PDF。

這份提案調整了[原 V2 計畫](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/docs/v2-refactor-plan.md)的首頁順序與視覺方向。保留可分享的網址、靜態內容和低維護成本。先不換字體、重畫版面、加淺色主題或升級框架。

## 先看首頁

桌面版示意。中括號代表要填入的真實內容。

```text
╭─────────────────╮  ╭────────────────────────────────────────────╮
│                 │  │ Home          Home  Photos  Notes  About    │
│   [現有頭像]    │  │ ━━━                                        │
│   Jerry Chung   │  │ Hi, I’m Jerry. I’m from Taiwan and live    │
│   Seattle, WA   │  │ in Seattle. I spent a semester in Tokyo.   │
│ ─────────────── │  │                                            │
│   Email         │  │ [              一張近照                  ] │
│   [社群連結]    │  │ [地點 · 年月]                    View album │
│                 │  │                                            │
╰─────────────────╯  │ Lately                                     │
                     │ [日期]   [一篇短文的標題]            Note  │
                     │ [日期]   [上次整理的相簿]            Album │
                     ╰────────────────────────────────────────────╯
```

英文開場草稿，發布前確認居住地與交換時間。若左側已寫 Seattle，可再短一些：

> Hi, I’m Jerry. I grew up in Taiwan. Here are some photos and a few things I’ve been working on.

只留自己平常會說的話。照片有地點和時間就夠了，不必每張都配一段感想。文章可以中英文混寫。

## 共用外框

### 01 · SiteShell — 沿用現有版面

- 將 [page.tsx](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/src/app/page.tsx) 的外框移到 [layout.tsx](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/src/app/layout.tsx)，讓各頁共用 Sidebar、Navbar 和內容區。合併目前兩層 main，只有右側內容隨網址替換。
- 沿用 [globals.css](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/src/app/globals.css) 的 Poppins、smoky black 背景、深灰漸層、圓角、陰影、金黃短底線和圖示。新頁面直接套用現有 card-style，清單用間距分隔。
- 保留現有淡入效果，減少動態模式下直接顯示。翻照片時只換圖片，外框不重播動畫。

### 02 · Sidebar — 個人卡

保留 [Sidebar](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/src/components/Sidebar.tsx) 的頭像、姓名、聯絡圖示和手機展開按鈕。名字下方放城市或一句近況，職稱與學歷移到 About。桌面維持 sticky，手機預設收合，展開後能直接寄信或開社群頁。移除空連結，確認 mailto 地址沒有多餘空格。

### 03 · Navbar — 分頁

沿用 [Navbar](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/src/components/Navbar.tsx) 的右上角桌面導覽與手機底部導覽。用 Next.js Link 取代 activePage，讓重新整理、複製網址與上一頁都有效。子頁也亮起所屬分頁，例如相簿內仍選中 Photos。

| 順序 | 網址 | 何時顯示 |
| --- | --- | --- |
| Home | / | 固定 |
| Photos | /photos | 第一個相簿發布後 |
| Notes | /notes | 第一篇文章發布後 |
| Playground | /playground | 有可看的作品後 |
| About | /about | 固定 |

五項在窄螢幕或桌面標題旁擠不下時，將 Playground 入口移至首頁近況和 About，保留完整名稱與點擊範圍。底部留出導覽列和手機安全區高度。

## Home

### 04 · Intro — 開場

從 [About](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/src/components/About.tsx) 拆出兩三句介紹。首頁拿掉 Services、Skills 輪播和履歷按鈕。若只有一句話，也不用再加標語補版面。

### 05 · FeaturedPhoto — 一張照片

手選一張最近喜歡的照片，點整張進入對應相簿。沿用現有圓角，保留原比例，直幅照限制高度並置中。下方一行小字放地點和月份。若封面已撤下，回退到最新公開相簿封面。沒有照片就略過。

### 06 · Lately — 最近更新

從相簿、短文、實驗共用的發布日期排序，取最新四筆。每列只有日期、標題與類型，整列可點。略過上方已展示的相簿與草稿。只有一筆就放一筆，零筆就隱藏標題。

## Photos

### 07 · AlbumList — 相簿目錄

替換 [Photo](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/src/components/Photo.tsx) 的施工頁。依拍攝年份分組，桌面兩欄、手機一欄。每本顯示手選封面、名稱、月份與張數。張數由照片清單計算。多年後補上東京交換照片時，目錄按拍攝年份歸檔，首頁按發布日顯示。

### 08 · Album — /photos/[slug]

頂端放返回相簿、標題與可省略的短記。照片依手動順序排列，橫幅可以獨佔一行，直幅可並排。先載入首屏圖片，其餘延後載入。保留寬高避免跳動。相機與鏡頭資料可選，公開圖片先移除 GPS 等敏感資訊。

### 09 · PhotoViewer — 看大圖

點圖開啟全螢幕檢視，顯示張數、上一張、下一張與關閉。支援方向鍵、Esc 和手機滑動。開啟時焦點留在視窗內，關閉後回到原縮圖與捲動位置。只有一張時隱藏翻頁控制。

## Notes

### 10 · NoteList — 筆記目錄

按年份列出日期和標題，不強制寫摘要、選分類或放封面。生活與技術文混排。可以從「交換結束後還會想吃的東西」或「這個網站改了幾次」這類小題目開始，題目僅供發想。

### 11 · Note — /notes/[slug]

沿用右側內容卡，正文縮到舒適行寬。支援段落、連結、圖片與程式碼，長程式碼在區塊內橫向捲動。文末可連到相關相簿。三行短文和長文使用同一個版型。

## Playground

### 12 · ExperimentList / ExperimentItem — 自己做的小東西

清單負責排序，每項只放名稱、一句「當時為什麼想做」、狀態和可用連結。可以收 Discord bot、照片色票工具、三地時鐘或舊版網站。還在試的可以附截圖，停更的標記 Archived。上線前逐項確認實際進度，不放空的 Demo 按鈕。

## About

### 13 · Bio / Timeline — 多聊一點

介紹在台灣、日本和西雅圖生活的經驗，可以各挑一件記得的小事。下方再沿用 [Resume](https://github.com/mangoz34/mangoz34.com/blob/14df2e16470e1f1217c10e268f80563ac627b156/src/components/Resume.tsx) 的時間軸樣式放精簡學經歷，技能可用一行文字帶過。研究細節與數字留給履歷。

### 14 · ResumeLink / ContactLinks — 履歷與聯絡

About 頁首放低調的 Resume (PDF) 連結，直接開啟核對過的履歷，省去長圖預覽。頁尾和 Sidebar 共用同一份聯絡資料。移除獨立 Contact 分頁、表單和地圖，手機收合側欄時仍能從 About 找到 Email。

### 15 · NotFound — 留下那隻貓

將 public/404cat.jpeg 搬到找不到頁面時顯示，附一個回首頁的連結。不存在的相簿、文章與草稿網址都回傳 404。

## 有空再玩

| 元件 | 最小可用版本 |
| --- | --- |
| Now | About 裡手動更新最近在聽、玩、看的東西，附更新日 |
| Places | 先列住過和去過的城市，連到相簿。想去的地方可另外列，資料夠多再畫地圖 |
| Uses | 相機、桌面設備、軟體、旅行用品，各寫一句用久後的感想 |
| RandomPhoto | 按一下換一張公開照片，保留回相簿入口 |
| Links | 朋友的網站和常回去看的網頁，附推薦原因 |
| Colophon | 歷代網站截圖、改版日期、字體和技術選擇 |
| Stats | 從公開相簿算照片和城市數量，不追蹤訪客 |
| Footer / Cat | 頁尾放西雅圖當地時間，點貓咪可以換表情 |
| Guestbook | 先評估垃圾留言、審核和刪除方式，再決定是否接後端 |

## 內容怎麼維護

第一版用本地靜態資料，沿用現有 Next.js 與 CSS Modules。以下是建議新增的位置。

| 位置 | 一次更新要做的事 |
| --- | --- |
| src/data/profile.ts | 改城市、簡介、聯絡方式或首頁精選照片 |
| src/data/albums.ts | 加入 slug、標題、拍攝月份、發布日、封面與照片清單。每張記錄路徑、寬高、替代文字 |
| public/photos/[slug]/ | 放經挑選、壓縮且適合公開的照片 |
| src/data/notes.ts | 新增標題、slug、發布日和正文。篇數多了再考慮 Markdown |
| src/data/experiments.ts | 加入標題、動機、發布日、狀態與連結 |

相簿、文章、實驗共用 publishedAt 和 draft。清單、詳情與首頁都從同一份公開資料讀取。草稿旗標無法保護 public 目錄中的檔案，私人照片不要放進去。

## 建議實作順序與驗收

- [ ] **第一輪，保留外觀。** 先截取現有手機與桌面畫面作對照。完成外框、Home、About、404。確認頭像、字體、卡片、導覽位置與選中色一致。沒有素材時只顯示可用入口。
- [ ] **第二輪，放一本真相簿。** 接上 Photos、首頁照片和 Lately。測試一張與多張、直幅與橫幅、鍵盤與觸控。從首頁進入相簿再返回，確認位置正確。
- [ ] **第三輪，有內容再開分頁。** 加入 Notes 和 Playground。測試長標題、中英混排、深層網址重整、草稿不可見，以及新增一筆資料後首頁自動更新。
- [ ] **每輪交付前。** 執行 npm run lint 和 npm run build。在 375、768、1024、1440px 寬度檢查導覽、標題與頁尾。用鍵盤走過所有連結，確認 PDF 與聯絡方式有效。
