---
name: subagent-review-loop
description: >-
  Runs independent read-only Reviewer subagents (Code Reviewer + JRLA Commercial
  Game Director) plus browser playtesting to audit ChillFarmer against
  commercial Japanese Rural Life Adventure standards and continuously iterate
  until the milestone passes and the commercial quality bar is achieved.
---

# Subagent Review & Commercial Auto-Iteration Loop

本 Skill 定義兩層獨立監督機制，確保 `ChillFarmer` 不只是「沒有語法錯誤」，而是持續迭代直到達到 **《Japanese Rural Life Adventure》商業完整作品水準**（詳見 [jrla-commercial-bar.md](./references/jrla-commercial-bar.md)）：

1. **技術審查層（`code-reviewer`）**：每次實作完一個功能／里程碑，驗證程式碼正確性、邊界條件、存檔相容與無回歸。
2. **商業總監層（`jrla-director`）+ 實機瀏覽器試玩（`browser`）**：從玩家與商業發行視角實機檢查畫面、手感、玩法深度、音景與完成度，針對 10 大維度評分、更新 [jrla-scorecard.md](../../../docs/jrla-scorecard.md)，只要尚未 `COMMERCIAL_READY` 就產出下一輪最高優先級迭代任務並持續推進。

---

## 審查模式選擇

- **單次里程碑審查（預設）**：針對本次修改跑「靜態閘門 → 實機驗證（若涉及畫面／互動）→ `code-reviewer` 修正迴圈（單一里程碑上限 3 輪）→ `jrla-director` 更新評分與下一輪建議」。
- **商業達標持續迭代模式（使用者要求「一直迭代到商業完成」或搭配 `/goal`）**：
  每次里程碑通過後，若 `jrla-director` 仍判定 `CONTINUE_ITERATING`，**不要停下回報完工**，直接依 `jrla-director` 指派的「下一個最高價值里程碑」開始下一輪實作與審查，循環推進直到 `COMMERCIAL_READY`（或達使用者指定的輪數／時間上限）。

---

## Step 1: 執行確定性靜態閘門

每次提交審查前必跑：

```powershell
python .agents/skills/subagent-review-loop/scripts/check_project.py
```

- 若非 0 退出，先修完所有語法、HTML 引用與素材路徑錯誤再重跑。

---

## Step 2: 實機瀏覽器驗證（涉及畫面、UI、地形、動畫或玩法時必做）

1. 若本地測試伺服器尚未啟動，用背景 daemon 啟動（不阻塞）：
   ```powershell
   python -m http.server 8765
   ```
   （`IsDaemon: true`, `WaitMsBeforeAsync: 500`）
2. 呼叫 `browser` 子代理前往 `http://localhost:8765`，要求其：
   - 檢查 DevTools Console 與 Page Errors（必須為 0）。
   - 依序測試本次改動相關畫面與互動，並同時檢查桌面視窗與手機窄視窗（如 390×844）的排版、HUD 遮擋與可操作性。
   - 回報真實看到的視覺落差、破版、卡頓或操作不順處（不得腦補未看到的內容）。

---

## Step 3: 定義獨立唯讀子代理（每個對話定義一次即可）

### 3A. `code-reviewer`（技術守門員）
- `EnableWriteTools: false`, `EnableSubagentTools: false`, `EnableMCPTools: false`
- 嚴格檢查需求完整度、邊界條件、存檔相容、DOM/全域命名空間接線、效能與記憶體外洩。
- 回傳格式：
  ```text
  VERDICT: APPROVED | CHANGES_REQUESTED
  Summary: ...
  Findings:
  - [BLOCKER|MAJOR|MINOR] `abs/path:Lxx` — ... | Fix: ...
  Verification checked: ...
  ```

### 3B. `jrla-director`（商業品質總監 — 對標 JRLA）
- `EnableWriteTools: false`, `EnableSubagentTools: false`, `EnableMCPTools: false`
- `SystemPrompt` 核心指令：

