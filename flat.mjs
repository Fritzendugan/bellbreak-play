// Canvas-only solo board for browsers without WebGL 2.
export function draw(d){
 const old=document.querySelector('#canvas');const el=document.createElement('canvas');el.width=el.height=800;el.id='canvas';old.replaceWith(el);
 const c=el.getContext('2d');c.scale(8,8);
 const fill=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x-w/2,y-h/2,w,h)};
 const circle=(x,y,r,t)=>{c.fillStyle=t;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()};
 fill(50,50,100,100,['#128a9e','#357da5','#344c86'][d.sea]);for(let n=0;n<95;n++)fill(n*19.1%100,n*34.72%100,3,.44,'#92d4ce');
 if(d.home){c.translate(50,50);c.scale(.72,.72);c.rotate(-.21);c.translate(-50,-50)}
 fill(50,52,93,84,'#cf8146');fill(50,50,92,83,'#4a8a77');
 for(let i=0;i<81;i++){
  const x=(i%9+1)*10,y=50+(Math.floor(i/9)-4)*9.062;
  fill(x,y,9.7,8.8,['#93d35b','#eda88a','#78bdab'][d.sea]);
  if(d.wall[i]){fill(x,y,9.8,9,'#9d765e');fill(x,y-1,9.6,8.1,d.wall[i]>1?'#ffce41':'#fff2d2');fill(x,y-1,4,3,d.color)}
  if(d.rocks.includes(i))circle(x,y,4,'#4c5573');
  if(d.guns.includes(i)){circle(x,y,4,d.color);circle(x+1,y-1,3,'#141e3c');circle(x+1,y-1,1.6,'#788697')}
  if(d.lamps.includes(i)){circle(x,y,3,'#99502e');circle(x,y,2,'#fff7ad')}
 }
 const bell=new Image();bell.onload=()=>{c.drawImage(bell,43,41,14,14)};bell.src='bell.svg';
}
