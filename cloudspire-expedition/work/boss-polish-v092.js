/* Shared boss detailing, with visible mechanism motion and no change to body collisions. */
const BOSS_DETAIL_PARTS={
 loader:[[10,5,24,1,'gold'],[8,11,3,8,'ink'],[12,11,15,2,'cyan'],[6,27,5,3,'gold'],[29,24,8,2,'metal'],[12,37,4,2,'ink']],
 furnace_king:[[11,10,21,2,'gold'],[13,14,2,17,'metal'],[29,14,2,17,'metal'],[18,17,8,2,'red'],[6,33,5,2,'ink'],[33,33,5,2,'ink']],
 dish_array:[[9,6,24,1,'cyan'],[13,9,18,1,'ink'],[20,16,4,4,'gold'],[17,25,10,2,'metal'],[17,38,10,2,'ink']],
 stacker:[[8,6,21,1,'gold'],[9,15,13,2,'cyan'],[9,19,7,1,'ink'],[30,9,2,21,'gold'],[7,34,22,2,'ink'],[6,40,4,2,'gold']],
 drill:[[20,3,4,2,'gold'],[15,10,14,1,'ink'],[17,15,10,2,'cyan'],[7,29,5,2,'gold'],[32,29,5,2,'gold'],[16,36,12,1,'ink']],
 rail_engine:[[8,11,25,1,'gold'],[8,14,9,1,'cyan'],[21,14,9,1,'cyan'],[11,26,20,2,'ink'],[6,30,4,2,'metal'],[34,30,4,2,'metal']],
 electrode:[[10,6,2,12,'cyan'],[32,6,2,12,'cyan'],[13,21,18,1,'gold'],[19,28,6,2,'cyan'],[19,32,6,1,'ink'],[17,40,10,1,'gold']],
 carrier:[[9,10,5,2,'gold'],[30,10,5,2,'gold'],[14,19,16,1,'metal'],[6,28,5,8,'ink'],[33,28,5,8,'ink'],[17,39,10,2,'gold']],
 gravity_core:[[18,6,8,1,'cyan'],[10,13,3,19,'gold'],[31,13,3,19,'gold'],[18,35,8,1,'cyan'],[19,19,6,1,'metal']],
 prism:[[18,7,8,1,'gold'],[8,21,4,2,'metal'],[32,21,4,2,'metal'],[19,35,6,2,'gold'],[21,17,2,15,'cyan']],
 orbital:[[17,7,10,1,'gold'],[10,15,3,14,'ink'],[31,15,3,14,'ink'],[17,18,10,2,'red'],[19,29,6,1,'cyan'],[16,38,12,1,'gold']],
 terminal:[[12,5,20,1,'cyan'],[9,16,3,16,'metal'],[32,16,3,16,'metal'],[16,12,12,2,'gold'],[17,34,10,1,'gold'],[12,42,20,1,'cyan']]
};
const bossDetailGeometryBase=archetypeGeometry;archetypeGeometry=function(id){return [...bossDetailGeometryBase(id),...(BOSS_DETAIL_PARTS[id]||[])].map(r=>r.slice());};
const bossDetailBodyBase=archetypeDrawBody;
archetypeDrawBody=function(x,y,id,alpha=1){ctx.save();ctx.globalAlpha=.22*alpha;rect(x+3,y+46,38,2,'#071421');ctx.restore();bossDetailBodyBase(x,y,id,alpha);if(boss.flash>0)return;
 const a=bossArchetype,t=a&&a.action,active=a&&a.phase==='active',p=t?Math.min(1,t.time/Math.max(.1,t.duration||1)):0;ctx.save();ctx.globalAlpha=alpha;
 // Recessed fasteners and joints give every large chassis a shared material treatment.
 for(const [rx,ry]of [[10,10],[32,10],[10,35],[32,35]]){rect(x+rx,y+ry,1,1,'#d6e1dc');rect(x+rx+1,y+ry+1,1,1,'#253f50');}
 if(id==='loader'){const lift=active?Math.sin(p*Math.PI)*5:0;rect(x+5,y+22+lift,7,3,'#b7c7cc');rect(x+29,y+22+lift,7,3,'#b7c7cc');}
 if(id==='furnace_king'){ctx.globalAlpha=alpha*(active?.9:.45+.15*Math.sin(tick*3));rect(x+19,y+20,6,9,'#ffdba0');for(let k=0;k<3;k++)rect(x+18+k*3,y+22,1,5,'#b86150');}
 if(id==='rail_engine'){for(const rx of [10,30]){ctx.strokeStyle='#d0d6cd';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x+rx,y+38,4,0,Math.PI*2);ctx.stroke();const angle=tick*(active?16:3);ctx.beginPath();ctx.moveTo(x+rx-Math.cos(angle)*3,y+38-Math.sin(angle)*3);ctx.lineTo(x+rx+Math.cos(angle)*3,y+38+Math.sin(angle)*3);ctx.stroke();}}
 if(id==='gravity_core'||id==='terminal'){ctx.strokeStyle=id==='terminal'?'#e8ba8d':'#b4cced';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x+22,y+24,13,5,tick*.65,0,Math.PI*2);ctx.stroke();if(id==='terminal'){const phase=a?a.stage:1;for(let k=0;k<phase;k++)rect(x+16+k*5,y+29,3,2,'#e8ba8d');}}
 if(id==='carrier'){for(const rx of [7,34]){const length=2+Math.sin(tick*17+rx)*1.3;rect(x+rx,y+35,2,length,'#a7e7dd');}if(a&&a.coreOpen){ctx.globalAlpha=.35*alpha;ctx.strokeStyle='#ffe3a3';ctx.beginPath();ctx.arc(x+22,y+30,9+Math.sin(tick*10),0,Math.PI*2);ctx.stroke();}}
 if(id==='prism'){ctx.globalAlpha=.5*alpha;rect(x+21,y+17,2,15,'#fff4cc');}
 ctx.restore();
};
const bossDetailDrawBase=drawBoss;drawBoss=function(){bossDetailDrawBase();if(!boss||boss.dead||!bossArchetype)return;const a=bossArchetype,t=a.action;if(!t)return;const g=t.bounds.ground;ctx.save();
 if(a.id==='loader'&&(a.phase==='warn'||a.phase==='active')){const f=a.phase==='warn'?0:Math.min(1,t.time/.3),slab=archetypeSlamRect(t),top=slab.y-28+f*(g-14-(slab.y-28));ctx.strokeStyle='#a1b9c2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(boss.x+22,boss.y+13);ctx.lineTo(t.target.x,top-5);ctx.stroke();rect(t.target.x-13,top,26,9,'#7397a6');rect(t.target.x-15,top+9,30,5,'#d4b381');rect(t.target.x-10,top+2,20,2,'#c9dad7');}
 if(a.id==='dish_array'&&a.phase!=='idle')for(const o of t.orbs){rect(o.x-8,o.y-5,16,3,'#9bbbc9');rect(o.x-5,o.y-2,10,6,'#2c4659');rect(o.x-2,o.y,4,2,a.phase==='active'?'#fff1c2':'#9ce1d5');}
 if(a.id==='drill'&&(a.phase==='warn'||(a.phase==='active'&&t.time<.8))){ctx.strokeStyle='#c7ac7e';ctx.lineWidth=1;for(let k=0;k<3;k++){const offset=(tick*17+k*11)%28;ctx.beginPath();ctx.moveTo(t.target.x-16+offset,g-2);ctx.lineTo(t.target.x-12+offset,g-6);ctx.stroke();}}
 if(a.id==='gravity_core'&&a.phase==='active'){ctx.globalAlpha=.45;const sign=t.force||1;for(let k=0;k<7;k++){const x=boss.x-150+k*48+((tick*sign*12)%20);const d=x<boss.x?sign:-sign;ctx.strokeStyle='#b7cbe7';ctx.beginPath();ctx.moveTo(x-d*3,g-13);ctx.lineTo(x,g-10);ctx.lineTo(x-d*3,g-7);ctx.stroke();}}
 for(const h of a.hazards){if(h.delay>0||h.life<=0)continue;if(h.kind==='flame'){ctx.globalAlpha=.65;for(let k=0;k<8;k++){const w=h.w/8,y=h.y+4+Math.sin(tick*21+k)*2;rect(h.x+k*w,y,w-1,7,'#ffe3a6');}}else if(h.kind==='node-line'||h.kind==='line'){ctx.globalAlpha=.8;ctx.strokeStyle='#e0fffa';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(h.ax,h.ay);ctx.lineTo(h.bx,h.by);ctx.stroke();}}
 ctx.restore();};
