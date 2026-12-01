# AI 學習知識庫擴充上架指南（3 步驟新增書籍／專題簡報）

本知識庫採**資料驅動（JSON-Driven）可擴充架構**，後續新增書籍（例如工作區已備妥之《一本書讀懂 Token》王平凡、或「得到：AI 學習圈」專題）無須重寫門戶前端，只需 3 步驟即可上架並自動納入全域關鍵字搜尋與 60 天金鑰保護：

## 步驟 1：製作麥肯錫 10 分鐘簡報與重繪 SVG
1. 將重繪後之零雜訊 SVG 圖解放入 `assets/svg/<book-slug>-fig-XX.svg`。
2. 複製 `decks/ai-learning-assistant.html` 為 `decks/<book-slug>.html`，替換 12–16 頁投影片（每頁保留 Action Title、8 大版型標籤、重繪 SVG 與三段式講稿 `data-note-*`）。
3. 保留 `../assets/js/auth-gate.js` 與 `../assets/js/deck.js` 引入，新簡報即自動繼承 **60 天強制輪替金鑰門禁** 與 10 分鐘計時器。

## 步驟 2：登錄至書目清冊 `data/library.json`
在 `data/library.json` 的 `books` 陣列中，將對應預留席位（例如 `ai-002`）的 `status` 改為 `"published"`，並填妥：
- `deckUrl`: `"decks/<book-slug>.html"`
- `coverSvg`: `"assets/svg/<book-slug>-fig-01.svg"`
- `slidesCount`、`svgCount`、`modules` 與 `coreThesis`。

## 步驟 3：同步追加檢索條目至 `data/search-index.json`
將新簡報每一頁的 `title`、`summary`、`keywords` 與 `url`（含 `#slide-X` 錨點）加入 `data/search-index.json`，即可在首頁全域搜尋框中即時命中並直跳指定投影片頁碼。

完成後執行 `git add . && git commit -m "feat: add <book-slug> briefing" && git push`，GitHub Pages 即自動更新上線。
