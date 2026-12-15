# ChillFarmer 專案開發與商業級自動審查規則

## 專案北極星目標
- **商業品質對標**：以《Japanese Rural Life Adventure》完整商業版為驗收基準（可採原創美術與劇情，但畫面打磨、操作手感、古民家整修、生活循環、12 月年中行事、小遊戲、UI/UX、音景與穩定度必須達商業發行水準）。
- **品質量尺與進度追蹤**：
  - 10 大商業維度評分標準：`.agents/skills/subagent-review-loop/references/jrla-commercial-bar.md`
  - 持續迭代記分板與里程碑佇列：`docs/jrla-scorecard.md`
- **達標條件（`COMMERCIAL_READY`）**：零阻斷缺陷與 Console Error、實機瀏覽器驗證通過（桌面與手機）、10 項維度全部 **≥ 4.0 / 5.0** 且總平均 **≥ 4.3 / 5.0**。

## 專案架構概要
- 純前端靜態網頁遊戲（HTML5 Canvas + Web Audio API），無打包工具。
- 腳本透過 `index.html` 的傳統 `<script>` 依序載入並掛載於 `window.ChillFarmer` 命名空間：
  `icons.js` → `data.js` → `audio.js` → `world.js` → `terrain.js` → `sprites.js` → `state.js` → `ui.js` → `game.js`。
- 修改 JS / CSS 後，若需避免線上部署（GitHub Pages）快取舊檔，記得視需要更新 `index.html` 的 `?v=` 版本參數。
- 修改存檔結構（`js/state.js`）時必須保持對舊版 `localStorage` 存檔的向下相容。

## 強制獨立子代理審查與持續迭代（Auto Review & Commercial Gate）
完成任何**非瑣碎的程式碼實作、功能開發、重構、美術/UI 調整或 Bug 修復**後，在向使用者回報「已完成」之前，**必須**啟用並完整執行 Skill：
`.agents/skills/subagent-review-loop/SKILL.md`

### 例外（可跳過審查）
- 純問答、程式碼解說、文件查詢。
- 單行錯字修正、純註解修改、純文件文字微調。
- 使用者明確指示「跳過審查」或「不用 review」。

### 執行原則
1. 先執行 `python .agents/skills/subagent-review-loop/scripts/check_project.py` 通過靜態閘門。
2. 涉及視覺、排版、地形、動畫或玩法互動時，必須啟動本地伺服器並派 `browser` 子代理進行實機瀏覽器驗證（檢查 Console Errors 與桌面／手機視覺）。
3. 透過獨立唯讀的 `code-reviewer` 審查程式碼正確性（有 `BLOCKER`/`MAJOR` 必須修到 `APPROVED`，單里程碑上限 3 輪）。
4. 透過獨立唯讀的 `jrla-director` 對標《Japanese Rural Life Adventure》10 大商業維度評分，並同步更新 `docs/jrla-scorecard.md`。
5. 當使用者要求「持續迭代到商業達標」（或搭配 `/goal`）時，只要 `jrla-director` 判定仍為 `CONTINUE_ITERATING`，不得提前宣告完成，應直接依記分板下一項最高優先級里程碑繼續迭代，直到 `COMMERCIAL_READY`。
