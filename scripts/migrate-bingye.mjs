#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { initDb, getDb } from '../lib/db.mjs';

const [sourcePath, dbPath = process.env.COREAD_DB || './data/coread.db'] = process.argv.slice(2);
if (!sourcePath) {
  console.error('用法：node scripts/migrate-bingye.mjs <舊站匯出 JSON> [coread.db]');
  process.exit(1);
}
const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
const books = source.books || [];
const annotations = source.annotations || source.shared_annotations || [];
const replies = source.replies || source.annotation_replies || [];
const progress = source.progress || source.reader_progress || [];
initDb(path.resolve(dbPath));
const db = getDb();
const idMap = new Map();
const transaction = db.transaction(() => {
  for (const oldBook of books) {
    const paragraphs = oldBook.paragraphs || oldBook.content_paragraphs || [];
    if (!paragraphs.length) {
      console.warn(`略過「${oldBook.title}」：匯出檔沒有段落。請先由 coread 匯入原 EPUB，再用 --annotations-only 遷移註記。`);
      continue;
    }
    const result = db.prepare('INSERT INTO books (title,total_paragraphs,created_at) VALUES (?,?,COALESCE(?,datetime(\'now\')))').run(oldBook.title, paragraphs.length, oldBook.created_at || null);
    const id = Number(result.lastInsertRowid); idMap.set(Number(oldBook.id), id);
    const insertParagraph = db.prepare('INSERT INTO book_paragraphs (book_id,idx,content) VALUES (?,?,?)');
    paragraphs.forEach((value, index) => insertParagraph.run(id, index, typeof value === 'string' ? value : value.content));
  }
  for (const item of annotations) {
    const bookId = idMap.get(Number(item.book_id)); if (!bookId) continue;
    const quote = String(item.quote_text || '');
    const paragraphs = db.prepare('SELECT idx,content FROM book_paragraphs WHERE book_id=? ORDER BY idx').all(bookId);
    let target = null, start = null;
    for (const paragraph of paragraphs) { const at = paragraph.content.indexOf(quote); if (at >= 0) { target = paragraph.idx; start = at; break; } }
    if (target == null) { console.warn(`找不到引文，略過註記 #${item.id}: ${quote.slice(0,60)}`); continue; }
    const result = db.prepare('INSERT INTO book_comments (book_id,paragraph_idx,sel_start_idx,sel_end_idx,selected_text,from_who,content,created_at) VALUES (?,?,?,?,?,?,?,COALESCE(?,datetime(\'now\')))').run(bookId,target,start,start+quote.length,quote,item.author || '笑笑',item.note || quote,item.created_at || null);
    const reply = replies.find(value => Number(value.annotation_id) === Number(item.id));
    if (reply?.content) db.prepare('INSERT INTO book_comments (book_id,paragraph_idx,from_who,content,reply_to,created_at) VALUES (?,?,?,?,?,COALESCE(?,datetime(\'now\')))').run(bookId,target,reply.author || '沈聿',reply.content,Number(result.lastInsertRowid),reply.created_at || null);
  }
  for (const item of progress) {
    const bookId = idMap.get(Number(item.book_id)); if (!bookId || item.paragraph_idx == null) continue;
    db.prepare('INSERT INTO book_progress (book_id,page,paragraph_offset,updated_at) VALUES (?,?,?,COALESCE(?,datetime(\'now\'))) ON CONFLICT(book_id) DO UPDATE SET page=excluded.page,paragraph_offset=excluded.paragraph_offset,updated_at=excluded.updated_at').run(bookId,Number(item.paragraph_idx),Number(item.paragraph_offset || 0),item.updated_at || null);
  }
});
transaction(); db.close();
console.log(`遷移完成：${idMap.size} 本書，資料庫 ${path.resolve(dbPath)}`);
