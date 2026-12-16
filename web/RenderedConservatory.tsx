import React,{useEffect,useMemo,useState} from 'react';
import {api} from './api';
import './rendered-conservatory.css';
type Book={id:number;title:string;cover_image?:string;current_display_page?:number;total_pages?:number;comment_count?:number};
export default function RenderedConservatory(){
 const[books,setBooks]=useState<Book[]>([]),[chosen,setChosen]=useState<Book|null>(null),[visible,setVisible]=useState(true);
 const load=()=>api.fetchBooks().then((x:any)=>setBooks(x.books||x||[]));
 useEffect(()=>{load();const root=document.getElementById('root')!;const sync=()=>{const back=root.querySelector('button[aria-label="返回書架"],button[aria-label="返回书架"]');setVisible(!back);if(!back)load()};const mo=new MutationObserver(()=>requestAnimationFrame(sync));mo.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']});sync();return()=>mo.disconnect()},[]);
 const sorted=useMemo(()=>[...books].sort((a,b)=>b.id-a.id),[books]);
 const open=(book:Book)=>{const buttons=[...document.querySelectorAll('button')] as HTMLButtonElement[];const native=buttons.find(b=>b.textContent?.includes(book.title)&&!b.closest('.rc'));if(native){setVisible(false);setChosen(null);native.click()}};
 if(!visible)return null;
 return <main className="rc" aria-label="羅馬蘋果花園書架">
  <div className="rc-render"/><div className="rc-grade"/><div className="rc-motes" aria-hidden>{Array.from({length:72},(_,i)=><i key={i} style={{'--n':i} as React.CSSProperties}/>)}</div>
  <div className="rc-caption"><small>CO·READ / CONSERVATORY ARCHIVE</small><span>點選書架上的藏書</span></div>
  <section className="rc-shelf" aria-label="藏書">{sorted.map((book,i)=><button key={book.id} style={{'--i':i} as React.CSSProperties} onClick={()=>setChosen(book)} aria-label={`選取《${book.title}》`}><span>{book.title}</span></button>)}</section>
  {chosen&&<div className="rc-focus" role="dialog" aria-modal="true" aria-label={chosen.title}><button className="rc-x" onClick={()=>setChosen(null)} aria-label="關閉">×</button><button className="rc-object" onClick={()=>open(chosen)} aria-label={`開啟《${chosen.title}》`}><div className="rc-cover">{chosen.cover_image?<img src={api.imageUrl(chosen.id,chosen.cover_image)}/>:<div><small>CO·READ ARCHIVE</small><strong>{chosen.title}</strong></div>}<b/></div></button><div className="rc-info"><small>VOLUME RECONSTRUCTED</small><h2>{chosen.title}</h2><p>{chosen.current_display_page?`閱讀至第 ${chosen.current_display_page} 頁`:'尚未開始閱讀'}{chosen.comment_count?` · ${chosen.comment_count} 則批註`:''}</p><button onClick={()=>open(chosen)}>進入閱讀</button></div></div>}
 </main>
}
