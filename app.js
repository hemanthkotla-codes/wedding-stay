// Wedding stay. Guest details are not in this file: they load from the database after sign-in.
const $id=i=>document.getElementById(i);
function start(D,api){
const {GROUPS,LIST,AGE,MEN,ASK,PLAN,REL,TICKET,SEAT,OWN,TREE,SAVED,TRAINAT,FLIGHTAT,TRAINTEXT,FLIGHTTEXT,ROOT,ME}=D,canEdit=api.role==='editor';
document.getElementById('legs').innerHTML=D.LEGS;
const $=i=>document.getElementById(i);
// Floor and rug colour for each room picture
const LOOK={v1:['#e9cfae','#e7b7a4'],v2:['#dfc9b4','#a9c4cf'],v3:['#ecd9bd','#b5c7a3'],v4:['#e2c3a2','#d9b3c4'],vh:['#ecd6b6','#c9808c'],vd:['#dccbb8','#b9c9dc'],c1:['#e6c9a5','#aac7b4'],c2:['#ead6bd','#e2b59a'],c3:['#dcc3a8','#b4bfdc'],c4:['#ecd2ad','#d8b0bb'],c5:['#e2cfb9','#e6cd8c'],c6:['#e6c9a5','#aac7b4'],c7:['#ead6bd','#e2b59a'],c8:['#dcc3a8','#b4bfdc']};
const BANDS=[['Children','under 13',1,12],['Teens','13 to 17',13,17],['Young adults','18 to 24',18,24],['25 to 30','',25,30],['31 to 45','',31,45],['46 to 59','',46,59],['Elders','60 and over',60,120]];
let was={};
const G={},id=n=>n.toLowerCase().replace(/ /g,'_');
for(const l of LIST.split('\n')){const[g,ns]=l.split('|');for(const u of ns.split(',')){const p=u.split('+');p.forEach((n,i)=>G[id(n)]={n,g,mate:p[1-i]&&p.length>1?id(p[1-i]):null})}}
const IDS=Object.keys(G);
const ROOMS={v1:'Bedroom 1',v2:'Bedroom 2',v3:'Bedroom 3',v4:'Bedroom 4',vh:'Living hall',vd:'Dormitory'};for(let i=1;i<9;i++)ROOMS['c'+i]='Cottage '+i;
const DEF={cap_v:4,cap_c:4,cap_h:10};for(const r in PLAN)PLAN[r].split(',').forEach((n,i)=>DEF[id(n)]=r+':'+i);

for(const g of IDS){DEF['age_'+g]=AGE[g]||0;DEF['sex_'+g]=ASK.includes(g)?'':MEN.includes(g)?'m':'f'}
DEF.fdate='';Object.assign(DEF,SAVED);
let typing=true;
let remote={},dirty={},undo=[],redo=[],sel=null,group=null,ready=false,exists=false,busy=false,ref=null,mode='Loading saved plan';
const st=()=>({...DEF,...remote,...dirty});
const cap=(r,s)=>r==='vd'?8:r==='vh'?+s.cap_h||10:+(r[0]==='v'?s.cap_v:s.cap_c)||4;
// Who sleeps where. Bad or clashing values fall back to a free bed, then to the tray.
function layout(){const s=st(),o={},pos={},out=[],late=[];for(const r in ROOMS)o[r]=[];
  for(const g of IDS){const m=/^(\w\w):(\d\d?)$/.exec(s[g]||'');if(!m||!ROOMS[m[1]]){out.push(g);continue}
    if(o[m[1]][+m[2]])late.push([g,m[1]]);else{o[m[1]][+m[2]]=g;pos[g]=[m[1],+m[2]]}}
  for(const[g,r]of late){let i=0;while(o[r][i])i++;if(i<cap(r,s)){o[r][i]=g;pos[g]=[r,i]}else out.push(g)}
  return{s,o,pos,out}}
function change(ch,hist=true){if(!canEdit){say('You have view access. Ask the owner if you need to make changes.');return}const s=st(),old={},c={};for(const k in ch)if(s[k]!==ch[k]){old[k]=s[k];c[k]=ch[k]}
  if(!Object.keys(c).length)return;if(hist){undo.push([old,c]);redo=[]}Object.assign(dirty,c);render();flush()}
async function flush(){
  if(!ready||busy||!Object.keys(dirty).length)return;
  busy=true;mode='Saving';stat();const send={...dirty};let ok=true;
  try{if(exists)await ref.update(send);else{await ref.set({...DEF,...remote,...send});exists=true}
    Object.assign(remote,send);for(const k in send)if(dirty[k]===send[k])delete dirty[k];mode='Saved'}
  catch{ok=false;mode='Could not save the last change. It will retry with your next move.'}
  busy=false;stat();if(ok)flush()}

const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const col=g=>GROUPS.find(x=>x[0]===G[g].g)[2];
const team=(g,L)=>{const m=G[g].mate;return $('pair').checked&&m&&(L.pos[g]?.[0]===L.pos[m]?.[0])?[g,m]:[g]};
const names=a=>a.map(g=>G[g].n).join(' and ');
function token(g,L){const q=$('q').value.trim().toLowerCase(),dim=(q&&!G[g].n.toLowerCase().includes(q))||(group&&G[g].g!==group),on=sel&&team(sel,L).includes(g);
  return `<button class="g${dim?' dim':''}${on?' sel':''}${was[g]!==undefined&&was[g]!==String(L.pos[g])?' land':''}" data-g="${g}" style="--c:${col(g)};--t:${GROUPS.find(x=>x[0]===G[g].g)[3]}"><svg aria-hidden="true"><use href="#face"/></svg><span>${esc(G[g].n)}</span></button>`}
function room(r,L){const c=cap(r,L.s),a=L.o[r],n=a.filter(Boolean).length,len=Math.max(c,a.length),H=r==='vh',d=r==='vd'||H;
  const slot=i=>`<div class="slot ${H||(!d&&i>1)?'mat':d?'one':''}${i>=c?' over':''}" data-slot="${r}:${i}">${a[i]?token(a[i],L):`<button class="free" aria-label="Free place ${i+1}, ${ROOMS[r]}">${H?'Mattress':d||i<2?'Free':r[0]==='v'?'Extra bed':'Mattress'}</button>`}</div>`;
  let h='';for(let i=0;i<len;i++)h+=!d&&i===0?`<div class="dbl">${slot(0)}`:!d&&i===1?slot(1)+'</div>':slot(i);
  const over=a.some((g,i)=>g&&i>=c),free=c-n,idle=r[0]==='c'&&!n,x=c-2,more=(w)=>x>0?`, ${x} ${w}${x>1?(w==='mattress'?'es':'s'):''}`:'';
  const text=H?c+' floor mattresses':d?'8 single beds':r[0]==='v'?'Double bed'+more('extra bed'):'Double bed'+more('mattress')+', washroom, gallery';
  const tag=over?'Too many':idle?'Not needed':free>0?`${free} free`:'Full';
  return `<section class="room${d?' full':''}${H?' hallroom':''}${idle?' idle':''}" data-room="${r}"><div class="pic" style="--f:${LOOK[r][0]};--r:${LOOK[r][1]}"><span class="tag${over?' bad':''}">${tag}</span><svg aria-hidden="true"><use href="#plant"/></svg><div class="beds">${h}</div></div><div class="cap"><h3>${ROOMS[r]}</h3><span>${n} of ${c}</span><p>${text}</p></div></section>`}
const person=(g,extra='',cls='',under='')=>{const c=GROUPS.find(x=>x[0]===G[g].g);return `<li class="p ${cls}${group&&group!==c[0]?' dim':''}" style="--c:${c[2]};--t:${c[3]}"><div class="av"><svg aria-hidden="true"><use href="#awake"/></svg></div>${esc(G[g].n)}${extra}${under}</li>`};
const rel=g=>(REL[g]||(G[g].mate?'Couple with '+G[G[g].mate].n:'Single'))+(TICKET[g]?`. Ticket name: ${TICKET[g]}`:'');
const travel=g=>SEAT[g]||OWN.includes(g)?'Train':'Flight';
const fdate=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s.fdate||'');return m?new Date(+m[1],m[2]-1,+m[3],...FLIGHTAT):null};
const dayText=d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]+', '+d.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
function gapText(d){if(!d)return 'Set the flight date to see which group reaches first.';const h=(d-new Date(...TRAINAT))/36e5,a=Math.abs(h),dd=Math.floor(a/24),hh=Math.floor(a%24+1e-6),p=(n,w)=>n?`${n} ${w}${n>1?'s':''}`:'';return h<0?`The flight group reaches first, ${[p(dd,'day'),p(hh,'hour')].filter(Boolean).join(' and ')} before the train.`:`The train group reaches first, ${[p(dd,'day'),p(hh,'hour')].filter(Boolean).join(' and ')} before the flight.`}
function trip(s){const T=ORDER.filter(g=>travel(g)==='Train'),F=ORDER.filter(g=>travel(g)==='Flight'),d=fdate(s);
  $('tsum').textContent=`${IDS.length} guests: ${T.length} by train and ${F.length} by flight`;$('nt').textContent=T.length+' guests';$('nf').textContent=F.length+' guests';
  $('fday').textContent=d?dayText(d):'Date not set';if(document.activeElement!==$('fdate'))$('fdate').value=d?s.fdate:'';$('gap').textContent=gapText(d);
  $('legf').style.order=d&&d<new Date(...TRAINAT)?-1:0;
  const row=(g,t)=>{const c=GROUPS.find(x=>x[0]===G[g].g);return `<li class="${group&&group!==c[0]?'dim':''}" style="--c:${c[2]}"><div class="who"><div class="av"><svg aria-hidden="true"><use href="#awake"/></svg></div><div><b>${esc(G[g].n)}</b><small>${t}</small></div></div></li>`};
  const coach=c=>{const a=T.filter(g=>SEAT[g]?.c===c).sort((x,y)=>SEAT[x].n-SEAT[y].n);return [...new Set(a.map(g=>SEAT[g].p))].map(p=>{const b=a.filter(g=>SEAT[g].p===p);return `<h3>Coach ${c}<small>Booking ${p}, ${b.length} guest${b.length>1?'s':''}</small></h3><ul class="seats">${b.map(g=>row(g,`Berth ${SEAT[g].n}, ${SEAT[g].t}${TICKET[g]?'. Ticket name: '+TICKET[g]:''}`)).join('')}</ul>`}).join('')};
  $('rail').innerHTML=`<h2>Train group, ${T.length}</h2>${coach('B1')+coach('B2')}<h3>With the train group<small>${OWN.length} guests, no berth on the train list</small></h3><ul class="seats">${OWN.map(g=>row(g,'Travelling on their own')).join('')}</ul>`;
  $('air').innerHTML=`<h2>Flight group, ${F.length}</h2>`+[['h','My family'],['f','Friends']].map(([k,t])=>{const a=F.filter(g=>G[g].g===k);return `<h3>${t}<small>${a.length} guests</small></h3><ul class="folk">${a.map(g=>person(g)).join('')}</ul>`}).join('')}
