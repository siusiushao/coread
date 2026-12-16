import legacy from './worker.js';
import { parseEpubForWorker } from './epub-worker.js';

const JSON_HEADERS={'content-type':'application/json;charset=utf-8','cache-control':'no-store'};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:JSON_HEADERS});
const auth=(request,env)=>!env.WEB_TOKEN||(request.headers.get('authorization')||'').replace(/^Bearer\s+/i,'')===env.WEB_TOKEN;
const mimeFor=name=>({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',bmp:'image/bmp'})[String(name).split('.').pop().toLowerCase()]||'application/octet-stream';
const safeName=name=>String(name||'').replace(/[^\p{L}\p{N}._-]+/gu,'_').slice(-180)||'asset';

async function ready(env){
 const response=await legacy.fetch(new Request('https://internal/v1/reading-state'),env);
 if(!response.ok)throw new Error(`D1 初始化失敗：${response.status}`);
}
async function putParagraphs(env,bookId,paragraphs){
 await env.DB.prepare('DELETE FROM coread_paragraphs WHERE book_id=?').bind(bookId).run();
 for(let offset=0;offset<paragraphs.length;offset+=50){
  const statements=paragraphs.slice(offset,offset+50).map((text,index)=>env.DB.prepare('INSERT INTO coread_paragraphs(book_id,idx,content) VALUES(?,?,?)').bind(bookId,offset+index,String(text)));
  await env.DB.batch(statements);
 }
}
async function storeAssets(env,bookId,parsed){
 const names=new Map();
 for(const asset of [...parsed.images,...(parsed.cover?[parsed.cover]:[])]){
  const original=safeName(asset.name),seen=names.get(original)||0;names.set(original,seen+1);
  const name=seen?`${seen}-${original}`:original;
  await env.BOOKS.put(`coread/books/${bookId}/assets/${name}`,asset.data,{httpMetadata:{contentType:asset.type||mimeFor(name)}});
  if(parsed.cover===asset)await env.DB.prepare('UPDATE coread_books SET cover_image=? WHERE id=?').bind(name,bookId).run();
 }
}
async function parseIntoBook(env,book,raw){
 const parsed=parseEpubForWorker(raw);
 try{
  await putParagraphs(env,Number(book.id),parsed.paragraphs);
  await storeAssets(env,Number(book.id),parsed);
  await env.DB.prepare('UPDATE coread_books SET total_paragraphs=? WHERE id=?').bind(parsed.paragraphs.length,Number(book.id)).run();
  return parsed.paragraphs.length;
 }catch(error){
  await env.DB.prepare('DELETE FROM coread_paragraphs WHERE book_id=?').bind(Number(book.id)).run().catch(()=>{});
  await env.DB.prepare('UPDATE coread_books SET total_paragraphs=0 WHERE id=?').bind(Number(book.id)).run().catch(()=>{});
  throw error;
 }
}
async function upload(request,env,url){
 const format=(url.searchParams.get('format')||'epub').toLowerCase();
 if(format!=='epub')return legacy.fetch(request,env);
 const raw=await request.arrayBuffer();
 if(!raw.byteLength)return json({error:'empty_file'},400);
 let parsed;
 try{parsed=parseEpubForWorker(raw)}catch(error){return json({error:'epub_parse_failed',message:String(error?.message||error)},422)}
 const title=url.searchParams.get('title')||'未命名';
 const row=await env.DB.prepare('INSERT INTO coread_books(title,total_paragraphs,source_name,source_type) VALUES(?,0,?,?) RETURNING id').bind(title,title+'.epub','epub').first();
 const id=Number(row.id),key=`coread/books/${id}/original`;
 try{
  await env.BOOKS.put(key,raw,{httpMetadata:{contentType:'application/epub+zip'},customMetadata:{title,format:'epub'}});
  await env.DB.prepare('UPDATE coread_books SET source_key=? WHERE id=?').bind(key,id).run();
  await putParagraphs(env,id,parsed.paragraphs);
  await storeAssets(env,id,parsed);
  await env.DB.prepare('UPDATE coread_books SET total_paragraphs=? WHERE id=?').bind(parsed.paragraphs.length,id).run();
  return json({ok:true,book_id:id,title,paragraphs:parsed.paragraphs.length},201);
 }catch(error){
  await env.DB.prepare('DELETE FROM coread_books WHERE id=?').bind(id).run().catch(()=>{});
  await env.BOOKS.delete(key).catch(()=>{});
  return json({error:'epub_store_failed',message:String(error?.message||error)},500);
 }
}
async function repair(env,id){
 const book=await env.DB.prepare('SELECT * FROM coread_books WHERE id=?').bind(id).first();
 if(!book)return json({error:'not_found'},404);
 if(Number(book.total_paragraphs)>0)return json({ok:true,book_id:id,paragraphs:Number(book.total_paragraphs),already_ready:true});
 if(!book.source_key)return json({error:'source_missing',message:'這本書沒有保存 EPUB 原檔'},409);
 const object=await env.BOOKS.get(book.source_key);
 if(!object)return json({error:'source_missing',message:'R2 找不到 EPUB 原檔'},404);
 try{const count=await parseIntoBook(env,book,await object.arrayBuffer());return json({ok:true,book_id:id,paragraphs:count,repaired:true})}
 catch(error){return json({error:'epub_parse_failed',message:String(error?.message||error)},422)}
}
async function image(env,id,name){
 const object=await env.BOOKS.get(`coread/books/${id}/assets/${safeName(decodeURIComponent(name))}`);
 if(!object)return new Response('not found',{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);headers.set('cache-control','private,max-age=86400');headers.set('x-content-type-options','nosniff');return new Response(object.body,{headers});
}
export default{async fetch(request,env,ctx){
 const url=new URL(request.url);
 try{
  if(!url.pathname.startsWith('/v1/'))return legacy.fetch(request,env,ctx);
  if(!auth(request,env))return json({error:'unauthorized'},401);
  await ready(env);
  if(request.method==='POST'&&url.pathname==='/v1/books')return upload(request,env,url);
  let match=url.pathname.match(/^\/v1\/books\/(\d+)\/reparse$/);
  if(request.method==='POST'&&match)return repair(env,Number(match[1]));
  match=url.pathname.match(/^\/v1\/book-images\/(\d+)\/([^/?]+)$/);
  if(request.method==='GET'&&match)return image(env,Number(match[1]),match[2]);
  match=url.pathname.match(/^\/v1\/books\/(\d+)$/);
  if(request.method==='GET'&&match){
   const id=Number(match[1]),book=await env.DB.prepare('SELECT total_paragraphs,source_key FROM coread_books WHERE id=?').bind(id).first();
   if(book&&Number(book.total_paragraphs)===0&&book.source_key){const result=await repair(env,id);if(!result.ok)return result}
  }
  return legacy.fetch(request,env,ctx);
 }catch(error){return json({error:'worker_error',message:String(error?.message||error)},500)}
}};
