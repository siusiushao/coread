# Cloudflare 版本

這個目錄把 coread 前端接到 Workers + D1 + R2，不需要 Node 或 SQLite 主機。

目前 Worker 已提供書架、段落分塊、批註與回覆、瀏覽器真實分頁表、閱讀進度，以及原始書檔上傳到 R2。資料表使用 `coread_` 前綴，不覆蓋舊站資料。

## 本機／staging

```bash
npm install
npm run build
cd cloudflare
npx wrangler d1 migrations apply side-by-side-reading --remote
npx wrangler secret put WEB_TOKEN
npx wrangler deploy
```

正式站切換前必須補完並驗收 EPUB 解析、封面與圖片、目錄、匯出、備份、閱讀統計和 MCP；現階段不可取代舊正式 Worker。
