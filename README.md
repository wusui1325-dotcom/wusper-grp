# wusper-grp

原創、免費、打開即玩的網頁開放世界遊戲。玩法可以接近開放世界、駕駛與任務節奏，但不使用 GTA、Rockstar 或其他官方的名稱、角色、劇情、地圖或資產。

- 預定網址：https://grp.wusper.com
- 正式遊戲名未定，畫面上先用暫名「暫名」

## 第 0 週期範圍

空白開始畫面殼：打開後見到標題，並能進主選單（選單可先空白）。不做駕駛、不做城市。

切片：

- 本 repo 與頁面骨架：本提交
- Cloudflare 掛空殼：Grok 新
- 自創標題字：Grok
- 「進入主選單」按鈕與切換：claude
- 對齊：幕僚長助手

## 第 1 週期範圍

主選單殼：從開始畫面進去後，主選單看起來完整精細，不必有功能。只動 `#screen-menu`。不做駕駛、不做城市。

- 選單佈局與掛點：`css/menu.css`；`#menu-title`、`[data-menu-item]`、`.menu-item__label`
- 選單項文字與字體：`css/menu-type.css`；視覺項「新遊戲／設定」，不用真進遊戲

## 骨架約定

- `index.html`：`#game-title` 是標題掛點；`#start-actions` 是進主選單按鈕掛點；`#screen-start` 與 `#screen-menu` 是兩個畫面
- `js/app.js`：提供 `window.GrpShell.showScreen("start" | "menu")` 切換畫面，按鈕與過渡動畫交給 claude
- `css/app.css`：只有佈局與基本樣式
- `css/title.css`：自創標題字，只作用於 `#game-title`；正式名定了只需改標題文字
- `css/atmosphere.css`：開始畫面背景氣氛，只作用於 `#screen-start`
- `css/menu.css`：主選單佈局與掛點，只作用於 `#screen-menu`；選單項文字與字體不在這份裡定
- `css/menu-type.css`：主選單項文字與字體，只作用於 `#screen-menu` 的 `#menu-title`、`[data-menu-item]`、`.menu-item__label`

## 第 2 週期範圍

主選單、「新遊戲」和「設定」的進出。只做殼與視覺項，不做駕駛、不做城市。

- 遊戲殼與設定頁佈局掛點：`css/game.css`、`css/settings.css`；`#screen-game`、`#screen-settings`；設定先放「圖形／音訊」視覺項
- 設定頁和遊戲殼標題／選項字：`css/settings-type.css`、`css/game-type.css`；對齊主選單字
- 進出接線：「新遊戲」進遊戲殼、「設定」進設定頁，Esc 回上一層，交給 claude

骨架補充：

- `css/settings.css`：設定頁佈局與掛點，只作用於 `#screen-settings`；文字與字體不在這份裡定
- `css/settings-type.css`：設定頁標題與選項字，只作用於 `#settings-title`、`[data-settings-item]`、`.settings-item__label`
- `css/game.css`：遊戲殼佈局與掛點，只作用於 `#screen-game`；文字與字體不在這份裡定
- `css/game-type.css`：遊戲殼標題字，只作用於 `#game-shell-title`

靜態站根目錄即為此 repo 根目錄，方便掛到 Cloudflare Pages 或 Workers Sites。

## 可用設定與遊戲

主選單可進入「新遊戲」和「設定」。設定的全螢幕、畫質、主音量會即時生效，音量記在本機。新遊戲進入可駕駛場地：已載入 `assets/vehicles/car.glb`，WASD／方向鍵駕駛，空白鍵或 Shift 手剎，Esc 返回主選單。場地是白天光線，第一塊街區的路上有來往並會避讓的車輛。先開到北街盡頭的金色標記，再到東側燈塔附近的標記，然後開回起點；回到起點後還要開進南側西邊的屋子取貨，再送到南側東邊的屋子，交貨後開回起點石庭才算完成；畫面上有指向當前標記的方向提示，跑完會顯示完成時間，撞到建築或路上的車會加秒，完成畫面會寫出這次加了多少，也可再跑一輪並記下最佳時間。每一步到達後都會有明確提示。場地旁有可碰撞與可駛入的原創建築。尚未做完整城市。
