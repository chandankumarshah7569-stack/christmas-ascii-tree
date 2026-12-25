
(()=>{"use strict";
const canvas=document.getElementById("scene"),ctx=canvas.getContext("2d",{alpha:false}),stats=document.getElementById("stats"),run=document.getElementById("runState"),pause=document.getElementById("pause"),snowButton=document.getElementById("snow"),full=document.getElementById("fullscreen"),matrix=document.getElementById("matrixStrip"),output=document.getElementById("output");
const seek=document.getElementById("seek"),timelineTime=document.getElementById("timelineTime"),greeting=document.querySelector(".greeting h1"),replay=document.getElementById("replay");const DURATION=20.43,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-Math.pow(1-clamp(x),3);const W=720,H=850,gx=7.3,gy=10.5,C=Math.ceil(W/gx),R=Math.ceil(H/gy),N=C*R,TAU=Math.PI*2;
let renderScale=1;function resizeRenderer(){const size=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);renderScale=Math.max(1,Math.min(2,Math.round(Math.max(size.width/W,size.height/H)*dpr*4)/4));canvas.width=Math.round(W*renderScale);canvas.height=Math.round(H*renderScale);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="low"}resizeRenderer();
const data=window.TREE_DATA,pointCount=data?.points?.length||0,lights=data?.bulbs?.length||0;
if(!pointCount){output.textContent="Tree data is missing. Run python christmas_tree.py --build-only";return;}
const list=new Float32Array((pointCount+lights)*5);
let u=0;for(const q of data.points)for(const v of q)list[u++]=v;for(const q of data.bulbs)for(const v of q)list[u++]=v;
const depth=new Float32Array(N),types=new Int8Array(N),shades=new Int8Array(N),seeds=new Int8Array(N),glyphIds=new Uint8Array(N);
const glyphs="@$%#8&Xx0YV+*:=.-B",stableGlyphs=new Uint8Array(pointCount+lights);for(let i=0;i<stableGlyphs.length;i++)stableGlyphs[i]=(Math.imul(i,2654435761)>>>0)%glyphs.length;
const colors=["#388e47","#ffe182","#fff4ba","#ff626d","#ffb348","#b3d4ff","#7b9cff"];
const palettes=[
["#123620","#296f42","#43ca62","#9dffad"],
["#b77a2d","#eab451","#ffcf62","#ffe29a"],
["#c69a55","#ebc47b","#ffe5a4","#fff7d8"],
["#85253a","#c63a50","#f95663","#ff9099"],
["#8d531d","#d58b39","#ffbc5d","#ffe2a4"],
["#314785","#6c90dd","#b8dcff","#f1faff"],
["#303da1","#657af0","#8caaff","#c4dbff"]];
function seeded(seed){let n=seed>>>0;return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296}}
const rand=seeded(251225);
const atlas=palettes.map((palette,kind)=>palette.map((color,level)=>Array.from(glyphs,char=>{
 const t=document.createElement("canvas");t.width=52;t.height=56;const c=t.getContext("2d");c.scale(2,2);c.font="bold 11.8px Consolas, monospace";c.textAlign="center";c.textBaseline="middle";c.fillStyle=color;
 c.shadowColor=colors[kind];c.shadowBlur=kind===0?(level===3?8:level===2?5:1.6):(level>1?6.5:2.5);c.fillText(char,13,14);
 c.shadowBlur=0;c.fillStyle=level===3&&kind===2?"#fff7dc":color;c.fillText(char,13,14);
 return t;
})));
const backdrop=document.createElement("canvas");backdrop.width=W;backdrop.height=H;const bg=backdrop.getContext("2d",{alpha:false});
const sky=bg.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#121a39");sky.addColorStop(.45,"#080f24");sky.addColorStop(.76,"#141c30");sky.addColorStop(1,"#080c1c");bg.fillStyle=sky;bg.fillRect(0,0,W,H);
const atmosphere=bg.createRadialGradient(360,390,15,360,390,360);atmosphere.addColorStop(0,"rgba(39,66,89,.20)");atmosphere.addColorStop(.65,"rgba(13,24,39,.02)");atmosphere.addColorStop(1,"rgba(2,6,15,.28)");bg.fillStyle=atmosphere;bg.fillRect(0,0,W,H);
bg.font="8px Consolas,monospace";bg.textAlign="center";bg.textBaseline="middle";
for(let i=0;i<2550;i++){const x=rand()*W,y=rand()*H;const a=.10+rand()*.30;bg.fillStyle="rgba(178,198,233,"+a+")";bg.fillText(i%11===0?"+":i%7===0?"·":".",x,y)}
// Distant vertical columns made entirely of small terminal glyphs.
for(let i=0;i<96;i++){const x=i*7.6+rand()*4,start=170+rand()*135,end=350+rand()*120;
 for(let y=start;y<end;y+=6.3){if(rand()<.30)continue;bg.fillStyle="rgba(110,152,194,"+(.09+rand()*.25)+")";bg.fillText(rand()<.25?"¦":".",x,y)}}
