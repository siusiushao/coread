import app from './worker-entry.js';
import { handleMcp } from './mcp.js';
import { ensureReadingSchema,recordReading,readingStats,finishBook,addNote } from './reading-stats.js';

const unauthorized=()=>new Response(JSON.stringify({error:'unauthorized'}),{status:401,headers:{'content-type':'application/json'}});
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url),token=(request.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
  if(env.WEB_TOKEN&&token!==env.WEB_TOKEN)return unauthorized();
  if(url.pathname==='/mcp')return handleMcp(request,env);
  try{
   if(url.pathname==='/v1/reading-stats'&&request.method==='GET'){await ensureReadingSchema(env);return readingStats(url,env)}
   if(url.pathname==='/v1/reading-notes'&&request.method==='POST'){await ensureReadingSchema(env);return addNote(request,env)}
   let m=url.pathname.match(/^\/v1\/books\/(\d+)\/reading-time$/);if(m&&request.method==='POST'){await ensureReadingSchema(env);return recordReading(request,env,Number(m[1]))}
   m=url.pathname.match(/^\/v1\/books\/(\d+)\/finish$/);if(m&&request.method==='POST'){await ensureReadingSchema(env);return finishBook(request,env,Number(m[1]))}
   return app.fetch(request,env,ctx);
  }catch(error){return new Response(JSON.stringify({error:'worker_error',message:String(error?.message||error)}),{status:500,headers:{'content-type':'application/json'}})}
 }
};
