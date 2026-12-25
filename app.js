const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const root=$('#root'),nav=$('#sections')
const icons={
 scene:'M3 4h18v16H3zM12 4v16M6 12h3m6 0h3',
 world:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M8 4.5l9 5',
 asset:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 media:'M3 4h18v16H3zM10 9l5 3-5 3zM3 8h2m14 0h2M3 16h2m14 0h2',
 stats:'M3 3v18h18M7 16v-4m5 4V6m5 10V9',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 play:'M6 4v16l13-8Z',pause:'M7 4v16M17 4v16',step:'M6 5v14l10-7zM19 5v14',
 left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
 swap:'M12 2v20m-4-10H2m4-4-4 4 4 4m10-4h6m-4-4 4 4-4 4',
 arrow:'M4 12h15m-6-6 6 6-6 6',reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
 turn:'M2 12c0-5 20-5 20 0 0 4-10 6-16 3m4-4-5 4 5 5',
 sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2'
}
function icon(k){return `<svg viewBox="0 0 24 24" fill="${k=='play'?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`}
function escape(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function btn(id,label,ico,txt=''){return `<button id="${id}" aria-label="${label}" title="${label}">${icon(ico)}${txt}</button>`}
const names={scene:'场景对比',world:'交互环境',asset:'独立资产',media:'影像库',stats:'实测统计'}
let key,db,section='scene',sceneId=0,mode=0,group='B01',assetId=0,mediaGroup='B01',mediaId=0,tableId=4,world='',release=()=>{},stamp=0,track=[]
const decode=b=>new TextDecoder().decode(b)
async function load(id,notify){
 const res=await fetch('data/'+id+'.bin',{credentials:'omit',referrerPolicy:'no-referrer'})
 if(!res.ok)throw Error('加载失败 · HTTP '+res.status)
 const length=Number(res.headers.get('Content-Length')),reader=res.body.getReader(),chunks=[]
 let n=0
 for(;;){const {done,value}=await reader.read();if(done)break;chunks.push(value);n+=value.byteLength;if(notify&&length)notify(Math.min(99,Math.round(n/length*100)))}
 const bytes=new Uint8Array(await new Blob(chunks).arrayBuffer())
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:new TextEncoder().encode('gallery-v1:'+id)},key,bytes.slice(12))
 const payload=new Uint8Array(plain,1)
 if(!new Uint8Array(plain)[0])return payload
 return new Uint8Array(await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
const read=(f,n)=>load(db.map[f],n)
function local(bytes,type){const u=URL.createObjectURL(new Blob([bytes],{type}));track.push(u);return u}
function revoke(){track.forEach(u=>URL.revokeObjectURL(u));track=[]}
function fail(target,why,retry){
 if(!target?.isConnected)return
 target.className='loading error';target.hidden=false
 target.innerHTML=`<span>${escape(why)}</span><button>重新加载</button>`
 target.querySelector('button').onclick=retry
}
function notice(el,text){el.hidden=false;el.className='loading';el.textContent=text}
const busy=(el,msg='载入中')=>pct=>{if(el.isConnected)el.textContent=msg+'  '+pct+'%'}
async function full(el){
 if(document.fullscreenElement)return document.exitFullscreen()
 if(el.classList.contains('full')){el.classList.remove('full');return}
 try{await el.requestFullscreen()}catch{el.classList.add('full')}
}
window.addEventListener('keydown',e=>{if(e.key==='Escape')$('.full')?.classList.remove('full')})
function header(title,meta,actions='',desc=''){
 return `<div class="heading"><div><div class="row"><h1>${escape(title)}</h1>${meta}</div>${desc?'<p class="desc">'+escape(desc)+'</p>':''}</div><div class="actions">${actions}</div></div>`
}
function groupOptions(list,sel){
 return list.map(([id,n])=>`<option value="${escape(id)}" ${sel===id?'selected':''}>${escape(n)}</option>`).join('')
}
function go(next,keep=false){
 if(!db)return
 release();release=()=>{};revoke();section=next;stamp++
 if(!keep)window.scrollTo(0,0)
 $$('[data-nav]').forEach(el=>{el.classList.toggle('on',el.dataset.nav===next);el.onclick=()=>go(el.dataset.nav)})
 const view={scene:comparison,world:environment,asset:library,media:library,stats:statistics}[section]
 view()
}
function pick(i){sceneId=i;mode=0;world='';go('scene')}
function enterWorld(){world=db.scenes[sceneId].stage;go('world')}
function seeAssets(k,id=0){group=k;assetId=id;go('asset')}
function seeMedia(k,id=0){mediaGroup=k;mediaId=id;go('media')}
function gateArt(){
 const c=$('#diagram'),x=c.getContext('2d')
 function paint(){
  if(!c.isConnected)return
  c.width=1500;c.height=1220
  x.setTransform(2,0,0,2,750,664)
  const proj=(a,b,z)=>[a*.93-b*.37,(a*.37+b*.93)*.429-z*.90]
  function trace(points,tone,width=1,fill=false){
   x.beginPath();points.forEach(([a,b,z],i)=>x[i?'lineTo':'moveTo'](...proj(a,b,z)))
   x.strokeStyle=tone;x.lineWidth=width
   if(fill){x.fillStyle='#f7f7f4';x.fill()}
   x.stroke()
  }
  let seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
  function ring(r,z,col,fill=false,w=1){trace(seq(120,t=>[r*Math.cos(6.283*t),r*Math.sin(6.283*t),z]),col,w,fill)}
  const ink='#263c34',green='#587469',orange='#ed542a'
  for(let i=0;i<15;i++)ring(250-i*4,-109+Math.cos(i*.23)*10,i%7?green:ink,false,i%7?.7:2)
  for(let i=0;i<64;i++)trace(seq(14,t=>[(250-56*t)*Math.sin(i*.0982),(250-56*t)*Math.cos(i*.0982),-109+10*Math.cos(t*3.22)]),green,.8)
  ring(158,-119,ink,true);ring(97,-120,green)
  for(let f=0;f<15;f++){
   const d=f*6.283/14
   trace(seq(55,t=>[135+Math.sin(t*3.14159)*(89+13*Math.cos(d)),13*Math.sin(d),33+68*Math.cos(t*3.14159)]),f%4?green:ink,f%4?.9:1.9)
  }
  for(let i=0;i<=26;i++) {
   let t=i/26,r=87+69*Math.pow(t,.45),z=-115+240*t
   ring(r,z,i%5?green:ink,true,i%5?.75:1.6)
  }
  for(let i=1;i<=26;i++){
   let t=i/26,r=87+69*Math.pow(t,.45)
   trace(seq(70,f=>[r*Math.cos(Math.PI*f-.38),r*Math.sin(Math.PI*f-.38),-115+240*t]),i%5?green:ink,i%5?.8:1.5)
  }
  for(let i=0;i<=38;i++){
   let a=Math.PI*i/38-.38
   trace(seq(35,t=>[(87+69*Math.pow(t,.45))*Math.cos(a),(87+69*Math.pow(t,.45))*Math.sin(a),-115+240*t]),i<18?green:orange,i%4?.88:1.65)
  }
  ring(156,125,ink,true,2.2);ring(148,125,orange,false,2)
  for(let i=1;i<14;i++)trace(seq(61,t=>{const a=t*Math.PI-.38;return [(148-i*1.8)*Math.cos(a),(148-i*1.8)*Math.sin(a),125+i*0.2]}),'#b0b8b2',.7)
  x.strokeStyle=orange;x.lineWidth=1.4
  for(let [i,j]of [[-276,-218],[276,-218],[-276,252],[276,252]]){
   x.beginPath();x.moveTo(i,j-Math.sign(j)*23);x.lineTo(i,j);x.lineTo(i-Math.sign(i)*23,j);x.stroke()
  }
 }
 paint()
}
async function open(){
 gateArt()
 const raw=new URLSearchParams(location.hash.slice(1)).get('k')
 if(!raw)return
 history.replaceState({},'',location.pathname)
 try{
  const arr=Uint8Array.from(atob(raw.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0))
  key=await crypto.subtle.importKey('raw',arr,'AES-GCM',false,['decrypt'])
  arr.fill(0);$('#notice').textContent='正在验证访问链接…'
  db=JSON.parse(decode(await load('catalog')))
  $('#badg').hidden=true;nav.hidden=false
  nav.innerHTML=Object.entries(names).map(([k,n])=>`<button data-nav="${k}">${icon(k)}${n}</button>`).join('')
  $('#lock').hidden=false;$('#lock').innerHTML=icon('lock')+'锁定';$('#lock').onclick=()=>{key=null;db=null;location.replace(location.pathname)}
  go('scene')
 }catch(e){if($('#notice'))$('#notice').textContent='无法解锁，请检查网络后用完整的授权链接重新进入。';else throw e}
}

const time=t=>[Math.floor((t||0)/60),Math.floor((t||0)%60)].map(n=>String(n).padStart(2,'0')).join(':')
const tiles=new Map()
async function thumb(img,m){
 const id=m.poster
 if(!tiles.has(id)){
  const pic=await createImageBitmap(new Blob([await read(id)],{type:'image/jpeg'}))
  const c=document.createElement('canvas');c.width=416;c.height=212
  const width=pic.width/m.cols,height=pic.height-m.cut
  const h=Math.min(height,width*212/416)
  c.getContext('2d').drawImage(pic,width*(m.cols-1),m.cut+.48*(height-h),width,h,0,0,416,212)
  tiles.set(id,c.toDataURL('image/jpeg',.87));pic.close()
 }
 img.src=tiles.get(id)
}
function comparison(){
 const token=stamp,m=db.scenes[sceneId],labels=m.labels
 let col=m.cols-1,slide=.5,frame=0,frameSource=null,af,valid=0,imageLoad=0,playWanted=false
 const choices=`<div class="seg">${['双屏对照','滑动对照','原片'].map((l,i)=>`<button class="${mode===i?'on':''}" data-mode="${i}">${icon(['scene','swap','media'][i])}${l}</button>`).join('')}</div>`
 root.innerHTML=header(m.title,`<span class="tag">${m.k}${m.ver===m.k?'':' · '+m.ver}</span>`,choices+`<button id="enter" class="primary">进入交互环境 ${icon('arrow')}</button>`)+`
 <section class="player" aria-label="原始画面与重建画面对比">
 <canvas id="film" aria-label="原片与重建画面"></canvas><span class="badge">原始 EGO</span><span class="badge other"></span>
 <div class="transport" id="controls">${btn('play','播放或暂停','play')}${btn('step','前进一帧','step')}
 <div class="clock"><b id="now">00:00</b><span> / <span id="duration">00:00</span></span></div>
 <input type="range" aria-label="视频播放进度" value="0" min="0" max="1" step=".001" class="rail" id="scrub">
 <button id="speed" title="切换播放速度">1×</button>${btn('expand','全屏','full')}</div>
 <div class="transport still" hidden><div class="row">${m.frames?.map(([label],j)=>`<button data-frame="${j}">${label}</button>`).join('')||''}</div>${btn('expandStill','全屏','full')}</div>
 <div class="loading">加载对比画面</div></section>
 <div class="tray"><div class="between"><div class="row"><h2>场景选择</h2><span class="num">${String(sceneId+1).padStart(2,'0')} / ${db.scenes.length}</span></div>
 <div class="row"><button id="benchLink">EGO6 · 五组工作台 ${icon('arrow')}</button>${btn('prev','上一场景','left')}${btn('next','下一场景','right')}</div></div>
 <div class="film">${db.scenes.map((v,i)=>`<button class="tile ${i===sceneId?'on':''}" data-i="${i}"><img alt=""><small>${v.k}</small><span class="title">${v.title}</span></button>`).join('')}</div></div>
 <section class="block"><div class="between"><h2>${m.src} · ${m.k}</h2>${m.cols===3?`<select id="version" aria-label="选择重建对比版本"><option value="2">${labels[2]} 重建</option><option value="1">${labels[1]} 重建</option></select>`:''}</div><p>${escape(m.desc)}</p>
 <div class="row"><button class="soft" id="items">${icon('asset')}相关资产</button><button class="outline" id="videos">${icon('media')}更多影像</button><button class="outline" id="metrics">${icon('stats')}复测记录</button></div></section>`
 const canvas=$('#film'),ctx=canvas.getContext('2d'),area=$('.player'),scrub=$('#scrub'),loader=$('.loading')
 const vid=document.createElement('video')
 vid.playsInline=true;vid.muted=true;vid.preload='auto';vid.loop=true
 const ref=$('.badge.other')
 function paint(){
  const src=mode===2?(valid===2&&vid.readyState>=2?vid:null):(valid===1&&vid.readyState>=2?vid:frameSource)
  const w=canvas.width,h=canvas.height
  ctx.fillStyle='#121614';ctx.fillRect(0,0,w,h)
  if(!src||!w||!h)return
  let a=(src.videoWidth||src.width)/(mode===2?1:m.cols),t=mode===2?0:m.cut,b=(src.videoHeight||src.height)-t
  function draw(i,x,bw){
   const sc=Math.min(Math.max(bw/a,h/b),Math.min(bw/a,h/b)*(mode===2?1:mode===1?1:1.10)),dw=a*sc,dh=b*sc
   ctx.save();ctx.beginPath();ctx.rect(x,0,bw,h);ctx.clip()
   ctx.drawImage(src,a*i,t,a,b,x+(bw-dw)*.5,(h-dh)*.5,dw,dh)
   ctx.restore()
  }
  if(mode===0){draw(0,0,w/2);draw(col,w/2,w/2);ctx.fillStyle='#ffffff99';ctx.fillRect(w/2-1,0,2,h)}
  else if(mode===1){
   draw(col,0,w);ctx.save();ctx.beginPath();ctx.rect(0,0,w*slide,h);ctx.clip();draw(0,0,w);ctx.restore()
   const x=w*slide,y=h/2,r=20*w/canvas.clientWidth
   ctx.fillStyle='#fff';ctx.fillRect(x-1.5,0,3,h);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
   ctx.lineWidth=r*.12;ctx.strokeStyle='#343a35'
   for(let j of [-1,1]){ctx.beginPath();ctx.moveTo(x+j*r*.23,y-r*.29);ctx.lineTo(x+j*r*.52,y);ctx.lineTo(x+j*r*.23,y+r*.29);ctx.stroke()}
  }else draw(0,0,w)
 }
 function update(){
  const d=vid.duration||1,cur=vid.currentTime
  scrub.value=cur/d;scrub.style.setProperty('--fill',cur/d*100+'%')
  $('#now').textContent=time(cur);$('#duration').textContent=time(vid.duration)
  paint()
 }
 function animate(){if(token!==stamp||vid.paused)return;update();af=requestAnimationFrame(animate)}
 const ro=new ResizeObserver(()=>{canvas.width=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2));canvas.height=Math.round(canvas.clientHeight*Math.min(devicePixelRatio,2));paint()})
 ro.observe(canvas)
 vid.onplay=()=>{$('#play').innerHTML=icon('pause');cancelAnimationFrame(af);animate()}
 vid.onpause=()=>{cancelAnimationFrame(af);if(token===stamp)$('#play').innerHTML=icon('play')}
 vid.onseeked=update
 function playback(){if(vid.paused){playWanted=true;vid.play().catch(()=>{})}else{playWanted=false;vid.pause()}}
 $('#play').onclick=playback;$('#step').onclick=()=>{playWanted=false;vid.pause();vid.currentTime+=mode===2?1/30:m.k.startsWith('N')?1/30:.1}
 scrub.oninput=()=>{vid.currentTime=(vid.duration||0)*Number(scrub.value);update()}
 $('#speed').onclick=()=>{const rates=[1,1.5,2,.5];vid.playbackRate=rates[(rates.indexOf(vid.playbackRate)+1)%rates.length];$('#speed').textContent=vid.playbackRate+'×'}
 $('#expand').onclick=$('#expandStill').onclick=()=>full(area)
 function move(e){const rect=canvas.getBoundingClientRect();slide=Math.min(.985,Math.max(.015,(e.clientX-rect.x)/rect.width));paint()}
 canvas.onpointerdown=e=>{if(mode===1){canvas.setPointerCapture(e.pointerId);move(e)}}
 canvas.onpointermove=e=>{if(mode===1&&canvas.hasPointerCapture(e.pointerId))move(e)}
 canvas.onclick=()=>{if(mode!==1&&!$('#controls').hidden)playback()}
 async function still(){
  const seq=++imageLoad
  $$('[data-frame]').forEach(b=>b.classList.toggle('on',+b.dataset.frame===frame))
  const poster=m.frames?m.frames[frame][1]:m.poster
  const img=await createImageBitmap(new Blob([await read(poster)],{type:'image/jpeg'}))
  if(seq!==imageLoad||stamp!==token){img.close();return}
  frameSource?.close();frameSource=img;paint();if(valid!==2)loader.hidden=true
 }
 async function loadMode(){
  let state=mode===2?2:m.frames?3:1
  area.classList.toggle('slide',mode===1);ref.textContent=labels[col].includes('重建')?labels[col]:labels[col]+' 重建';ref.hidden=mode===2
  $('#controls').hidden=state===3;$('.still').hidden=state!==3
  $$('[data-mode]').forEach(b=>b.classList.toggle('on',Number(b.dataset.mode)===mode))
  if(state===valid){paint();return}
  valid=state;const which=++imageLoad
  const prior=vid.readyState>0?vid.currentTime/vid.duration:null
  vid.pause();vid.removeAttribute('src');vid.load()
  notice(loader,'载入中')
  if(state===3){still().catch(()=>fail(loader,'画面加载失败',()=>go('scene')));return}
  if(state===1&&!frameSource)still().catch(()=>{})
  const id=m.orig
  const f=state===1?m.movie:id
  const ticket=++videoLoad
  $('#play').disabled=true
  try{
   const bytes=await read(f,busy(loader,'加载视频'))
   if(token!==stamp||ticket!==videoLoad||state!==valid)return
   vid.onloadedmetadata=()=>{vid.currentTime=prior===null||!isFinite(prior)?Math.min(vid.duration-.1,m.cover):prior*vid.duration}
   vid.onloadeddata=()=>{if(token!==stamp||ticket!==videoLoad)return;loader.hidden=true;$('#play').disabled=false;update();if(playWanted)vid.play().catch(()=>{})}
   vid.onerror=()=>{if(valid===state&&vid.getAttribute('src'))fail(loader,'视频解码失败',()=>go('scene'))}
   vid.src=local(bytes,'video/mp4');vid.load()
  }catch{if(valid===state)fail(loader,'视频加载失败，请检查网络',()=>go('scene'))}
 }
 let videoLoad=0;loadMode()
 $$('[data-mode]').forEach(b=>b.onclick=()=>{mode=+b.dataset.mode;loadMode()})
 $$('[data-frame]').forEach(b=>b.onclick=()=>{frame=+b.dataset.frame;still().catch(()=>fail(loader,'静帧加载失败',()=>go('scene')))})
 if($('#version'))$('#version').onchange=e=>{col=+e.target.value;if(mode===2){mode=0;loadMode()}ref.textContent=labels[col]+' 重建';paint()}
 $('#enter').onclick=enterWorld;$('#items').onclick=()=>seeAssets(m.k)
 $('#benchLink').onclick=()=>seeMedia('EGO6')
 if(m.k==='H02'){
  const food=document.createElement('button')
  food.className='soft';food.textContent='查看食品包装对照'
  food.onclick=()=>seeMedia('H02',Math.max(0,db.media.filter(x=>x.g==='H02').findIndex(x=>x.n.includes('包装替换'))))
  $('#items').before(food)
 }
 $('#metrics').onclick=()=>{tableId=4;go('stats')}
 $('#videos').onclick=()=>{const g=m.k.startsWith('N')?'V11r':m.k;seeMedia(g,m.k.startsWith('N')?db.media.filter(x=>x.g===g).findIndex(x=>x.n.includes(m.k)):0)}
 const strip=$('.film')
 for(const k of ['prev','next']){const b=$('#'+k);b.className='round';b.onclick=()=>pick((sceneId+(k==='next'?1:-1)+db.scenes.length)%db.scenes.length)}
 const observer=new IntersectionObserver(entries=>entries.filter(x=>x.isIntersecting).forEach(({target})=>{observer.unobserve(target);thumb(target.querySelector('img'),db.scenes[+target.dataset.i]).catch(()=>{})}),{root:strip,rootMargin:'0px 150px'})
 $$('.tile').forEach(el=>{el.onclick=()=>pick(+el.dataset.i);observer.observe(el)})
 const selected=$('.tile.on');strip.scrollLeft=selected.offsetLeft-strip.offsetLeft-(strip.clientWidth-selected.clientWidth)/2
 function keyboard(e){if(e.code==='Space'&&!['BUTTON','INPUT','SELECT'].includes(e.target.tagName)&&!$('#controls').hidden){e.preventDefault();playback()}}
 document.addEventListener('keydown',keyboard)
 release=()=>{cancelAnimationFrame(af);observer.disconnect();ro.disconnect();frameSource?.close();vid.onloadeddata=vid.onseeked=vid.onpause=vid.onplay=vid.onerror=null;vid.pause();vid.removeAttribute('src');vid.load();document.removeEventListener('keydown',keyboard)}
}

