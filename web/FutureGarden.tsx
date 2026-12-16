import React,{useEffect,useMemo,useRef,useState} from 'react';
import {api} from './api';
import './future-garden.css';

type Book={id:number;title:string;cover_image?:string;current_display_page?:number;total_pages?:number;comment_count?:number};

/* ── Sunlit glasshouse ──────────────────────────────────────────────
   A white-painted greenhouse seen down its centre path: glass roof
   with sky, climbing vines, pink daisy beds and hanging paper
   lanterns. The heavy scene is painted once per size into an
   offscreen layer; only sky, sunlight and lanterns move per frame. */

const rng=(seed:number)=>()=>{seed|=0;seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

type Geo={w:number;h:number;vx:number;vy:number;hw:number;floorY:number;eaveY:number;apexY:number;unit:number};
const geometry=(w:number,h:number):Geo=>{const vy=h*.43;return{w,h,vx:w*.5,vy,hw:Math.min(w*.62,h*.78),floorY:h*1.02,eaveY:h*.3,apexY:h*-.14,unit:Math.max(w,h)/95}};
const ys=(G:Geo,s:number)=>({floor:G.vy+s*(G.floorY-G.vy),eave:G.vy+s*(G.eaveY-G.vy),apex:G.vy+s*(G.apexY-G.vy)});
const BACK=.34;
const PORTALS=[1.32,1,.78,.62,.5,.41,BACK];

function paintStatic(G:Geo,d:number){
  const c=document.createElement('canvas');c.width=G.w*d;c.height=G.h*d;
  const g=c.getContext('2d')!;g.setTransform(d,0,0,d,0,0);
  const {w,h,vx,vy,hw,unit}=G;const R=rng(7);

  // outside lawn and distant tree line, seen through the glass
  const lawn=g.createLinearGradient(0,vy,0,h);lawn.addColorStop(0,'#b9d69a');lawn.addColorStop(.25,'#8fbd6c');lawn.addColorStop(1,'#5f9446');
  g.fillStyle=lawn;g.fillRect(0,vy,w,h-vy);
  for(let i=0;i<70;i++){const x=R()*w,r=unit*(1.4+R()*2.6);g.fillStyle=`rgba(${70+R()*40|0},${115+R()*40|0},${70+R()*25|0},${.55+R()*.3})`;g.beginPath();g.ellipse(x,vy-r*.35,r*1.4,r,0,0,7);g.fill()}
  g.fillStyle='rgba(225,240,214,.35)';g.fillRect(0,vy-unit*.6,w,unit*1.2);

  // back wall glazing
  const b=ys(G,BACK),bl=vx-BACK*hw,br=vx+BACK*hw;
  g.fillStyle='rgba(255,255,255,.16)';g.fillRect(bl,b.eave,br-bl,b.floor-b.eave);

  // floor: beds either side of a pale stone path
  const floorAt=(f:number,s:number)=>[vx+f*s*hw,ys(G,s).floor];
  const quad=(pts:number[][],fill:string|CanvasGradient)=>{g.fillStyle=fill;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};
  for(const side of[-1,1]){
    quad([floorAt(side*.26,1.4),floorAt(side*1.05,1.4),floorAt(side*1.05,BACK),floorAt(side*.26,BACK)],'#4f7d3c');
    // low white planter edge
    quad([floorAt(side*.22,1.4),floorAt(side*.27,1.4),floorAt(side*.27,BACK),floorAt(side*.22,BACK)],'#ece7dc');
  }
  const pathG=g.createLinearGradient(0,b.floor,0,h);pathG.addColorStop(0,'#e4dccb');pathG.addColorStop(1,'#d6cbb4');
  quad([floorAt(-.22,1.4),floorAt(.22,1.4),floorAt(.22,BACK),floorAt(-.22,BACK)],pathG);
  // dappled light on the path
  for(let i=0;i<60;i++){const s=BACK+R()*(1.3-BACK),[x,y]=floorAt((R()-.5)*.4,s);g.fillStyle=`rgba(255,250,232,${.18+R()*.25})`;g.beginPath();g.ellipse(x,y,unit*s*(1+R()*2.2),unit*s*(.35+R()*.6),0,0,7);g.fill()}

  // foliage + daisies, far to near so nearer blooms overlap
  type Bloom={s:number;f:number;lift:number;kind:number};const blooms:Bloom[]=[];
  for(let i=0;i<2600;i++){const s=BACK+Math.pow(R(),.7)*(1.32-BACK),side=R()<.5?-1:1;blooms.push({s,f:side*(.29+R()*.74),lift:R(),kind:R()})}
  blooms.sort((a,b)=>a.s-b.s);
  const petals=['#f3a3b8','#ee8aa4','#f7c1cc','#f18a7c','#f6b3a0','#fbe3ea','#e66b8e'];
  for(const bl of blooms){
    const [x,y0]=floorAt(bl.f,bl.s),mound=Math.sin(Math.abs(bl.f)*Math.PI*.95)*unit*bl.s*4.2,y=y0-mound*(.45+bl.lift*.55);
    if(bl.kind<.38){g.fillStyle=`rgba(${60+bl.lift*50|0},${120+bl.kind*150|0},${55+bl.lift*30|0},.9)`;g.beginPath();g.ellipse(x,y,unit*bl.s*1.1,unit*bl.s*.55,bl.lift*3,0,7);g.fill();continue}
    const r=unit*bl.s*(.55+bl.lift*.45),col=petals[(bl.kind*997|0)%petals.length];
    if(r<1.1){g.fillStyle=col;g.beginPath();g.arc(x,y,Math.max(r,.6),0,7);g.fill();continue}
    g.fillStyle=col;for(let p=0;p<10;p++){const a=p/10*Math.PI*2;g.beginPath();g.ellipse(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.38,r*.5,r*.2,a,0,7);g.fill()}
    g.fillStyle='#f2c54b';g.beginPath();g.arc(x,y,r*.24,0,7);g.fill();
  }

  // glazing tint on the side walls
  for(const side of[-1,1]){const n=ys(G,1.4);quad([[vx+side*1.4*hw,n.floor],[vx+side*1.4*hw,n.eave],[vx+side*BACK*hw,b.eave],[vx+side*BACK*hw,b.floor]],'rgba(255,255,255,.07)')}

  // white painted frame
  const stroke=(wd:number,fn:()=>void,col='#f8f6f0')=>{g.lineCap='round';g.strokeStyle='rgba(150,140,120,.35)';g.lineWidth=wd*1.25;g.save();g.translate(wd*.18,wd*.22);g.beginPath();fn();g.stroke();g.restore();g.strokeStyle=col;g.lineWidth=wd;g.beginPath();fn();g.stroke()};
  const arch=(s:number)=>{const y=ys(G,s);g.ellipse(vx,y.eave,s*hw,y.eave-y.apex,0,Math.PI,Math.PI*2)};
  // purlins & ridge run toward the vanishing point
  for(let k=1;k<12;k++){const th=Math.PI+k/12*Math.PI;const pt=(s:number)=>{const y=ys(G,s);return[vx+s*hw*Math.cos(th),y.eave+(y.eave-y.apex)*Math.sin(th)]};const a=pt(1.4),z=pt(BACK);stroke(unit*.32,()=>{g.moveTo(a[0],a[1]);g.lineTo(z[0],z[1])})}
  for(const side of[-1,1])for(const frac of[0,.38,.72]){const pt=(s:number)=>{const y=ys(G,s);return[vx+side*s*hw,y.floor-(y.floor-y.eave)*frac]};const a=pt(1.4),z=pt(BACK);stroke(unit*(frac?.3:.45),()=>{g.moveTo(a[0],a[1]);g.lineTo(z[0],z[1])})}
  // back wall mullions
  for(let k=1;k<8;k++){const x=bl+(br-bl)*k/8;stroke(unit*.22,()=>{g.moveTo(x,b.eave);g.lineTo(x,b.floor)})}
  for(const fr of[.32,.62])stroke(unit*.22,()=>{const y=b.floor-(b.floor-b.eave)*fr;g.moveTo(bl,y);g.lineTo(br,y)});
  // portal frames far → near
  for(const s of[...PORTALS].reverse()){const y=ys(G,s),wd=unit*s*1.05;stroke(wd,()=>arch(s));for(const side of[-1,1])stroke(wd,()=>{g.moveTo(vx+side*s*hw,y.floor);g.lineTo(vx+side*s*hw,y.eave)})}

  // vines: along arches, down posts, and hanging strands
  const leaf=(x:number,y:number,sz:number,rot:number)=>{const tone=R();g.fillStyle=`rgba(${58+tone*60|0},${128+tone*70|0},${52+tone*30|0},${.82+R()*.18})`;g.save();g.translate(x,y);g.rotate(rot);g.beginPath();g.ellipse(0,0,sz,sz*.5,0,0,7);g.fill();g.restore()};
  for(const s of PORTALS){const y=ys(G,s),ry=y.eave-y.apex;
    for(let i=0;i<260*s;i++){if(R()<.35)continue;const th=Math.PI+R()*Math.PI;const x=vx+s*hw*Math.cos(th),yy=y.eave+ry*Math.sin(th);leaf(x+(R()-.5)*unit*s*2.6,yy+(R()-.3)*unit*s*2.6,unit*s*(.7+R()*.7),R()*6)}
    for(const side of[-1,1]){if(R()<.3)continue;for(let i=0;i<70*s;i++){const q=R();leaf(vx+side*s*hw+(R()-.5)*unit*s*2.4,y.eave+(y.floor-y.eave)*q*.8,unit*s*(.6+R()*.6),R()*6)}}
    for(let k=0;k<5;k++){const th=Math.PI+(.1+R()*.8)*Math.PI;const x=vx+s*hw*Math.cos(th),yy=y.eave+ry*Math.sin(th);const len=h*(.06+R()*.16)*s,sway=(R()-.5)*unit*3;
      g.strokeStyle='rgba(84,120,58,.5)';g.lineWidth=Math.max(.6,unit*s*.12);g.beginPath();g.moveTo(x,yy);g.quadraticCurveTo(x+sway,yy+len*.5,x+sway*.4,yy+len);g.stroke();
      for(let j=0;j<len/(unit*s*.9);j++){const q=j*unit*s*.9/len;leaf(x+sway*(1-(1-q)*(1-q))*.9+(R()-.5)*unit*s*1.4,yy+len*q,unit*s*(.55+R()*.5),R()*6)}}
  }
  // ridge garland
  for(let i=0;i<500;i++){const s=BACK+R()*(1.3-BACK),y=ys(G,s);leaf(vx+(R()-.5)*s*hw*.5,y.apex+(y.eave-y.apex)*(R()*.12),unit*s*(.7+R()*.6),R()*6)}
  // roof glass sheen
  const sheen=g.createLinearGradient(0,0,w,h*.5);sheen.addColorStop(0,'rgba(255,255,255,.18)');sheen.addColorStop(.5,'rgba(255,255,255,0)');sheen.addColorStop(1,'rgba(255,255,255,.12)');
  g.fillStyle=sheen;g.fillRect(0,0,w,ys(G,1).eave);
  return c;
}

const LANTERNS=[{x:.07,y:.42,r:.07},{x:.2,y:.5,r:.045},{x:.33,y:.24,r:.035},{x:.62,y:.3,r:.02},{x:.73,y:.17,r:.028},{x:.92,y:.64,r:.06}];

function paintLantern(g:CanvasRenderingContext2D,x:number,y:number,r:number){
  const grd=g.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);grd.addColorStop(0,'#fbe0e7');grd.addColorStop(.55,'#ef9fb4');grd.addColorStop(1,'#cf7390');
  g.fillStyle=grd;g.beginPath();g.ellipse(x,y,r,r*.92,0,0,7);g.fill();
  g.strokeStyle='rgba(176,82,110,.35)';g.lineWidth=Math.max(.5,r*.035);
  for(let k=-3;k<=3;k++){const yy=y+k*r*.25,half=Math.sqrt(Math.max(0,1-(k*.25/.92)**2))*r;g.beginPath();g.ellipse(x,yy,half,half*.18,0,0,Math.PI);g.stroke()}
  g.fillStyle='#b9637f';g.fillRect(x-r*.28,y-r*1.02,r*.56,r*.12);g.fillRect(x-r*.28,y+r*.9,r*.56,r*.12);
}

