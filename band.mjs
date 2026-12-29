// The Keelhaul Kettle Band • a little original syncopated 6/8 harbour tune.
// AudioTime, not the frame rate, schedules the notes. Start only on a gesture.
let ctx,bus,noise,timer,at,beat=0,phase='home',level=0.55,enabled=true;
export function settings(volume,on){level=volume;enabled=on;if(bus)bus.gain.setTargetAtTime(on?level*0.55:0,ctx.currentTime,.023)}
export function arrange(value){phase=value}
function tone(t,hz,life,amp,wave='sine',end=hz){
 const s=ctx.createOscillator(),g=ctx.createGain();s.type=wave;s.frequency.setValueAtTime(hz,t);s.frequency.exponentialRampToValueAtTime(end,t+life);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+life);
 s.connect(g).connect(bus);s.start(t);s.stop(t+life+.02);
}
function hiss(t,life,vol,hz){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.type='lowpass';f.frequency.value=hz;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+life);s.connect(f).connect(g).connect(bus);s.start(t);s.stop(t+life)}
const line=[
 [76,0,72,69,0,71,72,0,79,76,0,0], [74,0,0,69,71,0,76,0,74,0,0,0],
 [71,0,67,64,0,67,72,0,71,67,0,64], [65,0,69,0,72,0,71,0,0,0,0,0],
 [0,72,76,81,0,0,79,0,76,72,0,74], [77,0,0,76,0,72,69,0,0,0,0,72],
 [74,0,71,67,0,71,74,0,77,76,0,74], [72,0,0,0,0,67,69,0,64,0,0,0]
];
const roots=[45,38,40,41,45,41,43,36];const hz=n=>440*2**((n-69)/12);
function score(){
 if(!enabled||document.hidden)return;
 if(at<ctx.currentTime)at=ctx.currentTime+.03;
 while(at<ctx.currentTime+.2){
  const i=beat%12,bar=Math.floor(beat/12)%8,root=roots[bar],note=line[bar][i];
  const action=phase==='aim'||phase==='salvo';
  if(i%3===0)tone(at,hz(root+(i===3?7:i===9?12:0)),.51,.16,'triangle');
  if(i===2||i===8){hiss(at,.055,.045,3500);tone(at,hz(root+19),.23,.055,'triangle')}
  if(action){if(i%3===0)tone(at,145,.22,.22,'sine',38);if(i%3===1)hiss(at,.13,.13,1050)}
  if(note&&(Math.floor(beat/96)%3!==2||i%3===0)){
   const pitch=hz(note-(phase==='shop'?12:0));tone(at,pitch,.49,.085,'sine');tone(at,pitch*2.01,.12,.026);tone(at+.18,pitch,.37,.011);
  }
  beat++;at+=action?.139:.163;
 }
}
export function wake(music=true){
 if(!enabled||!window.AudioContext)return;
 if(!ctx){ctx=new AudioContext();bus=ctx.createGain();bus.connect(ctx.destination);bus.gain.value=level*.55;at=ctx.currentTime+.02;
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  if(music){
   score(); // Queue the first beat on the same gesture as playback.
   timer=setInterval(()=>{if(ctx.state==='running')score()},75);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx.suspend();else if(enabled)ctx.resume().catch(()=>{})});
 }
 if(ctx.state!=='running')ctx.resume().catch(()=>{});
}
export function fx(k){
 if(!ctx||!enabled)return;const t=ctx.currentTime+.006;
 if(k==='fire'){hiss(t,.72,.63,1400);tone(t,150,.67,.54,'sine',30);tone(t+.12,1020,.3,.07,'triangle',300)}
 else if(k==='drop'){tone(t,225,.16,.35,'triangle',95);hiss(t,.13,.34,1600);tone(t+.05,380,.1,.13,'triangle',200)}
 else if(k==='coin'){tone(t,880,.22,.22);tone(t+.09,1320,.29,.14)}
 else if(k==='bell'){for(const [f,v] of [[622,.2],[1250,.09],[1708,.04],[2440,.03]])tone(t,f,1.32,v)}
 else if(k==='win'){[0,3,7,12,15,19].forEach((n,i)=>tone(t+i*.11,hz(60+n),.64,.17,'triangle'))}
 else tone(t,520,.115,.13,'sine',730);
}
