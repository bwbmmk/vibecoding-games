/* Stable dark silhouettes separate projectiles and critical labels from bright scenery. */
let combatLabelRole='';
const readableTextBase=text;text=function(...args){const count=textQueue.length;readableTextBase(...args);if(textQueue.length>count)textQueue.at(-1).role=combatLabelRole;};
function readableDrawPass(fn,role){const oldRole=combatLabelRole,stroke=ctx.stroke;combatLabelRole=role;ctx.stroke=function(...args){const color=ctx.strokeStyle,width=ctx.lineWidth,alpha=ctx.globalAlpha;ctx.strokeStyle='#081725';ctx.lineWidth=width+1.8;ctx.globalAlpha=alpha;stroke.apply(ctx,args);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;return stroke.apply(ctx,args);};try{return fn();}finally{combatLabelRole=oldRole;ctx.stroke=stroke;}}
const readableBossBase=drawBoss;drawBoss=function(){return readableDrawPass(readableBossBase,'warning');};
const readableDirectorBase=drawDirectorTelegraphs;drawDirectorTelegraphs=function(){return readableDrawPass(readableDirectorBase,'warning');};
const readableFeedbackBase=drawCombatFeedback;drawCombatFeedback=function(){const old=combatLabelRole;combatLabelRole='damage';try{return readableFeedbackBase();}finally{combatLabelRole=old;}};
function readableLuminance(color){let hex=String(color).replace('#','');if(hex.length===3)hex=hex.split('').map(x=>x+x).join('');if(!/^[0-9a-f]{6}$/i.test(hex))return 1;const channels=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;}
drawLabels=function(){
 labelCtx.setTransform(1,0,0,1,0,0);labelCtx.clearRect(0,0,labelCanvas.width,labelCanvas.height);labelCtx.setTransform(labelCanvas.width/W,0,0,labelCanvas.height/H,0,0);
 for(const t of textQueue){labelCtx.save();labelCtx.font='600 '+t.size+'px "Microsoft YaHei",system-ui,sans-serif';labelCtx.globalAlpha=t.alpha;labelCtx.textAlign=t.align;labelCtx.lineJoin='round';let x=t.x,y=t.y;
  if(t.role==='warning'||t.role==='damage'){
   const width=labelCtx.measureText(t.s).width+6,height=t.size*1.4+4;let left=t.align==='center'?x-width/2:t.align==='right'?x-width:x-3;
   if(x>=0&&x<=W&&y>=0&&y<=H){const bounded=Math.max(2,Math.min(W-width-2,left));x+=bounded-left;left=bounded;y=Math.max(height,Math.min(H-3,y));}
   labelCtx.globalAlpha=.92*t.alpha;labelCtx.fillStyle='#102636';labelCtx.fillRect(left,y-height+3,width,height);labelCtx.globalAlpha=t.alpha;
  }
  labelCtx.strokeStyle=readableLuminance(t.c)<.25?'#edf8f0':'#081725';labelCtx.lineWidth=readableLuminance(t.c)<.25?1:1.5;labelCtx.strokeText(t.s,x,y);labelCtx.fillStyle=t.c;labelCtx.fillText(t.s,x,y);labelCtx.restore();
 }
 labelCtx.globalAlpha=1;labelCtx.textAlign='left';
};
const readableProjectileBase=drawCombatProjectile;drawCombatProjectile=function(b){
 if(b.life>0){const p=b.roguePattern||'straight';ctx.save();ctx.translate(b.x+b.w/2,b.y+b.h/2);ctx.rotate(Math.atan2(b.vy,b.vx));
  if(['beam','needle','drill'].includes(p))rect(-10,-2.5,p==='beam'?28:17,5,'#081725');
  else if(['boomerang','orbit','mine','cluster'].includes(p)){ctx.fillStyle='#081725';ctx.beginPath();ctx.arc(0,0,5.5,0,Math.PI*2);ctx.fill();}
  else rect(-4,-2.5,9,5,'#081725');ctx.restore();
 }
 return readableProjectileBase(b);
};
