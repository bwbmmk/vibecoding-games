/* Versioned encounter modifiers. Legacy v1 choices retain their rewards/effects. */
const EX_LEGACY_MODS = [
  { id: 'elite', name: '精英巡逻', desc: '+2 精英敌人 · 选定额外 +10 废料' },
  { id: 'supply', name: '补给站', desc: '选定额外 +25 废料' },
  { id: 'hazard', name: '危险区', desc: '+1 道场景激光 · 核心 +1' },
  { id: 'rush', name: '急速区', desc: '敌人移速 +10% · 选定额外 +10 废料' }
];
const EX_MODS=[
 {id:'elite',name:'精英巡逻',desc:'额外1名精英 · 本关废料 +20%'},
 {id:'hazard',name:'激光密集',desc:'额外预警激光 · 通关核心 +1'},
 {id:'supply',name:'补给站',desc:'本关领奖后增加一次整备商店'},
 {id:'lowgravity',name:'低重力',desc:'起跳速度 +15% · 敌人移动速度 -10%'},
 {id:'storm',name:'数据风暴',desc:'敌人齐射额外1弹 · 本关废料 +15%'},
 {id:'fog',name:'迷雾',desc:'远处场景视野收缩 · 通关核心 +1'},
 EX_LEGACY_MODS.find(m=>m.id==='rush')
];
function exModifierDefinition(id,run=EX_RUN){
 const current=EX_MODS.find(m=>m.id===id);
 if(run?.routeVersion===2)return current;
 const legacy=EX_LEGACY_MODS.find(m=>m.id===id);
 // Earlier builds could save a newer modifier on a legacy route. Its actual
 // legacy behavior is the normal entry reward with no added encounter effect.
 return legacy||{id,name:'旧档补给',desc:(current?.name?current.name+' · ':'')+'旧路线按基础奖励结算'};
}
function exModifierId(){return EX_RUN?.status==='active'&&exStage()?.kind==='normal'?EX_RUN.routeMod:null;}
function exNewModifier(id){return EX_RUN?.routeVersion===2&&exModifierId()===id;}
function exRouteEntryReward(id){
 if(EX_RUN.routeVersion===2)return;
 EX_RUN.scrap+=10;if(id==='elite'||id==='rush')EX_RUN.scrap+=10;if(id==='supply')EX_RUN.scrap+=25;
 if(id==='hazard'){save.cores++;EX_RUN.coresEarned++;save.stats.coresEarned++;}
}
function exEarnStageScrap(amount){
 const multiplier=exNewModifier('elite')?1.2:exNewModifier('storm')?1.15:1;
 const exact=amount*multiplier+(EX_RUN.modifierScrapCarry||0),earned=Math.floor(exact+1e-9);
 EX_RUN.modifierScrapCarry=Math.max(0,exact-earned);EX_RUN.scrap+=earned;return earned;
}
function exModifierCoreBonus(){return exNewModifier('hazard')||exNewModifier('fog')?1:0;}
function exSupplyCompleted(run){return run.routeVersion===2&&run.stageIndex>0&&run.plan[run.stageIndex-1]?.kind==='normal'&&run.plan[run.stageIndex-1]?.modifierId==='supply';}
function exValidSupplyShop(run){const p=run.pending;return exSupplyCompleted(run)&&p?.origin==='supply'&&p.source===run.stageIndex-1&&p.destination===(run.plan[run.stageIndex]?.kind==='boss'?'boss':'route');}
function exModifierEnemySpeed(){return exNewModifier('lowgravity')?.9:1;}
function exModifierJump(){return exNewModifier('lowgravity')?1.15:1;}
function exHazardGround(x){return platformList.filter(p=>p.isFloor&&x>=p.x+8&&x<=p.x+p.w-8).sort((a,b)=>a.y-b.y)[0]?.y??230;}
function exSafeFanSite(preferred,dir){
 const sites=[];
 for(const p of platformList){if(!p.isFloor||p.move||p.archetypeSolid)continue;
  const lo=Math.max(300,p.x+64+(dir<0?110:0)),hi=Math.min(level.exitX-180,p.x+p.w-64-(dir>0?110:0));
  if(lo>hi)continue;const x=Math.max(lo,Math.min(hi,preferred));sites.push({x,groundY:p.y,dir,distance:Math.abs(x-preferred)});
 }
 return sites.sort((a,b)=>a.distance-b.distance||a.x-b.x)[0]||null;
}
function exApplyStageModifier(stage){
 const id=exModifierId();
 if(EX_RUN.routeVersion!==2){
  if(id==='elite')for(let i=0;i<2;i++)spawnEnemy('elite',Math.min(level.length-40,player.x+260+i*70),player.y,60);
  if(id==='hazard')hazards.push({x:Math.min(level.length-80,player.x+420),phase:.2,period:1.7,on:false,warn:false});
  if(id==='rush'&&rogueDirector)rogueDirector.config.speedMultiplier=(rogueDirector.config.speedMultiplier||1)*1.1;
  return;
 }
 if(id==='elite'){const x=Math.min(level.exitX-150,player.x+300);spawnEnemy('elite',x,exHazardGround(x)-22,60);}
 if(id==='hazard')for(let i=0;i<2;i++){const x=Math.min(level.exitX-100,player.x+420+i*190);hazards.push({kind:'laser',x,groundY:exHazardGround(x),phase:.2+i*.7,period:2.2,on:false,warn:false});}
 // A fan's entire influence area stays on one static floor with 64px margins.
 const x=Math.max(300,Math.min(level.exitX-180,720+stage.tier*85));
 const site=exSafeFanSite(x,(EX_RUN.seed+EX_RUN.stageIndex)%2?1:-1);
 if(stage.kind==='normal'&&site)hazards.push({kind:'fan',...site,phase:.6,period:2.6,on:false,warn:false});
 for(const h of hazards)if(h.kind==='flame'||h.kind==='acid')h.groundY=exHazardGround(h.x);
}
function exStormShot(e,b){
 if(!exNewModifier('storm')||!b||e.exStormAt===tick||shots.length>=320)return;
 e.exStormAt=tick;const a=Math.atan2(b.vy,b.vx)+.13,speed=Math.hypot(b.vx,b.vy);
 shots.push({...b,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,exStormChild:true});
}
function exUpdateSpecialHazard(h,dt){
 if(h.kind!=='fan')return false;
 const t=(tick+h.phase)%h.period;h.on=t<1.5;h.warn=!h.on&&t>h.period-.35;
 const zone={x:h.dir>0?h.x:h.x-110,y:(h.groundY||230)-70,w:110,h:70};
 if(h.on&&hit(player,zone))movePlayerHorizontal(h.dir*45*dt);
 return true;
}
function exDrawFan(h){
 const y=h.groundY||230;rect(h.x-8,y-33,16,33,'#274353');rect(h.x-6,y-29,12,22,'#8eb8bd');
 for(let i=0;i<3;i++)rect(h.x-5,y-25+i*6,10,2,'#233b49');
 ctx.save();ctx.globalAlpha=h.on?.6:.2;const x=h.dir>0?h.x+10:h.x-108;
 rect(x,y-65,98,61,'#7cb9c9');ctx.strokeStyle='#b0e6e8';
 for(let i=0;i<3;i++){const px=x+16+((tick*35+i*28)%72);ctx.beginPath();ctx.moveTo(px,y-52);ctx.lineTo(px+h.dir*9,y-43);ctx.lineTo(px,y-34);ctx.stroke();}ctx.restore();
}
function exDrawStageFog(){
 if(!exNewModifier('fog'))return;
 const x=player.x+player.w/2,y=player.y+player.h/2,gradient=ctx.createRadialGradient(x,y,75,x,y,200);
 gradient.addColorStop(0,'rgba(10,23,35,0)');gradient.addColorStop(1,'rgba(10,23,35,.93)');ctx.save();ctx.fillStyle=gradient;ctx.fillRect(cam,0,W,H);ctx.restore();
}