const ORDER=['s','j','v','u','h','f'].flatMap(k=>IDS.filter(g=>G[g].g===k));
// The tree: "a+b" is a couple, [person, children]
let mode2='list';try{if(localStorage.getItem('stay-list-mode')==='tree')mode2='tree'}catch{}
const treeCam={x:0,y:0,k:1};let treeFor='',lastQ='';
const phone=()=>innerWidth<=700;
function treeHTML(L,q){
  const kin=g=>{const c=GROUPS.find(x=>x[0]===G[g].g),hit=!q||(G[g].n+' '+(TICKET[g]||'')).toLowerCase().includes(q),age=G[g].g==='f'?'':`<small>${+L.s['age_'+g]||'Age not set'}</small>`;return `<div class="kin${!hit||(group&&group!==c[0])?' dim':''}" style="--c:${c[2]}"><div class="av"><svg aria-hidden="true"><use href="#awake"/></svg></div>${esc(G[g].n)}${age}</div>`};
  const node=u=>`<div class="node${u===ME?' me':''}">${u.split('+').map(kin).join('')}</div>`;
  const pals=()=>{const f=IDS.filter(g=>G[g].g==='f'),us=f.filter(g=>!G[g].mate||f.indexOf(g)<f.indexOf(G[g].mate)).map(g=>G[g].mate?g+'+'+G[g].mate:g);return `<ul><li><div class="pals"><h4>Friends, my extended family</h4><div class="wrap">${us.map(node).join('')}</div></div></li></ul>`};
  const li=(n,cls='')=>{const[u,k]=Array.isArray(n)?n:[n];return `<li class="${cls}">${node(u)}${k==='PALS'?pals():k?`<ul class="${k.length>1&&k.every(x=>typeof x==='string')?'stack':''}">${k.map(x=>li(x)).join('')}</ul>`:''}</li>`};
  return `<svg class="lines" width="1" height="1" aria-hidden="true"></svg><ul><li><div class="node root">${esc(ROOT)}<small>${IDS.length} guests</small></div><ul class="main">${TREE.map(([k,n])=>li(n,'b-'+k)).join('')}</ul></li></ul>`}
