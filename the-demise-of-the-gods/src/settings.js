export const SETTINGS_KEY='requiem.settings.v1';
export const DEFAULT_BINDINGS=Object.freeze({jump:'Space',slide:'ArrowDown',left:'KeyA',right:'KeyD',action:'KeyE',pause:'KeyP',journal:'KeyJ',mute:'KeyM'});
export const ACTION_NAMES={jump:'跳跃 / 二段跳',slide:'滑铲 / 快速落地',left:'后撤 / 向左',right:'冲刺 / 向右',action:'照忆 / 交互 / 接忆',pause:'暂停',journal:'旅途手记',mute:'声音开关'};
const CONTROL_ALIASES={jump:['KeyW','ArrowUp'],slide:['KeyS'],left:['ArrowLeft'],right:['ArrowRight','ShiftLeft','ShiftRight']};
export function defaultSettings(){return {version:1,difficulty:'standard',musicVolume:.55,effectsVolume:.6,muted:false,reducedMotion:null,bindings:{...DEFAULT_BINDINGS}};}
export function allowedControl(code){return /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/.test(code);}
export function controlCodes(bindings,action){return bindings[action]===DEFAULT_BINDINGS[action]?[bindings[action],...(CONTROL_ALIASES[action]||[])]:[bindings[action]];}
export function bindingConflict(bindings,action,code){return Object.keys(DEFAULT_BINDINGS).find(other=>other!==action&&controlCodes(bindings,other).includes(code));}
export function validateSettings(data){
  if(!data||data.version!==1||!['standard','story'].includes(data.difficulty)||typeof data.muted!=='boolean'||![true,false,null].includes(data.reducedMotion))throw Error('设置格式或版本不受支持。');
  for(const key of ['musicVolume','effectsVolume'])if(!Number.isFinite(data[key])||data[key]<0||data[key]>1)throw Error('音量必须在 0 到 100% 之间。');
  const bindings={};
  for(const action of Object.keys(DEFAULT_BINDINGS)){const code=data.bindings?.[action];if(!allowedControl(code))throw Error('备份含不受支持的按键。');bindings[action]=code;}
  for(const action of Object.keys(bindings))if(bindingConflict(bindings,action,bindings[action]))throw Error('备份中的按键有冲突。');
  return {version:1,difficulty:data.difficulty,musicVolume:data.musicVolume,effectsVolume:data.effectsVolume,muted:data.muted,reducedMotion:data.reducedMotion,bindings};
}
export class SettingsStore {
  constructor(storage){this.storage=storage;this.notice='';this.value=this.read();}
  read(){try{const raw=this.storage?.getItem(SETTINGS_KEY);return raw?validateSettings(JSON.parse(raw)):defaultSettings();}catch{this.notice='设置无法读取，已使用默认设置。';return defaultSettings();}}
  update(patch){this.value=validateSettings({...this.value,...patch});try{if(!this.storage)throw Error();this.storage.setItem(SETTINGS_KEY,JSON.stringify(this.value));this.notice='设置已保存。';return true;}catch{this.notice='设置仅在本次打开时生效：浏览器未允许保存，请导出备份。';return false;}}
  rebind(action,code){if(!Object.hasOwn(DEFAULT_BINDINGS,action)||!allowedControl(code))throw Error('请选择字母、数字、方向键、空格或 Shift；Esc 用于取消。');const other=bindingConflict(this.value.bindings,action,code);if(other)throw Error(`此按键已用于「${ACTION_NAMES[other]}」。`);return this.update({bindings:{...this.value.bindings,[action]:code}});}
}
export function keyLabel(code){return code?.replace(/^Key|^Digit|^Numpad/,'').replace('Space','SPACE').replace('ArrowUp','↑').replace('ArrowDown','↓').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ShiftLeft','左 Shift').replace('ShiftRight','右 Shift')||'';}
export function mappedControl(code,bindings){for(const action of Object.keys(DEFAULT_BINDINGS))if(controlCodes(bindings,action).includes(code))return DEFAULT_BINDINGS[action];return null;}
// Only gameplay instruction strings pass through this function, never story prose.
export function controlText(text,bindings){
  const tokens={SPACE:'jump',Space:'jump',Shift:'right','↑':'jump','↓':'slide','←':'left',A:'left',D:'right',E:'action',J:'journal',M:'mute',P:'pause',W:'jump',S:'slide'};
  const replace=(token,action)=>bindings[action]===DEFAULT_BINDINGS[action]?token:keyLabel(bindings[action]);
  return String(text).replace(/SPACE \/ W \/ ↑|↓ \/ S|A (?:\/|或) ←|Shift \/ →|SPACE|Space|Shift|[↑↓←]|\b[ADESJMPW]\b/g,token=>{
    const group={'SPACE / W / ↑':'jump','↓ / S':'slide','A / ←':'left','A 或 ←':'left','Shift / →':'right'};
    return replace(token,group[token]||tokens[token]);
  });
}
