import app from './worker-entry.js';
import { handleMcp } from './mcp.js';

export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(url.pathname==='/mcp'){
   const token=(request.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
   if(env.WEB_TOKEN&&token!==env.WEB_TOKEN)return new Response(JSON.stringify({error:'unauthorized'}),{status:401,headers:{'content-type':'application/json'}});
   return handleMcp(request,env);
  }
  return app.fetch(request,env,ctx);
 }
};