// A line through right angled points, with rounded corners
function bend(p){p=p.filter((a,i)=>!i||Math.hypot(a[0]-p[i-1][0],a[1]-p[i-1][1])>1);let d=`M${p[0]}`;for(let i=1;i<p.length-1;i++){const[a,b,c]=[p[i-1],p[i],p[i+1]],la=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(12,la/2,lc/2),t=(q,l)=>[b[0]+(q[0]-b[0])*r/l,b[1]+(q[1]-b[1])*r/l];d+=`L${t(a,la)}Q${b} ${t(c,lc)}`}return d+`L${p[p.length-1]}`}
function lines(){const w=$('tw');if(!w)return;const o=w.getBoundingClientRect(),k=phone()?1:treeCam.k,box=e=>{const b=e.getBoundingClientRect();return{l:(b.left-o.left)/k,r:(b.right-o.left)/k,t:(b.top-o.top)/k,b:(b.bottom-o.top)/k,x:((b.left+b.right)/2-o.left)/k}};let d='';
  const own=l=>l.firstElementChild,tall=w.classList.contains('tall');
  w.querySelectorAll('li li').forEach(l=>{const c=box(own(l)),ul=l.parentElement,p=box(own(ul.closest('li')));
    if(phone()||ul.classList.contains('stack')){const x=phone()?p.l+10:c.l-18,y=c.t+36;d+=phone()?bend([[x,p.b],[x,y],[c.l,y]]):bend([[p.x,p.b],[p.x,p.b+10],[x,p.b+10],[x,y],[c.l,y]])}
    else if(tall&&l.classList.contains('b-h')){const g=(box(w.querySelector('.b-s')).r+box(w.querySelector('.b-j')).l)/2;d+=bend([[p.x,p.b],[p.x,p.b+22],[g,p.b+22],[g,c.t-24],[c.x,c.t-24],[c.x,c.t]])}
    else d+=bend([[p.x,p.b],[p.x,p.b+22],[c.x,p.b+22],[c.x,c.t]])});
  w.querySelector('.lines').innerHTML=`<path d="${d}"/>`}