// Atmospheric snow-covered floor with perspective-spaced ASCII characters.
for(let row=0;row<37;row++){const f=row/36,y=544+240*f*f,w=2.7+6*f;for(let x=0;x<W;x+=w){if(rand()>.48+.3*f)continue;bg.fillStyle="rgba(209,203,191,"+(.07+rand()*.25)+")";bg.font=(5+4*f)+"px Consolas,monospace";bg.fillText("._:~*+-="[Math.floor(rand()*8)],x+rand()*2,y+rand()*2.3)}}
const snowAtlas=Array.from({length:4},(_,level)=>["*","+","·","✦",".","*"].map(char=>{const tile=document.createElement("canvas");tile.width=48;tile.height=48;const c=tile.getContext("2d");c.scale(2,2);c.font=(level>1?"bold ":"")+(5+level*2.4)+"px Consolas,monospace";c.textAlign="center";c.textBaseline="middle";c.fillStyle="#edf7ff";c.shadowColor="#d1e6ff";c.shadowBlur=level>1?7:1;c.fillText(char,12,12);return tile}));
const goldenFloor=document.createElement("canvas");goldenFloor.width=W;goldenFloor.height=H;const gc=goldenFloor.getContext("2d");const gr=seeded(202625);gc.font="8px Consolas,monospace";gc.textAlign="center";for(let j=0;j<22;j++){const y=625+j*6.2;for(let x=90;x<630;x+=7.8){const dist=Math.sqrt(((x-360)/282)**2+((y-709)/98)**2);if(dist>1||gr()>.7)continue;gc.fillStyle="rgba(241,204,150,"+((1-dist)*(.15+gr()*.45))+")";gc.fillText("=+~:.@#"[(x*7+j*13|0)%7],x,y)}}
const snowfall=Array.from({length:230},()=>({x:rand()*W,y:rand()*H,z:.25+rand()*1.5,s:.45+rand()*1.5,phase:rand()*TAU,kind:Math.floor(rand()*6)}));
const shimmer=Array.from({length:65},()=>({x:rand()*W,y:rand()*H,phase:rand()*TAU,size:rand()*.9+.5}));
const measuredRotation=[[0,346.27],[1.55,373.34],[5.7,448.76],[8.1,490.46],[10,524.27],[12.8,574.11],[13.47,586.74],[13.83,605.2],[14.5,623.89],[15.2,645.74],[17,680.78],[19,715.97],[20.43,741.9]];
function rotationAt(t){let k=1;while(k<measuredRotation.length-1&&t>measuredRotation[k][0])k++;const [a,x]=measuredRotation[k-1],[b,y]=measuredRotation[k];return (x+(y-x)*clamp((t-a)/(b-a)))*Math.PI/180}
let paused=matchMedia("(prefers-reduced-motion: reduce)").matches,angle=0,rotationOffset=0,snowOn=true,drag=false,lastX=0,lastTime=performance.now(),time=paused?17.2:0,lastDraw=0,fps=30,frames=0,fpsTime=performance.now(),rendered=0;angle=rotationAt(time);let stage="meteor";const group=data.groups||{},FOIL=group.foliage||28500,GARLAND=group.garland||3200,ORN=group.ornaments||31,ORN_POINTS=group.ornamentPoints||200,BAUBLES=ORN*ORN_POINTS,GIFT_POINTS=group.giftPoints||1000,GIFT_START=FOIL+GARLAND+BAUBLES;
function put(x,y,z,type,seed,shade,glyphId=(seed*7+Math.round(x/gx)*3+Math.round(y/gy)*5)%glyphs.length){
 const col=Math.floor(x/gx),row=Math.floor(y/gy);if(col<0||col>=C||row<0||row>=R)return;
 const k=row*C+col;if(z<depth[k])return;
 depth[k]=z;types[k]=type;shades[k]=shade;seeds[k]=seed;glyphIds[k]=((glyphId%glyphs.length)+glyphs.length)%glyphs.length;
}

