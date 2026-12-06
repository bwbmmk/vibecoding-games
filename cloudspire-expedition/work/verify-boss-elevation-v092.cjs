/* Read-only arena position audit. This measures stationary threat, not ordinary-HP completion. */
const assert=require('assert'),crypto=require('crypto');
const {makeGame,html}=require('./harness-v050.cjs');
const buildSHA256=crypto.createHash('sha256').update(html).digest('hex');
const summaryOnly=process.argv.includes('--summary');
const phaseRatios=process.argv.includes('--all-phases')?[1,.55,.25]:[1];
const rows=[],skipped=[];
for(let floor=1;floor<=12;floor++){
 const discover=makeGame();discover.run(`begin(${floor-1});globalThis.auditArena=archetypeArena();`);
 const positions=JSON.parse(discover.run(`JSON.stringify((()=>{
  const arena=archetypeArena(),center=boss.x+boss.w/2;
  const platforms=platformList.map((p,index)=>({p,index})).filter(({p})=>!p.isFloor&&!p.move&&p.x+p.w>level.bossStart+2&&p.x<level.exitX&&p.w>=40);
  const result=[];
  for(const side of [-1,1]){
   const candidates=platforms.filter(({p})=>(p.x+p.w/2<center?-1:1)===side).sort((a,b)=>a.p.y-b.p.y||Math.abs(a.p.x-center)-Math.abs(b.p.x-center));
   // Audit every real high platform on either side; grouping labels are not invented geometry.
   for(let n=0;n<candidates.length;n++){const {p,index}=candidates[n],x=Math.max(level.bossStart+2,p.x+8,Math.min(p.x+p.w/2-player.w/2,p.x+p.w-player.w-8));if(x+player.w>p.x+p.w-2)continue;result.push({label:(side<0?'left':'right')+'-platform-'+(n+1),index,x,y:p.y-player.h,surfaceY:p.y,isFloor:false});}
  }
  const floors=platformList.map((p,index)=>({p,index})).filter(({p})=>p.isFloor&&!p.archetypeSolid&&p.x+p.w>level.bossStart+40&&p.x<level.exitX);
  if(floors.length){const first=floors[0],last=floors[floors.length-1];result.push({label:'left-ground-edge',index:first.index,x:Math.max(level.bossStart+24,first.p.x+24),y:first.p.y-player.h,surfaceY:first.p.y,isFloor:true});result.push({label:'right-ground-edge',index:last.index,x:Math.min(level.exitX-24,last.p.x+last.p.w-player.w-24),y:last.p.y-player.h,surfaceY:last.p.y,isFloor:true});}
  return result;
 })())`));
 if(!positions.some(p=>p.label.startsWith('left-platform')))skipped.push({floor,side:'left',reason:'no authored static high platform on this side'});
 if(!positions.some(p=>p.label.startsWith('right-platform')))skipped.push({floor,side:'right',reason:'no authored static high platform on this side'});
 for(const hpRatio of phaseRatios)for(const position of positions){
  const g=makeGame();g.sandbox.auditPosition=position;
  g.run(`
   document.getElementById('rogue-seed').value='1337';begin(${floor-1});
   // Isolate boss; its own summons stay enabled. Prevent checkpoint/pickup healing.
   enemies=[];hazards=[];pickups=[];checkpoints=[];rogueDirector.waves=[];rogueDirector.warnings=[];
   keys.clear();pressed.clear();clearMouseFire();mouseAim.active=false;
   modifierGod=false;player.maxHp=1000;player.hp=1000;player.inv=0;player.shield=0;
   const auditSupport=platformList[auditPosition.index];
   player.x=auditPosition.x;player.y=auditSupport.y-player.h;player.vx=0;player.vy=0;player.ground=true;player.stand=auditSupport;
   // One initial phase fixture; observation never changes boss HP.
   boss.hp=boss.max*${hpRatio};boss.active=true;
   const audit={floor:${floor},boss:bossArchetype.id,hpRatio:${hpRatio},hpPhase:${hpRatio<.32?3:hpRatio<.68?2:1},initialBossHp:boss.hp,initialBossMax:boss.max,label:auditPosition.label,x:player.x,y:player.y,surfaceY:auditSupport.y,supportWidth:auditSupport.w,events:[],damage:0,fallDamage:0,groundFrames:0,originalSupportFrames:0,warnings:0,commits:0,seenPhases:[],seenHpStages:[],minY:player.y,maxY:player.y,maxAimOffsetX:0};
   const auditOriginalDamage=damage;damage=function(){
    const hp=player.hp,fall=player.y>310;
    let source=fall?'fall':hit(player,boss)?'boss-contact':enemies.some(e=>!e.dead&&hit(player,e))?'summon-contact':shots.some(b=>hit(player,b))?'projectile':'mechanic';
    auditOriginalDamage();if(player.hp<hp){const lost=hp-player.hp;if(fall)audit.fallDamage+=lost;else audit.damage+=lost;audit.events.push({t:+elapsed.toFixed(2),lost,source,x:Math.round(player.x),y:Math.round(player.y),phase:bossArchetype.phase});}
   };
   for(let frame=0;frame<2400&&state==='playing';frame++){
    update(1/60);
    if(player.ground&&player.stand)audit.groundFrames++;
    if(player.stand===auditSupport)audit.originalSupportFrames++;
    if(!audit.seenPhases.includes(bossArchetype.phase))audit.seenPhases.push(bossArchetype.phase);
    if(!audit.seenHpStages.includes(bossArchetype.stage))audit.seenHpStages.push(bossArchetype.stage);
    if(bossArchetype.phase==='warn'&&bossArchetype.action)audit.maxAimOffsetX=Math.max(audit.maxAimOffsetX,Math.abs(bossArchetype.action.target.x-(player.x+player.w/2)));
    audit.minY=Math.min(audit.minY,player.y);audit.maxY=Math.max(audit.maxY,player.y);
   }
   audit.seconds=+elapsed.toFixed(2);audit.warnings=bossArchetype.stats.warnings;audit.commits=bossArchetype.stats.commits;
   audit.finalX=+player.x.toFixed(2);audit.finalY=+player.y.toFixed(2);audit.finalHp=player.hp;audit.finalBossHp=boss.hp;audit.finalState=state;
   audit.supportedFraction=+(audit.groundFrames/2400).toFixed(4);audit.originalSupportFraction=+(audit.originalSupportFrames/2400).toFixed(4);
   audit.stableSafe=audit.damage===0&&audit.fallDamage===0&&audit.originalSupportFraction>=.99&&player.hp>0&&state==='playing';
   audit.noThreat=audit.damage===0&&audit.fallDamage===0;
   audit.god=modifierGod;audit.skillShield=player.shield;
  `);
  const row=JSON.parse(g.run('JSON.stringify(audit)'));
  assert.strictEqual(row.god,false);assert.ok(row.commits>=3,`floor ${floor} ${row.label} never exercised boss`);assert.strictEqual(row.finalBossHp,row.initialBossHp,'audit unexpectedly attacked boss');
  assert.ok(Math.abs(row.seconds-40)<.02,'observation did not last 40 seconds');
  assert.strictEqual(row.finalState,'playing','player died or stage ended during observation');assert.ok(row.finalHp>0);assert.deepStrictEqual(row.seenHpStages,[row.hpPhase],'wrong HP stage fixture');
  rows.push(row);if(!summaryOnly)console.log(JSON.stringify(row));
 }
}
const safe=rows.filter(r=>r.stableSafe),fell=rows.filter(r=>r.fallDamage>0),moved=rows.filter(r=>!r.stableSafe&&r.noThreat);
console.log('AUDIT_SUMMARY '+JSON.stringify({buildSHA256,cases:rows.length,secondsPerCase:40,phaseRatios,perPhase:phaseRatios.map(hpRatio=>({hpRatio,cases:rows.filter(r=>r.hpRatio===hpRatio).length,stableSafe:safe.filter(r=>r.hpRatio===hpRatio).length,fallCases:fell.filter(r=>r.hpRatio===hpRatio).length,minOriginalSupportFraction:Math.min(...rows.filter(r=>r.hpRatio===hpRatio).map(r=>r.originalSupportFraction))})),stableSafe:safe.map(r=>({floor:r.floor,boss:r.boss,hpPhase:r.hpPhase,hpRatio:r.hpRatio,label:r.label,x:r.x,y:r.y,surfaceY:r.surfaceY,originalSupportFraction:r.originalSupportFraction,commits:r.commits})),forcedMovementWithoutHit:moved.map(r=>({floor:r.floor,hpPhase:r.hpPhase,label:r.label,finalX:r.finalX,originalSupportFraction:r.originalSupportFraction})),fallCasesExcludedFromSafe:fell.map(r=>({floor:r.floor,hpPhase:r.hpPhase,label:r.label,fallDamage:r.fallDamage})),skipped,note:'1000 HP fixture preserves normal damage and invulnerability timing; no shooting, no healing, no god, no combat teleport. Boss HP is set once at start to each requested ratio and never changed during observation. Safe position evidence is not ordinary completion.'}));
module.exports={rows,safe,skipped,buildSHA256};
