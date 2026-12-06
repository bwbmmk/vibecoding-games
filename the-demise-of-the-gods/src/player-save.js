import { PROGRESS_KEY, COMPLETION_KEY, ProgressStore } from './progress.js';
import { JOURNAL_KEY, ALL_ENTRIES, MEMORY_ENTRIES } from './narrative.js';
import { SETTINGS_KEY, defaultSettings, validateSettings } from './settings.js';
export const PLAYER_BANK_KEY='requiem.player.bank.v1';
export const PLAYER_SAVE_LIMIT=1024*1024;
const PLAYER_KEYS=[PROGRESS_KEY,COMPLETION_KEY,JOURNAL_KEY,SETTINGS_KEY];
const PLAYER_LEVEL_IDS=['prologue','district','covenant','fate','dawn','finale'];
const playerRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
// One localStorage write commits the complete replacement. Legacy keys remain readable
// until the first import; creator text and tuning never enter this bank.
export class PlayerStorage {
  constructor(storage){this.storage=storage;this.session=new Map();}
  bank(){const raw=this.storage?.getItem(PLAYER_BANK_KEY);if(!raw)return null;const bank=JSON.parse(raw);if(bank?.version!==1||!playerRecord(bank.values)||PLAYER_KEYS.some(key=>!Object.hasOwn(bank.values,key)||!(bank.values[key]===null||typeof bank.values[key]==='string')))throw Error('玩家存档容器损坏，尚未覆盖。请导入有效备份恢复。');return bank.values;}
  getItem(key){if(this.session.has(key))return this.session.get(key);const bank=PLAYER_KEYS.includes(key)?this.bank():null;return bank?bank[key]:this.storage?.getItem(key)??null;}
  setItem(key,value){
    try{
      if(!this.storage)throw Error('浏览器未允许本地保存。');
      const bank=PLAYER_KEYS.includes(key)?this.bank():null;
      if(bank){const values={...bank};for(const [name,cached] of this.session)if(PLAYER_KEYS.includes(name))values[name]=cached;values[key]=String(value);this.replace(values);}
      else {this.storage.setItem(key,String(value));this.session.delete(key);}
    }catch(error){if(PLAYER_KEYS.includes(key))this.session.set(key,String(value));throw error;}
  }
  removeItem(key){if(PLAYER_KEYS.includes(key)&&this.bank())this.replace({...this.bank(),[key]:null});else this.storage?.removeItem(key);}
  replace(values){if(!this.storage)throw Error('浏览器未允许本地保存。');const clean={};for(const key of PLAYER_KEYS){if(!Object.hasOwn(values,key)||!(values[key]===null||typeof values[key]==='string'))throw Error('存档字段不完整。');clean[key]=values[key];}this.storage.setItem(PLAYER_BANK_KEY,JSON.stringify({version:1,values:clean}));for(const key of PLAYER_KEYS)this.session.delete(key);}
}
function playerIDs(values,entries){if(!Array.isArray(values)||values.length>entries.length||new Set(values).size!==values.length||values.some(id=>typeof id!=='string'||!entries.some(e=>e.id===id)))throw Error('备份含未知或重复的收集项。');return [...values];}
export function validatePlayerProgress(progress,levels){
  if(!playerRecord(progress)||progress.version!==1||!playerRecord(progress.levels))throw Error('检查点格式或版本不受支持。');
  const clean={};
  for(const [id,data] of Object.entries(progress.levels)){
    if(!PLAYER_LEVEL_IDS.includes(id)||!levels[id]||!playerRecord(data))throw Error('备份含未知关卡。');
    const level=levels[id];
    const row={checkpoint:data.checkpoint,health:data.health,elapsed:data.elapsed,respawns:data.respawns,bestCombo:data.bestCombo,difficulty:data.difficulty||'standard',shardTotal:level.shards.length};
    for(const [key,list] of [['shards',level.shards],['rings',level.rings],['items',level.items||[]],['flags',level.flags||[]]])row[key]=playerIDs(data[key],list);
    const store=new ProgressStore({getItem:()=>JSON.stringify({version:1,levels:{[id]:row}})});
    if(!store.load(level)||!Number.isSafeInteger(row.respawns)||row.respawns>1000000||row.bestCombo>1000000)throw Error('检查点数值或收集位置无效。');
    clean[id]=row;
  }
  return {version:1,levels:clean};
}
export function validatePlayerBundle(data,levels){
  if(!playerRecord(data)||data.format!=='requiem-player-save'||data.version!==1)throw Error('这不是受支持的玩家存档（格式版本 1）。创作者备份请使用创作者通道。');
  const progress=validatePlayerProgress(data.progress,levels),completed={};
  if(!playerRecord(data.completed))throw Error('通关记录格式无效。');
  for(const [id,row] of Object.entries(data.completed)){
    if(!PLAYER_LEVEL_IDS.includes(id)||!levels[id]||!playerRecord(row)||!Number.isFinite(row.elapsed)||row.elapsed<0||row.elapsed>86400)throw Error('通关记录含无效关卡或时间。');
    completed[id]={shards:playerIDs(row.shards,levels[id].shards),shardTotal:levels[id].shards.length,elapsed:row.elapsed};
  }
  const journal=data.journal;
  if(!playerRecord(journal)||![1,2].includes(journal.version))throw Error('手记版本不受支持。');
  const ids=playerIDs(journal.ids,ALL_ENTRIES).filter(id=>journal.version!==1||MEMORY_ENTRIES.some(e=>e.id===id));
  return {format:'requiem-player-save',version:1,gameVersion:'1.3.0',createdAt:typeof data.createdAt==='string'?data.createdAt:'',progress,completed,journal:{version:2,ids},settings:validateSettings(data.settings)};
}
export function snapshotPlayer(storage,levels,settings=null){
  const parse=(key,fallback)=>{const raw=storage.getItem(key);return raw?JSON.parse(raw):fallback;};
  const journal=storage.getItem(JOURNAL_KEY)?parse(JOURNAL_KEY,null):parse('requiem.journal.v1',{version:2,ids:[]});
  return validatePlayerBundle({format:'requiem-player-save',version:1,createdAt:new Date().toISOString(),progress:parse(PROGRESS_KEY,{version:1,levels:{}}),completed:parse(COMPLETION_KEY,{}),journal,settings:settings||parse(SETTINGS_KEY,defaultSettings())},levels);
}
// Keep a damaged current save as literal strings, so it cannot block restoring a
// valid complete backup. Recovery files are diagnostic backups, never executable data.
export function capturePlayerImportState(storage,levels,settings){
  const raw={},session={};
  for(const key of [PLAYER_BANK_KEY,...PLAYER_KEYS,'requiem.journal.v1'])raw[key]=storage.storage?.getItem(key)??null;
  for(const key of PLAYER_KEYS)if(storage.session.has(key))session[key]=storage.session.get(key);
  const fingerprint=JSON.stringify({raw,session,settings});
  try{const bundle=snapshotPlayer(storage,levels,settings);return {bundle,backup:bundle,fingerprint,damaged:false};}
  catch{return {bundle:null,backup:{format:'requiem-player-recovery',version:1,createdAt:new Date().toISOString(),raw,session,settings},fingerprint,damaged:true};}
}
export function inspectPlayerImport(text,levels,current){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>PLAYER_SAVE_LIMIT)throw Error('备份超过 1 MiB 上限。');
  let data;try{data=JSON.parse(text);}catch{throw Error('文件不是有效的 JSON。');}
  // Legacy checkpoint-only exports replace progress only, preserving other player data.
  const legacy=playerRecord(data)&&data.format===undefined&&data.version===1&&playerRecord(data.levels);
  if(legacy&&!current)throw Error('现有存档已损坏，旧版仅检查点备份无法安全合并。请选择完整玩家备份恢复。');
  const bundle=legacy?validatePlayerBundle({...current,progress:data},levels):validatePlayerBundle(data,levels);
  return {bundle,legacy,summary:`${legacy?'旧版检查点备份':'完整玩家备份'}：${Object.keys(bundle.progress.levels).length} 幕检查点，${Object.keys(bundle.completed).length} 幕通关，${bundle.journal.ids.length} 条手记。难度：${bundle.settings.difficulty==='story'?'剧情':'标准'}。`};
}
export function playerBundleValues(bundle){return {[PROGRESS_KEY]:JSON.stringify(bundle.progress),[COMPLETION_KEY]:JSON.stringify(bundle.completed),[JOURNAL_KEY]:JSON.stringify(bundle.journal),[SETTINGS_KEY]:JSON.stringify(bundle.settings)};}