async function environment(){
 const token=stamp
 const m=db.scenes[sceneId]
 const choices=m.k==='Q01'?['Q01']:m.k==='B01'?['V13.9','V9.7','V11','V9','V8.7','V8']:m.k==='S01'?['V11']:m.k.startsWith('H')?['V9.7','V11','V9','V8.7','V8']:['V11r',...(['N1101','N1102'].includes(m.k)?['V11']:[])]
 if(!choices.includes(world))world=choices[0]
 root.innerHTML=header('交互环境','',`<div class="tools"><select id="world" aria-label="交互场景">${groupOptions(db.scenes.map((x,i)=>[i,x.k+' · '+x.title]),sceneId)}</select><select id="build" aria-label="工作台版本">${groupOptions(choices.map(k=>[k,k]),world)}</select><button class="outline" id="large">${icon('full')}全屏</button></div>`)+`<section class="worldFrame"><iframe allow="fullscreen" title="MuJoCo 工作台" sandbox="allow-scripts allow-downloads"></iframe><div class="loading">加载交互场景</div></section><div class="block"><h2>${m.title} · ${world}</h2><p>拖动空白处环绕，滚轮缩放。选择物品后抓起、移动、旋转，再释放。推荐使用桌面浏览器，移动设备可横屏查看。</p><p>${escape(m.desc)}</p><div class="row"><button class="outline" id="back">返回对比</button><button class="soft" id="catalog">浏览独立资产</button></div></div>`
 const box=$('.worldFrame'),frame=$('iframe'),mask=$('.loading')
 $('#large').onclick=()=>full(box)
 $('#world').onchange=e=>{sceneId=+e.target.value;world='';mode=0;go('world')}
 $('#build').onchange=e=>{world=e.target.value;go('world')}
 $('#back').onclick=()=>go('scene');$('#catalog').onclick=()=>seeAssets(m.k)
 release=()=>{frame.remove()}
 try{
  const bytes=await read(db.worlds[world],busy(mask,'加载交互场景'))
  if(stamp!==token)return
  let html=decode(bytes)
  const modules="async function bootLibrary(arg,body){const path=URL.createObjectURL(new Blob(['export default function('+arg+'){\\n',body,'\\n}'],{type:'text/javascript'}));try{return (await import(path)).default}finally{URL.revokeObjectURL(path)}}\n"
  html=html.replace('async function main(){',modules+'async function main(){').replace(/new Function\('([A-Za-z]+)',await source\('([a-z]+)'\)\)/g,"(await bootLibrary('$1',await source('$2')))")
  html=html.replaceAll('location.hash.slice(1)',JSON.stringify(world==='V13.9'?'anon':m.k))
  html=html.replace(/<a [^>]*href=["'](?:review|compare|food|assets)\.html[^>]*>[\s\S]*?<\/a>/gi,'')
  const handshake=e=>{
   if(e.source!==frame.contentWindow||e.data!=='r2s:ready'||stamp!==token)return
   window.removeEventListener('message',handshake)
   frame.contentWindow.postMessage({type:'r2s:scene',html},'*')
   mask.hidden=true
  }
  window.addEventListener('message',handshake)
  release=()=>{window.removeEventListener('message',handshake);frame.remove()}
  frame.src='./world.html'
 }catch{fail(mask,'交互场景加载失败',()=>go('world'))}
}
function library(){
 const media=section==='media',all=media?db.media:db.assets
 const labels=media?[['B01','B01 · 杯碟搬运'],['S01','S01 · 黑釉杯碟'],['H01','H01 · 白板与摩卡壶'],['H02','H02 · 食品包装'],['Q01','Q01 · 泡茶工作台'],['EGO6','EGO6 · 五段原片'],['HOT3D','HOT3D · 24 段原片'],['PACK','V10 · 包装检视'],['V11r','V11r · 工作区对照']]:db.groups.map(([k,title])=>[k,k+' · '+title])
 const current=media?mediaGroup:group
 root.innerHTML=header(names[section],`<span class="num">${all.length} 项</span>`,media?'<button class="outline" id="toassets">查看相关资产</button>':'<button class="outline" id="tomedia">查看相关影像</button>')+`<section class="split"><div class="sidebar"><select id="group" aria-label="选择分组">${groupOptions(labels,current)}</select><input type="search" placeholder="搜索全部${media?'影像':'模型'}" id="filter" aria-label="搜索"><div class="shelf"></div></div><div class="panel"></div></section>`
 const shelf=$('.shelf'),panel=$('.panel')
 let gen=0,cleanup=()=>{},currentGroup=current,chosen=null
 const jump=()=>{let k=currentGroup
  if(!chosen)return
  const index=all.filter(x=>x.g===k).indexOf(chosen)
  if(media){
   if(k==='EGO6')return seeAssets('EGO6',index)
   if(k==='HOT3D'){
    const clip=String(Number(chosen.n.slice(0,6)))
    const linked=db.assets.filter(x=>x.g==='P20').findIndex(x=>x.desc.includes('/ '+clip+' '))
    if(linked>=0)return seeAssets('P20',linked)
    const code=chosen.n.split(' · ')[1].split(' ')[0]
    if(code.startsWith('V2'))return seeAssets('V2',Math.max(0,db.assets.filter(x=>x.g==='V2').findIndex(x=>x.n.includes(clip))))
    k=code.startsWith('U')?'PACK':code
   }
   if(k==='V11r')k=chosen.n.split(' ')[0]
   seeAssets(k)
  }else{
   if(['BENCH','EGO6'].includes(k))return seeMedia('EGO6',Math.min(index,4))
   if(k==='B97')k='B01'
   if(['V2','P20'].includes(k)){
    const id=k==='V2'?chosen.n.split(' ').at(-1):chosen.desc.split(' / ')[1].split(' ')[0]
    return seeMedia('HOT3D',Math.max(0,db.media.filter(x=>x.g==='HOT3D').findIndex(x=>x.n.startsWith(id.padStart(6,'0')))))
   }
   if(k.startsWith('N'))return seeMedia('V11r',Math.max(0,db.media.filter(x=>x.g==='V11r').findIndex(x=>x.n.startsWith(k))))
   seeMedia(k)
  }
 }
 $('#toassets,#tomedia').onclick=jump
 $('#group').onchange=e=>media?seeMedia(e.target.value):seeAssets(e.target.value)
 function list(){
  const txt=$('#filter').value.toLowerCase().trim()
  let rows=all.filter(x=>txt?(x.n+' '+x.g+' '+(x.desc||'')).toLowerCase().includes(txt):x.g===current)
  shelf.innerHTML=rows.map((x,i)=>`<button><span>${txt?x.g:String(i+1).padStart(2,'0')}</span>${escape(x.n)}</button>`).join('')||'<p>没有匹配项</p>'
  const nodes=$$('.shelf button')
  nodes.forEach((b,i)=>b.onclick=()=>select(i))
  function select(i){
   if(!nodes[i])return
   const item=rows[i]
   currentGroup=item.g;chosen=item
   nodes.forEach((n,j)=>n.classList.toggle('on',j===i))
   if(media){if(!txt)mediaId=i;play(item)}else{if(!txt)assetId=i;view(item)}
  }
  if(!txt)select(media?mediaId:assetId)
 }
 $('#filter').oninput=list
 async function play(item){
  const id=++gen
  cleanup();revoke()
  panel.innerHTML=`<div class="media"><div class="loading">加载影像</div></div><h2>${escape(item.n)}</h2><p class="details">${item.g==='PACK'?'商品识别与包装检视，替代图案仅供外观对照。':item.g==='EGO6'||item.g==='HOT3D'?'完整时长的网页播放版，保留录制画面，未附音轨。':'影像记录保留各版本的原始标记。'}</p>`
  const container=$('.media'),mask=$('.loading')
  try{
   const bytes=await read(item.f,busy(mask,'加载影像'))
   if(id!==gen)return
   let isPhoto=item.kind==='image',el=document.createElement(isPhoto?'img':'video')
   el.onloadeddata=el.onload=()=>mask.hidden=true
   el.onerror=()=>fail(mask,'浏览器无法播放此影像',()=>play(item))
   if(!isPhoto){el.controls=true;el.playsInline=true;el.muted=true;el.preload='auto'}
   el.src=local(bytes,isPhoto?'image/jpeg':'video/mp4')
   container.prepend(el)
   let pair=null
   cleanup=()=>{pair?.dispose();el.onerror=null;if(!isPhoto)el.pause();el.removeAttribute('src');el.remove()}
   if(item.g==='EGO6'){
    const asset=db.assets.find(a=>a.g==='BENCH'&&a.desc.startsWith(item.n.slice(-6)))
    if(!asset)return
    const side=document.createElement('section')
    side.className='twins';container.before(side);side.append(container)
    side.insertAdjacentHTML('beforeend','<div class="viewer"><div class="name">重建工作台<small>拖动旋转 · 滚轮缩放</small></div><div class="toolbar">'+btn('turn','旋转','turn')+btn('sun','换光','sun')+btn('wire','线框','world')+btn('reset','复位','reset')+btn('zoom','全屏','full')+'</div><div class="loading">载入场景</div></div>')
    const other=side.querySelector('.viewer')
    other.querySelector('#zoom').onclick=()=>full(other)
    try{
     const [model,mod]=await Promise.all([read(asset.f),import('./viewer.js')])
     if(id!==gen)return
     pair=await mod.show(other,model)
     if(id!==gen){pair.dispose();return}
     other.querySelector('.loading').hidden=true
    }catch{fail(other.querySelector('.loading'),'无法加载工作台',()=>play(item))}
   }
  }catch{fail(mask,'影像加载失败',()=>play(item))}
 }
 async function view(item){
  const id=++gen
  cleanup();revoke()
  panel.innerHTML=`<div class="viewer"><div class="name">${escape(item.n)}<small>${item.g} · GLB</small></div><div class="toolbar">${btn('turn','自动旋转','turn','旋转')}${btn('sun','切换光照','sun','换光')}${btn('wire','切换线框','world','线框')}${btn('reset','重置视角','reset')+btn('zoom','全屏','full')}</div><div class="loading">读取三维模型</div></div><p class="details">拖动旋转 · 滚轮缩放 · 右键平移　${escape(item.desc||'此处为外观预览，动力学操作请进入交互环境。')}</p>`
  const box=$('.viewer'),mask=$('.loading')
  $('#zoom').onclick=()=>full(box)
  try{
   const [bytes,mod]=await Promise.all([read(item.f,busy(mask,'解密模型')),import('./viewer.js')])
   if(id!==gen)return
   const object=await mod.show(box,bytes)
   if(id!==gen){object.dispose();return}
   cleanup=object.dispose;mask.hidden=true
  }catch(e){if(id===gen)fail(mask,'模型加载失败，请检查 WebGL 2 支持。'+String(e.message).slice(0,90),()=>view(item))}
 }
 release=()=>{gen++;cleanup()}
 list()
}
function statistics(){
 const values=[['交互与接触','37 / 37','500 步运行通过',4],['单件与包装','158 / 158','500 步运行通过',5],['P20 双模式','20 / 20','首次审核通过',7],['EGO6 六件','5 / 6','首审通过，复核 6 / 6',13]]
 root.innerHTML=header('实测统计','<span class="tag">19 张表</span>')+
 `<div class="metric">${values.map(([t,v,d,i])=>`<button data-table="${i}" class="${tableId===i?'on':''}">${t}<strong>${v}</strong><small>${d}</small></button>`).join('')}</div><section class="stats"><div class="between tools"><select id="sheet" aria-label="实测工作表">${groupOptions(db.tables.map((x,i)=>[i,x.book+' / '+x.name]),tableId)}</select><input type="search" id="search" placeholder="筛选当前表" aria-label="筛选表格"></div><div class="scroll"></div><p id="explain"></p></section>`
 $$('[data-table]').forEach(b=>b.onclick=()=>{tableId=+b.dataset.table;go('stats',true)})
 $('#sheet').onchange=e=>{tableId=+e.target.value;go('stats',true)}
 let t=db.tables[tableId],rows=t.rows
 const old=t.book==='Legacy-retest',position=tableId<=2||tableId===13?0:old?2:3
 let head=rows[position],body=rows.slice(position+1)
 if(tableId===13){
  body=body.map(r=>r.map((v,i)=>i===4&&v!==''?(Number(v)*100).toFixed(2)+'%':v))
 }
 if(tableId<2){
  const names={package:'发布包',case:'案例',kind:'类型',file:'入口路径',sha256:'校验值',free:'自由关节',hinge:'铰链',geom:'几何体',mesh:'网格',steps:'步数',sim_s:'仿真秒数',warnings:'警告',status:'复测',files:'独立 XML'}
  head=head.map(x=>names[x]||x)
 }
 $('#explain').textContent=tableId===13?'EGO6 · 卷尺修正夹具后复核通过。螺钉、螺母使用厂商规格作参照。餐叉耗时包含记录间隔。':old?'历史复核按原记录展示。分段计时与端到端计时口径不同。':tableId===2||t.book==='P20'?'P20 · 10 件实物，每件各用单图和视频重建一次。首次审核结果与短时运行检查分开统计。':'MuJoCo 4.2.0 · 195 个模型入口含跨版本重复项。按 XML 校验值去重为 150 份。短时运行通过不能替代视觉与物理真实性验收。'
 function draw(){
  let q=$('#search').value.toLowerCase().trim(),n=Math.max(head.length,...body.map(x=>x.length))
  const cell=(x,tag='td',span=1)=>{
   let text=String(x??'')
   let cls=text.length>36?'long':text==='通过'?'ok':''
   return `<${tag} class="${cls}" colspan="${span}">${escape(text)}</${tag}>`
  }
  $('.scroll').innerHTML='<table><thead><tr>'+head.map(x=>cell(x,'th')).join('')+'</tr></thead><tbody>'+body.filter(r=>r.join(' ').toLowerCase().includes(q)).map(r=>{
   let row=r.slice()
   if(tableId===7&&['单图','视频','合计'].includes(row[0]))row[6]=(Number(row[6])*100).toFixed(1)+'%'
   if(tableId===3&&row.length===7)row[3]=(Number(row[3])*100).toFixed(1)+'%'
   return '<tr'+(r.length<=2?' class="section"':'')+'>'+row.map((x,i)=>cell(x,'td',i===r.length-1?n-i:1)).join('')+'</tr>'
  }).join('')+'</tbody></table>'
  if(!$('.scroll tbody tr'))$('.scroll').insertAdjacentHTML('beforeend','<p style="padding:18px">无匹配数据</p>')
 }
 $('#search').oninput=draw;draw()
}
open()

