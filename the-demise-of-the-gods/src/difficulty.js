export const DIFFICULTIES=Object.freeze({
  standard:{name:'标准',timeScale:1,bonusHealth:0,description:'原有战斗强度与节奏。'},
  story:{name:'剧情',timeScale:.85,bonusHealth:2,description:'多两格余火，动作节奏为标准的 85%；完整剧情与结局均保留。'}
});
export function difficultyProfile(id){return DIFFICULTIES[id]||DIFFICULTIES.standard;}
