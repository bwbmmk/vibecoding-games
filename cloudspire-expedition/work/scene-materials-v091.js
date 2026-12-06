/* Foreground materials stay inside the authored collider; top contact edge remains explicit. */
const STAGE_MATERIALS=[
 ['#476b7b','#9ac5bf','rail'],['#69434b','#d9a06e','heat'],['#3a526e','#90b8ce','circuit'],['#4c6571','#b6b08a','crate'],['#3c5555','#9baf80','brace'],['#50546c','#c3b1a4','track'],['#315966','#91c9c1','coil'],['#635e76','#b9c7c7','rib'],['#454a6a','#b6acd7','ring'],['#30566a','#90c2cd','data'],['#444b69','#bfbdde','orbit'],['#493d59','#e5b1a2','core']
];
const scenePlatformBase=drawPlatform;
drawPlatform=function(p){scenePlatformBase(p);if(p.h<10)return;const [panel,light,motif]=STAGE_MATERIALS[levelIndex]||STAGE_MATERIALS[0];ctx.save();ctx.beginPath();ctx.rect(p.x+2,p.y+3,Math.max(0,p.w-4),Math.max(0,p.h-4));ctx.clip();const start=p.x+Math.max(0,Math.floor((cam-p.x)/40))*40;for(let x=start;x<Math.min(p.x+p.w,cam+W+42);x+=40){
 rect(x+3,p.y+8,34,Math.min(10,p.h-9),panel);rect(x+5,p.y+9,1,1,light);rect(x+34,p.y+9,1,1,light);
 switch(motif){
 case 'rail':rect(x+8,p.y+12,24,1,light);rect(x+11,p.y+14,4,2,'#263e50');break;
 case 'heat':for(let k=0;k<4;k++)rect(x+9+k*5,p.y+10,2,6,'#372d3b');rect(x+11,p.y+15,18,1,light);break;
 case 'circuit':rect(x+8,p.y+11,12,1,light);rect(x+19,p.y+11,1,5,light);rect(x+20,p.y+15,10,1,light);break;
 case 'crate':rect(x+8,p.y+10,23,1,light);rect(x+8,p.y+10,1,7,light);rect(x+30,p.y+10,1,7,light);rect(x+14,p.y+13,10,2,'#283d4b');break;
 case 'brace':for(let k=0;k<6;k++)rect(x+9+k*3,p.y+10+k,3,2,light);break;
 case 'track':rect(x+6,p.y+10,28,2,'#263349');for(let k=0;k<5;k++)rect(x+9+k*5,p.y+13,2,4,light);break;
 case 'coil':for(let k=0;k<4;k++){rect(x+10+k*5,p.y+10,2,6,light);rect(x+11+k*5,p.y+12,3,1,'#193746');}break;
 case 'rib':rect(x+7,p.y+10,26,1,light);rect(x+12,p.y+12,2,5,light);rect(x+26,p.y+12,2,5,light);break;
 case 'ring':ctx.strokeStyle=light;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x+20,p.y+13,10,3,0,0,Math.PI*2);ctx.stroke();break;
 case 'data':for(let k=0;k<5;k++)rect(x+9+k*5,p.y+10,2,2+(k%3)*2,light);break;
 case 'orbit':rect(x+7,p.y+13,27,1,light);rect(x+16,p.y+10,2,7,light);rect(x+25,p.y+11,3,3,light);break;
 case 'core':rect(x+13,p.y+10,14,7,'#29283f');rect(x+16,p.y+12,8,3,light);rect(x+8,p.y+12,3,1,light);rect(x+29,p.y+12,3,1,light);break;
 }
 }ctx.restore();};