function GardenCanvas(){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const c=ref.current!;let raf=0,t=0,layer:HTMLCanvasElement|null=null,G:Geo|null=null,key='';
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clouds=Array.from({length:7},(_,i)=>({x:(i*.17+.05)%1,y:.04+(i*37%11)/11*.2,s:.6+(i*29%7)/7*.8,v:.004+(i%3)*.002}));
    const draw=()=>{
      const d=Math.min(devicePixelRatio,2),w=c.clientWidth,h=c.clientHeight;
      if(!w||!h){raf=requestAnimationFrame(draw);return}
      if(`${w}x${h}x${d}`!==key){key=`${w}x${h}x${d}`;c.width=w*d;c.height=h*d;G=geometry(w,h);layer=paintStatic(G,d)}
      const g=c.getContext('2d')!;g.setTransform(d,0,0,d,0,0);
      // sky
      const sky=g.createLinearGradient(0,0,0,G!.vy);sky.addColorStop(0,'#4f95dc');sky.addColorStop(.5,'#8cc0ee');sky.addColorStop(1,'#e6f2fb');
      g.fillStyle=sky;g.fillRect(0,0,w,G!.vy+2);
      for(const cl of clouds){const x=((cl.x+t*cl.v)%1.3-.15)*w,y=cl.y*h,r=Math.min(w,h)*.16*cl.s;
        for(let k=0;k<4;k++){const cx=x+(k-1.5)*r*.55,cy=y+(k%2)*r*.12,rg=g.createRadialGradient(cx,cy,0,cx,cy,r*.55);rg.addColorStop(0,'rgba(255,255,255,.85)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(cx-r,cy-r,r*2,r*2)}}
      g.drawImage(layer!,0,0,w,h);
      // sun shafts from the upper right
      g.save();g.globalCompositeOperation='lighter';
      for(let k=0;k<4;k++){const a=.035+.02*Math.sin(t*1.3+k*1.7),x0=w*(.72+k*.09),sh=g.createLinearGradient(x0,0,x0-w*.45,h);sh.addColorStop(0,`rgba(255,244,214,${a})`);sh.addColorStop(1,'rgba(255,244,214,0)');g.fillStyle=sh;g.beginPath();g.moveTo(x0,0);g.lineTo(x0+w*.05,0);g.lineTo(x0-w*.38,h);g.lineTo(x0-w*.5,h);g.closePath();g.fill()}
      g.restore();
      // hanging paper lanterns
      LANTERNS.forEach((L,i)=>{const r=Math.min(w,h)*L.r,ax=w*L.x,ay=h*L.y,sw=reduce?0:Math.sin(t*1.4+i*1.9)*.035,x=ax+Math.sin(sw)*ay,y=ay;
        g.strokeStyle='rgba(120,110,95,.55)';g.lineWidth=1;g.beginPath();g.moveTo(ax,0);g.lineTo(x,y-r);g.stroke();paintLantern(g,x,y,r)});
      // drifting pollen
      for(let i=0;i<40;i++){const x=((i*83%97)/97*w+Math.sin(t*.7+i)*20+w)%w,y=((i*47%71)/71*h-t*14*(1+i%3))%h;g.fillStyle=`rgba(255,${235+i%20},${200+i%40},${.35+(i%5)*.08})`;g.beginPath();g.arc(x,(y+h)%h,.8+(i%4)*.4,0,7);g.fill()}
      t+=.016;if(!reduce)raf=requestAnimationFrame(draw);
    };
    draw();
    const ro=new ResizeObserver(()=>{if(reduce)draw()});ro.observe(c);
    return()=>{cancelAnimationFrame(raf);ro.disconnect()};
  },[]);
  return <canvas ref={ref} className="fg-canvas"/>;
}

export default function FutureGarden(){
  const[books,setBooks]=useState<Book[]>([]),[chosen,setChosen]=useState<Book|null>(null),[visible,setVisible]=useState(true),[loading,setLoading]=useState(true);
  const load=()=>api.fetchBooks().then((b:any)=>setBooks(Array.isArray(b)?b:b.books||[])).finally(()=>setLoading(false));
  useEffect(()=>{load();const show=()=>{setVisible(true);setChosen(null);load()};window.addEventListener('coread-garden-show',show);return()=>window.removeEventListener('coread-garden-show',show)},[]);
  const sorted=useMemo(()=>[...books].sort((a,b)=>b.id-a.id),[books]);
  const enter=(book:Book)=>{const button=[...document.querySelectorAll('button')].find(b=>b.textContent?.includes(book.title)) as HTMLButtonElement|undefined;if(button){setVisible(false);setChosen(null);button.click()}};
  if(!visible)return null;
  return <section className="fg" data-future-garden>
    <GardenCanvas/>
    <div className="fg-light"/>
    <header className="fg-scene-title"><small>CO·READ / GLASSHOUSE</small><strong>並頁玻璃溫室</strong></header>
    <div className="fg-library">
      <div className="fg-crown">書架 · LIBRARY</div>
      {loading?<p>正在整理書架…</p>:<div className="fg-bookcase">{sorted.map((book,i)=><button key={book.id} className="fg-book" style={{'--i':i} as React.CSSProperties} onClick={()=>setChosen(book)}><b>{book.title}</b><em/></button>)}</div>}
      <div className="fg-plinth"/>
    </div>
    {chosen&&<div className="fg-focus">
      <button className="fg-close" onClick={()=>setChosen(null)} aria-label="關閉">×</button>
      <div className="fg-reconstruct" onClick={()=>enter(chosen)}><div className="fg-cover">{chosen.cover_image?<img src={api.imageUrl(chosen.id,chosen.cover_image)}/>:<div><small>VOLUME {chosen.id}</small><strong>{chosen.title}</strong></div>}<i/></div></div>
      <div className="fg-meta"><small>PICKED FROM THE SHELF</small><h2>{chosen.title}</h2><p>{chosen.current_display_page?`閱讀至第 ${chosen.current_display_page} 頁`:'尚未開始閱讀'}{chosen.comment_count?` · ${chosen.comment_count} 則批註`:''}</p><button onClick={()=>enter(chosen)}>開啟閱讀</button></div>
    </div>}
    <footer>SUNLIT CONSERVATORY · {sorted.length} VOLUMES</footer>
  </section>;
}