function treePaint(){const R=$('rows'),w=$('tw');if(!w||phone())return;const c=treeCam,W=w.offsetWidth*c.k,H=w.offsetHeight*c.k;c.x=Math.min(R.clientWidth-80,Math.max(80-W,c.x));c.y=Math.min(R.clientHeight-80,Math.max(80-H,c.y));w.style.transform=`translate(${c.x}px,${c.y}px) scale(${c.k})`}
function treeFit(all){const R=$('rows'),w=$('tw');if(!w||phone()||!R.clientWidth)return;const kw=R.clientWidth/w.offsetWidth,kh=R.clientHeight/w.offsetHeight;treeCam.k=Math.min(1.1,all?Math.min(kw,kh):kw);treeCam.x=(R.clientWidth-w.offsetWidth*treeCam.k)/2;treeCam.y=all?(R.clientHeight-w.offsetHeight*treeCam.k)/2:0;treePaint()}
function treeZoom(f,x=$('rows').clientWidth/2,y=$('rows').clientHeight/2){const c=treeCam,k=Math.min(2,Math.max(.2,c.k*f)),q=k/c.k;c.x=x-(x-c.x)*q;c.y=y-(y-c.y)*q;c.k=k;treePaint()}
function drawTree(L,q){const R=$('rows'),shape=R.clientWidth+'x'+R.clientHeight,first=!$('tw');
  if(first)R.innerHTML='<div id="tw"></div><div id="tz"><button class="round" data-z="0.8" aria-label="Zoom out">−</button><button class="round" data-z="0">Fit</button><button class="round" data-z="1.25" aria-label="Zoom in">+</button></div>';
  const w=$('tw');w.className=R.clientWidth<1100?'tall':'';w.innerHTML=treeHTML(L,q);if(!R.clientWidth)return;
  if(first||shape!==treeFor||(lastQ&&!q))treeFit(false);treeFor=shape;treePaint();lines();
  if(q&&q!==lastQ){const h=w.querySelector('.kin:not(.dim)');if(h){if(phone())h.scrollIntoView({block:'center'});else{const b=h.getBoundingClientRect(),o=R.getBoundingClientRect(),c=treeCam,x=(b.left+b.width/2-o.left-c.x)/c.k,y=(b.top+b.height/2-o.top-c.y)/c.k;c.k=Math.max(c.k,1);c.x=R.clientWidth/2-x*c.k;c.y=R.clientHeight/2-y*c.k;treePaint()}}}
  lastQ=q}
const info=(g,L)=>({age:G[g].g==='f'?'25 to 30':+L.s['age_'+g]||'Not set',sex:{m:'Male',f:'Female'}[L.s['sex_'+g]]||'Not set',room:L.pos[g]?ROOMS[L.pos[g][0]]:'No room',go:travel(g)});
function full(L){const q=$('find').value.trim().toLowerCase(),fam=IDS.filter(g=>G[g].g!=='f').length;
  $('sum').textContent=`${IDS.length} guests: ${fam} family and ${IDS.length-fam} friends`;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode2));
  document.body.classList.toggle('tree',mode2==='tree');if(mode2==='tree'){drawTree(L,q);return}
  const table=k=>{const c=GROUPS.find(x=>x[0]===k),a=ORDER.filter(g=>G[g].g===k&&(!q||(G[g].n+' '+(TICKET[g]||'')).toLowerCase().includes(q)));if(!a.length)return '';
    return `<table style="--c:${c[2]}"><caption><i></i>${k==='f'?'Couples and singles':k==='h'?c[1]:c[1]+"'s family"}<small>${a.length}</small></caption><thead><tr><th class="n">No.</th><th>Name</th><th class="a">Age</th><th class="s">Gender</th><th class="t">Travel</th><th class="r">Room</th></tr></thead><tbody>${a.map(g=>{const i=info(g,L);return `<tr class="${group&&group!==k?'dim':''}"><td class="n">${ORDER.indexOf(g)+1}</td><td><div class="who"><div class="av"><svg aria-hidden="true"><use href="#awake"/></svg></div><div><b>${esc(G[g].n)}</b><small>${esc(rel(g))}</small><small class="m">${i.go}, ${i.room}</small></div></div></td><td class="a">${i.age}</td><td class="s">${i.sex}</td><td class="t">${i.go}</td><td class="r">${i.room}</td></tr>`}).join('')}</tbody></table>`};
  const F=['s','j','v','u','h'].map(table).join(''),X=table('f');
  $('rows').innerHTML=(F?`<h2>Family<small>${fam} guests</small></h2>${F}`:'')+(X?`<h2>Friends<small>${IDS.length-fam} guests</small></h2>${X}`:'')||'<p class="sub" style="padding:40px 0">No guest matches that name.</p>'}
const TINT=['#f0a35e','#e2705a','#c93a66','#f5b83d','#46803f','#1f7a8c','#7558bd'];
function sums(all,mid,miss){const b=BANDS.map(([t,r,lo,hi],i)=>({lo,l:lo===1?'Under 13':lo===60?'Over 59':`${lo} to ${hi}`,c:TINT[i],n:all.filter(g=>mid(g)>=lo&&mid(g)<=hi).length})).filter(x=>x.n);
  return `<div class="split ages">${b.map(x=>`<button data-band="${x.lo}"><b>${x.n}</b><i style="background:${x.c}"></i>${x.l}</button>`).join('')}${miss?`<button data-band="0"><b>${miss}</b><i style="background:#b0b0b0"></i>Not set</button>`:''}</div><div class="bar" aria-hidden="true">${b.map(x=>`<i style="flex:${x.n};background:${x.c}"></i>`).join('')}${miss?`<i style="flex:${miss};background:#b0b0b0"></i>`:''}</div>`}