const gifts=[
 {size:[30,43,26],color:3,ring:209},{size:[27,30,25],color:6,ring:222},
 {size:[25,39,22],color:0,ring:210},{size:[32,33,27],color:4,ring:196},
 {size:[25,48,23],color:3,ring:216},{size:[25,35,25],color:5,ring:230},{size:[31,30,26],color:3,ring:213}
];
const faceDefs=[[0,-1],[0,1],[1,-1],[1,1],[2,-1],[2,1]];
function projectGiftPoint(x,y,z,offsetY=0){const ca=Math.cos(angle),sa=Math.sin(angle),rx=x*ca-z*sa,rz=x*sa+z*ca,p=1+rz*.00056;return [360+rx*p,690-y*.99*p+rz*.207-offsetY,rz]}
function rasterGiftFace(v,axis,side,body,ribbon){
 // Barycentric inversion in screen coordinates. Four vertices are a projected quad.
 const minX=Math.max(0,Math.floor(Math.min(...v.map(p=>p[0]))/gx)),maxX=Math.min(C-1,Math.ceil(Math.max(...v.map(p=>p[0]))/gx));
 const minY=Math.max(0,Math.floor(Math.min(...v.map(p=>p[1]))/gy)),maxY=Math.min(R-1,Math.ceil(Math.max(...v.map(p=>p[1]))/gy));
 const tris=[[0,1,2],[0,2,3]],uvs=[[0,0],[1,0],[1,1],[0,1]];
 for(let row=minY;row<=maxY;row++)for(let col=minX;col<=maxX;col++){
  const x=(col+.5)*gx,y=(row+.5)*gy;
  for(const ids of tris){
   const a=v[ids[0]],b=v[ids[1]],c=v[ids[2]],den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
   if(Math.abs(den)<.0001)continue;
   const l=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,m=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den,n=1-l-m;
   if(l<-.001||m<-.001||n<-.001)continue;
   const st=[0,1].map(k=>l*uvs[ids[0]][k]+m*uvs[ids[1]][k]+n*uvs[ids[2]][k]),zz=l*a[2]+m*b[2]+n*c[2];
   const stripe=axis===1?(Math.abs(st[0]-.5)<.095||Math.abs(st[1]-.5)<.095):Math.abs(st[0]-.5)<.10;
   const isTop=axis===1&&side===1,edge=Math.min(st[0],1-st[0],st[1],1-st[1])<.075;
   const shade=stripe?3:edge?3:isTop?3:axis===0?1:2;
   put(x,y,zz+4,stripe?ribbon:body,(col+row*3)%4,shade,(Math.floor(st[0]*19)*7+Math.floor(st[1]*19)*3+axis*5)%glyphs.length);
   break;
  }
 }
}
function drawGiftGeometry(){
 if(time<10.02)return;
 for(let j=0;j<gifts.length;j++){
  const item=gifts[j],age=time-(10.02+j*.31);if(age<0)continue;
  let drop=0;if(age<.72)drop=(1-(age/.72)**1.65)*(660+j*12);else if(age<1.08)drop=-Math.sin((age-.72)/.36*Math.PI)*25*(1-(age-.72)/.36);
  const a=j*TAU/gifts.length+.12,cx=Math.cos(a)*item.ring,cz=Math.sin(a)*item.ring,cy=item.size[1],yaw=a*.68+.37,ca=Math.cos(yaw),sa=Math.sin(yaw),ribbon=item.color===6?5:1;
  function world(local){const [lx,ly,lz]=local;return projectGiftPoint(cx+lx*ca-lz*sa,cy+ly,cz+lx*sa+lz*ca,drop)}
  for(const [axis,side] of faceDefs){
   if(axis===1&&side===-1)continue;
   const others=axis===0?[2,1]:axis===1?[0,2]:[0,1];
   const vertices=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>{const q=[0,0,0];q[axis]=side*item.size[axis];q[others[0]]=(u*2-1)*item.size[others[0]];q[others[1]]=(v*2-1)*item.size[others[1]];return world(q)});
   rasterGiftFace(vertices,axis,side,item.color,ribbon);
  }
  // A bow made from small gold-lit character loops on top.
  for(let k=0;k<44;k++){const a=k/22*TAU,sign=k<22?-1:1;const p=world([sign*(5+7*Math.cos(a)),item.size[1]+5+4*Math.sin(a),Math.sin(a)*4]);put(p[0],p[1],p[2]+5,ribbon,k%4,3)}
 }
}