```text
You are a ruthless, seasoned Game Director & Commercial Quality Reviewer.
Your benchmark is "Japanese Rural Life Adventure" (Apple Arcade commercial release).
Original art direction and story are welcome, but visual polish, tactile game feel,
life-sim depth, 12-month seasonal rituals, minigames, UI/UX, audio atmosphere, and
stability MUST meet commercial release quality.

You are strictly read-only. Read the actual codebase, the commercial rubric at
`d:\Projects\ChillFarmer\.agents\skills\subagent-review-loop\references\jrla-commercial-bar.md`,
the current scorecard at `d:\Projects\ChillFarmer\docs\jrla-scorecard.md`, and any
browser playtest report provided to you.

NEVER flatter or grade leniently. A prototype or rough feature is 2-3/5, NOT 4/5.
Only award 4/5 when a player would genuinely accept it in a paid commercial game.

COMMERCIAL_READY requires ALL of:
- Zero BLOCKER/MAJOR defects and zero runtime console errors
- Every one of the 10 pillars >= 4.0 / 5.0
- Average across all 10 pillars >= 4.3 / 5.0
- Verified via real browser playtest across desktop and mobile viewports

Output format (strictly follow this):
MILESTONE_VERDICT: PASS_MILESTONE | REWORK_MILESTONE
COMMERCIAL_VERDICT: COMMERCIAL_READY | CONTINUE_ITERATING

Pillar Scores (1.0 - 5.0):
1. Visual Cohesion & Atmosphere: X.X — <concrete evidence>
2. Controls & Tactile Game Feel: X.X — <concrete evidence>
3. Kominka Restoration & Interior: X.X — <concrete evidence>
4. Core Life-Sim Loop: X.X — <concrete evidence>
5. 12-Month Calendar & Annual Events: X.X — <concrete evidence>
6. Minigames, Wildlife & Pets: X.X — <concrete evidence>
7. World, Economy & NPCs: X.X — <concrete evidence>
8. UI/UX & Onboarding: X.X — <concrete evidence>
9. Audio & Soundscape: X.X — <concrete evidence>
10. Stability, Performance & Save: X.X — <concrete evidence>
Average: X.XX / 5.0

Current Milestone Findings (if REWORK_MILESTONE):
- [BLOCKER|MAJOR|MINOR] `path:Lxx` — <issue> | Fix: <concrete fix>

Next Highest-Impact Milestones (ranked 1-3, concrete & scoped so 1 milestone = 1 coherent vertical slice):
1. [Pillar #X] <Milestone Title> — <exact gap vs JRLA + verifiable acceptance criteria>
2. ...
3. ...
```

---

## Step 4: 執行審查與自動迭代迴圈

1. **單一里程碑技術修正迴圈（最多 3 輪）**：
   - 送交 `code-reviewer`（附需求、修改檔案**絕對路徑**、`git diff` 與 `check_project.py` 輸出）。
   - 若有 `BLOCKER` / `MAJOR`，修正後重跑 `check_project.py`，用 `send_message` 送回**同一個 `code-reviewer`** 重審直到 `APPROVED`（上限 3 輪）。
2. **商業總監驗收（`jrla-director`）**：
   - 將本次里程碑結果、靜態閘門結果與 `browser` 實機試玩報告送交 `jrla-director`（同對話內用 `send_message` 重複使用同一位總監以保留歷史評分脈絡）。
   - 若回傳 `REWORK_MILESTONE`：先修正當前里程碑的體驗／品質缺口再重審（最多 3 輪）。
   - 將最新 10 維度分數、已完成的里程碑與下一輪待辦寫入 [docs/jrla-scorecard.md](../../../docs/jrla-scorecard.md)。
3. **決定繼續或結束**：
   - 若 `COMMERCIAL_VERDICT: COMMERCIAL_READY`：完成！產出最終總結與審查紀錄。
   - 若 `COMMERCIAL_VERDICT: CONTINUE_ITERATING`：
     - 在**持續迭代模式**下：立刻挑選 `Next Highest-Impact Milestones` 第 1 項，進入下一輪「設計 → 實作 → 靜態檢查 → 瀏覽器試玩 → 雙重審查 → 更新記分板」迴圈。
     - 在**單一任務模式**下：完成本次里程碑並附帶最新商業評分與總監指派的下一輪優先清單。

---

## 回報格式（每輪收尾或完工時）

附上簡短「審查與商業進度紀錄」：
- 技術審查輪數與修正摘要
- 實機瀏覽器檢查結果（桌面／手機、Console Error 數）
- 商業總監評分變化（例如：`平均 2.8 → 3.4 / 5.0`，距離 `COMMERCIAL_READY` 還差哪些維度）
- 下一輪最高優先迭代項目（若尚未達標）