function people(s){
  const age=g=>+s['age_'+g]||0,mid=g=>G[g].g==='f'?27:age(g),byAge=[...IDS].sort((a,b)=>mid(a)-mid(b)),n=a=>a.length+(a.length===1?' guest':' guests');
  const row=g=>G[g].g==='f'?person(g,'','short'):person(g,`<input id="age_${g}" type="number" inputmode="numeric" min="1" max="120" value="${age(g)||''}" placeholder="Age"${canEdit?'':' disabled'} aria-label="Age of ${esc(G[g].n)}">`);
  const miss=IDS.filter(g=>!mid(g));
  if(typing||!document.activeElement?.closest('#ages input')){
  $('ages').innerHTML=`<div><h2>Guests by age</h2><p class="sub">${IDS.length} guests, youngest first. All friends are 25 to 30. Tap a family member's age to change it.</p>${sums(byAge,mid,miss.length)}${miss.length?`<section class="band need"><h3>Age missing<b>${n(miss)}</b></h3><ul class="folk">${miss.map(row).join('')}</ul></section>`:''}${BANDS.map(([t,r,lo,hi])=>{const a=byAge.filter(g=>mid(g)>=lo&&mid(g)<=hi);return a.length?`<section class="band" id="band-${lo}"><h3>${t}<b>${r?r+', ':''}${n(a)}</b></h3><ul class="folk">${a.map(row).join('')}</ul></section>`:''}).join('')}</div>`}
  const by=x=>byAge.filter(g=>(['m','f'].includes(s['sex_'+g])?s['sex_'+g]:'')===x),F=by('f'),M=by('m'),Q=by('');
  const colm=(t,a)=>`<section><h2>${t}</h2>${GROUPS.map(([k,l])=>{const b=a.filter(g=>G[g].g===k);return b.length?`<section><h3>${l}, ${b.length}</h3><ul class="folk">${b.map(g=>person(g,'','short')).join('')}</ul></section>`:''}).join('')}</section>`;
  $('sexes').innerHTML=`<div><h2>Female and male</h2><div class="split"><span><b>${F.length}</b>Female</span><span><b>${M.length}</b>Male</span>${Q.length?`<span><b>${Q.length}</b>To set</span>`:''}</div><div class="bar" aria-hidden="true"><i style="flex:${F.length};background:#c93a66"></i><i style="flex:${M.length};background:#1f7a8c"></i>${Q.length?`<i style="flex:${Q.length};background:#f5b83d"></i>`:''}</div>${Q.length?`<section class="band need"><h3>Please set these<b>${n(Q)}</b></h3><ul class="folk">${Q.map(g=>person(g,'','short',`<span class="pick"><button data-sex="f" data-w="${g}" aria-label="${esc(G[g].n)} is a woman">F</button><button data-sex="m" data-w="${g}" aria-label="${esc(G[g].n)} is a man">M</button></span>`)).join('')}</ul></section>`:''}<div class="two">${colm('Female',F)+colm('Male',M)}</div></div>`}
function render(){
  const L=layout();full(L);people(L.s);trip(L.s);const R=Object.keys(ROOMS),tot=rs=>rs.reduce((t,r)=>t+L.o[r].filter(Boolean).length,0),room_=rs=>rs.reduce((t,r)=>t+cap(r,L.s),0),V=R.slice(0,6),C=R.slice(6),f=document.activeElement?.dataset?.g;
  $('world').innerHTML=`<div class="place"><h2>Family villa</h2><p>${tot(V)} of ${room_(V)} places used, with a kitchen and living hall</p><div class="grid">${V.map(r=>room(r,L)).join('')}</div></div><div class="place"><h2>Cottages for friends</h2><p>${C.filter(r=>L.o[r].some(Boolean)).length} of 8 cottages needed</p><div class="grid">${C.map(r=>room(r,L)).join('')}</div></div>`;
  $('tray').className=L.out.length?'has':'';$('tray').innerHTML=`<b>${L.out.length?L.out.length+' without a bed':'Drop here to take out of the room'}</b>`+L.out.map(g=>token(g,L)).join('');
  for(const g of IDS)was[g]=String(L.pos[g]);
  $('groups').innerHTML=GROUPS.map(([k,n,c])=>`<button data-k="${k}" aria-pressed="${group===k}"><i style="--c:${c}"></i>${n}<small>${IDS.filter(g=>G[g].g===k).length}</small></button>`).join('');
  $('capv').value=L.s.cap_v;$('capc').value=L.s.cap_c;$('caph').value=L.s.cap_h;$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  const t=$('tip');if(sel){t.hidden=false;t.innerHTML=`<span>${esc(names(team(sel,L)))}: tap a bed to move</span><button data-a="out">Take out</button><button data-a="x">Cancel</button>`}else if(!t.dataset.m)t.hidden=true;
  if(f)document.querySelector(`[data-g="${f}"]`)?.focus({preventScroll:true});stat()}
function stat(){const L=layout(),x=p=>Object.keys(ROOMS).filter(r=>r[0]===p&&r!=='vd'&&r!=='vh').reduce((t,r)=>t+L.o[r].filter((g,i)=>g&&i>1).length,0);
  const short={'Changes save automatically':'','Saved':'Saved','Saving':'Saving'}[mode]??mode;
  $('stat').innerHTML=`<b>${IDS.length-L.out.length} of ${IDS.length}</b> ${short?esc(short):'have a bed'}`;
  $('more').innerHTML=`<b>Bedding</b>${x('c')+x('v')+L.o.vh.filter(Boolean).length} extra`;
  $('need').innerHTML=`<span><b>${x('c')}</b>cottage mattresses</span><span><b>${L.o.vh.filter(Boolean).length}</b>villa hall mattresses</span><span><b>${x('v')}</b>villa extra beds</span>`}
let tt;function say(m){const t=$('tip');sel=null;t.dataset.m=1;render();t.hidden=false;t.textContent=m;clearTimeout(tt);tt=setTimeout(()=>{delete t.dataset.m;if(!sel)t.hidden=true},3000)}

