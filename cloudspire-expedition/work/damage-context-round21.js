/* Facts supplied at collision sites; no nearest-enemy guesses or extra damage. */
let damageHistory=[],damageCue=null,damageCueRemaining=0;
function enemyShotFrom(e,...args){const before=shots.length,result=enemyShot(...args);if(shots.length>before){const b=shots.at(-1);b.enemyOwner=e.id;b.enemyKind=e.kind||e.type;}return result;}
function damageSource(kind,detail={}){
 const allowed=['fall','projectile','contact','boss-contact','laser','enemy-arc','boss-zone'];
 return {kind:allowed.includes(kind)?kind:'unknown',id:detail.id??null,enemyKind:detail.enemyKind||null,attack:detail.attack||null,x:Number.isFinite(detail.x)?detail.x:null,y:Number.isFinite(detail.y)?detail.y:null,vx:Number.isFinite(detail.vx)?detail.vx:null,vy:Number.isFinite(detail.vy)?detail.vy:null};
}
function damageSourceLabel(s){
 const name=s.enemyKind&&ECOLOGY_BY_ID[s.enemyKind]?.name;
 return s.kind==='fall'?'坠落':s.kind==='laser'?'场景激光':s.kind==='boss-contact'?'Boss接触':s.kind==='boss-zone'?'Boss危险区':s.kind==='enemy-arc'?(name||'敌人')+'电弧':s.kind==='contact'?(name||'敌人')+'接触':s.kind==='projectile'?(s.attack==='boss'?'Boss弹丸':name?name+'弹丸':'敌方弹丸'):'受到伤害';
}
function renderDamageSummary(){
 if(!['paused','dead','won'].includes(state))return;
 const el=document.getElementById('message');el.innerHTML=el.innerHTML.replace(/<!--hurt21-->[\s\S]*?<!--end-hurt21-->/g,'');
 if(damageHistory.length){const recent=damageHistory.slice(-3).map(e=>formatTime(Math.max(.1,e.time))+' '+damageSourceLabel(e.source));el.innerHTML+='<!--hurt21--><p class="damage-summary">本关最近受击：'+recent.map(receiptEsc).join(' · ')+'</p><!--end-hurt21-->';}
}
const contextDamageBase=damage;damage=function(context){
 const hp=player?.hp,wasPlaying=state==='playing',source=damageSource(context?.kind,context||{}),x=player?.x,y=player?.y,time=elapsed,inputs=[...keys];
 const result=contextDamageBase(context);
 if(wasPlaying&&player&&Number.isFinite(hp)&&player.hp<hp){
  const event={floor:levelIndex+1,time:+time.toFixed(3),x,y,before:hp,after:player.hp,source,inputs};damageHistory.push(event);if(damageHistory.length>12)damageHistory.shift();
  damageCue=event;damageCueRemaining=1.25;renderDamageSummary();
 }
 return result;
};
const contextBeginBase=begin;begin=function(...args){damageHistory=[];damageCue=null;damageCueRemaining=0;return contextBeginBase(...args);};
const contextShowBase=show;show=function(...args){const result=contextShowBase(...args);renderDamageSummary();return result;};
const contextUpdateBase=update;update=function(dt){const before=elapsed;const result=contextUpdateBase(dt);if(state==='playing')damageCueRemaining=Math.max(0,damageCueRemaining-Math.max(0,elapsed-before));return result;};
const contextDrawBase=drawRogueWorld;drawRogueWorld=function(){
 contextDrawBase();if(!damageCue||damageCueRemaining<=0||!player)return;
 readableDrawPass(()=>{const source=damageCue.source,alpha=Math.min(1,damageCueRemaining/.35);ctx.save();ctx.globalAlpha=alpha;
  let direction=source.x===null?0:Math.sign(source.x-player.x-player.w/2);if(source.kind==='projectile'&&Math.abs(source.vx||0)>1)direction=-Math.sign(source.vx);
  text((direction<0?'◀ ':direction>0?'▶ ':'')+damageSourceLabel(source),player.x+7,Math.max(16,player.y-13),6.5,'#ffd3bf','center');ctx.restore();
 },'damage');
};
