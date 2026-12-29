import {N,HZ,LAST,OP,card,kit,crew,profiles,ranks,rank,steps,colors,seas,charts,shape,footprint,offers,goods,owned,fort,island,shelter,canDrop,canGun,ammo,empty,advance,replay,leaders} from './tides.mjs';
import {settings,arrange,wake,fx} from './band.mjs';
const $=q=>document.querySelector(q), body=document.body, head=$('#headline'), panel=$('#controls'), cells=$('#cells'), modal=$('#modal');
const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const btn=(key,text,cls='',disabled=false)=>`<button data-do="${key}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
const dot=k=>`<i class="dot" style="--tint:${colors[k]}"></i>`;
const num=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
const nonce=crypto.getRandomValues(new Uint32Array(1))[0]%1000000000+1;
const validCode=c=>/^[A-Z0-9]{4,12}$/.test(c);
const invite=(new URL(location.href).searchParams.get('invite')||'').trim().toUpperCase();
let pref={face:nonce%16,xp:0,cos:0,vol:55,on:true};
try{let o=JSON.parse(localStorage.getItem('bellbreak:captain')||'null');if(o)pref={face:num(o.face,15),xp:num(o.xp,1e8),cos:num(o.cos,4),vol:num(o.vol,100),on:!!o.on}}catch{}
function store(){try{localStorage.setItem('bellbreak:captain',JSON.stringify(pref))}catch{}}
function syncSound(){settings(pref.vol/100,pref.on);$('#volume').value=pref.vol;$('#audio').innerHTML=icon(pref.on&&pref.vol?'sound':'mute');$('#audio').setAttribute('aria-pressed',String(pref.on))}
syncSound();$('#volume').oninput=e=>{pref.vol=+e.target.value;pref.on=!!pref.vol;syncSound();wake();store()};
let toastId;
function tell(msg){$('#notice').textContent=msg;clearTimeout(toastId);toastId=setTimeout(()=>$('#notice').textContent='',2700)}
function dialog(title,html){modal.innerHTML=`<div class="stack"><div class="spread"><h3>${title}</h3><button class="round compact" aria-label="Close" data-do="close">×</button></div>${html}</div>`;if(!modal.open)modal.showModal()}
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
function profile(){const r=rank(pref.xp);dialog('Captain’s locker',`<div class="row"><img width="58" src="bell.svg" alt=""><div><h3>${crew[pref.face]}</h3><p>${ranks[r]} · ${pref.xp} XP</p></div>${btn('name','New name','grow',!!intent)}</div><p>${r===4?'Your flag locker is full!':`${steps[r+1]-pref.xp} XP to ${ranks[r+1]}.`} Finish a match for 20 XP, plus 10 for first place. Rank and flags live in this browser.</p>${profiles.map((s,i)=>btn('wear:'+i,`${icon('flag')} ${s} <small>${i>r?steps[i]+' XP':pref.cos===i?'Flying':'Equip'}</small>`,`pick ${pref.cos===i?'chosen':''}`,!!intent||i>r)).join('')}<small>${intent?'Change your name and flag before entering a room.':'Flags are just for show. No stats, no head start.'}</small>`)}
function guide(){dialog('Five tides to glory',`<p>Most points after five volleys wins. Everyone plays at once. Lock in to move on when all captains are ready. In a crew, the clock also advances play.</p><p><b>1 · Build.</b> Tap a tile to preview. Tap again or press Place. Close the gap below the bell with your opening pair. Stop seawater reaching it from any edge, moving across or down (never diagonally). Rocks block water. Overlap a wall to give it a second hit.</p><p><b>2 · Arm.</b> Put your cannon on free grass. It fires once each tide until destroyed. Lose every cannon? Your crew loans you a new one next tide.</p><p><b>3 · Aim.</b> Switch rivals with their name chips. Choose a target per shell. Hit a wall for 1, a cannon for 2 or an <em>open bell for 3</em>. Sealed bells shrug off direct hits. Damage lands all at once.</p><p><b>4 · Score.</b> Sealed before the volley: +2. Still sealed after: +2. Each enclosed lantern before impact adds 1 point and 1 coin.</p><p><b>5 · Shop.</b> Spend four fresh coins plus savings and lantern income. Cards go to the front of your cycling deck. Rigging lasts the match. No purchases carry over into another match.</p>${btn('close','Got it','yellow')}`)}
function about(){dialog('Bellbreak',`<p>Made in Star-projector Lab. A five-tide playtest with original art, rules and the Keelhaul Kettle Band.</p><p>Online rooms use PurrNet Cheetah’s shared test relay. Keep this tab open during a match. Anyone with the code can join. This is friendly play, not a secure ranked ladder.</p><p>Graphics: Godot • Audio: Web Audio • Type: Lilita One & Nunito</p><p><a href="godot-license.txt">Godot</a> · <a href="godot-copyright.txt">Notices</a> · <a href="purr-license.txt">Cheetah</a> · <a href="fonts/lilita.txt">Lilita</a> · <a href="fonts/nunito.txt">Nunito</a></p>`)}
let game=empty(), log=[], tick=0, code='', intent='', active=false, started=false, lite=false, localStart=0, sailing=false;
let sel=-1,rot=0,hover=-1,target=0,lastArt='',lastTurn=-1,lastAward='',busy=false,orderOffset=0,helloAt=0,lastPhase='',waitId,dropTimer;
const member=()=>game.members.find(m=>m.nonce===nonce),mine=()=>game.players.find(p=>p.nonce===nonce),host=()=>game.members[0]?.nonce===nonce;
const shareURL=()=>`${location.origin}${location.pathname}?invite=${encodeURIComponent(code)}`;
const phaseLabel={build:'Build',arm:'Place cannons',aim:'Aim',salvo:'Broadside!',shop:'The chandlery',over:'Final scores'};
const position=i=>'ABCDEFGHI'[i%9]+(1+Math.floor(i/9));
const current=()=>game.players[target]||mine()||game.players[0];
function identity(){
 const r=rank(pref.xp);$('#identity').innerHTML=btn('profile',`<img src="bell.svg" alt=""><span>${crew[pref.face]} <span class="small">${ranks[r]} · ${pref.xp} XP</span></span>`,'left');$('#leave').hidden=!intent;
}
function send(op,val=0){
 if(busy)return;busy=true;orderOffset=log.length;
 if(lite){log.push(tick,1,op,game.turn,val);processLog();return}
 window.bellInput('order',op,game.turn,val);
 clearTimeout(dropTimer);dropTimer=setTimeout(()=>{if(busy){busy=false;tell('Order not confirmed. Try again.')}},3000);
}
function hello(){helloAt=performance.now();window.bellInput('order',OP.HELLO,nonce,pref.face+16*pref.cos+80*rank(pref.xp))}
function enter(mode,arg=''){
 if(intent||!started)return;
 if(mode==='join'&&!validCode(arg)){tell('Check the room code');return}
 intent=mode;active=false;game=empty();log=[];tick=0;code='';lastTurn=-1;sel=-1;sailing=false;busy=false;lastAward='';lastPhase='';
 identity();panel.innerHTML=`<div class="stack"><h3>${mode==='join'?'Joining the crew…':mode==='solo'?'Waking the admiral…':'Opening a room…'}</h3>${btn('leave','Cancel','subtle')}</div>`;
 if(lite){localStart=performance.now();active=true;log=[0,1,OP.HELLO,nonce,pref.face+16*pref.cos+80*rank(pref.xp)];processLog();return}
 window.bellInput(mode,arg);
 waitId=setTimeout(()=>{if(intent&&(!member()||!code&&intent==='open'))leave('Relay did not answer. Check your connection and retry.')},30000);
}
function leave(msg=''){
 const old=intent;intent='';clearTimeout(waitId);clearTimeout(dropTimer);active=false;busy=false;code='';log=[];game=empty();lastTurn=-1;lastPhase='';tick=0;
 if(old&&!lite)window.bellInput('leave');
 if(modal.open)modal.close();if(location.search)history.replaceState(null,'',location.pathname);render();if(msg)tell(msg);
}
function processLog(){
 const prior=game;game=replay(log,Math.max(tick,log.at(-5)||0));
 const me=member();if(!me)return;
 if(busy&&log.slice(orderOffset).some((v,i)=>i%5===1&&v===me.id)){busy=false;clearTimeout(dropTimer)}
 if(game.phase==='room'&&intent==='solo'&&!sailing){sailing=true;setTimeout(()=>{if(intent==='solo')send(OP.START)},90);return}
 const p=mine(),prev=prior.players.find(m=>m.nonce===nonce);
 if(p&&prev&&p.undo.length!==prev.undo.length){sel=hover=-1;rot=0}
 render();
}
window.bellEvent=(event,data)=>{
 if(event==='boot'){if(lite)return;started=true;$('#splash').hidden=true;lastArt='';render();return}
 if(!intent||lite)return;
 if(event==='online'){active=true;code=String(data||'');hello();return}
 if(event==='offline'){leave(String(data||'The room closed.'));return}
 if(event==='room'){code=String(data||'');if(member()&&game.phase==='room')render();return}
 if(event==='log'){log=JSON.parse(data);processLog();return}
 if(event==='tick'){
  tick=Number(data);if(!member()&&active&&performance.now()-helloAt>950)hello();
  if(tick>=game.until){game=advance(game,tick);render()}else clock();
 }
};
function clock(){const el=$('#clock');if(!el)return;const time=Math.max(0,Math.ceil((game.until-tick)/HZ));el.textContent=isFinite(time)?time+'s':'∞';el.classList.toggle('urgent',time<=8)}
function sample(){const m=fort({cos:pref.cos},0,island(Math.max(1,game.members.length),game.sea));m.wall[58]=1;m.wall[59]=1;m.guns=[55,61,34].filter(i=>!m.map.rocks.includes(i)&&!m.map.lamps.includes(i)&&!m.wall[i]);[20,24,56,60].forEach(i=>m.wall[i]=2);return m}
function paint(p,home){
 if(!started||!p)return;
 const d={home,quiet,sea:p.map.sea,color:colors[p.k],cos:p.cos,rocks:p.map.rocks,lamps:p.map.lamps,wall:p.wall,guns:p.guns,broken:p.broken,stars:p.stars};
 const text=JSON.stringify(d);if(lastArt===text)return;lastArt=text;
 if(lite)window.flatIsland(d);else window.bellInput('paint',text);
}
function menu(){
 body.dataset.scene='home';head.innerHTML=`<div class="eyebrow">Five tides to glory</div><h1>Bell<img src="bell.svg" alt=""><span>break</span></h1><p class="intro">Build a fort. Guard your bell.<br>Sink your friends’ very expensive cannons.</p>`;
 const c=validCode(invite)&&location.search?invite:'';
 const join=`<form id="join" class="join"><input aria-label="Room code" id="pin" autocomplete="off" autocorrect="off" autocapitalize="characters" placeholder="Room code" maxlength="12" value="${c}"><button ${!started?'disabled':''} class="${c?'yellow':''}" type="submit">Join</button></form>`;
 panel.innerHTML=`<div class="launch">${lite?'<p>Light mode · solo only. Online rooms need WebGL 2.</p>':`${c?join:''}${btn('open',icon('crew')+' Create room',c?'':'yellow',!started)}${c?'':join}`}${btn('solo','<b>Play solo</b> vs. Admiral Clack',lite?'yellow':'solo',!started)}</div>`;
 $('#cap').innerHTML=started?'<span>⚓ &nbsp; Clementine Cay</span>':'';paint(sample(),true);
}
function lobby(){
 body.dataset.scene='room';const n=game.members.length;
 head.innerHTML=`<p class="eyebrow">Crew lobby · ${n} / 8</p><h2>${host()?'Invite a friend':'All aboard'}</h2>`;
 const seaSelect=seas.map((v,i)=>`<option value="${i}" ${i===game.sea?'selected':''}>${v}</option>`).join('');
 panel.innerHTML=`<div class="stack"><div class="spread"><div class="code">${validCode(code)?code:'…'}</div>${btn('share',icon('share')+' Invite','',!validCode(code))}${btn('copy','Copy link','',!validCode(code))}</div><div class="crewlist">${game.members.map((m,i)=>`<div class="slot">${dot(i)}${m.name}<small>${m.nonce===nonce?'You':i===0?'Host':''}</small></div>`).join('')}</div><label class="small">Arena · ${charts[Math.ceil(n/2)-1]}<select id="sea" ${host()?'':'disabled'}>${seaSelect}</select></label>${host()?btn('start',n===1?'Waiting for a friend…':`Set sail · ${n} captains`,'yellow',n<2):'<p>Waiting for the captain to set sail…</p>'}<small>Keep the game open. Share the link before starting. These are temporary playtest rooms.</small></div>`;
 $('#cap').innerHTML=`<span>${seas[game.sea]} · ${charts[Math.ceil(n/2)-1]}</span>`;paint(sample(),true);
}
function block(id,r=0,cls=''){
 return `<span class="shape ${cls}" title="${card[id][0]}" aria-label="${card[id][0]}">${shape(id,r).map(([x,y])=>`<i style="grid-column:${x+3};grid-row:${y+3}"></i>`).join('')}</span>`;
}
function deck(p){dialog('Your deck',`<p>Top to bottom, then around again. New cards come out first.</p>${p.deck.map((id,i)=>`<div class="listcard">${block(id)}<div><b>${i===0?'Now · ':''}${card[id][0]}</b><p>${card[id][2]}</p></div></div>`).join('')}${p.stow!==null?`<p>In pocket: ${card[p.stow][0]}</p>`:''}<h3>Rigging</h3><p>${p.kit.map(i=>kit[i][0]).join(' · ')||'None yet. Visit the shop after firing.'}</p>`)}
function tally(){return `<div class="tally">${leaders(game).map((m,i)=>`<div class="player">${dot(m.k)}<span class="grow">${m.name} ${m.nonce===nonce?'· You':m.bot?'· CPU':''}</span><small>${m.ready?'Ready':ranks[m.rank]}</small><b>${m.score}</b></div>`).join('')}</div>`}
function drawHead(p,t){
 const {phase,round}=game,done=phase==='over',safe=shelter(t);
 head.innerHTML=`<div class="overline">Tide ${round} / ${LAST} &nbsp; · &nbsp; ${seas[game.sea]} </div><div class="turn"><h2>${phaseLabel[phase]}</h2>${done?'':'<span class="clock" id="clock"></span>'}</div><div class="bar">${btn('scores',dot(p.k)+`${p.score} pts`,'tag')}${phase==='shop'||phase==='over'?`<span class="tag gold">${p.coins} coins</span>`:`<span class="tag ${safe.closed?'good':'bad'}">${phase==='aim'?t.name+' · ':''}${safe.closed?'Sealed':'Open bell'}</span><span class="tag gold">${safe.lamps}/2 lit</span>`}${btn('deck','Deck · '+p.deck.length,'tag')}</div>`;clock();
}
const undo=p=>btn('undo',icon('back')+' Undo','',!p.undo.length||busy);
function valid(p){
 if(sel<0||p.ready)return false;
 if(game.phase==='build')return canDrop(p,sel,rot);
 if(game.phase==='arm')return canGun(p,sel);
 return game.phase==='aim'&&ammo(p)>0&&p.k!==target&&!p.shots.some(a=>a.to===target&&a.i===sel);
}
function board(p,t){
 const phase=game.phase,aim=phase==='aim',salvo=phase==='salvo',editable=!p.ready&&['build','arm','aim'].includes(phase)&&mine();
 if(!cells.childElementCount){cells.innerHTML=Array.from({length:81},(_,i)=>`<button tabindex="${i===40?0:-1}" data-cell="${i}"></button>`).join('')}
 for(let i=0;i<81;i++){
  const e=cells.children[i],shot=p.shots.some(a=>a.to===target&&a.i===i),hole=t.broken.includes(i)&&!t.wall[i],hit=t.hits.findIndex(a=>a.i===i);
  e.className=salvo&&hit!==-1?'hit':aim&&shot?'marked':hole?'hole':editable&&phase==='build'&&game.round===1&&p.left===3&&[58,59].includes(i)?'hint':'';
  e.innerHTML=aim&&shot?icon('cross'):'';e.disabled=!editable;
  if(salvo&&hit!==-1)e.style.setProperty('--delay',(.48+hit*.08)+'s');
  const title=i===40?'Bell':t.wall[i]===2?'Reinforced wall':t.wall[i]?'Wall':t.guns.includes(i)?'Cannon':t.map.rocks.includes(i)?'Basalt':t.map.lamps.includes(i)?'Lantern':'Grass';
  e.setAttribute('aria-label',`${position(i)} ${title}`);
 }
 preview();
 $('#cap').innerHTML=`<span>${aim?'Target · ':''}${t.name}${t===p?' · Your island':''} &nbsp; / &nbsp; ${t.guns.length} ⚓</span>`;
}
function preview(){
 for(const e of cells.querySelectorAll('.ghost'))e.classList.remove('ghost','no');
 const i=hover!==-1?hover:sel,p=mine();if(!p||p.ready||i<0)return;
 const held=sel;sel=i;const legal=valid(p);sel=held;
 const ids=game.phase==='build'?footprint(p.deck[0],i,rot):[i];
 for(const j of ids)if(j>=0&&cells.children[j]){cells.children[j].classList.add('ghost');cells.children[j].classList.toggle('no',!legal)}
}
function actionPanel(p){
 const phase=game.phase,b=phase==='build',arm=phase==='arm',a=phase==='aim',id=p.deck[0],left=b?p.left:arm?p.reserve:ammo(p);
 if(p.ready){panel.innerHTML=`<div class="stack"><h3>Orders locked</h3><p>Waiting for ${game.players.filter(x=>!x.ready).map(x=>x.name).join(', ')}…</p>${tally()}</div>`;return}
 let note=b?(game.round===1&&p.left===3?'Tap the left dashed tile below the bell. Tap again to close both gaps.':'Seal your bell. Stack stones to reinforce a wall.'):arm?'Tap clear grass to mount a cannon. Spread them out.':'Mark a wall (1), cannon (2) or open bell (3). All shots land together.';
 if(!left)note=b?'Blocks played. Check your walls, then lock in.':arm?'Cannons mounted. Ready to take aim?':'Targets marked. Lock to fire with the crew.';
 if(sel>=0&&!valid(p))note=b?'That shape won’t fit. Rotate or choose a new tile.':arm?'Pick an empty grass tile.':'That tile is already marked.';
 const rivals=game.players.filter(x=>x!==p);
 const list=a?`<div class="actors">${rivals.map(x=>btn('target:'+x.k,`${dot(x.k)} ${x.name} ${x.score}`,'player '+(x.k===target?'active':''))).join('')}</div>`:'';
 const hand=b?`<div class="hand">${block(id,rot,'now')}<div class="grow"><h3>${card[id][0]} · ${p.left} left</h3><p>${card[id][2]}</p></div><div><small>Next</small><br>${block(id===6&&!p.echo?id:p.deck[1],0,'mini')}</div></div>`:`<h3>${arm?`${left} to place`:`${left} shot${left===1?'':'s'} left`}</h3>`;
 const rig=b&&p.left?`${p.kit.includes(0)?btn('hold',p.stow===null?'Pocket':`Swap · ${card[p.stow][0]}`,'',!p.swap||p.echo):''}${p.kit.includes(1)?btn('roll','Reroll','',!p.redraw||p.echo):''}`:'';
 const action=sel>=0?btn('place',`${b?'Place':arm?'Mount':'Mark'} ${position(sel)}`,a?'coral full':'yellow full',!valid(p)):btn('done',a?'Lock volley':b?'Finish building':'Ready to aim','full '+(a?'coral':'yellow'),a&&p.shots.length===0||arm&&p.guns.length===0);
 panel.innerHTML=`${list}${hand}<p class="hinttext">${note}</p><div class="actions">${b?btn('rotate',icon('turn')+' Turn','',id===5||!left||card[id][1].length===1):''}${rig}${undo(p)}${sel>=0?btn('clear','Cancel'):''}</div>${action}`;
}
function shop(p){
 const pos=$('.market')?.scrollTop||0;
 const entry=n=>{const item=goods(n),cost=item.at(-1),have=owned(p,n),desc=item.at(-2);return btn('buy:'+n,`<span class="spread"><b class="label">${item[0]}</b><span class="tag gold">${have?'✓':cost+' ¢'}</span></span><span class="row">${n<20?block(n):''}<small>${desc}</small></span>`,'',p.coins<cost||have)};
 const stock=offers(p,game.round);
 panel.innerHTML=`<div class="stack"><div class="market stack"><p class="small">Cards · front of deck</p><div class="shoplist">${stock.slice(5).map(entry).join('')}${entry(20)}</div><p class="small">Rigging · lasts this match</p><div class="shoplist">${stock.slice(1,5).map(entry).join('')}</div></div>${btn('done',`Sail on · keep ${p.coins} coins`,'pay yellow full')}</div>`;
 $('.market').scrollTop=pos;
}
function report(p,t){
 const outgoing=game.volley.filter(v=>v.from===p.k);
 panel.innerHTML=`<div class="stack"><h3>+${p.gain} points &nbsp; · &nbsp; +${p.income} coins</h3><div class="paper">${[['Bell before / after',`+${p.shield} / +${p.hold}`],['Lanterns',`+${p.lit}`],['Hits',`+${p.hitScore}`]].map(([what,n])=>`<div class="detail">${what}<em>${n}</em></div>`).join('')}</div><p class="small">${outgoing.map(a=>`${position(a.i)}: ${a.kind} +${a.points}`).join(' · ')||'No shots fired.'} ${p.hits.filter(h=>h.kind==='gun').length?'Cannon lost!':''}</p></div>`;
 $('#effects').innerHTML=t.hits.map((h,i)=>`<i style="left:${10+10*(h.i%9)}%;top:${50+9.062*(Math.floor(h.i/9)-4)}%;--delay:${i*.08}s"></i>`).join('');
}
function results(p){
 const best=leaders(game)[0].score,winners=game.players.filter(m=>m.score===best);
 const win=p.score===best,earned=win?30:20,key=`${nonce}:${game.match}`;
 if(lastAward!==key&&mine()){lastAward=key;pref.xp+=earned;store();identity();fx(win?'win':'bell')}
 panel.innerHTML=`<div class="stack"><h3>${winners.length>1?'A dead heat!':win?'You rule the bay!':winners[0].name+' wins!'}</h3>${tally()}<p>+${earned} XP · ${ranks[rank(pref.xp)]}</p>${host()?btn('again',game.solo?'Play again':'Return to lobby','yellow'):'<p>Waiting for the host…</p>'}${btn('home','Back to menu','subtle')}</div>`;
}
function render(){
 identity();const phase=game.phase;body.dataset.phase=phase;
 if(game.turn!==lastTurn||phase!==lastPhase){
  sel=hover=-1;rot=0;target=(mine()?.k+1||1)%Math.max(1,game.players.length);lastTurn=game.turn;lastPhase=phase;
  $('#effects').replaceChildren();if(modal.open&&intent)modal.close();if(intent)window.scrollTo(0,0);
  arrange(phase);if(phase==='salvo')fx('fire');else if(phase==='build'||phase==='shop')fx('bell');
 }
 if(!intent||phase==='room'){
  cells.replaceChildren();$('#effects').replaceChildren();if(!intent)menu();else lobby();return;
 }
 body.dataset.scene='play';const p=mine();
 if(!p){head.innerHTML='<h2>Match in progress</h2>';panel.innerHTML=`<p>Watch this round. You can sail in the next match.</p>${tally()}${phase==='over'&&host()?btn('again','New game','yellow'):''}`;cells.replaceChildren();paint(game.players[0],false);return}
 const t=phase==='aim'?current():p;
 paint(t,false);drawHead(p,t);board(p,t);
 if(phase==='over')results(p);else if(phase==='salvo')report(p,t);else if(phase==='shop'&&!p.ready)shop(p);else actionPanel(p);
}
function place(){const p=mine();if(!p||!valid(p)||busy)return;const op=game.phase==='build'?OP.DROP:game.phase==='arm'?OP.GUN:OP.AIM;fx(op===OP.AIM?'click':'drop');send(op,sel+100*(op===OP.DROP?rot:op===OP.AIM?target:0))}
function point(i){const p=mine();if(!p||busy||p.ready||!['build','arm','aim'].includes(game.phase))return;
 if(!({build:p.left,arm:p.reserve,aim:ammo(p)})[game.phase])return;
 hover=-1;if(sel===i&&valid(p)){place();return}sel=i;preview();actionPanel(p);fx('tap');
}
cells.addEventListener('pointerover',e=>{const t=e.target.closest('[data-cell]');if(e.pointerType==='mouse'&&t&&!t.disabled){hover=+t.dataset.cell;preview()}});
cells.addEventListener('pointerleave',()=>{hover=-1;preview()});
cells.onkeydown=e=>{const i=+e.target.dataset.cell,d={ArrowRight:1,ArrowLeft:-1,ArrowUp:-9,ArrowDown:9}[e.key];if(d){e.preventDefault();cells.children[Math.min(80,Math.max(0,i+d))].focus()}};
async function copy(share){if(!validCode(code))return;const url=shareURL();try{if(share&&navigator.share){await navigator.share({title:'Bellbreak',url});return}await navigator.clipboard.writeText(url);tell('Invite link copied!')}catch(e){if(e.name!=='AbortError')dialog('Send this link',`<input onfocus="this.select()" readonly value="${url.replaceAll('&','&amp;').replaceAll('"','&quot;')}">`)}}
document.addEventListener('submit',e=>{if(e.target.id==='join'){e.preventDefault();wake();enter('join',$('#pin').value.toUpperCase().trim())}});
document.addEventListener('change',e=>{if(e.target.id==='sea')send(OP.MAP,+e.target.value)});
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el||el.disabled)return;
 if(el.dataset.cell!==undefined){point(+el.dataset.cell);return}
 if(!el.dataset.do)return;const [key,v]=el.dataset.do.split(':');const p=mine();
 if(key==='audio'){pref.on=!pref.on;if(pref.on&&!pref.vol)pref.vol=45;syncSound();store();wake();fx('coin');return}
 wake();if(!['place','buy'].includes(key))fx('tap');
 switch(key){
  case 'guide':guide();break;case 'profile':profile();break;case 'name':pref.face=(pref.face+1)%16;store();identity();profile();break;
  case 'wear':if(!intent&&+v<=rank(pref.xp)){pref.cos=+v;store();profile();paint(sample(),true)}break;
  case 'about':about();break;case 'close':modal.close();break;
  case 'open':case 'solo':enter(key);break;
  case 'leave':if(game.players.length&&game.phase!=='over')dialog('Leave this match?',`<p>Your crew will turn the helm over to a bot. You can’t reclaim this seat.</p>${btn('close','Stay','yellow')}${btn('home','Leave match')}`);else leave();break;
  case 'home':leave();break;case 'share':case 'copy':copy(key==='share');break;
  case 'start':send(OP.START);break;case 'scores':dialog('Scoreboard',tally());break;case 'deck':deck(p);break;
  case 'target':target=+v;sel=hover=-1;render();break;
  case 'place':place();break;case 'clear':sel=hover=-1;preview();actionPanel(p);break;
  case 'rotate':rot=(rot+1)%4;preview();actionPanel(p);break;
  case 'undo':send(OP.BACK);break;case 'hold':send(OP.SWAP);break;case 'roll':send(OP.DRAW);break;
  case 'done':send(OP.DONE);break;case 'buy':fx('coin');send(OP.BUY,+v);break;
  case 'again':sailing=false;send(OP.AGAIN);break;
 }
});
// Offline fallback uses the same board, AI, tick rate and reducer, no relay.
async function flat(reason){if(started)return;console.warn('Bellbreak light mode:',reason);lite=true;const fallback=await import('./flat.mjs');window.flatIsland=fallback.draw;started=true;$('#splash').hidden=true;render();setInterval(()=>{if(!intent)return;tick=Math.floor((performance.now()-localStart)*HZ/1000);if(tick>=game.until){advance(game,tick);render()}else clock()},100)}
render();
function boot(){
 try{if(typeof Engine==='undefined'||typeof Purr==='undefined'||Engine.getMissingFeatures({threads:false}).length){flat('WebGL 2 or runtime unavailable');return}
 const engine=new Engine(window.bellConfig);engine.startGame({canvas:$('#canvas'),onProgress:(n,total)=>{if(total>0)$('progress').value=100*n/total}}).catch(flat);
 }catch(e){flat(e)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
