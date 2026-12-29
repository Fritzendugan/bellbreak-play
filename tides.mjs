// Bellbreak • The exact same projection runs on every seat. The only inputs
// are the match tick and the ordered (tick, sender, verb, turn, argument) log.
export const N=9, BELL=40, HZ=20, LAST=5;
export const OP={IN:0, HELLO:1, START:2, DROP:3, SWAP:4, DRAW:5, GUN:6, AIM:7, BACK:8, BUY:9, DONE:10, AGAIN:11, MAP:12, OUT:15};
export const colors=['#f75449','#267cea','#f3a326','#9459de','#20af84','#ed5899','#7a9f28','#3ca5c9'];
export const flags=['Tangerine','Blueberry','Honey','Plum','Peppermint','Dragonfruit','Pear','Ice pop'];
export const crew=['Puffin','Otter','Gannet','Shrimp','Walrus','Petrel','Seal','Prawn','Badger','Marlin','Gecko','Minnow','Capybara','Heron','Ferret','Frog'];
export const ranks=['Deckhand','Bosun','Skipper','Commodore','Bell keeper'];
export const steps=[0,20,55,105,175];
export function rank(x){return steps.reduce((r,t,i)=>x>=t?i:r,0)}
export const seas=['Clementine Cay','Petal Shoals','Moonmilk Bay'];
export const charts=['Twin Inlets','Crosswind','Needle Strait','Crown Reef'];
export const profiles=['Pennant','Twin tails','Star flag','Sea ears','Sun crown'];
export const card=[
 ['Brick',[[0,0],[1,0]],'Two snug stones. Overlap walls to reinforce them.'],
 ['Elbow',[[0,0],[1,0],[0,1]],'An inside corner. Turn it to fit.'],
 ['Pin',[[0,0]],'One tiny stone. Fits even the meanest hole.'],
 ['Span',[[-1,0],[0,0],[1,0]],'Three in a row. Stack on a wall for armor.'],
 ['Rivet',[[0,0]],'Strengthen up to two adjacent walls.',2],
 ['Stubborn',[[0,-1],[0,0],[0,1]],'Three armored stones. Always vertical.',2],
 ['Echo',[[0,0],[1,0]],'Play a second copy free this tide.',3],
 ['Starfish',[[0,0]],'Regrows here after each volley, even if smashed.',3],
 ['Powder keg',[[0,0]],'Clear neighboring walls. Gain a bonus shot this tide.',2],
 ['Cobble',[[0,0],[1,0],[1,1]],'Place three stones at double strength.',3],
 ['Pearl',[[0,0]],'Bank two extra coins on placement.',3],
 ['Crab claw',[[-1,0],[0,0],[1,0],[-1,1],[1,1]],'Raise a whole little bay at once.',2]
];
export const kit=[['Pocket','Stow or swap one block per tide.',3],['Wind vane','Cycle past one block per tide.',3],['Shipwright','Auto-repair your first wrecked wall each tide.',4],['Long fuse','One extra block play every tide.',5]];
export const gun=['Cannon','One more shot each tide until sunk. Max four.',4];
export const directions=[-N,1,N,-1];
export function near(i){return directions.map(d=>i+d).filter(j=>j>=0&&j<N*N&&Math.abs(j%N-i%N)<=1)}
export function shape(id,r=0){return card[id][1].map(([x,y])=>{for(let n=0;id!==5&&n<(r&3);n++) [x,y]=[-y,x];return [x,y]})}
export function footprint(id,at,r){return shape(id,r).map(([x,y])=>{const a=at%N+x,b=Math.floor(at/N)+y;return a<0||b<0||a>=N||b>=N?-1:b*N+a})}
const all=Array.from({length:N*N},(_,i)=>i);
function spin(i,r){let x=i%9,y=Math.floor(i/9);while(r-->0)[x,y]=[8-y,x];return y*9+x}
export function island(size,sea){
 const region=Math.min(3,Math.max(0,Math.ceil(size/2)-1));
 const rocks=[[10,70],[12,68,16,64],[10,11,69,70,15,65],[10,16,64,70,4,76,36,44]][region];
 const lamps=[[30,43],[32,37],[48,13],[50,67]][region];
 return {sea,region,rocks:rocks.map(i=>spin(i,sea)),lamps:lamps.map(i=>spin(i,sea))};
}
// Flood from the shore. Cannons and lanterns are passable, basalt isn't.
export function shelter(p){
 const water=Array(N*N).fill(false),q=[];
 function wet(i){if(!water[i]&&!p.wall[i]&&!p.map.rocks.includes(i)){water[i]=true;q.push(i)}}
 for(let i=0;i<N;i++){wet(i);wet(72+i);wet(i*9);wet(i*9+8)}
 for(let k=0;k<q.length;k++)for(const next of near(q[k]))wet(next);
 return {closed:!water[BELL],lamps:p.map.lamps.filter(i=>!water[i]).length,water};
}
export function free(p,i){return Number.isInteger(i)&&i>=0&&i<81&&i!==BELL&&!p.map.rocks.includes(i)&&!p.map.lamps.includes(i)&&!p.guns.includes(i)}
export function canDrop(p,i,r){if(!p.left||p.ready||i<0||i>=81)return false;const cells=footprint(p.deck[0],i,r);return cells.every(c=>free(p,c))&&cells.some(c=>p.wall[c]<2||[4,7,8,10].includes(p.deck[0]))}
export function canGun(p,i){return !p.ready&&p.reserve>0&&free(p,i)&&!p.wall[i]&&!p.stars.includes(i)}
// Store item ids: 20 for a gun, 30..33 for kit, 4..11 for cards.
export function offers(p,round){
 return [20,30,31,32,33,...[0,1,2].map(i=>4+(i+3*(round-1)+p.map.sea)%8)];
}
export function goods(n){return n===20?gun:n>=30?kit[n-30]:card[n]}
export function owned(p,n){return n===20?p.reserve+p.guns.length>=4:n>=30?p.kit.includes(n-30):p.bought.includes(n)}
function buy(p,n,round){
 if(!offers(p,round).includes(n)||owned(p,n))return;
 const cost=goods(n).at(-1);if(p.coins<cost)return;
 p.coins-=cost;
 if(n===20)p.reserve++;else if(n>=30)p.kit.push(n-30);else {p.deck.unshift(n);p.bought.push(n)}
}
export function fort(seat,k,map){
 const wall=Array(81).fill(0);
 for(let y=2;y<=6;y++)for(let x=2;x<=6;x++)if((x===2||x===6||y===2||y===6)&&!(y===6&&(x===4||x===5)))wall[y*9+x]=1;
 return {...seat,k,map,wall,deck:[0,1,2,3,0,2],kit:[],guns:[],reserve:1,stars:[],coins:0,score:0,broken:[],stow:null,ready:false,bonus:0,left:3,echo:false,shots:[],bought:[],undo:[],hits:[],gain:0};
}
const snapshot=['wall','deck','stow','swap','redraw','reserve','guns','stars','bonus','coins','left','echo','shots'];
function save(p){p.undo.push(Object.fromEntries(snapshot.map(k=>[k,Array.isArray(p[k])?p[k].slice():p[k]])))}
function drop(p,i,r){
 if(!canDrop(p,i,r))return;
 save(p);const id=p.deck[0];
 for(const c of footprint(id,i,r))p.wall[c]=[5,9].includes(id)?2:Math.min(2,p.wall[c]+1);
 if(id===4)for(const j of near(i).filter(j=>p.wall[j]===1).slice(0,2))p.wall[j]=2;
 if(id===7&&!p.stars.includes(i))p.stars.push(i);
 if(id===8){for(const j of near(i))p.wall[j]=0;p.bonus++}
 if(id===10)p.coins+=2;
 if(id===6&&!p.echo){p.echo=true;return}
 p.echo=false;p.left--;p.deck.push(p.deck.shift());
}
function mount(p,i){if(canGun(p,i)){save(p);p.guns.push(i);p.reserve--}}
function fallback(p){if(p.guns.length||!p.reserve)return;const i=choices(p).find(j=>!p.wall[j]&&!p.stars.includes(j));if(i!==undefined){p.guns.push(i);p.reserve--}}
function choices(p){return [39,41,31,49,...all].filter(i=>free(p,i))}
function volley(s){
 const volley=s.players.flatMap(p=>p.shots.map(a=>({...a,from:p.k})));
 for(const p of s.players){
  const {closed,lamps}=shelter(p);p.sealed=closed;p.lit=lamps;p.hitScore=0;p.hits=[];p.broken=[];
  p.income=4+lamps;p.shield=closed?2:0;
 }
 // Score against the pre-impact snapshot. Two captains aiming at the same
 // gun both earn the hit; neither gets an advantage from network order.
 for(const a of volley){const t=s.players[a.to],i=a.i;
  a.kind=i===BELL?(t.sealed?'clang':'bell'):t.guns.includes(i)?'gun':t.wall[i]?'stone':'splash';
  a.points=({clang:0,bell:3,gun:2,stone:1,splash:0})[a.kind];
  s.players[a.from].hitScore+=a.points;t.hits.push(a);
 }
 for(const p of s.players){
  for(const {i,kind} of p.hits){
   if(kind==='gun')p.guns=p.guns.filter(j=>j!==i);
   if(kind==='stone'&&p.wall[i]&&!--p.wall[i])p.broken.push(i);
  }
  p.hold=shelter(p).closed?2:0;p.gain=p.shield+p.lit+p.hold+p.hitScore;
  p.score+=p.gain;p.coins+=p.income;p.bought=[];
 }
 s.volley=volley;
}
export function ammo(p){return p.guns.length+p.bonus-p.shots.length}
const time={build:50,arm:24,aim:32,salvo:5,shop:34};
function bot(s,p){
 const phase=s.phase;
 if(phase==='build'){
  for(let turn=0;turn<5&&p.left;turn++){
   let best=-1,at=-1,rot=0;
   for(let i=0;i<81;i++)for(let r=0;r<4;r++)if(canDrop(p,i,r)){
    let value=0;for(const j of footprint(p.deck[0],i,r)){
     const dist=Math.max(Math.abs(j%9-4),Math.abs(Math.floor(j/9)-4));
     value+=dist===2?[12,2,0][p.wall[j]]:dist===3?1:-2;
    }
    if(value>best){at=i;rot=r;best=value}
   }
   if(at<0)break;drop(p,at,rot);
  }
 }else if(phase==='arm'){
  for(const i of choices(p))if(canGun(p,i))mount(p,i);
 }else if(phase==='aim'){
  const target=s.players[(p.k+s.round%Math.max(1,s.players.length-1)+1)%s.players.length];
  const aimed=[...(!shelter(target).closed?[40]:[]),...(s.round%2===0?target.guns:[]),...all.filter(i=>target.wall[i]).sort((a,b)=>(a+13*s.round)%81-(b+13*s.round)%81),...all];
  for(const i of new Set(aimed))if(ammo(p)>0)p.shots.push({to:target.k,i});
 }else if(phase==='shop'){buy(p,s.round%2?20:32,s.round);for(const n of offers(p,s.round).slice(5))buy(p,n,s.round)}
 p.ready=true;
}
function stage(s,phase,t){
 s.phase=phase;s.turn++;s.since=t;s.until=(s.solo&&phase!=='salvo')||!time[phase]?Infinity:t+HZ*time[phase];
 if(phase==='build')s.round++;
 if(phase==='salvo')volley(s);
 for(const p of s.players){
  p.ready=false;p.undo=[];
  if(phase==='build'){
   if(p.echo){p.deck.push(p.deck.shift());p.echo=false}
   p.left=p.kit.includes(3)?4:3;p.redraw=p.kit.includes(1);p.swap=p.kit.includes(0);p.bonus=0;p.shots=[];
   for(const i of p.stars)p.wall[i]=Math.max(1,p.wall[i]);
   if(p.kit.includes(2)){const i=p.broken.find(j=>!p.wall[j]);if(i!==undefined)p.wall[i]=1}
   if(!p.guns.length&&!p.reserve)p.reserve=1;
  }
  if(phase==='arm'&&!p.reserve)p.ready=true;
 }
 for(const p of s.players)if(p.bot)bot(s,p);
}
function next(s,t){
 switch(s.phase){
  case 'build':stage(s,'arm',t);break;
  case 'arm':for(const p of s.players)fallback(p);stage(s,'aim',t);break;
  case 'aim':stage(s,'salvo',t);break;
  case 'salvo':stage(s,s.round===LAST?'over':'shop',t);break;
  case 'shop':stage(s,'build',t);break;
 }
}
export function advance(s,t){
 // An auto-completing stage starts at the last deadline crossed,
 // not when the tab woke. Its successor must share that boundary.
 let at=t;
 for(let i=0;i<40&&time[s.phase];i++){
  const ready=s.phase!=='salvo'&&s.players.every(p=>p.ready);
  if(!ready&&t<s.until)break;
  if(!ready)at=s.until;
  next(s,at);
 }
 return s;
}
export function empty(){return {members:[],players:[],phase:'room',round:0,turn:0,sea:0,until:Infinity,volley:[],solo:false}}
function apply(s,t,id,op,arg,v){
 if(op===OP.OUT){
  s.members=s.members.filter(p=>p.id!==id);
  const p=s.players.find(p=>p.id===id);if(p){p.id=-100-p.k;p.bot=true;p.ready=true}
  return;
 }
 if(op===OP.HELLO){
  if(!s.members.some(p=>p.id===id||p.nonce===arg)&&s.members.length<8&&arg>0){
   s.members.push({id,nonce:arg,name:crew[v%crew.length],cos:Math.floor(v/16)%profiles.length,rank:Math.floor(v/80)%5});
  }return;
 }
 if(arg!==s.turn||!s.members.some(m=>m.id===id))return;
 const host=s.members[0]?.id===id;
 if(s.phase==='over'&&op===OP.AGAIN&&host){s.players=[];s.volley=[];s.round=0;stage(s,'room',t);return}
 if(s.phase==='room'&&host){
  if(op===OP.MAP){s.sea=v%seas.length;return}
  if(op!==OP.START||s.members.length>8)return;
  s.solo=s.members.length===1;const seats=s.members.slice();
  if(s.solo)seats.push({bot:true,id:-1,name:'Admiral Clack',cos:2,rank:2});
  const map=island(seats.length,s.sea);s.players=seats.map((m,k)=>fort(m,k,map));s.match=t;stage(s,'build',t);return;
 }
 const p=s.players.find(p=>p.id===id);if(!p||p.ready||s.phase==='over'||s.phase==='salvo')return;
 if(op===OP.DONE){p.ready=true;return}
 if(op===OP.BACK&&p.undo.length){Object.assign(p,p.undo.pop());return}
 if(s.phase==='build'){
  if(op===OP.DROP)drop(p,v%100,Math.floor(v/100));
  if(op===OP.SWAP&&p.swap&&!p.echo&&p.left&&(p.stow!==null||p.deck.length>1)){save(p);p.swap=false;const cur=p.deck.shift();if(p.stow!==null)p.deck.unshift(p.stow);p.stow=cur}
  if(op===OP.DRAW&&p.redraw&&!p.echo&&p.left){save(p);p.redraw=false;p.deck.push(p.deck.shift())}
 }else if(s.phase==='arm'&&op===OP.GUN)mount(p,v);
 else if(s.phase==='aim'&&op===OP.AIM&&ammo(p)>0){
  const to=Math.floor(v/100),i=v%100;
  if(s.players[to]&&to!==p.k&&i<81&&!p.shots.some(a=>a.to===to&&a.i===i)){save(p);p.shots.push({to,i})}
 }else if(s.phase==='shop'&&op===OP.BUY)buy(p,v,s.round);
}
export function replay(log,t){
 const s=empty();for(let i=0;i+4<log.length&&log[i]<=t;i+=5){
  const at=log[i];advance(s,at);apply(s,at,log[i+1],log[i+2],log[i+3],log[i+4]);advance(s,at);
 }return advance(s,t);
}
export function leaders(s){return [...s.players].sort((a,b)=>b.score-a.score||a.k-b.k)}
