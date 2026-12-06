import test from 'node:test';
import assert from 'node:assert/strict';
import {SettingsStore,SETTINGS_KEY,defaultSettings,validateSettings,mappedControl,controlText} from '../src/settings.js';
import {PlayerStorage,PLAYER_BANK_KEY,PLAYER_SAVE_LIMIT,snapshotPlayer,capturePlayerImportState,inspectPlayerImport,playerBundleValues,validatePlayerBundle} from '../src/player-save.js';
import {ProgressStore,PROGRESS_KEY,COMPLETION_KEY} from '../src/progress.js';
import {JOURNAL_KEY,Narrative} from '../src/narrative.js';
import {Runner} from '../src/physics.js';
import {LEVELS} from '../src/level.js';
import {BOSS_CHANNELS,placeInBossArena} from '../src/boss-channels.js';
import '../src/level-fate.js';
import {routeInput} from './runner-input.mjs';
function store(seed=[]){const values=new Map(seed);return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};}
function bundle(){return snapshotPlayer(new PlayerStorage(store()),LEVELS);}
function checkpoint(difficulty='standard'){const game=new Runner({...LEVELS.covenant,difficulty});game.checkpoint=LEVELS.covenant.checkpoints.find(cp=>cp>0);game.restoreCheckpoint(true);return game;}
function simulate(game,max=500){const input={handled:new Set(),doubleAt:null};for(let i=0;i<max*120&&game.state==='running';i++){routeInput(game,input);game.update(1/120);game.drainEvents();}return game;}
test('settings persist on a fresh store; malformed settings do not overwrite original storage',()=>{
  const raw=store(),prefs=new SettingsStore(new PlayerStorage(raw));prefs.update({difficulty:'story',musicVolume:.21,effectsVolume:.83,muted:true,reducedMotion:true});prefs.rebind('jump','KeyK');
  assert.deepEqual(new SettingsStore(new PlayerStorage(raw)).value,prefs.value);
  raw.setItem(SETTINGS_KEY,'bad json');assert.deepEqual(new SettingsStore(new PlayerStorage(raw)).value,defaultSettings());assert.equal(raw.getItem(SETTINGS_KEY),'bad json');
});
test('remapping removes old aliases, rejects occupied aliases and reserved keys without changing controls',()=>{
  const prefs=new SettingsStore(store());const before=JSON.stringify(prefs.value);
  for(const key of ['KeyA','ArrowLeft','ShiftLeft','Enter','Escape','F5'])assert.throws(()=>prefs.rebind('jump',key));assert.equal(JSON.stringify(prefs.value),before);
  prefs.rebind('jump','KeyK');assert.equal(mappedControl('KeyK',prefs.value.bindings),'Space');for(const key of ['Space','KeyW','ArrowUp'])assert.equal(mappedControl(key,prefs.value.bindings),null);
  prefs.rebind('action','Space');assert.equal(mappedControl('Space',prefs.value.bindings),'KeyE');
  const invalid={...prefs.value,bindings:{...prefs.value.bindings,slide:'KeyK'}};assert.throws(()=>validateSettings(invalid));
});
test('default hints remain unchanged, custom hints use new keys, directional flow arrows stay readable',()=>{
  const text='SPACE / W / ↑ 跳跃 · ↓ / S 滑铲 · A / ← 后撤 · E 接忆 → 松开';
  assert.equal(controlText(text,defaultSettings().bindings),text);
  const prefs=new SettingsStore(store());prefs.rebind('jump','KeyK');prefs.rebind('action','KeyF');prefs.rebind('left','KeyG');
  assert.equal(controlText(text,prefs.value.bindings),'K 跳跃 · ↓ / S 滑铲 · G 后撤 · F 接忆 → 松开');
});
test('story mode adds two health and slows the entire simulation; standard parameters remain identical',()=>{
  const a=new Runner(LEVELS.prologue),b=new Runner({...LEVELS.prologue,difficulty:'standard'}),c=new Runner({...LEVELS.prologue,difficulty:'story'});
  for(let i=0;i<120;i++)for(const game of [a,b,c])game.update(1/120);
  assert.equal(a.x,b.x);assert.equal(a.elapsed,b.elapsed);assert.equal(c.health,5);assert.ok(Math.abs(c.elapsed/a.elapsed-.85)<1e-9);assert.ok(c.x<a.x);
  const fourth=new Runner({...LEVELS.dawn,hearts:4,difficulty:'story'});assert.equal(fourth.healthCap(),6);fourth.setDifficulty('standard');assert.equal(fourth.healthCap(),4);assert.equal(fourth.health,4);
});
test('story mode can finish every route and all three endings without bypassing any boss',()=>{
  for(const id of ['prologue','district','covenant','fate','dawn','finale']){
    const game=simulate(new Runner({...LEVELS[id],difficulty:'story'}));
    assert.equal(game.state,id==='finale'?'choosing':'won',id);assert.ok(game.health>0,id);
    if(id==='covenant')assert.equal(game.boss.hits,3);
    if(id==='dawn')assert.equal(game.dawn.broken.size,3);
  }
  for(const ending of ['throne','night','embers']){const game=new Runner({...LEVELS.finale,difficulty:'story'});game.checkpoint=10400;game.restoreCheckpoint(true);simulate(game);assert.equal(game.chooseFinalPath(ending),true);simulate(game);assert.equal(game.state,'won',ending);assert.equal(game.finalChoice,ending);if(ending==='embers')assert.equal(game.finalDuel.hits,9);}
});
test('all four boss channels work in story mode and retry retains its health cap',()=>{
  for(const channel of BOSS_CHANNELS){const game=placeInBossArena(new Runner({...channel.level,difficulty:'story'}));simulate(game);assert.equal(game.state,'won',channel.id);assert.ok(game.health>0);game.restoreCheckpoint(true);assert.equal(game.health,5);}
});
test('old four-health checkpoints still load; story checkpoints round-trip and clamp on standard resume',()=>{
  const raw=store(),progress=new ProgressStore(raw),game=checkpoint('story');progress.save(game);assert.equal(progress.load(game.level).health,5);
  const standard=checkpoint();progress.restore(standard,progress.load(game.level));assert.equal(standard.health,3);
  const old=JSON.parse(raw.getItem(PROGRESS_KEY));delete old.levels.covenant.difficulty;old.levels.covenant.health=4;raw.setItem(PROGRESS_KEY,JSON.stringify(old));assert.equal(progress.load(game.level).health,4);
});
test('backup round-trip keeps all player data and never exports or modifies creator texts',()=>{
  const raw=store([['requiem.creator.text.v1','private creator draft']]),storage=new PlayerStorage(raw),prefs=new SettingsStore(storage);prefs.update({difficulty:'story'});new ProgressStore(storage).save(checkpoint('story'));new Narrative(storage).unlock('p0');
  const original=snapshotPlayer(storage,LEVELS),imported=inspectPlayerImport(JSON.stringify(original),LEVELS,bundle());assert.ok(!JSON.stringify(original).includes('private creator draft'));
  storage.replace(playerBundleValues(imported.bundle));assert.deepEqual({...snapshotPlayer(storage,LEVELS),createdAt:''},{...original,createdAt:''});assert.equal(raw.getItem('requiem.creator.text.v1'),'private creator draft');
  const reopened=new PlayerStorage(raw);assert.equal(new SettingsStore(reopened).value.difficulty,'story');assert.equal(new ProgressStore(reopened).load(LEVELS.covenant).health,5);assert.equal(new Narrative(reopened).count,1);
});
test('bank has stable precedence over old keys and subsequent writes preserve the other fields',()=>{
  const raw=store(),storage=new PlayerStorage(raw),data=bundle();data.settings.difficulty='story';storage.replace(playerBundleValues(data));raw.setItem(SETTINGS_KEY,JSON.stringify(defaultSettings()));
  new Narrative(storage).unlock('p0');assert.equal(new SettingsStore(new PlayerStorage(raw)).value.difficulty,'story');assert.deepEqual(snapshotPlayer(storage,LEVELS).journal.ids,['p0']);
  assert.equal(raw.getItem(SETTINGS_KEY),JSON.stringify(defaultSettings()));
});
test('failed import writes leave both the legacy data and an existing bank unchanged',()=>{
  for(const hasBank of [false,true]){const raw=store(),storage=new PlayerStorage(raw);new ProgressStore(storage).save(checkpoint());if(hasBank)storage.replace(playerBundleValues(snapshotPlayer(storage,LEVELS)));const before=JSON.stringify([...raw.values]);const existing=snapshotPlayer(storage,LEVELS);
    raw.setItem=()=>{throw new DOMException('full','QuotaExceededError');};assert.throws(()=>storage.replace(playerBundleValues(bundle())));assert.equal(JSON.stringify([...raw.values]),before);assert.deepEqual({...snapshotPlayer(storage,LEVELS),createdAt:''},{...existing,createdAt:''});}
});
test('denied normal saves remain exportable for this session and never claim persistence',()=>{
  const raw=store(),storage=new PlayerStorage(raw);raw.setItem=()=>{throw new DOMException('denied','SecurityError');};const prefs=new SettingsStore(storage);assert.equal(prefs.update({difficulty:'story'}),false);assert.match(prefs.notice,/仅在本次/);
  const progress=new ProgressStore(storage);progress.save(checkpoint('story'));assert.match(progress.notice,/未允许/);const backup=snapshotPlayer(storage,LEVELS,prefs.value);assert.equal(backup.progress.levels.covenant.health,5);assert.equal(raw.values.size,0);
});
test('legacy checkpoint-only imports preserve settings and journal; journal v1 migrates only prologue facts',()=>{
  const raw=store(),storage=new PlayerStorage(raw);new ProgressStore(storage).save(checkpoint());const legacy=raw.getItem(PROGRESS_KEY),current=bundle();current.settings.difficulty='story';current.journal.ids=['p0'];const inspected=inspectPlayerImport(legacy,LEVELS,current);assert.equal(inspected.legacy,true);assert.deepEqual(inspected.bundle.journal.ids,['p0']);assert.equal(inspected.bundle.settings.difficulty,'story');
  const old=bundle();old.journal={version:1,ids:['p0','a12']};assert.deepEqual(validatePlayerBundle(old,LEVELS).journal.ids,['p0']);
});
test('malformed, future, oversized, impossible and foreign creator backups are rejected before any write',()=>{
  const current=bundle();for(const text of ['', 'bad', 'null','[]',JSON.stringify({...current,version:99}),JSON.stringify({format:'requiem-creator-project',version:1}), '中'.repeat(PLAYER_SAVE_LIMIT/3+1)])assert.throws(()=>inspectPlayerImport(text,LEVELS,current));
  for(const mutate of [b=>b.progress.levels.unknown={},b=>b.settings.muted='yes',b=>b.journal.ids=['<img onerror=alert(1)>'],b=>b.journal.ids=['p0','p0'],b=>b.completed.prologue={shards:[],elapsed:Infinity},b=>b.progress.levels.covenant={...JSON.parse(JSON.stringify(checkpoint())),checkpoint:123}]){const data=bundle();mutate(data);assert.throws(()=>validatePlayerBundle(data,LEVELS));}
  const polluted=JSON.parse(JSON.stringify(current).replace('"version":1','"version":1,"__proto__":{"polluted":true}'));const clean=validatePlayerBundle(polluted,LEVELS);assert.equal({}.polluted,undefined);assert.equal(Object.hasOwn(clean,'__proto__'),false);
});
test('damaged legacy and bank saves can be recovered with a complete backup, preserving raw evidence',()=>{
  for(const key of [PROGRESS_KEY,PLAYER_BANK_KEY]){
    const raw=store([[key,'{broken'],['requiem.creator.text.v1','private creator draft']]),storage=new PlayerStorage(raw);
    const before=capturePlayerImportState(storage,LEVELS,defaultSettings());assert.equal(before.damaged,true);assert.equal(before.bundle,null);assert.equal(before.backup.raw[key],'{broken');assert.ok(!JSON.stringify(before.backup).includes('private creator draft'));
    const current=new ProgressStore(store());current.save(checkpoint());const legacy=JSON.stringify({version:1,levels:{}});assert.throws(()=>inspectPlayerImport(legacy,LEVELS,before.bundle),/完整玩家备份/);
    const good=inspectPlayerImport(JSON.stringify(bundle()),LEVELS,before.bundle);storage.replace(playerBundleValues(good.bundle));assert.deepEqual(snapshotPlayer(storage,LEVELS).progress.levels,{});assert.equal(raw.getItem('requiem.creator.text.v1'),'private creator draft');
  }
});
test('raw fingerprints detect storage changes hidden by cached session data and pending settings',()=>{
  const raw=store(),storage=new PlayerStorage(raw);const first=capturePlayerImportState(storage,LEVELS,defaultSettings());raw.setItem(PROGRESS_KEY,'bad');assert.notEqual(capturePlayerImportState(storage,LEVELS,defaultSettings()).fingerprint,first.fingerprint);
  const bad=capturePlayerImportState(storage,LEVELS,defaultSettings());assert.notEqual(capturePlayerImportState(storage,LEVELS,{...defaultSettings(),difficulty:'story'}).fingerprint,bad.fingerprint);
});