function move(g,r,slot){const L=layout(),T=team(g,L),ch={},c=cap(r,L.s),a=L.o[r];sel=null;
  let to=null;
  if(slot!=null){const b=T.length>1?slot&~1:slot,want=T.map((_,i)=>b+i);
    if(want.every(i=>i<c)){const occ=want.map(i=>a[i]).filter(x=>x&&!T.includes(x));
      if(!occ.length)to=want;
      else if(T.every(x=>L.pos[x])){to=want;const taken=want.map(i=>r+':'+i),old=T.map(x=>L.pos[x].join(':')).filter(p=>!taken.includes(p));if(old.length<occ.length)to=null;else occ.forEach((x,i)=>ch[x]=old[i])}}}
  if(!to){if(L.pos[g]?.[0]===r)return render();
    const free=[];for(let i=0;i<c;i++)if(!a[i])free.push(i);
    if(free.length<T.length)return say(`${ROOMS[r]} has ${free.length?'only '+free.length+' free place':'no free place'}. Move someone out first.`);
    const e=T.length>1?free.find(i=>i%2===0&&free.includes(i+1)):undefined;to=e!=null?[e,e+1]:free.slice(0,T.length)}
  // keep left and right order when a couple moves
  const src=[...T].sort((x,y)=>(L.pos[x]?.[1]??0)-(L.pos[y]?.[1]??0));src.forEach((x,i)=>ch[x]=r+':'+to[i]);
  if(Object.keys(ch).some(x=>G[x].g!=='f'&&ch[x][0]==='c'))return say('Family stays in the villa. Cottages are for friends.');change(ch);render()}
function takeOut(g){const ch={};team(g,layout()).forEach(x=>ch[x]='');sel=null;change(ch);render()}
function drop(g,el){const s=el?.closest('[data-slot]'),r=el?.closest('[data-room]');if(s){const[a,b]=s.dataset.slot.split(':');move(g,a,+b)}else if(r)move(g,r.dataset.room);else if(el?.closest('#tray'))takeOut(g);else render()}

