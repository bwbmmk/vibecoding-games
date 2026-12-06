/* Recovery is an output opportunity, not a promise that every lingering attack is gone. */
function bossRecoveryReadModel(){
 const a=bossArchetype;if(!a||!boss||boss.dead||!boss.active||a.phase!=='recover')return null;
 const pending=(a.pressure04?.queue||[]).filter(q=>!q.done&&!q.cancelled&&pressure04SourceAlive(q));
 const hazards=a.hazards.filter(h=>h.life>0&&(!h.nodeId||a.objects.some(o=>!o.dead&&o.id===h.nodeId)));
 const projectiles=shots.filter(s=>s.life>0&&Math.abs(s.x-player.x)<250);
 const summons=enemies.filter(e=>!e.dead&&e.archetypeSummon&&Math.abs(e.x-player.x)<360);
 const remaining=Math.max(0,(a.action?.duration||0)-(a.action?.time||0));
 const reason=pending.length?'followup':hazards.length?'hazard':projectiles.length?'projectile':summons.length?'summon':'clear';
 return {reason,remaining,pending:pending.length,hazards:hazards.length,projectiles:projectiles.length,summons:summons.length,
  label:reason==='followup'?'本体恢复 · 续击未尽':reason==='hazard'?'本体恢复 · 场上仍有危险':reason==='projectile'?'本体恢复 · 留意余弹':reason==='summon'?'本体恢复 · 留意增援':'反击窗口 '+remaining.toFixed(1)+'s',color:reason==='clear'?'#b8e6ce':'#ffda98'};
}
function drawBossRecoveryHint(){const model=bossRecoveryReadModel();if(model)text(model.label,boss.x+boss.w/2,boss.y-10,6.5,model.color,'center');}
function bossCounterSources(){const a=bossArchetype;if(!a||!boss||boss.dead||!boss.active)return[];const sources=new Map();for(const q of a.pressure04?.queue||[]){if(q.phase!=='warn'||q.done||q.cancelled||!q.sourceId||!pressure04SourceAlive(q))continue;const object=a.objects.find(o=>!o.dead&&o.id===q.sourceId);if(!object||!['crate','node','decoy'].includes(object.kind))continue;
 const remaining=Math.max(0,q.warn-q.time),prior=sources.get(object.id);if(!prior||remaining<prior.remaining)sources.set(object.id,{object,remaining,progress:Math.max(0,Math.min(1,q.time/q.warn))});}return[...sources.values()];}
function drawCounterSourceHints(){ctx.save();for(const {object:o,progress}of bossCounterSources()){ctx.globalAlpha=.95;ctx.strokeStyle='#ffe1a0';ctx.lineWidth=1;ctx.strokeRect(o.x-3,o.y-3,o.w+6,o.h+6);ctx.fillStyle='#102636';ctx.fillRect(o.x-2,o.y-7,o.w+4,2);ctx.fillStyle='#ffe1a0';ctx.fillRect(o.x-2,o.y-7,(o.w+4)*progress,2);text('断此续击',o.x+o.w/2,o.y-11,6,'#ffe1a0','center');}ctx.restore();}
const counterSourceDrawBase=drawBoss;drawBoss=function(){counterSourceDrawBase();readableDrawPass(drawCounterSourceHints,'warning');};


