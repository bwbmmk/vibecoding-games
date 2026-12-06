/* Keep historical costs for existing tiers; extend every workshop track to nine. */
const UPGRADE_LEVEL_CAP=9;
for(const u of UPGRADES){const prices=u.prices.slice();while(prices.length<UPGRADE_LEVEL_CAP)prices.push(Math.ceil(prices[prices.length-1]*1.55/10)*10);u.max=UPGRADE_LEVEL_CAP;u.prices=prices;}
UPGRADES.find(u=>u.id==='rate').desc='逐级缩短射击间隔，3级后收益递减；每级装填时间 -2%。';
UPGRADES.find(u=>u.id==='magnet').desc='每级吸附范围 +35，最高335。';
UPGRADES.find(u=>u.id==='power').desc='武器伤害每级 +20%，与专属强化核心相乘；包括武器持续伤害，不提高独立技能或道具伤害。';
function generalDamageFactor(){return 1+.2*Math.max(0,Math.min(9,Number(save.upgrades.power)||0));}
function weaponDamageLabel(w){const base=WEAPONS.find(x=>x.id===w.id)||w,current=effectiveWeapon(base);return '基础伤害 '+base.dmg.toFixed(2)+' → 当前 '+current.dmg.toFixed(2);}
const progressionNormalizeBase=normalizeSave;normalizeSave=function(data){const out=progressionNormalizeBase(data);for(const u of UPGRADES)out.upgrades[u.id]=Math.max(0,Math.min(9,Math.floor(Number(out.upgrades[u.id])||0)));return out;};
function generalFireFactor(){const n=Math.max(0,Math.min(9,save.upgrades.rate||0));return n<=3?1-.15*n:.55/(1+.12*(n-3));}
function effectiveFireInterval(w,boost=false){return Math.max(.045,w.rate*generalFireFactor()*(boost?.55:1));}
function magnetRange(){return 20+35*Math.max(0,Math.min(9,save.upgrades.magnet||0));}
function baseCoinMultiplier(){return 1+.25*Math.max(0,Math.min(9,save.upgrades.bonus||0));}
weaponModCost=function(id,type){const n=(((save.weaponMods||{})[id]||{})[type]||0);return n<3?40+65*n:Math.ceil(170*Math.pow(1.5,n-2)/5)*5;};
const progressionHandlingBase=gunHandling;gunHandling=function(w){const c=progressionHandlingBase(w),n=((save.weaponMods||{})[w.id]||{}).cycle||0;c.reload=Math.max(.45,c.reload*Math.max(.4,1-.03*n)*Math.max(.6,1-.02*(save.upgrades.rate||0)));return c;};
