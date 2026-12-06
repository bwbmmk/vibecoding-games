/* v0.6.0: rendering only; save data and collision geometry are unchanged. */
function layerTiles(step,parallax,paint){const from=Math.floor(cam*parallax/step)-1;for(let i=from;i<=from+Math.ceil(W/step)+2;i++)paint(i*step-cam*parallax,i);}
function pattern(i,n){return ((i*71+37)%n+n)%n;}
function fan(x,y,r,color){gear(x,y,r,color);rect(x-r+2,y-1,r*2-4,2,theme.dark);rect(x-1,y-r+2,2,r*2-4,theme.dark);const frame=Math.floor(tick*3)%2;if(frame){for(let j=-r+3;j<r-2;j+=2){rect(x+j,y+j,2,2,color);rect(x+j,y-j,2,2,color);}}rect(x-2,y-2,4,4,theme.edge);}
function pixelMoon(x,y,r){for(let i=-r;i<r;i+=3){const span=Math.floor(Math.sqrt(r*r-i*i));rect(x-span,y+i,span*2,3,'#cbd8f0');}rect(x-8,y-7,8,5,'#9daecc');rect(x+5,y+5,6,7,'#adbbd7');rect(x-3,y+12,5,3,'#a3b3cf');}
function drawBgFactory(){
 const bands=['#68aebd','#77bdc8','#8cced5','#a9dfe0','#c4e7df'];for(let i=0;i<5;i++)rect(0,i*54,W,54,bands[i]);
 rect(343,31,38,38,'#e2edc8');rect(339,38,46,24,'#e2edc8');
 layerTiles(140,.09,(x,i)=>{const y=25+pattern(i,40);ctx.globalAlpha=.6;rect(x+14,y,42,7,'#e3f2e8');rect(x,y+7,75,10,'#e3f2e8');rect(x+9,y+17,54,3,'#d2eae1');ctx.globalAlpha=1;});
 layerTiles(87,.22,(x,i)=>{const h=47+pattern(i,56),y=195-h;rect(x,y,68,h+60,'#74aeba');rect(x+8,y-6,52,6,'#83bac1');rect(x+19,y-17,7,13,'#74aeba');for(let row=0;row<3;row++)for(let col=0;col<5;col++)rect(x+7+col*11,y+12+row*13,5,6,pattern(i+row+col,5)?'#91c7cc':'#bedfd5');});
 layerTiles(204,.42,(x,i)=>{const y=96+pattern(i,22);rect(x,y,8,155,'#507e96');rect(x+2,y,2,155,'#6d9cac');rect(x-11,y-5,118,7,'#507e96');rect(x+5,y+5,87,3,'#719eae');for(let k=0;k<4;k++){rect(x+12+k*20,y+6+k*6,3,3,'#6b98a7');}rect(x+93,y+2,2,44,'#507e96');rect(x+81,y+44,27,7,'#628d9f');rect(x+86,y+51,17,13,'#719eae');rect(x+19,198,63,16,'#6b9eac');fan(x+50,206,10,'#80b4bf');});
 const ax=((tick*5-cam*.08)%700+700)%700-100;rect(ax,43,62,12,'#739eab');rect(ax+9,38,44,5,'#91bbc3');rect(ax+6,55,49,3,'#537c90');rect(ax+19,58,6,5,'#739eab');rect(ax+43,58,6,5,'#739eab');for(let k=0;k<4;k++)rect(ax+12+k*10,46,5,3,'#d0e9df');
 rect(0,221,W,2,'#78aeb6');
}
function drawBgLava(){
 const bands=['#251b31','#2c2036','#37253c','#4c2e40','#694039'];for(let i=0;i<5;i++)rect(0,i*54,W,54,bands[i]);
 layerTiles(128,.16,(x,i)=>{const y=83+pattern(i,45);rect(x,y,76,150,'#4d303d');rect(x+7,y-8,58,8,'#573543');for(let k=0;k<4;k++){rect(x+6+k*17,y+10+k*11,12,3,'#67424b');rect(x+12+k*13,y+34,3,44,'#3f2938');}rect(x+24,y+27,18,68,'#7f413d');rect(x+28,y+29,8,64,'#b55c43');});
 layerTiles(246,.36,(x,i)=>{rect(x,0,19,270,'#3d293b');rect(x+3,0,5,270,'#67404b');rect(x-9,61,143,12,'#3d293b');rect(x-9,62,143,2,'#86504e');rect(x+112,64,8,170,'#523340');rect(x+113,69,2,156,'#8e4a46');for(let k=0;k<6;k++){rect(x+20+k*17,65,2,5,'#9c5c4c');}gear(x+40,151,32,'#5b3742');gear(x+40,151,21,'#704341');rect(x+33,144,14,14,'#b96a43');rect(x+36,147,8,8,'#e0a05f');});
 layerTiles(77,.48,(x,i)=>{const h=19+pattern(i,41);rect(x,0,13,h,'#4b2c3e');rect(x+3,0,5,h-5,'#6e414b');rect(x+5,h-5,4,7,'#70464c');});
 const t=Math.floor(tick*5);rect(0,248,W,22,'#b85232');rect(0,249,W,3,'#f2ad65');for(let i=0;i<24;i++){const x=((i*29+t*3)%W);rect(x,252+pattern(i,9),11,2,pattern(i,3)?'#f58e46':'#ffd190');}for(let i=0;i<16;i++){const y=240-((tick*11+i*17)%64);rect((i*47-cam*.1+W*10)%W,y,1,2,'#cb885c');}
}
function drawBgSky(){
 const bands=['#131d36','#19243e','#23324c','#30445b','#42596b'];for(let i=0;i<5;i++)rect(0,i*54,W,54,bands[i]);
 for(let i=0;i<60;i++){const x=((i*73-cam*.04)%W+W)%W,y=(i*41+17)%164;rect(x,y,i%11?1:2,1,i%3?'#627792':'#a8bfce');}
 pixelMoon(354,58,24);rect(325,83,64,1,'#5a6b88');
 layerTiles(180,.18,(x,i)=>{const y=137-pattern(i,45);rect(x+20,y,25,130,'#273952');rect(x+12,y+9,42,5,'#364a63');rect(x+30,y-15,4,17,'#364a63');rect(x+31,y-19,2,4,'#82a9bd');for(let r=0;r<4;r++){rect(x+24,y+22+r*17,3,5,'#5a7993');rect(x+36,y+22+r*17,3,5,'#4a6885');}});
 layerTiles(280,.4,(x,i)=>{rect(x,97,12,164,'#24364f');rect(x+2,99,3,162,'#4c6680');rect(x-10,91,129,7,'#314861');rect(x+90,91,8,155,'#314861');rect(x+92,100,2,140,'#59728a');for(let k=0;k<4;k++){rect(x+17+k*18,101+k*8,4,4,'#4a627b');}rect(x+28,122,44,27,'#263e57');rect(x+31,125,38,21,'#405a71');rect(x+35,129,28,3,'#678c9d');rect(x+35,136,17,2,'#567786');});
 layerTiles(119,.08,(x,i)=>{const y=214+pattern(i,16);rect(x,y,109,12,'#536a7e');rect(x+17,y-6,73,7,'#5c7789');rect(x+29,y-10,42,4,'#5c7789');});
}
function drawDecor(){
 ctx.save();ctx.translate(-Math.round(cam),0);
 for(const d of decor){if(d.x<cam-60||d.x>cam+W+60)continue;const f=level.floors.find(p=>d.x>=p[0]+10&&d.x<p[0]+p[2]-30);if(!f)continue;
 const x=d.x,y=f[1],s=d.seed;ctx.globalAlpha=.76;
 if(level.theme==='factory'){
  if(s%3===0){rect(x,y-32,30,32,'#33485e');rect(x+2,y-30,26,28,'#48657a');rect(x+4,y-28,22,2,'#6e8e9f');fan(x+15,y-15,10,'#7493a1');rect(x+3,y-3,3,2,'#b4bb86');}
  else if(s%3===1){rect(x,y-40,9,40,'#345369');rect(x+2,y-40,2,40,'#6f93a2');rect(x-4,y-43,18,4,'#557c8c');rect(x-4,y-21,18,3,'#7c969d');gear(x+4,y-20,5,'#ae9966');for(let k=0;k<3;k++){const rise=(tick*6+k*9)%27;ctx.globalAlpha=.22*(1-rise/27);rect(x-2+Math.sin(k+tick)*2,y-48-rise,7+Math.floor(rise/8),4,'#eef6df');}ctx.globalAlpha=.76;}
  else{rect(x,y-19,25,19,'#3a5266');rect(x+2,y-17,21,15,'#526f80');rect(x+4,y-15,17,2,'#9aa488');rect(x+6,y-11,2,6,'#304559');rect(x+17,y-11,2,6,'#304559');rect(x+9,y-10,7,2,'#769997');}
 }else if(level.theme==='lava'){
  rect(x,y-27,29,27,'#422b37');rect(x+2,y-25,25,23,'#68404a');rect(x+4,y-22,21,3,'#ae7256');for(let k=0;k<3;k++)rect(x+6+k*7,y-16,3,9,'#382733');rect(x+8,y-14,2,5,'#c7814e');rect(x+21,y-5,4,2,'#cf975e');if(s%2===0){rect(x-7,y-42,5,42,'#5f3e47');rect(x-9,y-43,10,3,'#9b695b');}
 }else{
  rect(x,y-31,29,31,'#24364c');rect(x+2,y-29,25,27,'#3b536c');rect(x+4,y-27,21,3,'#7e98a9');rect(x+6,y-21,17,13,'#263e55');rect(x+8,y-19,13,2,'#7aacc0');rect(x+8,y-15,8,1,'#517d92');rect(x+4,y-4,4,2,'#98b5aa');if(s%2===0){rect(x+13,y-49,3,17,'#425f76');rect(x+7,y-50,15,2,'#6d899d');rect(x+14,y-54,2,3,'#bd8c80');}
 }ctx.globalAlpha=1;
 }ctx.restore();
}
function drawPlatform(p){
 const lava=level.theme==='lava',sky=level.theme==='sky';const face=lava?'#63404a':sky?'#3c536f':'#4d7285',edge=lava?'#bd987d':sky?'#9ac1d0':'#a6d7cb';
 rect(p.x,p.y,p.w,p.h,theme.dark);rect(p.x,p.y,p.w,2,edge);rect(p.x,p.y+2,p.w,4,face);rect(p.x,p.y+6,p.w,1,lava?'#382a35':'#223c51');
 const from=Math.max(p.x,Math.floor((cam-24-p.x)/24)*24+p.x),end=Math.min(p.x+p.w,cam+W+26);
 for(let x=from;x<end;x+=24){const tw=Math.min(22,p.x+p.w-x-1);if(tw<=0)continue;rect(x+1,p.y+8,tw,Math.min(p.h-9,8),face);rect(x+3,p.y+9,2,2,edge);if(tw>10){rect(x+8,p.y+10,Math.min(10,tw-8),2,lava?'#442f3c':'#2e4a60');}}
 rect(p.x,p.y+2,2,Math.min(p.h-2,12),edge);rect(p.x+p.w-2,p.y+2,2,Math.min(p.h-2,12),edge);
 if(p.h>18){for(let x=from;x<end;x+=48){rect(x+2,p.y+21,42,1,face);rect(x+5,p.y+24,2,Math.min(22,p.h-24),face);rect(x+8,p.y+25,29,2,lava?'#885347':'#315368');rect(x+32,p.y+30,6,2,lava?'#a36a4d':'#6a8f98');}rect(p.x,p.y+p.h-3,p.w,3,theme.dark);}
 else{rect(p.x+3,p.y+p.h-2,p.w-6,2,lava?'#ac764c':sky?'#80afc7':'#5c9e9e');}
 if(p.move){rect(p.x+6,p.y+4,p.w-12,1,theme.accent);for(let k=0;k<3;k++)rect(p.x+p.w/2-6+k*5,p.y+7,3,2,colors.gold);}
}
const enemyArtBase=drawEnemy;
drawEnemy=function(e){enemyArtBase(e);if(e.flash>0)return;
 if(e.type==='walker'||e.type==='elite'){rect(e.x+3,e.y+12,3,2,'#a6a0b5');rect(e.x+10,e.y+13,3,4,'#514c72');rect(e.x+5,e.y+18,2,2,'#9e7e7b');rect(e.x+1,e.y+2,2,3,'#ad92ac');if(e.type==='elite'){rect(e.x-2,e.y+8,4,9,'#485b74');rect(e.x-1,e.y+9,2,2,'#c3aa72');}}
 else if(e.type==='drone'){const frame=Math.floor(tick*8)%2;rect(e.x-3,e.y-4,frame?11:7,1,'#adc0c6');rect(e.x+13,e.y-4,frame?10:7,1,'#adc0c6');rect(e.x+1,e.y+9,3,2,'#a29bb4');rect(e.x+16,e.y+9,3,2,'#a29bb4');rect(e.x+7,e.y+12,6,2,'#6b90a1');}
 else if(e.type==='turret'){rect(e.x+2,e.y+11,2,2,'#b9b4af');rect(e.x+16,e.y+11,2,2,'#b9b4af');rect(e.x+7,e.y+2,5,1,'#a696b0');}
 else if(e.type==='charger'){rect(e.x+3,e.y+8,8,1,'#b29cb1');rect(e.x+3,e.y+13,2,2,'#5b6880');rect(e.x+11,e.y+13,2,2,'#5b6880');}
 else{rect(e.x+4,e.y+2,2,2,'#df9e78');rect(e.x+13,e.y+10,2,3,'#6d5568');}
};
const bossArtBase=drawBoss;
drawBoss=function(){bossArtBase();if(!boss||boss.dead)return;const b=boss;ctx.save();ctx.translate(b.x+(b.dir>0?b.w:0),b.y);ctx.scale(b.dir>0?-1:1,1);
 if(b.type==='guard'){rect(5,5,3,2,'#bbacc0');rect(36,5,3,2,'#bbacc0');rect(6,20,32,1,'#433b59');for(let k=0;k<4;k++)rect(12+k*6,31,3,3,'#3e435d');rect(-8,27,6,1,'#fff0ba');rect(8,42,6,2,'#8398aa');rect(30,42,6,2,'#8398aa');}
 else if(b.type==='furnace'){for(let i=0;i<6;i++){const a=i*Math.PI/3;rect(22+Math.cos(a)*14,24+Math.sin(a)*14,2,2,'#e8b27b');}rect(8,8,5,2,'#ae7e62');rect(31,38,4,2,'#ae7e62');}
 else{rect(10,4,3,35,'#bca6d7');rect(31,4,3,35,'#695b9b');rect(1,18,5,2,'#98b5c7');rect(38,18,4,2,'#98b5c7');rect(18,12,9,1,'#f6dfb0');}
 ctx.restore();};
