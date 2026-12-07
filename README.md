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

## 骨架約定

- `index.html`：`#game-title` 是標題掛點；`#start-actions` 是進主選單按鈕掛點；`#screen-start` 與 `#screen-menu` 是兩個畫面
- `js/app.js`：提供 `window.GrpShell.showScreen("start" | "menu")` 切換畫面，按鈕與過渡動畫交給 claude
- `css/app.css`：只有佈局與基本樣式
- `css/title.css`：自創標題字，只作用於 `#game-title`；正式名定了只需改標題文字
- `css/atmosphere.css`：開始畫面背景氣氛，只作用於 `#screen-start`

靜態站根目錄即為此 repo 根目錄，方便掛到 Cloudflare Pages 或 Workers Sites。
