/* Stage four teaches its new mechanisms along the route; later stages retain full pools. */
const STAGE4_INTRO_THRESHOLDS={shield_guard:0,sniper:.2,mortar:.35,leaper:.5,minelayer:.65};
const STAGE4_INTRO_FALLBACK={sniper:'walker',mortar:'turret',leaper:'charger',minelayer:'walker'};
function stage4EncounterKind(kind,x){if(levelIndex!==3||!(kind in STAGE4_INTRO_THRESHOLDS))return kind;const progress=Math.max(0,Math.min(1,(x-454)/Math.max(1,level.bossStart-454)));return progress<STAGE4_INTRO_THRESHOLDS[kind]?STAGE4_INTRO_FALLBACK[kind]||kind:kind;}
const pacingPlanBase=directorMakeSpawn;directorMakeSpawn=function(...args){const plan=pacingPlanBase(...args),kind=stage4EncounterKind(plan.type,plan.x);plan.type=kind;plan.kind=kind;return plan;};
const STAGE4_INTRO_TIPS={shield_guard:'盾壁卫士：绕后或近战破盾',sniper:'远目狙击手：锁线后横移或起跳',mortar:'弧轨炮手：看到落点标记就离开',leaper:'跃刃猎手：跳扑前锁定落点',minelayer:'布雷工兵：避开闪烁的地雷'};
let pacingSeen=new Set();
const pacingBeginBase=begin;begin=function(...args){pacingSeen=new Set();return pacingBeginBase(...args);};
const pacingUpdateBase=update;update=function(dt){const result=pacingUpdateBase(dt);if(state!=='playing'||menuOpen||levelIndex!==3||boss.active||noticeTime>0)return result;const e=enemies.find(e=>!e.dead&&STAGE4_INTRO_TIPS[e.kind]&&!pacingSeen.has(e.kind)&&Math.abs(e.x-player.x)<260&&Math.abs(e.y-player.y)<110);if(e){pacingSeen.add(e.kind);notice=STAGE4_INTRO_TIPS[e.kind];noticeTime=3;}return result;};