const playerArtBase=drawPlayer;
drawPlayer=function(x,y,dir){playerArtBase(x,y,dir);ctx.save();ctx.translate(Math.round(x+(dir<0?14:0)),Math.round(y));ctx.scale(dir*.5,.5);const ch=charDef();
 rect(7,1,3,2,'#fff1c9');rect(5,12,2,2,'#b6d5d4');rect(5,19,3,1,ch.light);rect(8,28,11,1,ch.shade);rect(3,31,3,2,'#d5e5df');rect(20,31,2,2,'#a4c0c8');
 if(!(keys.has('KeyW')||keys.has('ArrowUp'))){const id=weaponDef().id;if(id==='shotgun'){rect(27,24,8,1,'#d4a978');rect(27,26,8,1,'#c18e61');}else if(id==='rail'){rect(29,21,6,1,'#e2f3ff');rect(28,25,6,1,'#8ac9ed');}else if(id==='burst'){rect(27,23,2,1,'#dbb1f4');rect(31,23,2,1,'#dbb1f4');} }
 ctx.restore();};
let visualFloaters=[],lastLobbyPaint=-100;
const resetArtBase=reset;
reset=function(...args){visualFloaters=[];return resetArtBase(...args);};
const coinArtBase=addCoins;
addCoins=function(...args){const old=totalCoins;const result=coinArtBase(...args);if(state==='playing'&&player&&totalCoins>old){visualFloaters.push({x:player.x+7,y:player.y-7,t:tick,label:'+'+(totalCoins-old)});visualFloaters=visualFloaters.slice(-12);}return result;};
function drawWorldFixtures(){
 for(const cp of checkpoints){if(cp.x<cam-60||cp.x>cam+W)continue;rect(cp.x+11,cp.y-8,24,8,'#263b4c');rect(cp.x+14,cp.y-6,18,2,cp.active?colors.teal:'#8294a0');rect(cp.x+17,cp.y-48,6,12,'#31485a');rect(cp.x+19,cp.y-46,2,7,cp.active?colors.teal:colors.gold);}
 for(const hz of hazards){if(hz.x<cam-20||hz.x>cam+W)continue;rect(hz.x-7,80,14,12,'#27364c');rect(hz.x-5,82,10,4,'#8799a6');rect(hz.x-3,87,6,3,colors.red);rect(hz.x-6,224,12,6,'#536b7c');}
 const ex=level.exitX-30;if(ex>cam-80&&ex<cam+W+80){rect(ex-6,142,74,3,'#273b51');rect(ex-6,145,4,85,'#6d8798');rect(ex+64,145,4,85,'#6d8798');rect(ex+4,152,54,1,'#94a9ae');rect(ex+9,228,44,2,boss.dead?colors.teal:colors.gold);}
}
function drawVisualFloaters(){visualFloaters=visualFloaters.filter(f=>tick-f.t<.85);for(const f of visualFloaters){const age=tick-f.t;ctx.globalAlpha=Math.max(0,1-age/.85);text(f.label,f.x,f.y-age*17,7,colors.gold,'center');}ctx.globalAlpha=1;}
function hudPanel(x,y,w,h){rect(x,y,w,h,'#1c2b42');rect(x+1,y+1,w-2,1,'#526d82');rect(x,y+h-1,w,1,'#102039');rect(x,y+3,1,h-6,'#728995');}
function drawLobbyScene(t=0,force=false){
 if(!force&&t-lastLobbyPaint<.12)return;lastLobbyPaint=t;
 const el=document.getElementById('lobby-scene');if(!el)return;const c=el.getContext('2d');if(!c)return;const s=LEVELS[selectedLevel].theme;
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};c.imageSmoothingEnabled=false;
 const palettes={factory:['#29465a','#3b7184','#6ca8b5','#b3d9d2','#79bdc2'],lava:['#302639','#704149','#b47054','#f0bc80','#d79766'],sky:['#14243e','#344b72','#7185a9','#c4d5e5','#8caed1']};const p=palettes[s];
 box(0,0,960,540,p[0]);box(170,45,650,330,p[1]);box(170,45,650,120,p[2]);
 for(let i=0;i<13;i++){const x=130+i*58-(t*2)%58,h=50+pattern(i,90);box(x,350-h,47,h,p[2]);box(x+3,350-h+3,41,3,p[3]);for(let j=0;j<4;j++)box(x+9+j*9,370-h,4,8,p[3]);}
 for(let i=0;i<7;i++){const x=100+i*150;box(x,30,13,360,p[0]);box(x+3,36,3,350,p[2]);box(x-8,70,30,6,p[2]);}
 box(0,18,960,16,'#1a2b40');box(0,34,960,3,p[3]);box(0,382,960,8,p[0]);box(0,390,960,150,'#1b2a40');
 for(let y=410;y<540;y+=30){box(0,y,960,1,'#3f576d');for(let x=0;x<960;x+=80)box(x+(y%60),y,1,30,'#3f576d');}
 box(665,383,172,14,'#17283e');box(676,383,150,3,p[4]);box(690,397,6,34,'#3e596e');box(810,397,6,34,'#3e596e');
 box(615,68,254,7,p[0]);box(620,75,246,3,p[2]);box(843,75,3,115,p[0]);box(832,185,25,12,p[2]);box(837,198,15,11,p[0]);
 for(let i=0;i<5;i++){box(635+i*42,62,6,4,p[3]);box(480+i*35,363,22,3,p[2]);}
 box(495,269,52,83,p[0]);box(499,273,44,75,p[2]);box(504,281,34,22,'#20384c');box(508,286,25,3,p[3]);for(let i=0;i<3;i++)box(505,318+i*7,30,3,p[0]);
 if(s==='lava'){for(let i=0;i<3;i++){box(225+i*190,135,9,222,'#ce8356');box(227+i*190,135,3,219,'#ebbd82');}}else if(s==='sky'){for(let i=0;i<45;i++)box((i*83)%960,48+(i*39)%95,2,2,p[3]);}
 const root=document.getElementById('lobby');if(root)root.dataset.scene=s;
}
const lobbyArtBase=refreshLobby;
refreshLobby=function(...args){const result=lobbyArtBase(...args);drawLobbyScene(tick,true);return result;};
