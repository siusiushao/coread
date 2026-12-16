const tools=[
 {name:'list_books',description:'列出《並頁》私人書架',inputSchema:{type:'object',properties:{}}},
 {name:'read_book',description:'依讀者瀏覽器同步的分頁讀取一本書',inputSchema:{type:'object',properties:{book_id:{type:'number'},page:{type:'number',description:'顯示頁碼，預設 1'}},required:['book_id']}},
 {name:'list_comments',description:'列出一本書的所有批註與回覆',inputSchema:{type:'object',properties:{book_id:{type:'number'}},required:['book_id']}},
 {name:'add_comment',description:'為書中段落新增批註，可精確標記原文',inputSchema:{type:'object',properties:{book_id:{type:'number'},paragraph_idx:{type:'number'},content:{type:'string'},from_who:{type:'string'},selected_text:{type:'string'}},required:['book_id','paragraph_idx','content']}},
 {name:'reply_comment',description:'回覆一則既有批註',inputSchema:{type:'object',properties:{comment_id:{type:'number'},content:{type:'string'},from_who:{type:'string'}},required:['comment_id','content']}},
 {name:'get_toc',description:'取得一本書的章節目錄',inputSchema:{type:'object',properties:{book_id:{type:'number'}},required:['book_id']}}
];
const result=(id,value)=>({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(value,null,2)}]}});
const error=(id,message)=>({jsonrpc:'2.0',id,result:{content:[{type:'text',text:`Error: ${message}`}],isError:true}});
async function call(env,name,a){
 if(name==='list_books'){const {results}=await env.DB.prepare(`SELECT b.id,b.title,b.total_paragraphs,b.cover_image,b.created_at,p.display_page AS current_page,COUNT(DISTINCT c.id) AS comment_count FROM coread_books b LEFT JOIN coread_progress p ON p.book_id=b.id LEFT JOIN coread_comments c ON c.book_id=b.id GROUP BY b.id ORDER BY b.created_at DESC`).all();return results}
 if(name==='list_comments'){return (await env.DB.prepare('SELECT * FROM coread_comments WHERE book_id=? ORDER BY paragraph_idx,created_at').bind(Number(a.book_id)).all()).results}
 if(name==='read_book'){
  const id=Number(a.book_id),book=await env.DB.prepare('SELECT id,title,total_paragraphs FROM coread_books WHERE id=?').bind(id).first();if(!book)throw new Error('找不到這本書');
  const pagination=await env.DB.prepare('SELECT breaks FROM coread_pagination WHERE book_id=?').bind(id).first();let page=Math.max(1,Number(a.page)||1),start=0,end=book.total_paragraphs;
  if(pagination){const breaks=JSON.parse(pagination.breaks);page=Math.min(page,breaks.length);const s=breaks[page-1],e=breaks[page];start=Number(s?.paragraph_idx||0);end=e?Number(e.paragraph_idx)+(Number(e.offset)>0?1:0):book.total_paragraphs}
  else{start=(page-1)*30;end=Math.min(book.total_paragraphs,start+30)}
  const paras=(await env.DB.prepare('SELECT idx,content FROM coread_paragraphs WHERE book_id=? AND idx>=? AND idx<? ORDER BY idx').bind(id,start,end).all()).results;
  const comments=(await env.DB.prepare('SELECT * FROM coread_comments WHERE book_id=? AND paragraph_idx>=? AND paragraph_idx<? ORDER BY paragraph_idx,created_at').bind(id,start,end).all()).results;
  return {book:book.title,page,total_pages:pagination?JSON.parse(pagination.breaks).length:Math.max(1,Math.ceil(book.total_paragraphs/30)),paragraphs:paras,comments}
 }
 if(name==='get_toc'){const rows=(await env.DB.prepare("SELECT idx,content FROM coread_paragraphs WHERE book_id=? AND (content LIKE '# %' OR content GLOB '第*章*' OR content GLOB '第*回*') ORDER BY idx").bind(Number(a.book_id)).all()).results;return rows.map(x=>({idx:x.idx,title:String(x.content).replace(/^#+\s*/, '').slice(0,100)}))}
 if(name==='add_comment'){
  const id=Number(a.book_id),idx=Number(a.paragraph_idx),text=String(a.selected_text||'');let start=null,end=null;
  if(text){const para=await env.DB.prepare('SELECT content FROM coread_paragraphs WHERE book_id=? AND idx=?').bind(id,idx).first();if(!para)throw new Error('找不到段落');start=String(para.content).indexOf(text);if(start<0)throw new Error('選取原文與段落不完全相符');end=start+text.length}
  const row=await env.DB.prepare('INSERT INTO coread_comments(book_id,paragraph_idx,sel_start_idx,sel_end_idx,selected_text,from_who,content) VALUES(?,?,?,?,?,?,?) RETURNING id').bind(id,idx,start,end,text||null,String(a.from_who||'沈聿'),String(a.content)).first();return {ok:true,id:row.id}
 }
 if(name==='reply_comment'){
  const parent=await env.DB.prepare('SELECT * FROM coread_comments WHERE id=?').bind(Number(a.comment_id)).first();if(!parent)throw new Error('找不到要回覆的批註');
  const row=await env.DB.prepare('INSERT INTO coread_comments(book_id,paragraph_idx,sel_start_idx,sel_end_idx,sel_end_para_idx,selected_text,from_who,content,reply_to) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id').bind(parent.book_id,parent.paragraph_idx,parent.sel_start_idx,parent.sel_end_idx,parent.sel_end_para_idx,parent.selected_text,String(a.from_who||'沈聿'),String(a.content),parent.id).first();return {ok:true,id:row.id,reply_to:parent.id}
 }
 throw new Error(`未知工具：${name}`)
}
export async function handleMcp(request,env){
 if(request.method==='GET')return new Response(null,{status:405,headers:{Allow:'POST'}});
 if(request.method!=='POST')return new Response(null,{status:405});
 let msg;try{msg=await request.json()}catch{return new Response(JSON.stringify({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}),{status:400,headers:{'content-type':'application/json'}})}
 let reply;
 if(msg.method==='initialize')reply={jsonrpc:'2.0',id:msg.id,result:{protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'並頁',version:'1.0.0'}}};
 else if(msg.method==='notifications/initialized')return new Response(null,{status:202});
 else if(msg.method==='tools/list')reply={jsonrpc:'2.0',id:msg.id,result:{tools}};
 else if(msg.method==='tools/call'){try{reply=result(msg.id,await call(env,msg.params?.name,msg.params?.arguments||{}))}catch(e){reply=error(msg.id,String(e?.message||e))}}
 else reply={jsonrpc:'2.0',id:msg.id,error:{code:-32601,message:'Method not found'}};
 return new Response(JSON.stringify(reply),{headers:{'content-type':'application/json','cache-control':'no-store'}})
}
