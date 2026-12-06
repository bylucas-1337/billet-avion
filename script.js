(()=>{
const $=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const M=window.MAP,C=window.CONTENT,reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=$('#map'),cx=cv.getContext('2d'),T0=performance.now(),TLS=[1.44,43.6];
const DEST=[[-74,40.7],[139.7,35.7],[55.3,25.2],[151.2,-33.9],[-46.6,-23.5],[103.8,1.35],[28,-26]];
let W,H,D,mw,mh,ox,oy,cache=null,px=0,py=0,tx=0,ty=0,pan={x:0,y:0},panT={x:0,y:0};
const ll=(lo,la)=>[(lo+180)/360*mw,(M.top-la)/(M.top-M.bot)*mh];

function layout(){
 D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;
 mh=Math.max(H*.72,W*1.3*M.R/M.C);mw=mh*M.C/M.R;
 const [x]=ll(...TLS);ox=Math.min(0,Math.max(W-mw,W/2-x));oy=(H-mh)/2;cache=null;fit();
}
function dots(g,t){
 const cs=mw/M.C,r=cs*.3,[x0,y0]=ll(...TLS);g.fillStyle='#fbf1ea';
 M.rows.forEach((row,j)=>{for(let i=0;i<M.C;i++)if(row[i]==='1'){
  const x=(i+.5)*cs,y=(j+.5)*cs,a=Math.max(0,Math.min(1,(t*.8-Math.hypot(x-x0,y-y0)/mw)*3));
  if(a<=0)continue;g.globalAlpha=a*.5;g.beginPath();g.arc(x,y,r,0,7);g.fill();}});
 g.globalAlpha=1;
}
function routes(g,X,Y,t){
 const k=Math.max(0,Math.min(1,(t-1.2))),[sx,sy]=ll(...TLS),a=[sx+X,sy+Y];
 DEST.forEach((d,i)=>{
  const [ex,ey]=ll(...d),b=[ex+X,ey+Y],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
  const c=[(a[0]+b[0])/2-dy*.12,(a[1]+b[1])/2-L*.28];
  const P=s=>{const u=1-s;return[u*u*a[0]+2*u*s*c[0]+s*s*b[0],u*u*a[1]+2*u*s*c[1]+s*s*b[1]]};
  const p=(t*.09+i*.23)%1.5,head=Math.min(1,p),tail=Math.max(0,p-.45);
  if(head<=tail+.02)return;
  g.beginPath();for(let s=tail;s<=head;s+=.02){const[x,y]=P(s);s===tail?g.moveTo(x,y):g.lineTo(x,y)}
  g.strokeStyle=`rgba(216,184,120,${.6*k})`;g.lineWidth=1.4;g.stroke();
  const[hx,hy]=P(head);g.fillStyle=`rgba(255,236,190,${k})`;g.beginPath();g.arc(hx,hy,2.6,0,7);g.fill();
 });
 const pl=(t*.8)%1;g.strokeStyle=`rgba(216,184,120,${(1-pl)*.8*k})`;g.lineWidth=1.5;
 g.beginPath();g.arc(a[0],a[1],4+pl*24,0,7);g.stroke();
 g.fillStyle='#d8b878';g.beginPath();g.arc(a[0],a[1],4.5,0,7);g.fill();
}
function frame(now){
 const t=(now-T0)/1000;
 pan.x+=(panT.x-pan.x)*.03;pan.y+=(panT.y-pan.y)*.03;px+=(tx-px)*.06;py+=(ty-py)*.06;
 cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);
 const X=ox+pan.x+px,Y=oy+pan.y+py;
 if(!cache&&t>(reduce?0:3.4)){cache=document.createElement('canvas');cache.width=mw*D;cache.height=mh*D;const g=cache.getContext('2d');g.scale(D,D);dots(g,99)}
 if(cache)cx.drawImage(cache,X,Y,mw,mh);else{cx.save();cx.translate(X,Y);dots(cx,reduce?99:t);cx.restore()}
 routes(cx,X,Y,reduce?5:t);requestAnimationFrame(frame);
}

/* ticket */
function bars(h,color,seed){let n=seed,y=0,s='';const r=()=>(n=(n*9301+49297)%233280)/233280;
 while(y<h){const t=[1,1.5,2.5,4,6][r()*5|0],w=34+(r()*13|0);s+=`<rect width="${w}" height="${t}" y="${y}" fill="${color}"/>`;y+=t+[2,3,4][r()*3|0]}
 return `<svg viewBox="0 0 47 ${h}" width="47" height="${h}">${s}</svg>`}
$('#bc1').innerHTML=bars(178,'#052b52',7)+'<em>70782 0 · 18863 · 59300 4 · 74921</em>';
$('#bc2').innerHTML=bars(178,'#fbf0e8',7)+'<em>70782 0 · 18863 · 59300 4 · 74921</em>';
(()=>{const c=$('#tmap'),g=c.getContext('2d'),cs=650/M.C;c.width=1300;c.height=502;g.scale(2,2);g.fillStyle='#cfcbc6';g.globalAlpha=.55;
 M.rows.forEach((row,j)=>{for(let i=0;i<M.C;i++)if(row[i]==='1'){g.beginPath();g.arc((i+.5)*cs,(j+.5)*cs-6,cs*.32,0,7);g.fill()}})})();
function fit(){
 const w=$('#tkw'),t=$('#ticket'),portrait=innerWidth<innerHeight&&innerWidth<700;let s;
 if(portrait){s=Math.min(innerWidth*.9/322,innerHeight*.56/1000);w.style.cssText=`width:${322*s}px;height:${1000*s}px`;t.style.transform=`translateX(${322*s}px) rotate(90deg) scale(${s})`}
 else{s=Math.min(innerWidth*.92/1000,innerHeight*.5/322,1.25);w.style.cssText=`width:${1000*s}px;height:${322*s}px`;t.style.transform=`scale(${s})`}
 w.dataset.rot=portrait?1:'';
}
addEventListener('resize',layout);layout();requestAnimationFrame(frame);
addEventListener('pointermove',e=>{
 const nx=e.clientX/innerWidth-.5,ny=e.clientY/innerHeight-.5;tx=-nx*26;ty=-ny*16;
 const w=$('#tkw');if(w.dataset.rot)return;
 $('#tilt').style.transform=`rotateY(${nx*8}deg) rotateX(${-ny*7}deg)`;
 const t=$('#ticket');t.style.setProperty('--gx',(nx+.5)*100+'%');t.style.setProperty('--gy',(ny+.5)*100+'%');
});

/* embarquement */
const stage=$('#stage');
function clouds(){const el=$('#clouds');
 for(let i=0;i<10;i++){const c=document.createElement('div'),w=200+Math.random()*320;c.className='cloud';c.style.cssText=`width:${w}px;height:${w*.35}px`;el.appendChild(c);
  const sx=-w+Math.random()*W*.9,sy=-w*.3-Math.random()*H*.2;
  c.animate([{transform:`translate(${sx}px,${sy}px)`,opacity:0},{opacity:.8,offset:.2},{opacity:.8,offset:.8},{transform:`translate(${sx+W*1.3}px,${sy+H*1.4}px)`,opacity:0}],{duration:(reduce?800:2800)+Math.random()*3200,delay:Math.random()*2500,easing:'linear'}).onfinish=()=>c.remove()}}
function fly(){return new Promise(res=>{
 const b=$('#beluga'),pw=Math.min(innerWidth*.82,620),ph=pw*230/620;b.style.width=pw+'px';b.style.height=ph+'px';b.style.display='block';
 const sx=W+pw*.5,sy=H*.92,ex=-pw*1.15,ey=-ph*1.6,th=Math.atan2(sy-ey,sx-ex);
 const f=(x,y,s)=>`translate(${x}px,${y}px) rotate(${th}rad) scale(${s})`;
 panT.x=110;panT.y=80;clouds();
 b.animate([{transform:f(sx,sy,.7)},{transform:f(ex,ey,1.2)}],{duration:reduce?800:7500,easing:'cubic-bezier(.4,.1,.35,1)',fill:'forwards'}).onfinish=()=>{b.style.display='none';res()}})}
async function board(){
 $('#go').disabled=true;$('#ticket').classList.add('scan');await sleep(reduce?100:1200);
 $('#stamp').classList.add('on');await sleep(reduce?100:1500);
 $('#intro').classList.add('away');await sleep(1000);
 let flight=Promise.resolve();
 for(const st of C.steps){
  $('#line').textContent=st.t;$('#sub').textContent=st.s||'';stage.className='stage big '.slice(0,st.k?11:5)+'';
  stage.className='stage'+(st.k?' big':'');void stage.offsetWidth;stage.classList.add('on');
  if(st.fly)flight=fly();await sleep(st.ms);stage.classList.remove('on');await sleep(800)}
 await flight;
 $('#after').hidden=false;document.body.classList.add('open');await sleep(150);
 $('#after').scrollIntoView({behavior:reduce?'auto':'smooth'});
}
$('#go').addEventListener('click',board);
$('#again').addEventListener('click',()=>location.reload());

/* contenu */
$('#msg').innerHTML=C.message.map(p=>`<p>${p}</p>`).join('');$('#sign').textContent='— '+C.sign;
$('#gtitle').textContent=C.gift.title;$('#gtext').textContent=C.gift.text;$('#gdate').textContent=C.gift.date;
$('#strip').innerHTML=C.photos.length?C.photos.map(p=>`<figure class="ph"><img src="${p.src}" alt="${p.cap||''}" loading="lazy" onerror="this.parentNode.remove()">${p.cap?`<figcaption>${p.cap}</figcaption>`:''}</figure>`).join(''):'<div class="ph empty">Photos à venir</div>'.repeat(3);
})();