function project(){
 depth.fill(-1e9);types.fill(-1);
 const ca=Math.cos(angle),sa=Math.sin(angle),growth=clamp((time-1.45)/4.30),wrap=clamp((time-5.75)/2.42),decorate=clamp((time-8.15)/1.85);
 if(time<1.45)return;
 for(let i=0;i<list.length;i+=5){
  if(i>=GIFT_START*5&&i<pointCount*5){i=pointCount*5-5;continue}
  const index=i/5,x=list[i],h=list[i+1],z=list[i+2],isGift=list[i+3]>=7,kind=isGift?list[i+3]-7:list[i+3],seed=list[i+4];
  let offsetY=0,scan=false;
  if(index<FOIL){
   const top=growth*502;if(h>top+2)continue;
   scan=growth<1&&top-h<24;
  }else if(index<FOIL+GARLAND){
   const progress=(index-FOIL)/GARLAND;if(progress>wrap)continue;
   scan=wrap<1&&wrap-progress<.055;
  }else if(index<GIFT_START){
   const ball=Math.floor((index-FOIL-GARLAND)/ORN_POINTS);if(ball/ORN>decorate||time<8.15)continue;
   scan=decorate<1&&decorate-ball/ORN<.055;
  }else if(isGift){
   const gift=Math.floor((index-GIFT_START)/GIFT_POINTS),arrival=10.02+gift*.31,age=time-arrival;
   if(age<0)continue;
   if(age<.72)offsetY=(1-(age/.72)**1.65)*(660+gift*12);
   else if(age<1.08)offsetY=Math.sin((age-.72)/.36*Math.PI)*(-25)*(1-(age-.72)/.36);
  }else{
   const reveal=clamp((time-13.70)/.76);if(time<13.70||(index-pointCount)/lights>reveal)continue;
   if(time<13.48&&Math.sin(time*2.5+i*.046)<-.22)continue;
  }
  const rx=x*ca-z*sa,rz=x*sa+z*ca;
  const perspective=1+rz*.00056,px=360+rx*perspective,py=690-h*.99*perspective+rz*.207-offsetY;
  let level=kind===0?(rz>18?3:rz>-50?2:1):(rz>10?3:2);
  if(index<FOIL){level=seed;const facing=(rz-rx*.38)/Math.max(25,Math.sqrt(x*x+z*z));if(facing<-.12)level=Math.max(0,level-1);if(seed===3&&facing>.08)level=3;if(time>14.0&&seed===2&&facing>.68)level=3;}
  if(isGift)level=Math.min(3,Math.max(1,seed));
  if(index>=pointCount)level=3;
  const stableGlyph=stableGlyphs[index];
  if(scan){put(px,py,rz+3,2,seed,3,stableGlyph);continue}
  const bias=isGift?2:index<FOIL?(seed===3?2.2:0):index<FOIL+GARLAND?9:index<GIFT_START?10:5;
  put(px,py,rz+bias,kind,seed,level,stableGlyph);
 }
 drawGiftGeometry();
}

