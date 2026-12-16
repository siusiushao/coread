import AdmZip from 'adm-zip';

const decode=s=>String(s||'').replace(/&nbsp;/gi,' ').replace(/&quot;/gi,'"').replace(/&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&amp;/gi,'&').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
const attrs=s=>Object.fromEntries([...String(s).matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(m=>[m[1],m[2]]));
const normalize=p=>{const out=[];for(const bit of String(p).replace(/\\/g,'/').split('/')){if(!bit||bit==='.')continue;if(bit==='..')out.pop();else out.push(bit)}return out.join('/')};
const dirname=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')+1):'';
const basename=p=>p.split('/').pop()||p;
const mimeFor=n=>({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',bmp:'image/bmp'})[String(n).split('.').pop().toLowerCase()]||'application/octet-stream';
function splitText(text){return text.replace(/\r/g,'').split(/\n\s*\n+/).map(x=>x.replace(/[ \t]+/g,' ').trim()).filter(x=>x.length>1)}
function htmlText(html,imageByPath,currentPath){
 const base=dirname(currentPath);
 let source=String(html).replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<title[\s\S]*?<\/title>/gi,'');
 source=source.replace(/<(?:img|image)\b([^>]*)\/?\s*>/gi,(_,raw)=>{const a=attrs(raw),src=a.src||a['xlink:href']||a.href;if(!src)return '';const resolved=normalize(base+decodeURIComponent(src.split('#')[0]));const item=imageByPath.get(resolved)||imageByPath.get(basename(resolved));return item?`\n\n[IMG:${item.name}]\n\n`:''});
 source=source.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(?:p|div|h[1-6]|li|tr|blockquote|section|article)>/gi,'\n\n').replace(/<(?:p|div|h[1-6]|li|tr|blockquote|section|article)\b[^>]*>/gi,'').replace(/<[^>]+>/g,'');
 return splitText(decode(source));
}
export function parseEpubForWorker(input){
 const zip=new AdmZip(Buffer.from(input));
 const entries=new Map(zip.getEntries().map(e=>[normalize(e.entryName),e]));
 const read=p=>{const e=entries.get(normalize(p));return e?e.getData().toString('utf8'):''};
 const container=read('META-INF/container.xml');
 const root=(container.match(/full-path\s*=\s*["']([^"']+)["']/i)||[])[1];
 if(!root)throw new Error('EPUB 缺少 META-INF/container.xml 或 OPF 路徑');
 const opf=read(root);if(!opf)throw new Error('EPUB 的 OPF 檔無法讀取');
 const opfDir=dirname(root),manifest=new Map();
 for(const m of opf.matchAll(/<item\b([^>]*)\/?\s*>/gi)){const a=attrs(m[1]);if(a.id&&a.href)manifest.set(a.id,{...a,path:normalize(opfDir+decodeURIComponent(a.href))})}
 const spine=[...opf.matchAll(/<itemref\b([^>]*)\/?\s*>/gi)].map(m=>attrs(m[1]).idref).filter(Boolean);
 if(!spine.length)throw new Error('EPUB 沒有可閱讀的 spine');
 const imageItems=[];const imageByPath=new Map();
 for(const item of manifest.values())if(/^image\//i.test(item['media-type']||'')){const entry=entries.get(item.path);if(entry){const value={path:item.path,name:basename(item.path),type:item['media-type']||mimeFor(item.path),data:entry.getData()};imageItems.push(value);imageByPath.set(item.path,value);if(!imageByPath.has(value.name))imageByPath.set(value.name,value)}}
 let cover=null;const coverId=(opf.match(/<meta\b[^>]*name=["']cover["'][^>]*content=["']([^"']+)/i)||[])[1];if(coverId)cover=imageItems.find(x=>manifest.get(coverId)?.path===x.path)||null;if(!cover)cover=imageItems.find(x=>/cover/i.test(x.path))||null;
 const paragraphs=[];
 for(const id of spine){const item=manifest.get(id);if(!item||!/(?:xhtml|html)/i.test(item['media-type']||''))continue;const html=read(item.path);if(!html)continue;const title=decode((html.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i)||[])[1]?.replace(/<[^>]+>/g,'').trim());if(title&&title.length<120)paragraphs.push('# '+title);paragraphs.push(...htmlText(html,imageByPath,item.path))}
 const cleaned=paragraphs.filter((p,i,a)=>p&&!/^(Cover|封面|Contents|目錄|目录)$/i.test(p.trim())&&(i===0||p.trim()!==a[i-1].trim()));
 if(!cleaned.length)throw new Error('EPUB 沒有解析出正文');
 const used=new Set(cleaned.map(p=>(p.match(/^\[IMG:([^\]]+)\]$/)||[])[1]).filter(Boolean));
 return {paragraphs:cleaned,images:imageItems.filter(x=>used.has(x.name)),cover};
}
