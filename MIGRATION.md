# 《並頁》遷移說明

此分支以 `meowmana/coread` 為閱讀與共讀基底，舊 Cloudflare Worker 正式站在驗收前保持不變。

## 私人部署

設定以下環境變數後，網頁與同源 API 會由瀏覽器 HTTP Basic Auth 保護：

```bash
export COREAD_PRIVATE_USER='xiaoxiao'
export COREAD_PRIVATE_PASSWORD='請使用長隨機密碼'
export ROOM_OWNER_KEY='另一組長隨機字串'
npm run build
npm start
```

密碼只放部署環境，不提交 Git。正式對外時必須使用 HTTPS。

## 身份

新瀏覽器的預設人類讀者為「笑笑」，AI 讀者為「沈聿」。使用者仍可在設定中更改。

## 資料遷移

1. 保留舊站 D1/R2，不刪除。
2. 將舊站資料匯出為 JSON；書籍項目須包含 `paragraphs`，註記可放在 `annotations`，回覆放在 `replies`。
3. 執行：

```bash
node scripts/migrate-bingye.mjs legacy-export.json ./data/coread.db
```

舊站 EPUB CFI 與 coread 段落座標不同。腳本以完整引文重新定位；找不到的註記會列出警告而不猜測位置。

## 授權

本衍生版本沿用 AGPL-3.0。網路服務使用者必須能取得實際運行版本的對應源碼。