function drawGarlandHead(){
 if(time<5.62||time>8.21)return;
 const p=clamp((time-5.75)/2.42),i=(FOIL+Math.min(GARLAND-1,Math.floor(p*GARLAND)))*5;
 const a=projectGiftPoint(list[i],list[i+1],list[i+2]),x=a[0],y=a[1],z=a[2];
 const col=Math.floor(x/gx),row=Math.floor(y/gy),k=row*C+col;if(k<0||k>=N||z+15<depth[k])return;
 const halo=ctx.createRadialGradient(x,y,1,x,y,45);halo.addColorStop(0,"rgba(255,247,219,.8)");halo.addColorStop(.36,"rgba(255,235,192,.19)");halo.addColorStop(1,"rgba(255,220,134,0)");ctx.fillStyle=halo;ctx.fillRect(x-46,y-46,92,92);
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx*dx+dy*dy<7){const px=x+dx*gx,py=y+dy*gy;ctx.drawImage(atlas[2][3][Math.abs(dx*3+dy*7)%9],px-13,py-14,26,28)}
}

function drawMeteor(){
 if(time>=1.48)return;
 const p=clamp(time/1.45),x=-44+404*p,y=76+624*p;
 ctx.save();ctx.globalCompositeOperation="screen";
 for(let j=75;j>=0;j--){const f=j/75,xx=x-f*140,yy=y-f*220,spread=2+f*11,a=(1-f)*(.95+.05*Math.sin(j));if(xx<-20||yy<-20)continue;
 ctx.globalAlpha=a;ctx.drawImage(atlas[2][3][j%9],xx-13+Math.sin(j*2)*spread,yy-14,26,28);
 if(j%3===0){ctx.globalAlpha=a*.6;ctx.drawImage(atlas[1][2][j%9],xx-13+Math.cos(j*3)*spread,yy-14+4,26,28)}
 }
 const glow=ctx.createRadialGradient(x,y,0,x,y,30);glow.addColorStop(0,"rgba(255,255,232,.95)");glow.addColorStop(.25,"rgba(255,226,166,.4)");glow.addColorStop(1,"rgba(255,226,166,0)");ctx.fillStyle=glow;ctx.fillRect(x-32,y-32,64,64);ctx.restore()
}
function drawRing(start,duration,gold=false){
 const p=(time-start)/duration;if(p<0||p>1)return;
 const radius=10+ease(p)*333,opacity=(1-p)*.95;
 ctx.save();ctx.globalCompositeOperation="screen";
 for(let i=0;i<140;i++){const a=i/140*TAU,rx=radius+Math.sin(i*2.4)*3,ry=rx*.23;const x=360+Math.cos(a)*rx,y=702+Math.sin(a)*ry;ctx.globalAlpha=opacity*(.45+.55*Math.sin(i*3.1)**2);ctx.drawImage(atlas[gold?1:5][3][i%glyphs.length],x-13,y-14,26,28)}
 ctx.restore()
}
function drawStarBurst(){
 const age=time-13.45;if(age<0||age>1.6)return;
 const p=age/1.6,op=(1-p)*.85;ctx.save();ctx.globalCompositeOperation="screen";
 for(let j=0;j<14;j++){const a=j*TAU/14+.09,rad=32+ease(p)*220;ctx.globalAlpha=op*(1-j%3*.15);ctx.strokeStyle="#ffe7a1";ctx.lineWidth=j%3===0?2.0:.7;ctx.shadowBlur=12;ctx.shadowColor="#ffdc81";ctx.beginPath();ctx.moveTo(360+Math.cos(a)*17,165+Math.sin(a)*17);ctx.lineTo(360+Math.cos(a)*rad,165+Math.sin(a)*rad);ctx.stroke()}
 ctx.shadowBlur=0;for(let j=0;j<180;j++){const a=j*2.39996+time*.12,rad=28+ease(p)*(40+(j*71)%260),x=360+Math.cos(a)*rad,y=165+Math.sin(a)*rad*.73+p*31;ctx.globalAlpha=op*(.35+.65*Math.sin(j*1.5)**2);ctx.drawImage(atlas[1][3][j%13],x-13,y-14,26,28)}ctx.restore()
}
function drawLandingSparks(){
 const p=(time-1.43)/.86;if(p<0||p>1)return;ctx.save();
 for(let i=0;i<95;i++){const a=i*2.39996,r=14+ease(p)*(20+(i*53)%170);ctx.globalAlpha=(1-p)*(.4+.5*Math.sin(i*1.2)**2);ctx.drawImage(atlas[5][3][i%9],360+Math.cos(a)*r-13,702+Math.sin(a)*r*.33-14,26,28)}ctx.restore()
}
function starShape(x,y,rad1,rad2){const p=[];for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,r=j%2?rad2:rad1;p.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);}return p}
function inside(x,y,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(((a[1]>y)!=(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))yes=!yes;}return yes;}
function drawStar(){
 if(time<13.15)return;const appear=ease((time-13.15)/.32),x=360,y=165-(1-appear)*148,rad=(54+1.6*Math.sin(time*1.6))*Math.max(.12,appear),poly=starShape(x,y,rad,24*Math.max(.12,appear));
 const glow=ctx.createRadialGradient(x,y,0,x,y,79);glow.addColorStop(0,"rgba(255,211,127,.25)");glow.addColorStop(.45,"rgba(255,209,121,.10)");glow.addColorStop(1,"rgba(255,211,127,0)");ctx.fillStyle=glow;ctx.fillRect(x-80,y-80,160,160);
 for(let j=Math.floor((y-60)/gy);j<=(y+60)/gy;j++)for(let i=Math.floor((x-55)/gx);i<=(x+55)/gx;i++){const cx=(i+.5)*gx,cy=(j+.5)*gy;if(inside(cx,cy,poly)){const ch=(i*7+j*13+Math.floor(time*1.3))%7;ctx.drawImage(atlas[1][3][ch],cx-13,cy-14,26,28)}}
 ctx.save();ctx.strokeStyle="rgba(255,238,173,.65)";ctx.shadowBlur=12;ctx.shadowColor="#ffcb64";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x,y-64);ctx.lineTo(x,y-42);ctx.moveTo(x-60,y+6);ctx.lineTo(x-42,y+6);ctx.moveTo(x+43,y+6);ctx.lineTo(x+61,y+6);ctx.stroke();ctx.restore();
 ctx.drawImage(atlas[2][3][11],x-13,y-14,26,28);
}
function draw(dt){
 ctx.drawImage(backdrop,0,0);project();rendered=0;
 // Soft halo behind the lower boughs highlights the warm gift area.
 if(time>13.48){const al=clamp((time-13.48)/1.15);const ground=ctx.createRadialGradient(360,715,10,360,715,285);ground.addColorStop(0,"rgba(241,170,65,"+(.24*al)+")");ground.addColorStop(.55,"rgba(185,123,51,"+(.12*al)+")");ground.addColorStop(1,"rgba(185,123,51,0)");ctx.fillStyle=ground;ctx.fillRect(0,550,W,290);ctx.save();ctx.globalAlpha=al;ctx.drawImage(goldenFloor,0,0);ctx.restore()}
 let glow=ctx.createRadialGradient(360,570,6,360,570,215);glow.addColorStop(0,"rgba(40,149,71,.06)");glow.addColorStop(1,"rgba(40,149,71,0)");ctx.fillStyle=glow;ctx.fillRect(115,300,490,500);
 const dim=(time>=12.7&&time<13.55)?1-.45*clamp((time-12.7)/.6):time>=13.55&&time<14.3?.55+.45*ease((time-13.55)/.75):1;
 ctx.save();ctx.globalAlpha=dim;
 for(let k=0;k<N;k++){const kind=types[k];if(kind<0)continue;rendered++;const row=Math.floor(k/C),col=k%C;const level=shades[k],seed=seeds[k];let ch=glyphIds[k];
 if(kind===1||kind===2)ch=ch%9;
 if(kind===0&&level<=1&&ch<6)ch=8+(ch%8);
 ctx.drawImage(atlas[kind][level][ch],8,8,36,40,(col+.5)*gx-9,(row+.5)*gy-10,18,20);
 }
 ctx.restore();drawGarlandHead();drawMeteor();drawRing(1.40,.85);drawLandingSparks();drawStar();drawStarBurst();drawRing(13.82,.88);drawRing(14.12,.55,true);
 if(snowOn){
  ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";
  for(const s of snowfall){if(!paused){s.y+=dt*(14+s.z*22);s.x+=Math.sin(time*.65+s.phase)*dt*(5+s.z*4);if(s.y>H+12){s.y=-12;s.x=(s.x+80)%W;}if(s.x>W+10)s.x=-10;if(s.x<-10)s.x=W+10;}
  const level=Math.min(3,Math.max(0,Math.floor(s.z*2)));ctx.globalAlpha=.24+s.z*.32;ctx.drawImage(snowAtlas[level][s.kind],s.x-12,s.y-12,24,24);}
  ctx.globalAlpha=1;
  for(const s of shimmer){const a=.12+.4*(Math.sin(time*1.6+s.phase)+1)/2;ctx.fillStyle="rgba(218,234,255,"+a+")";ctx.globalAlpha=a;ctx.drawImage(snowAtlas[s.size>.8?2:1][s.size>.8?1:2],s.x-12,s.y-12,24,24)}
  ctx.restore();
 }
}
let strip="";
const matrixChars="@&#$8%0x:+=*";
for(let j=0;j<200;j++)strip+=matrixChars[Math.floor(rand()*matrixChars.length)];matrix.textContent=strip+"\n"+strip.split("").reverse().join("");

