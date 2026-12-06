/* Twelve scene compositions. Background props never enter collision geometry. */
const STAGE_PANORAMAS=[
 {id:'loading',name:'装卸平台',sky:'#8ac6cc',low:'#b0d4ce',far:'#76a5b1',mid:'#4e8192',light:'#c5ddcc'},
 {id:'smelter',name:'冶炼管线',sky:'#332d40',low:'#8a514c',far:'#604451',mid:'#795052',light:'#d49c70'},
 {id:'relay',name:'夜空通信站',sky:'#182d48',low:'#4b6a87',far:'#344d6c',mid:'#496584',light:'#b2c7cf'},
 {id:'storage',name:'仓储峡谷',sky:'#34495a',low:'#83969a',far:'#4b6674',mid:'#5b7a86',light:'#b5c4b6'},
 {id:'drilling',name:'地下钻井',sky:'#182f36',low:'#47635e',far:'#29484d',mid:'#3d615f',light:'#9cb992'},
 {id:'rail',name:'列车调度区',sky:'#302e4e',low:'#777083',far:'#4c4b69',mid:'#5b607b',light:'#b2b4cb'},
 {id:'storm',name:'雷暴电站',sky:'#142b39',low:'#4d6c73',far:'#294a5b',mid:'#386474',light:'#87b8ba'},
 {id:'dock',name:'空中船坞',sky:'#3a344b',low:'#a08688',far:'#655b76',mid:'#786e89',light:'#c5b9b6'},
 {id:'gravity',name:'引力实验区',sky:'#222b43',low:'#626282',far:'#3d4865',mid:'#555879',light:'#b0acd0'},
 {id:'mirror',name:'镜面数据塔',sky:'#152b3e',low:'#4f7b84',far:'#294c62',mid:'#3a677b',light:'#91bac4'},
 {id:'orbit',name:'轨道运输带',sky:'#111e34',low:'#3c4d6a',far:'#293d57',mid:'#455b74',light:'#94acbd'},
 {id:'terminal',name:'终端反应堆',sky:'#171f2c',low:'#4b3e48',far:'#2e3346',mid:'#4f4553',light:'#b6a48a'}
];
for(let i=0;i<LEVELS.length;i++)LEVELS[i].biome=STAGE_PANORAMAS[i].id;
function panoBox(x,y,w,h,c){if(w>0&&h>0)rect(Math.round(x),Math.round(y),w,h,c);}
function panoLine(x1,y1,x2,y2,c,width=1){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function panoRing(x,y,r,c){ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();}
function panoWindows(x,y,w,h,c){for(let row=0;row<h;row+=14)for(let col=0;col<w;col+=13)panoBox(x+col,y+row,3,4,c);}
function drawStagePanorama(){const i=levelIndex,p=STAGE_PANORAMAS[i],dark=p.sky;
 panoBox(0,0,W,H,dark);for(let band=0;band<6;band++){ctx.globalAlpha=band*.1;panoBox(0,band*45,W,46,p.low);}ctx.globalAlpha=1;
 if(i>=2)for(let s=0;s<26+i*3;s++){const x=((s*71+13-cam*.035)%490+490)%490,y=12+(s*31)%155;panoBox(x,y,s%7===0?2:1,1,p.light);}
 const farCamera=cam*.12,farFirst=Math.floor(farCamera/180);
 for(let k=farFirst-1;k<farFirst+5;k++){const x=k*180-farCamera,h=42+pattern(k+i*7,74);panoBox(x,230-h,142,h+40,p.far);panoBox(x+9,224-h,118,6,p.mid);if(i<9)panoWindows(x+18,242-h,95,Math.min(h-12,60),p.light);}
 ctx.save();ctx.globalAlpha=.7;
 const x=290-Math.sin(cam/Math.max(1,level.length)*Math.PI)*38,y=115;
 switch(i){
 case 0:
  for(let n=0;n<5;n++){const gx=45+n*174-(cam*.17)%174;panoBox(gx,72,7,151,p.mid);panoBox(gx-12,69,126,6,p.mid);panoLine(gx+3,77,gx+94,77,p.light);panoLine(gx+83,77,gx+83,139,p.mid);panoBox(gx+75,138,18,8,p.light);for(let c=0;c<2;c++){panoBox(gx+20+c*44,182-c*13,39,24,p.far);panoBox(gx+23+c*44,185-c*13,33,2,p.light);}}
  panoBox(360,38,30,30,p.light);break;
 case 1:
  for(let n=-1;n<6;n++){const px=n*116-(cam*.1)%116;panoBox(px,24,19,198,p.far);panoBox(px+4,27,4,191,p.light);for(let q=0;q<4;q++)panoBox(px-4,50+q*44,27,4,p.mid);panoBox(px+19,116,42,9,p.mid);panoBox(px+52,116,9,90,p.mid);}
  for(let n=0;n<8;n++){const ex=(n*67+tick*5)%510,ey=245-(tick*8+n*19)%160;panoBox(ex,ey,2,3,p.light);}break;
 case 2:
  for(let n=-1;n<4;n++){const ax=n*190+50-(cam*.13)%190;panoBox(ax,119,12,110,p.mid);panoLine(ax+6,119,ax+6,60,p.light);panoLine(ax-12,80,ax+24,80,p.light);ctx.beginPath();ctx.strokeStyle=p.light;ctx.arc(ax+6,101,23,.1,Math.PI-.1);ctx.stroke();panoLine(ax+6,101,ax-13,80,p.mid,2);}
  panoRing(x+80,43,19,p.light);break;
 case 3:
  for(let row=0;row<4;row++)for(let col=0;col<6;col++){const cx=col*120-(cam*.2)%120+(row%2)*35,cy=125+row*27;panoBox(cx,cy,105,23,row%2?p.far:p.mid);for(let rib=0;rib<7;rib++)panoBox(cx+7+rib*14,cy+3,2,17,p.light);}
  for(let n=0;n<5;n++)panoLine(n*120-cam*.03%120,35,n*120+130-cam*.03%120,110,p.mid);break;
 case 4:
  panoBox(x-38,10,76,188,p.far);for(let q=0;q<6;q++){panoBox(x-45,24+q*25,90,5,p.mid);panoLine(x-34,29+q*25,x+34,49+q*25,p.light);}
  panoBox(x-10,54,20,108,p.light);for(let q=0;q<5;q++)panoBox(x-16+Math.sin(tick+q)*2,142+q*9,32-q*5,5,p.mid);panoBox(x-80,204,160,14,p.mid);break;
 case 5:
  for(let row=0;row<3;row++){const ry=126+row*37;panoLine(0,ry,W,ry,p.light);for(let n=0;n<12;n++)panoBox(n*47-cam*.24%47,ry+4,2,7,p.mid);}
  for(let n=-1;n<7;n++){const tx=n*90-(tick*22+cam*.14)%90;panoBox(tx,151,78,25,p.mid);panoBox(tx+5,154,18,8,p.light);panoBox(tx+29,154,18,8,p.light);panoBox(tx+58,154,13,8,p.light);panoBox(tx+8,176,9,3,p.far);panoBox(tx+60,176,9,3,p.far);}break;
 case 6:
  for(let n=-1;n<5;n++){const tx=n*153+15-cam*.12%153;panoBox(tx,69,10,159,p.mid);for(let c=0;c<4;c++)panoBox(tx-11,83+c*15,32,5,p.light);panoRing(tx+5,75,20,p.mid);}
  if(Math.floor(tick*2)%7===0){panoLine(88,20,108,58,p.light,2);panoLine(108,58,98,74,p.light,2);panoLine(98,74,128,112,p.light,2);}
  for(let n=0;n<30;n++){const rx=((n*53-tick*40)%490+490)%490,ry=(n*37+tick*100)%260;panoLine(rx,ry,rx-3,ry+9,p.mid);}break;
 case 7:
  for(let ship=0;ship<2;ship++){const sx=60+ship*270-Math.sin(cam/Math.max(1,level.length)*Math.PI)*35,sy=80+ship*52+Math.sin(tick*.35+ship)*4;panoBox(sx,sy,146,27,p.mid);panoBox(sx+15,sy-7,115,7,p.mid);panoBox(sx+20,sy+27,96,9,p.far);panoBox(sx+111,sy-18,16,16,p.far);for(let w=0;w<6;w++)panoBox(sx+17+w*17,sy+8,6,3,p.light);panoLine(sx+30,sy+36,sx+16,228,p.far);panoLine(sx+105,sy+36,sx+119,228,p.far);}
  break;
 case 8:
  for(let r=0;r<4;r++){panoRing(x,y,24+r*19,p.mid);for(let a=0;a<6;a++){const angle=a*Math.PI/3+tick*.15*(r%2?1:-1);panoBox(x+Math.cos(angle)*(24+r*19)-3,y+Math.sin(angle)*(24+r*19)-3,6,6,p.light);}}
  panoBox(x-3,y-3,6,6,p.light);for(let n=0;n<8;n++){const fx=(n*83+15)%480,fy=167+Math.sin(tick*.7+n)*10;panoBox(fx,fy,22,7,p.far);panoBox(fx+3,fy+7,16,4,p.mid);}break;
 case 9:
  for(let n=0;n<6;n++){const tx=n*96-cam*.16%96;panoBox(tx,25,42,203,p.far);panoBox(tx+5,32,5,190,p.mid);for(let q=0;q<9;q++){const cy=42+q*19;panoBox(tx+15,cy,20,2,p.light);panoBox(tx+15,cy+5,8+pattern(q+n,11),1,p.mid);}}
  for(let a=0;a<4;a++){const py=95+a*28;panoLine(0,py,W,py,p.mid);panoLine(0,py+1,W,py+1,p.sky);}break;
 case 10:
  ctx.globalAlpha=.65;ctx.fillStyle=p.mid;ctx.beginPath();ctx.arc(370,320,190,Math.PI,Math.PI*2);ctx.fill();ctx.globalAlpha=.7;ctx.strokeStyle=p.light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(370,320,193,Math.PI,Math.PI*2);ctx.stroke();
  panoLine(-20,100,500,196,p.mid,6);panoLine(-20,106,500,202,p.light);for(let n=-1;n<7;n++){const tx=n*99-(tick*33+cam*.08)%99;panoBox(tx,112+tx*.18,66,14,p.far);panoBox(tx+5,116+tx*.18,42,2,p.light);}break;
 case 11:
  for(let r=0;r<5;r++){const radius=22+r*19;panoRing(x,y,radius,p.mid);for(let a=0;a<8;a++){const angle=a*Math.PI/4+tick*(r%2?.05:-.05);panoBox(x+Math.cos(angle)*radius-3,y+Math.sin(angle)*radius-3,7,7,p.light);}}
  ctx.globalAlpha=.3+Math.sin(tick*1.7)*.08;ctx.fillStyle=p.light;ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.7;
  for(const side of [-1,1]){panoLine(x+side*30,y-19,x+side*180,30,p.mid,5);panoLine(x+side*30,y+19,x+side*180,230,p.mid,5);}break;
 }
 ctx.restore();
 // Near silhouettes become denser and larger toward the final sectors.
 const spacing=160-i*4;for(let k=-1;k<Math.ceil(W/spacing)+2;k++){const px=k*spacing-cam*.28%spacing,h=32+i*3;panoBox(px,250-h,12,h+20,p.mid);panoBox(px-7,250-h,26,4,p.light);}
 ctx.save();ctx.globalAlpha=.06;panoBox(0,195,W,75,p.light);ctx.restore();
}

