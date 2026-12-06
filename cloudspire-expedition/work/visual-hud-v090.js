/* Fixed HUD columns keep high armor values from pushing labels off screen. */
drawHud=function(){const hp=Math.max(0,player.hp),max=Math.max(1,player.maxHp),accent=charDef().accent;
 hudPanel(8,8,112,28);rect(8,8,2,28,accent);text(charDef().name,14,18,6.5,colors.cream);text('装甲 '+Number(hp.toFixed(1))+' / '+max,14,27,6,colors.edge);rect(14,31,100,2,'#3b4e62');rect(14,31,100*Math.min(1,hp/max),2,colors.red);
 hudPanel(126,8,124,28);text('金币 '+totalCoins.toLocaleString('zh-CN'),132,20,8,colors.gold);text('本局 +'+score+' · '+(storageAvailable?'已保存':'会话存档'),132,30,5.5,colors.edge);
 hudPanel(256,8,216,28);text('远征 '+(levelIndex+1)+' / '+LEVELS.length+' · '+level.name,263,20,7,colors.cream);rect(263,28,201,2,'#3b4e62');rect(263,28,201*Math.min(1,Math.max(0,player.x/level.length)),2,accent);
 hudPanel(8,40,112,14);text(skillName()+' '+Math.floor(charge)+'% · K',13,48,6,overdrive>0?colors.gold:colors.cream);rect(12,51,104,1,'#3b4e62');rect(12,51,104*Math.min(1,charge/100),1,accent);
 let ix=8;for(const it of ITEMS.slice(0,4)){const qty=save.items[it.id]||0;if(!qty)continue;hudPanel(ix,58,40,14);rect(ix,58,1,14,accent);text(it.key+' '+it.short+' ×'+qty,ix+4,67,5.5,colors.edge);ix+=44;}
 if(boss&&boss.active&&!boss.dead){hudPanel(140,40,110,25);text('守卫 · 阶段 '+(rogueDirector?.bossStage||1),146,50,6.5,colors.cream);rect(146,56,98,2,'#3b4e62');rect(146,56,98*Math.max(0,boss.hp/boss.max),2,colors.red);}
 if(modifierGod)text('调试 · 无敌',182,68,5.5,colors.gold);
 if(noticeTime>0&&state==='playing'){hudPanel(48,249,384,13);text(notice,240,258,6.5,colors.cream,'center');}
};
drawEquipmentHud=function(){for(const [i,slot] of ['primary','secondary','melee'].entries()){const w=slotWeapon(slot),active=slot===combatSlot||slot==='melee'&&meleeRemaining>0,x=256+i*72;hudPanel(x,40,70,25);rect(x,40,70,1,active?charDef().accent:colors.edge);text(w.name,x+4,50,6,active?colors.gold:colors.cream);text(slot==='melee'?'E · 近战':swapRemaining>0&&slot===swapTarget?'切换中':slot===combatSlot?'当前 · Q切换':'备用 · Q切换',x+4,60,5,colors.edge);}};