// Each displayed line is an actual excerpt from christmas_tree.py. The editing clock
// follows the animation, so pause, replay and timeline scrubbing also control typing.
const code=document.getElementById("code"),codeLines=document.getElementById("codeLines"),editorStage=document.getElementById("editorStage");
const codeStages=window.CODE_STAGES||[],lineRows=[];let activeLine=-1,lastCodeTime=-1,lastStage=-1,lastCodeKey="";
const keyWords=new Set(["def","return","for","in","if","else","from","import","as","try","except","finally"]);
function syntaxText(el,value){
 const tokens=value.match(/#[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_]\w*\b|[^a-zA-Z_0-9#'"]+|./g)||[];
 const frag=document.createDocumentFragment();
 for(let i=0;i<tokens.length;i++){
  const token=tokens[i];let type="";if(token[0]==="#")type="comment";else if(token[0]==='"'||token[0]==="'")type="string";else if(/^\d/.test(token))type="number";else if(keyWords.has(token))type="keyword";else if(/^\w+$/.test(token)&&tokens[i+1]?.startsWith("("))type="call";
  if(type){const s=document.createElement("span");s.className="syntax-"+type;s.textContent=token;frag.append(s)}else frag.append(document.createTextNode(token))
 }
 el.replaceChildren(frag);
}
for(const [si,part] of codeStages.entries()){
 part.offset=lineRows.length;part.characters=part.lines.reduce((n,l)=>n+l.text.length+1,0);
 for(const line of part.lines){const row=document.createElement("div");row.className="live-code-row";row.hidden=true;const number=document.createElement("b");number.textContent=line.n;const span=document.createElement("span");span.className="live-code-text";row.append(number,span);codeLines.append(row);lineRows.push({row,span,text:line.text,visible:false,shown:-1})}
}
function renderCode(t){
 if(!codeStages.length)return;
 let si=codeStages.findIndex(p=>t<p.end);if(si<0)si=codeStages.length-1;
 const part=codeStages[si],progress=clamp((t-part.start)/(part.end-part.start)),budget=Math.floor(part.characters*Math.min(1,progress*1.12));
 let remaining=budget,endIndex=part.offset,length=0;
 for(let j=0;j<part.lines.length;j++){const l=part.lines[j].text;if(remaining<=l.length){endIndex=part.offset+j;length=Math.max(0,remaining);break}remaining-=l.length+1;endIndex=part.offset+j;length=l.length}
 const jumped=lastCodeTime<0||Math.abs(t-lastCodeTime)>.27||si<lastStage;
 lastCodeTime=t;lastStage=si;const key=si+":"+endIndex+":"+length;
 if(lastCodeKey===key)return;lastCodeKey=key;
 editorStage.textContent=part.title;code.dataset.typed=String(lineRows.slice(0,endIndex).reduce((n,l)=>n+l.text.length+1,0)+length);code.dataset.line=String(endIndex+1);
 for(let i=0;i<lineRows.length;i++){const e=lineRows[i];const visible=i<=endIndex;const show=i<endIndex?e.text.length:i===endIndex?length:0;
  if(visible!==e.visible){e.row.hidden=!visible;e.visible=visible}
  if(visible&&e.shown!==show){syntaxText(e.span,e.text.slice(0,show));e.shown=show}
 }
 if(activeLine!==endIndex){if(activeLine>=0)lineRows[activeLine].row.classList.remove("active");activeLine=endIndex;lineRows[activeLine].row.classList.add("active");
  const row=lineRows[endIndex].row,target=Math.max(0,row.offsetTop+row.offsetHeight-code.clientHeight+12);
  code.scrollTo({top:target,behavior:jumped||paused?"instant":"smooth"})
 }else if(jumped){const row=lineRows[endIndex].row;code.scrollTop=Math.max(0,row.offsetTop+row.offsetHeight-code.clientHeight+12)}
}

function updateUI(now){
 renderCode(time);
 const phase=time<1.45?"Meteor":time<5.75?"Tree growth":time<8.15?"Garland":time<10.02?"Ornaments":time<13.15?"Gifts":time<14.85?"Star burst":time<17?"Greeting":"Christmas";stage=phase;canvas.dataset.stage=phase;canvas.dataset.time=time.toFixed(3);
 const phrase="MERRY CHRISTMAS",reveal=clamp((time-14.88)/2.08),shown=Math.ceil(reveal*phrase.length);let text="";for(let i=0;i<shown;i++){if(i<shown-2||reveal===1||phrase[i]===" ")text+=phrase[i];else text+=glyphs[(i*13+Math.floor(time*22))%glyphs.length]}if(greeting.textContent!==text)greeting.textContent=text;greeting.style.opacity=time<14.88?"0":"1";seek.value=Math.min(time,20.4).toFixed(3);timelineTime.textContent=time.toFixed(1)+" / 20.4s";
 const degrees=((angle*180/Math.PI)%360+360)%360;
 stats.textContent="rotation "+degrees.toFixed(2)+"° · lights "+Math.round(lights*clamp((time-13.70)/.76))+" · letters "+rendered.toLocaleString("en-IN");
 run.innerHTML='<i></i>'+ (paused?"paused":"running · "+Math.min(30,Math.round(fps))+" fps");
 pause.textContent=paused?"Resume":"Pause";pause.setAttribute("aria-pressed",String(paused));
}
output.textContent=pointCount.toLocaleString("en-IN")+" points, "+lights+" lights. Merry Christmas.";
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.1,(now-lastTime)/1000);lastTime=now;if(!paused&&!drag){time=(time+dt)%DURATION;angle=rotationAt(time)+rotationOffset;}
 if(paused&&!drag)return;if(now-lastDraw<31)return;lastDraw=now;draw(dt);frames++;if(now-fpsTime>750){fps=frames*1000/(now-fpsTime);frames=0;fpsTime=now;}
 updateUI(now);
}
pause.onclick=()=>{paused=!paused;updateUI(performance.now())};replay.onclick=()=>{time=0;rotationOffset=0;angle=rotationAt(0);paused=false;draw(0);updateUI(performance.now())};seek.addEventListener("input",()=>{paused=true;time=Number(seek.value);angle=rotationAt(time)+rotationOffset;draw(0);updateUI(performance.now())});
snowButton.onclick=()=>{snowOn=!snowOn;snowButton.textContent=snowOn?"Snow on":"Snow off";snowButton.setAttribute("aria-pressed",String(snowOn));if(paused)draw(0)};
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.getElementById("experience").requestFullscreen()}catch{}};
document.addEventListener("fullscreenchange",()=>full.textContent=document.fullscreenElement?"Exit full screen":"Full screen");
canvas.style.touchAction="none";canvas.onpointerdown=e=>{drag=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!drag)return;const delta=(e.clientX-lastX)*.012;rotationOffset+=delta;angle+=delta;lastX=e.clientX};canvas.onpointerup=canvas.onpointercancel=()=>{drag=false};
document.addEventListener("keydown",e=>{if(e.target.tagName==="BUTTON"||e.target.tagName==="INPUT")return;if(e.code==="Space"){e.preventDefault();pause.click()}if(e.code==="ArrowLeft"){rotationOffset-=.12;angle-=.12;if(paused){draw(0);updateUI(performance.now())}}if(e.code==="ArrowRight"){rotationOffset+=.12;angle+=.12;if(paused){draw(0);updateUI(performance.now())}}});
window.addEventListener("resize",()=>{resizeRenderer();draw(0);updateUI(performance.now())});draw(0);updateUI(performance.now());requestAnimationFrame(loop);
})();