// Camera
let cam={x:0,y:0,k:1},lastW=0;const stage=$('stage'),world=$('world');
function paint(){const w=world.offsetWidth*cam.k,h=world.offsetHeight*cam.k;cam.x=Math.min(stage.clientWidth-80,Math.max(80-w,cam.x));cam.y=Math.min(stage.clientHeight-80,Math.max(80-h,cam.y));world.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.k})`}
function shape(){const W=stage.clientWidth;if(!W||W===lastW)return;lastW=W;const w=W>=1100?1700:W>=600?820:434;world.style.width=w+'px';world.className=w>1000?'wide':w<500?'slim':'';cam.k=Math.min(1.1,W/w);cam.x=(W-w*cam.k)/2;cam.y=0;paint()}
function zoom(f,x=stage.clientWidth/2,y=stage.clientHeight/2){const k=Math.min(2.2,Math.max(.2,cam.k*f)),q=k/cam.k;cam={k,x:x-(x-cam.x)*q,y:y-(y-cam.y)*q};paint()}
$('zi').onclick=()=>zoom(1.25);$('zo').onclick=()=>zoom(.8);
$('fit').onclick=()=>{const W=stage.clientWidth;cam.k=Math.min(1.1,W/world.offsetWidth,stage.clientHeight/world.offsetHeight);cam.x=(W-world.offsetWidth*cam.k)/2;cam.y=0;paint()};
stage.addEventListener('wheel',e=>{e.preventDefault();const b=stage.getBoundingClientRect();if(e.ctrlKey||e.metaKey)zoom(Math.exp(-e.deltaY*.008),e.clientX-b.left,e.clientY-b.top);else{cam.x-=e.deltaX;cam.y-=e.deltaY;paint()}},{passive:false});

// Pointer: drag a guest, pan the map, or pinch
const pts=new Map();let act=null,skip=false,hov=null;const ghost=$('ghost');
const mark=el=>{const n=el?.closest('[data-slot]')||el?.closest('[data-room]')||el?.closest('#tray');if(n!==hov){hov?.classList.remove('hover');n?.classList.add('hover');hov=n}};
function end(){ghost.hidden=true;document.body.classList.remove('dragging');mark(null);act=null}
document.addEventListener('pointerdown',e=>{skip=false;if(e.button||e.target.closest('#zoom,#tip'))return;const g=e.target.closest('[data-g]')?.dataset.g;if(!g&&!stage.contains(e.target))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1)act={g,x:e.clientX,y:e.clientY,on:false};else if(act){end();act={pinch:true};skip=true}});
document.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p||!act)return;
  if(act.pinch){if(pts.size<2)return;const o=[...pts].find(([i])=>i!==e.pointerId)[1],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])||1,n=[e.clientX,e.clientY],b=stage.getBoundingClientRect();cam.x+=(n[0]-p[0])/2;cam.y+=(n[1]-p[1])/2;zoom(d(n,o)/d(p,o),(n[0]+o[0])/2-b.left,(n[1]+o[1])/2-b.top);pts.set(e.pointerId,n);return}
  if(!act.on&&Math.hypot(e.clientX-act.x,e.clientY-act.y)<6)return;
  if(!act.on){act.on=skip=true;if(act.g){const T=team(act.g,layout());ghost.innerHTML=T.map(g=>token(g,layout())).join('').replaceAll('data-g','data-x');ghost.hidden=false;document.body.classList.add('dragging');T.forEach(g=>document.querySelector(`[data-g="${g}"]`)?.classList.add('ghosted'))}}
  if(act.g){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';mark(document.elementFromPoint(e.clientX,e.clientY))}else{cam.x+=e.clientX-p[0];cam.y+=e.clientY-p[1];paint()}
  pts.set(e.pointerId,[e.clientX,e.clientY])});
document.addEventListener('pointerup',e=>{if(!pts.delete(e.pointerId)||!act)return;const a=act;if(a.pinch){if(!pts.size)end();return}const t=a.on&&a.g&&document.elementFromPoint(e.clientX,e.clientY);end();if(a.on&&a.g)drop(a.g,t)});
document.addEventListener('pointercancel',e=>{if(pts.delete(e.pointerId)){end();render()}});
document.addEventListener('click',e=>{if(skip){skip=false;if(stage.contains(e.target)||e.target.closest('#tray')){e.preventDefault();return}}
  const a=e.target.closest('[data-a]')?.dataset.a;if(a){if(a==='out')takeOut(sel);else{sel=null;render()}return}
  const k=e.target.closest('[data-k]')?.dataset.k;if(k){group=group===k?null:k;render();return}
  if(e.target.closest('header,#groups,#zoom,#tip,.view'))return;
  const g=e.target.closest('[data-g]')?.dataset.g;
  if(sel){if(g&&team(sel,layout()).includes(g)){sel=null;render()}else if(e.target.closest('#tray')&&g){sel=g;render()}else drop(sel,e.target)}
  else if(g){delete $('tip').dataset.m;sel=g;render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sel){sel=null;render()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&e.target.id!=='q'){e.preventDefault();(e.shiftKey?$('redo'):$('undo')).click()}});

$('more').onclick=()=>{const h=$('set').hidden=!$('set').hidden;$('more').setAttribute('aria-expanded',!h)};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header')){$('set').hidden=true;$('more').setAttribute('aria-expanded',false)}});
document.addEventListener('focusin',e=>{if(e.target.matches('#ages input'))typing=false});
$('ages').addEventListener('change',e=>{const k=e.target.id,v=e.target.value.trim(),a=v===''?0:Math.round(+v);if(!(a>=0&&a<=120)){e.target.value=st()[k]||'';return}
  setTimeout(()=>{const f=document.activeElement?.id;typing=true;change({[k]:a});render();typing=false;if(f)$(f)?.focus({preventScroll:true})})});
$('ages').addEventListener('click',e=>{const b=e.target.closest('[data-band]');if(b)(b.dataset.band==='0'?$('ages').querySelector('.need'):$('band-'+b.dataset.band))?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
$('ages').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('sexes').addEventListener('click',e=>{const b=e.target.closest('[data-sex]');if(b)change({['sex_'+b.dataset.w]:b.dataset.sex})});
{const R=$('rows'),pt=new Map();
  R.addEventListener('click',e=>{const z=e.target.dataset?.z;if(z!=null)+z?treeZoom(+z):treeFit(true)});
  R.addEventListener('wheel',e=>{if(mode2!=='tree'||phone())return;e.preventDefault();const b=R.getBoundingClientRect();if(e.ctrlKey||e.metaKey)treeZoom(Math.exp(-e.deltaY*.008),e.clientX-b.left,e.clientY-b.top);else{treeCam.x-=e.deltaX;treeCam.y-=e.deltaY;treePaint()}},{passive:false});
  R.addEventListener('pointerdown',e=>{if(mode2==='tree'&&!phone()&&!e.button&&!e.target.closest('#tz')){pt.set(e.pointerId,[e.clientX,e.clientY]);R.setPointerCapture(e.pointerId)}});
  R.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const n=[e.clientX,e.clientY],o=[...pt].find(([i])=>i!==e.pointerId)?.[1],f=o?.5:1;treeCam.x+=(n[0]-p[0])*f;treeCam.y+=(n[1]-p[1])*f;
    if(o){const b=R.getBoundingClientRect(),d=a=>Math.hypot(a[0]-o[0],a[1]-o[1])||1;treeZoom(d(n)/d(p),(n[0]+o[0])/2-b.left,(n[1]+o[1])/2-b.top)}else treePaint();pt.set(e.pointerId,n)});
  for(const t of['pointerup','pointercancel'])R.addEventListener(t,e=>pt.delete(e.pointerId));
  const tro=new ResizeObserver(()=>{if(mode2==='tree'&&R.clientWidth&&(phone()?R.clientWidth:R.clientWidth+'x'+R.clientHeight)!==(phone()?+treeFor.split('x')[0]:treeFor))full(layout())});tro.observe(R);document.fonts?.ready.then(lines)}
document.querySelector('.seg').onclick=e=>{const m=e.target.dataset.mode;if(!m)return;mode2=m;$('rows').innerHTML='';try{localStorage.setItem('stay-list-mode',m)}catch{}full(layout())};
$('find').oninput=()=>full(layout());
$('copyall').onclick=async()=>{const L=layout(),b=$('copyall');let k='';const t=ORDER.map((g,n)=>{const i=info(g,L),c=GROUPS.find(x=>x[0]===G[g].g)[1],h=c===k?'':`${n?'\n':''}${G[g].g==='f'?'FRIENDS':'FAMILY: '+c}\n`;k=c;return `${h}${n+1}. ${G[g].n}, ${i.age}, ${i.sex}, ${i.go}, ${i.room}`}).join('\n');
  try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch{b.textContent='Copying is blocked'}setTimeout(()=>b.textContent='Copy list',2500)};
$('fdate').onchange=e=>change({fdate:e.target.value});
$('fdate').onblur=()=>trip(st());
$('copytrip').onclick=async()=>{const s=st(),d=fdate(s),b=$('copytrip'),n=(a,f)=>a.map(f).join('\n'),T=ORDER.filter(g=>SEAT[g]).sort((x,y)=>SEAT[x].c.localeCompare(SEAT[y].c)||SEAT[x].n-SEAT[y].n),F=ORDER.filter(g=>travel(g)==='Flight');
  const t=`TRAIN: ${TRAINTEXT}\n${n(T,g=>`${G[g].n}: ${SEAT[g].c}, berth ${SEAT[g].n}, ${SEAT[g].t}`)}\n${n(OWN,g=>G[g].n+': travelling on their own')}\n\nFLIGHT: ${FLIGHTTEXT[0]}, ${d?dayText(d):'date not set'}\n${FLIGHTTEXT[1]}\n${F.map(g=>G[g].n).join(', ')}`;
  try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch{b.textContent='Copying is blocked'}setTimeout(()=>b.textContent='Copy travel plan',2500)};
const VIEWS=['guest-list','guests','women-men','travel','rooms'];
function view(){const v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'guest-list';document.body.dataset.view=v;sel=null;$('set').hidden=true;document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));render();shape()}
addEventListener('hashchange',view);
$('undo').onclick=()=>{const h=undo.pop();if(h){redo.push(h);change(h[0],false)}};
$('redo').onclick=()=>{const h=redo.pop();if(h){undo.push(h);change(h[1],false)}};
$('q').oninput=render;$('pair').onchange=render;
$('capv').onchange=e=>change({cap_v:+e.target.value});$('caph').onchange=e=>change({cap_h:+e.target.value});$('capc').onchange=e=>change({cap_c:+e.target.value});
$('reset').onclick=()=>{sel=null;change(Object.fromEntries(Object.entries(DEF).filter(([k])=>!/^(age|sex)_|^fdate$/.test(k))));say('Suggested plan restored. Undo brings yours back.')};
$('clear').onclick=()=>{sel=null;change(Object.fromEntries(IDS.map(g=>[g,''])));say('All rooms emptied. Undo brings them back.')};
$('copy').onclick=async()=>{const L=layout(),t=Object.keys(ROOMS).map(r=>`${r[0]==='v'?'Villa, ':''}${ROOMS[r]}: ${L.o[r].filter(Boolean).map(g=>G[g].n).join(', ')||'empty'}`).join('\n')+(L.out.length?`\nNot placed: ${L.out.map(g=>G[g].n).join(', ')}`:'');
  try{await navigator.clipboard.writeText(t);say('Room list copied. Paste it into any chat.')}catch{say('Copying is blocked in this view.')}};

$('fdate').disabled=!canEdit;
view();const ro=new ResizeObserver(shape);ro.observe(stage);
ref={update:api.save,set:api.save};exists=true;
api.subscribe(all=>{remote=all;ready=true;if(!busy)mode=canEdit?'Changes save automatically':'View only';if(!act?.on)render();flush()},m=>{mode=m;stat()});
}

// Sign-in and live sync
(async()=>{
  const c=window.STAY_CONFIG||{},gate=$id('gate'),form=$id('login'),msg=$id('loginmsg');
  const show=t=>{gate.hidden=false;msg.textContent=t||''};
  if(!c.key||c.key.startsWith('PASTE')){form.hidden=true;show('Setup is not finished: add the publishable key to config.js.');return}
  const sb=supabase.createClient(c.url,c.key);
  let running=false;
  async function open(){
    if(running)return;running=true;
    const [me,data]=await Promise.all([sb.rpc('my_role'),sb.from('guest_data').select('data').eq('id','main').maybeSingle()]);
    if(me.error||data.error){running=false;show('Could not load the plan. Check your connection and try again.');return}
    if(!me.data||!data.data){running=false;await sb.auth.signOut();show(me.data?'The guest details have not been loaded yet.':'This login does not have access yet. Ask the owner to add you.');return}
    gate.hidden=true;$id('signout').hidden=false;
    start(data.data.data,{role:me.data,
      save:async ch=>{const {error}=await sb.from('plan_state').upsert(Object.entries(ch).map(([key,value])=>({key,value})));if(error)throw error},
      subscribe(cb,fail){
        let all={},t;const push=()=>{clearTimeout(t);t=setTimeout(()=>cb({...all}),60)};
        // Rows that changed while a full reload was on its way win over the reload
        let live=null;const reload=async()=>{live={};const {data:rows,error}=await sb.from('plan_state').select('key,value');if(error){fail('Could not load the latest changes. Reload to try again.');return}all={...Object.fromEntries(rows.map(r=>[r.key,r.value])),...live};push()};
        sb.channel('plan').on('postgres_changes',{event:'*',schema:'public',table:'plan_state'},p=>{const r=p.new;if(r?.key){all[r.key]=r.value;if(live)live[r.key]=r.value;push()}})
          .subscribe(s=>{if(s==='SUBSCRIBED')reload();else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')fail('Reconnecting')});
        document.addEventListener('visibilitychange',()=>{if(!document.hidden)reload()});
        reload()}})}
  form.onsubmit=async e=>{e.preventDefault();msg.textContent='Signing in';const {error}=await sb.auth.signInWithPassword({email:$id('email').value.trim(),password:$id('password').value});if(error){msg.textContent=error.status===400?'That email or password is not right.':'Could not sign in. Try again in a minute.';return}$id('password').value='';open()};
  $id('signout').onclick=async()=>{await sb.auth.signOut();location.reload()};
  const {data:{session}}=await sb.auth.getSession();
  session?open():show();
})();
