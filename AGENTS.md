# AGENTS.md

本文件提供 coding agent 在此 repository 工作時所需的專案規範。

## 專案概覽

這是 Andy 的個人技術筆記與作品網站，使用 Docusaurus 3.10.2、React 18 與 Markdown 建立，正式網址為 `https://andywalking.tw/`。網站內容以繁體中文為主，涵蓋 React、Vue、JavaScript、TypeScript、工具鏈、測試與系統設計等主題。

原始筆記由另一個 Obsidian vault 管理，不存放在此 repository。這個 repository 只負責待發布文章、公開文章、網站程式碼與部署設定。

## 開發環境

- Node.js 18 以上
- pnpm 9.15.9
- `pnpm-lock.yaml` 是唯一的 lockfile source of truth
- 不要使用 npm 或 Yarn 安裝套件，也不要產生 `package-lock.json` 或 `yarn.lock`
- 更新依賴時應透過 pnpm 指令同步修改 `package.json` 與 `pnpm-lock.yaml`，不要手動拼湊 lockfile

## 常用指令

```bash
pnpm install --frozen-lockfile # 依照 lockfile 安裝依賴
pnpm start                     # 啟動開發伺服器與 hot reload
pnpm build                     # 建立 production build
pnpm check                     # 執行內容驗證與 CI 使用的 production build 檢查
pnpm validate:content          # 驗證文章 frontmatter、圖片路徑與圖片替代文字
pnpm serve                     # 在本機預覽 production build
pnpm clear                     # 清除 Docusaurus cache
pnpm swizzle                   # 客製 Docusaurus theme component
pnpm write-translations        # 產生翻譯檔案
pnpm write-heading-ids         # 產生 Markdown heading IDs
```

若變更文章、設定、元件或依賴，完成前至少執行一次 `pnpm build`。

## 主要目錄

- `docs/published/`：Docusaurus 唯一會建置的文件來源
- `docs/resources/`：參考資料，不會被網站建置
- `static/`：圖片、Logo、GIF、CNAME 等靜態資源；內容會完整複製到 build
- `src/pages/index.js`：首頁入口
- `src/components/HomepageFeatures/`：首頁個人介紹與社群連結
- `src/components/Giscus/`：文件留言功能
- `src/theme/DocPaginator/`：在文件分頁導覽後插入 Giscus
- `src/theme/BlogPostPage/`：Blog page 的 metadata 與 structured data 客製元件
- `src/css/custom.css`：全站樣式與明暗主題變數
- `docusaurus.config.js`：網站、文件、搜尋、語系與部署設定
- `sidebars.js`：從 `docs/published/` 自動產生側邊欄

## 文章發布規則

文章依主題放在 `docs/published/{category}/`。發布狀態由 frontmatter 控制：

```yaml
---
title: 具體且描述性的標題
description: 清楚說明文章的主要概念與涵蓋範圍
draft: true
---
```

- `draft: true`：待審核或暫不發布
- `draft: false`：正式發布
- 新文章預設先使用 `draft: true`
- 準備完成後才改為 `draft: false`
- 分類名稱、順序與收合狀態由各資料夾的 `_category_.json` 控制
- 個別文章順序可使用 `sidebar_position`

### Markdown 格式

- 檔案第一行必須是 `---`，前面不可有空行
- frontmatter 至少包含 `title` 與 `description`
- frontmatter 結束後空一行再開始正文
- 正文使用階層式標題：`#`、`##`、`###`、`####`
- 程式碼區塊標示正確語言，例如 `jsx`、`javascript`、`typescript`、`bash`
- 可使用 Docusaurus admonition，例如 `:::info`、`:::warning`
- 中文與英文、數字之間原則上保留空格，程式碼與專有格式除外

### 圖片與靜態資源

- 新圖片優先依文章或主題放入 `static/img/{topic}/`
- `static/img/example.png` 在 Markdown 中以 `/img/example.png` 引用
- 避免在 `static/` 根目錄新增 `Pasted image ...` 等無法辨識用途的檔名
- `static/` 會完整部署；加入檔案前確認內容適合公開，即使引用它的文章仍是 draft

## 網站設定

- 網站名稱：Andy Walking
- 正式網址：`https://andywalking.tw/`
- 預設語系：`zh-Hant`
- GitHub repository：`southAndy/note`
- 部署分支：`gh-pages`
- Algolia index：`andywalking-blog`
- 留言系統：Giscus，對應 `southAndy/note` 的 GitHub Discussions
- 程式碼高亮：Prism Night Owl Light / Night Owl

修改 Docusaurus theme override 前，先確認元件是 Docs 或 Blog 使用，避免把 Blog 元件的行為誤認為會套用到 Docs。

## 部署

Push 到 `main` 會觸發 `.github/workflows/deploy.yml`，以 Node.js 20 與 pnpm 9.15.9 建置並部署至 `gh-pages`。一般情況不需要手動部署。

緊急手動部署：

```bash
USE_SSH=true pnpm deploy
GIT_USER=southAndy pnpm deploy
```

自訂網域由 `static/CNAME` 保留。`andywalking.tw` 的 apex DNS 只能指向 GitHub Pages IP，否則可能導致 HTTPS 憑證驗證失敗。

## 依賴與安全性

- Dependabot 每週檢查 npm ecosystem，每月檢查 GitHub Actions
- Docusaurus 相關套件應維持相同版本，不要個別升級
- 升級依賴後執行 `pnpm audit` 與 `pnpm build`
- 不要為了消除間接依賴警告，未經驗證就加入跨 major 的 pnpm override
- Major upgrade 應先閱讀 release notes，確認相容性並完成 production build

## 變更原則

- 保留使用者尚未提交且與任務無關的變更
- 不要修改 `docs/resources/`，除非任務明確要求
- 不要把外部 Obsidian vault 或舊的 `docs/note/` 重新加入 repository
- 新增或修改公開文章時，確認沒有私人資訊、內部公司資訊或不應公開的圖片
- 提交前檢查 `git diff`，並保持每個 commit 聚焦於單一目的
