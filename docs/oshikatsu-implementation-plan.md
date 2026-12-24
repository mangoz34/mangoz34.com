# mangoz34.com · 推し活實作交接

> 給第一次接手的 agent。工作入口是 [About 的推し活區塊](https://mangoz34.com/about/#oshikatsu)。請先辨認手上的程式版本，再照本文完成第一版。正式站可能與手上的原始碼不同。

## 1. 要做出的體驗

Jerry 的個人網站以攝影和寫程式為主。About 目前包含生活照、飛行紀錄、推し活、求學經歷和聯絡方式。這個區塊想保留一件很私人的小事，讓人能從一場演出找到 Jerry 當天拍的照片。

訪客打開 `/about/#oshikatsu`，先看到「推し活」和 [@jcphotographh](https://www.instagram.com/jcphotographh/)。有本人確認可以公開的場次時，依年份往下看日期、演出者和場地。有個別貼文的場次可點進去看，沒照片的場次仍然能讀。Instagram 被封鎖、要求登入或沒有回應時，清單和直接連結仍然可用。

**第一版的交付範圍**是 About 內的靜態演出清單、沿用既有 Instagram 入口、資料驗證、測試和維護說明。目前沒有 Jerry 核准的場次。可以先完成全部程式與測試，正式資料保持空陣列。不要靠猜測補內容。

- 沿用英文介面和日文標題「推し活」。對 Jerry 的交付說明用繁體中文。
- 不增加主導覽項目、個人宣言、統計卡、粉絲等級、票根特效或自動播放。讓演出者的名字與照片自己說話。
- 不抓取 Instagram，不要求登入，不導入第三方小工具或新套件。沿用現有官方 profile iframe。
- 第一版不新增後台、API、D1 表、R2 物件、CMS、演出地圖或獨立路由。需要這些功能時另開範圍，見第 10 節。

## 2. 先確認拿到哪一個版本

Repository 為 [mangoz34/mangoz34.com](https://github.com/mangoz34/mangoz34.com)。工作區有多個同名舊目錄。正確的 Git 根目錄是工作區下的 `mangoz34.com/`，可看到 `src/app/`、`sites-worker/`、`drizzle/` 和 `package.json`。不要改平行的預覽副本、舊版或匯出目錄。

| 你看到的版本 | 核對方法 | 接下來做什麼 |
| --- | --- | --- |
| GitHub 文件分支 `docs/oshikatsu-handoff` | 從 [38028c4](https://github.com/mangoz34/mangoz34.com/commit/38028c4827fad74a100d8a5518baaace8ec7009e) 建立。About 已有推し活和 iframe，沒有 LiveArchive 或 shows.ts | 按第 5 節建立缺少的檔案。可獨立完成，不需拿到本機未推送的分支 |
| 本機 `plan/personal-site-next` | 已核對至 `548c0e9`。有 `src/app/about/LiveArchive.tsx`、`src/data/shows.ts` 和 `.live-archive` 規則 | 先看現有實作，補驗證、同日場次識別、細節和測試。不要再插第二個清單或 iframe |
| 其他分支或較新版本 | 搜尋下列符號並讀實際檔案。舊版文件可能寫著 `refactor/v2` | 若缺少整個 Flight log 或推し活區塊，先核對任務指定的基底，避免用舊 About 覆蓋新頁面 |

在 Git 根目錄執行下列唯讀檢查。先看工作區及專案的 AGENTS.md，再看套件腳本。

```sh
git status --short --branch
git log -5 --oneline
git remote -v
git branch -a
cat AGENTS.md
cat package.json
rg -n 'oshikatsu|oshi-title|oshi-preview|idolPhotography|jcphotographh|LiveArchive|live-archive' src
```

如果是另一台機器的新 checkout，需要先拿到這份文件的基底，可使用以下指令。已在 Jerry 的工作區就跳過 clone。文件分支是交接快照，實作請依任務指定基底另開功能分支。若本機已有新版，從該版分支出去可減少日後整合衝突。工作樹有其他人的進度時先保留，勿 reset、清檔或覆蓋。

```sh
git clone --branch docs/oshikatsu-handoff https://github.com/mangoz34/mangoz34.com.git
cd mangoz34.com
git status --short --branch
# 只在選好基底、工作樹乾淨且尚無同名功能分支時執行
git switch -c feat/oshikatsu-live-archive
```

若後續要把 GitHub 版整合回本機版，先對照兩邊的 About、資料型別和 CSS，只搬需要的差異。保留新版的航班篩選、城市相簿、照片分享、導覽和版本頁。不要整檔替換 About 或 globals.css。

## 3. 專案地圖與限制

| 檔案 | 需要知道的事情 |
| --- | --- |
| [專案規則](../AGENTS.md)、[README](../README.md) | 技術棧、部署邊界、驗證規範。Jerry 工作區的本機預覽規則優先於 README 一般開發指令 |
| [設計方向](v2-agent-handoff.md)、[設計計畫](v2-design-system-plan.md)、[開發優先序](v2-refactor-plan.md) | 先讀這三份，再核對 [設計系統](design-system.md) 和 [實測紀錄](development-status.md) |
| [About](../src/app/about/page.tsx) | Server Component。目標區塊在 `#flight-log` 後、School 前。原有 `idolPhotography` 是 profile 網址且以斜線結尾 |
| [全域樣式](../src/app/globals.css) | 搜尋 `.about-row`、`.oshikatsu`、`.oshi-preview`。新版另有 `.live-archive`。檢查後方 media queries 的覆寫 |
| [色彩與間距](../src/styles/tokens.css)、[排版](../src/styles/typography.css)、[佈局](../src/styles/layout.css)、[動態](../src/styles/motion.css) | 使用現有語意色彩、Geist 與 Geist Mono，維持明暗和系統三種模式 |
| [Next 設定](../next.config.ts)、[建置腳本](../sites-worker/build.mjs) | Next.js 15 App Router、React 19、TypeScript。靜態輸出 `out/`，再打包成 `dist/server/index.js`。不要編輯生成物 |
| [Worker](../sites-worker/index.mjs)、[照片型別](../src/data/photos.ts) | 站內照片及航班有自己的公開與管理界線。這次只需理解邊界，不用改這兩處 |
| [發行測試](../scripts/photo-release.test.mjs)、[Worker smoke tests](../scripts/worker-smoke.test.mjs) | 使用隔離資料驗證公開頁和權限。不要把私人帳號或線上資料庫帶入測試 |

**關鍵限制**　About 會在建置時產生 HTML。變更靜態場次之後要重新建置才能看見。即使在畫面上隱藏某筆資料，Git、建置輸出或原始碼仍可能留有內容。只有可公開資訊能放進資料檔。不要把私人場次放進 repo 再加 `published: false`。

## 4. 畫面與互動規格

### 桌面

沿用 About 的兩欄。左欄放日文標題、可選的一行英文「My concert photos」和帳號連結。右欄先排年份和清單，再接原本的 Instagram profile。第一版保留右欄現有最大寬度 540px。以下方括號是欄位名稱，不是網站文案或活動資料。

```text
推し活                      [YYYY]
My concert photos           [MM.DD]   [演出者] ↗       [場地]
@jcphotographh ↗                       [場次名，可省略]   [城市，可省略]
                             ──────────────────────────────
                             [MM.DD]   [演出者]          [場地]

                             [較早的年份]
                             [場次列…]

                             [現有 Instagram profile]
```

### 手機與無障礙

- 目前 About 在 650px 以下改成單欄。閱讀順序為標題、帳號、清單、Instagram、School。頁面不應橫向捲動。
- 右欄可用寬度不足時，日期在左，演出者、場次名、場地及城市在右依序換行。優先以清單容器寬度判斷。現有 `.oshi-preview` 已有 `container-type: inline-size`。注意 651–800px 的兩欄頁面，右欄可能比手機還窄。
- 日期使用 `<time dateTime="YYYY-MM-DD">`，顯示 `MM.DD`。標題用 `h2 lang="ja"`、年份用 `h3`、每年一個 `ul`。DOM 順序和畫面一致。
- 無連結就顯示普通文字，不出現箭頭、空按鈕或可點樣式。有連結時只讓演出者或明確的文字連結可點，避免整列變成巢狀連結。
- 連結有可見底線和鍵盤焦點。箭頭裝飾加 `aria-hidden="true"`。若同一藝人出現多次，連結可讀名稱應帶日期與場次。新分頁沿用 `target="_blank" rel="noopener noreferrer"` 並讓讀屏者知道會開新分頁。
- 演出者原名保留日文、中文、大小寫及標點。不要自動翻譯、縮寫或用省略號藏起必要資訊。支援長英文無空格、全形符號、多人團名。使用 `minmax(0, 1fr)`、`min-width: 0` 和 `overflow-wrap: anywhere`。
- 保留原有留白與細分隔線。日期使用等寬字，場地用 `--muted`，芒果色只用在互動提示。不要使用大量膠囊、陰影或動畫。

### 各種資料狀態

| 狀態 | 預期 |
| --- | --- |
| 0 場 | LiveArchive 回傳 null。保留標題、帳號和原 iframe。不要空年份、空白分隔線、Coming soon 或空清單說明 |
| 1 場 | 一個年份、一列，不做分頁或篩選 |
| 多年 | 年份從新到舊，各年內日期也由新到舊 |
| 同天同團同場地 | 午場、晚場分成兩筆。可用場次名區分，不能被 React key 或去重邏輯吃掉 |
| 有場次沒有貼文 | 仍列出演出資訊，不自動連到帳號首頁冒充單場貼文 |
| Instagram 被擋 | 主內容和直接帳號連結仍在。無需等 iframe 載入才畫清單，不要用跨網域 iframe 的 load 事件推斷貼文存在 |
| 未提供場地 | 維持現有 venue 必填。先向 Jerry 確認，無法確認的資料不要自行推測。若日後決定允許只顯示城市，再調整契約與測試 |

## 5. 建議實作順序

### A. 整理資料契約

檔案為 `src/data/shows.ts`。本機版已有 `date`、`artist`、`venue`、`href?`。下列是為處理重複場次而建議的目標型別，尚未全部實作。若已有真實紀錄，先保留原值並逐筆遷移。

```ts
export interface Show {
  id: string;
  date: string;
  artist: string;
  venue: string;
  title?: string;
  city?: string;
  href?: string;
}

export const shows: readonly Show[] = [];
```

| 欄位 | 規則 |
| --- | --- |
| id | 短且固定的公開識別碼，建議小寫英數加連字號，全清單唯一。可採人工指定流水號。不可使用票號、訂單編號、私人帳號或陣列 index |
| date | 公演所在地的當地日曆日，固定 YYYY-MM-DD。檢查格式及真實日期。不要用瀏覽器時區把日期轉成前一天 |
| artist | 演出者或團體的公開名稱，去掉首尾空白後不可為空 |
| venue | 經確認可公開的場館名稱。不要填座位、入場序號、飯店或私人集合點 |
| title | 選填，演出名稱或場次，例如午場、晚場。若同日同團同地有兩場，請提供能分辨兩場的字樣 |
| city | 選填，只放公開城市層級。不推測私人行程，不附座標 |
| href | 選填，僅使用 Jerry 提供且允許公開的該場照片或貼文網址。第一版優先支援 Instagram 貼文與 Reel |

連結建議在建置時用 URL 解析。外部網址只接受 https，主機精確比對 instagram.com 或 www.instagram.com，路徑接受單一 `/p/<shortcode>/` 或 `/reel/<shortcode>/`。拒絕帳密、非預設埠、協定相對網址、假冒子網域和可執行協定。清除追蹤參數與 fragment。若 Jerry 另外提供其他平台連結，另行明列允許的格式並加測試。不要在建置時向 Instagram 發網路請求。

### B. 寫可單獨測試的整理函式

建議放在 `src/app/about/showArchive.ts`，只處理資料。用 `import type` 引用 Show，方便專案現有的 Node 測試直接載入 TypeScript。可採用下列輸出契約。

```ts
type ShowYear = { year: string; entries: readonly Show[] };
function groupShows(input: readonly Show[]): ShowYear[];
```

1. 逐筆驗證必要欄位、唯一 id、日期與連結。建置時發現錯誤要指出哪個索引或 id、哪個欄位，避免把整筆內容記入 log。
2. 用格式檢查加日曆檢查排除不合法日期，例如非閏年的 02-29、04-31、月份 13。呈現時直接切分已驗證字串，避免時區轉換。
3. 複製輸入後依日期降冪排序。同日維持來源順序，由編輯者決定午晚場排序。不要修改傳入陣列，也不要用日期、團名與場地組合自動刪除場次。
4. 走訪排序結果一次，依日期前四碼附加到年份群組。空輸入回傳空陣列。無需 React state、日期套件或執行期請求。
5. 建議把 href 正規化與日期檢查分開成小函式。測試直接呼叫正式程式使用的函式，避免複製一份排序演算法在測試中。

### C. 接入 About

1. 建立或修改 `src/app/about/LiveArchive.tsx`，使用 Server Component。可讓上層傳入 `entries: readonly Show[]`，也可保留既有靜態 import。用 `groupShows` 取得年份，沒有場次就直接回傳 null。
2. 在 `src/app/about/page.tsx` 的 `#oshikatsu` 區塊內，將清單放在右欄 iframe 前面。本機版已完成這個位置。保留原本的 `id="oshikatsu"`、`aria-labelledby="oshi-title"` 及 `id="oshi-title"`，避免外部書籤失效。
3. 維持 `idolPhotography = "https://www.instagram.com/jcphotographh/"` 作為單一來源。iframe 網址在這個值後面加 `embed/`。保留 title、lazy loading、no-referrer、540 × 586 的初始尺寸與原有容器比例規則。全頁只放一個 profile iframe。
4. 使用 `show.id` 作為列的 key，`year` 作為年份的 key。顯示順序遵守第 4 節。React 直接輸出文字，勿注入第三方 HTML。每筆只顯示有值的欄位，避免孤立的點、括號和箭頭。
5. 如果使用新的 CSS Module，將舊的 `.live-archive` 規則一併整理，避免同時維護兩套。不要改全站的 `.about-row li`，它也影響 School。若把清單從 iframe 容器拆出，保留負責 iframe 高度計算的獨立容器。
6. 讓沒有 JavaScript 的訪客也能閱讀已建置的年份與連結。不要為了清單把整個 About 改為 Client Component。

### D. 交給 Jerry 的維護步驟

在文件裡說明一次新增、修改、撤下的流程。可用以下空白表向 Jerry 收集資料，缺資料時先交付空清單版本。不要將草稿或未公開的回覆複製進 Git。

| 公演當地日期 | 演出者 | 公開場地 | 場次名 | 城市 | 個別公開貼文 | 同意顯示的欄位 |
| --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |  |

- 新增時只抄已確認欄位，指定穩定 id，執行測試和建置後預覽。
- 修改場地拼字或補貼文時沿用 id。若貼文失效，移除 href 即可保留該場文字。
- 撤下整場時從公開陣列刪除，重新建置並走正常發布流程。已提交的歷史版本仍可能保留舊文字，因此第一版只收確認可公開的資料。

## 6. 測試計畫

在 `scripts/show-archive.test.mjs` 使用現有的 `node:test` 和 `node:assert/strict`。測試檔可以放明確的合成資料，正式 shows 陣列不能放測試列。新增測試後把它接入 [package.json](../package.json) 的 `verify:release`，保留該分支原有測試。

| 案例 | 核對內容 |
| --- | --- |
| 空陣列 | 無分組。建置後 About 仍有推し活、帳號連結、唯一一個 iframe，沒有空 archive |
| 跨年亂序 | 年份、場次降冪排序，來源陣列沒被改動。可凍結測試輸入 |
| 同日重複 | 兩個不同 id 均保留，同日順序穩定。相同 id 明確報錯 |
| 日期 | 接受合法閏日，拒絕無效日、非補零日期與含時間字串。時區切換後顯示不變 |
| 缺少欄位 | 拒絕只有空白的必填文字。選填欄位空白時不渲染空元素 |
| 外部連結 | 測試合法貼文、Reel、去追蹤參數、無 href、錯誤主機、帳密、非 https 與協定相對網址 |
| 內容安全 | 帶引號、&、尖括號、特殊日文標點的名稱只顯示為文字，不生成額外標籤 |
| 版面 | 單場、跨年、多場、長團名、長場館、純英文無空格。日期欄不變形，下一列不被遮住 |
| 第三方失效 | 瀏覽器封鎖 Instagram 後清單可讀，帳號連結能聚焦。若未實際連線驗證，明確寫出 |
| 回歸 | Flight log、School、Say hi、履歷連結、其他頁面導覽和佈景切換正常。訪客看不到管理員入口 |

有資料版可在隔離測試中把合成資料傳給相同的元件，檢查輸出的 HTML。若以瀏覽器暫時注入測試內容，只能算版面驗證，不能代替真正的排序及渲染測試。驗收截圖標明示意，交付前再檢查 production build 未含測試名稱、連結或假場次。不要公開發布測試資料。

## 7. 建置、預覽與檢查

CI 使用 Node 22。若用 Node 22，依專案 README 採 22.13 以上的修補版本，以支援內建 SQLite。先看 `package.json`。已有可用依賴就沿用，需要安裝時才在 Git 根目錄執行 `npm ci`。

```sh
# 在 mangoz34.com/ 執行。第一行在建立新測試後才適用
node --experimental-strip-types --test scripts/show-archive.test.mjs
npx tsc --noEmit
npm run lint
npm run verify:release
git diff --check
git status --short --branch
```

`verify:release` 已包括 `npm run build`。若該分支未把 smoke tests 放入 verify 腳本，建置後再執行 `node --test scripts/worker-smoke.test.mjs`。沒有舊版 Worker 時，rollback 測試可能跳過，要分開報告 passed、failed 與 skipped。不要把本機測試寫成已驗證正式託管環境。

### Jerry 工作區的預覽方式

`preview.mjs` 位於 Git 根目錄的上一層，是工作區工具。它固定讀取旁邊 `mangoz34.com/` 的最新建置。若使用另一個 worktree，先確認預覽實際載入的是哪個目錄。

```sh
# 剛才的建置已完成，現在回到工作區根目錄
cd ..
node preview.mjs &
```

- [訪客推し活](http://127.0.0.1:4442/about/#oshikatsu) 與 [管理員推し活](http://127.0.0.1:4441/about/#oshikatsu) 由同一程序提供。推し活第一版皆顯示相同公開清單。
- 從首次啟動起 10 分鐘自動結束，重複執行會沿用現有程序。不要自動重啟、遞增埠號或另開臨時伺服器。
- 若已有程序而要載入新建置，先檢查 [預覽狀態](http://127.0.0.1:4441/__mango_preview_status) 的 PID、回應標記與兩個埠，確認是本工作區預覽後才停止該 PID，再用同一指令開啟。不要停止占用埠的其他服務。
- 純 GitHub checkout 可能沒有父層工具。此時可繼續完成程式、單元測試、建置與 Worker 測試，檢查 `out/about/index.html`。將互動預覽列為待驗證，勿假設在別的目錄啟動的服務能讀到本分支。
- 產物檢查可用 `rg -o 'id="oshikatsu"|id="oshi-title"|jcphotographh/embed/|aria-label="Live archive"' out/about/index.html`。空清單不應有 Live archive。核對 iframe 只計實際 DOM，Next 的序列化內容可能重複出現字串。

### 手動驗收矩陣

1. 手機寬度 320、375、390px，橫向 700×320。檢查長字串、日期、場館換行與 iframe 不溢出。
2. 500/501、650/651px 兩側和 768px，特別檢查右欄實際寬度與既有 About CSS 的交互影響。
3. 桌面 1280 或 1440px。檢查兩欄對齊、年份留白和下一段 School 的間距。
4. 切換 light、dark、system，重新整理確認偏好仍在。開啟 reduced motion。鍵盤 Tab 和 Shift+Tab 走過帳號、場次、iframe、School 後的連結。Enter 開啟正確目標，焦點可見。
5. 直接貼上帶錨點的網址，從其他頁連入、返回、重整。上方 Flight log 非同步載入後，標題仍能找到。必要時處理版面位移，避免使用固定秒數強制搶回捲動。
6. 驗證空狀態和有資料狀態。網路慢、封鎖 Instagram、未登入的狀態分開記錄。模擬裝置不能直接記成真機測試。

## 8. 建議提交切分

| 提交 | 改動 | 可獨立檢查的結果 |
| --- | --- | --- |
| 1 | 資料契約、驗證、分組、單元測試 | 空資料合法，無效資料可定位，同日場次保留 |
| 2 | LiveArchive、About 接入、局部 CSS | 能以實際元件驗證桌面與手機。既有 profile 入口仍可用 |
| 3 | Worker 回歸測試、維護流程、設計與驗證紀錄 | 檢查提交範圍，寫明資料來源、未驗證部分與下一步 |

更新 [design-system.md](design-system.md) 和 [development-status.md](development-status.md)。請勿提交 `out/`、`dist/`、私人資料、測試截圖中的個資或無關格式化修改。不要自行合併 main、觸發 Pages 或發布 Sites。GitHub 分支與正式站是分開的。

## 9. 完成交接前逐項核對

- [ ] 已說明使用哪個基底，以及原本有無 LiveArchive。
- [ ] About 只有一個 `#oshikatsu`、一個日文標題、一個 Instagram profile iframe。
- [ ] 有資料時訪客能從指定場次找到正確貼文。無資料時保留原有入口。
- [ ] 已完成排序、同日、日期、連結、空狀態和長文字測試。若未完成，列出缺口。
- [ ] 已確認正式資料只有 Jerry 同意的項目。沒有資料就明確告知為空。
- [ ] 手機與桌面無橫向溢出，深色和淺色可讀，鍵盤焦點可見。
- [ ] 已記錄建置、TypeScript、lint、測試結果與跳過項目。工作樹只含本次範圍。
- [ ] 回覆 Jerry 時附上分支、commit、預覽入口、可持續查看的截圖或檔案，以及是否已發布。

## 10. 後續選項，先不併入第一版

**站內照片連結**　新版支援 `/photography/?photo=<public-id>`，舊基底未必能解讀，先查 `src/components/photography/PhotoGallery.tsx`。若將來支援，使用公開照片 id 並實測未登入視窗、撤下後的失效狀態與返回行為。不要拿可變的相簿名、管理員 albumKey 或原始媒體 URL 當永久連結。

**後台管理**　如果 Jerry 希望之後不改程式就能加場次，再參考 `sites-worker/admin/flights.html`、`flights.js`、`sites-worker/index.mjs` 與 Drizzle 現有遷移方式，另立資料表與 API 計畫。需要先決定公開欄位、草稿、排序、撤下、刪除、授權、匯入和回退流程。特別注意航班日期目前是私密欄位，演出日期需要獨立的公開同意。

**活動地圖與旅行**　只能用 Jerry 明確提供的公開城市。不能根據航班、EXIF、時間接近或同一城市自動聲稱某張照片屬於某場活動。若要連結，讓本人逐筆指定關係。
