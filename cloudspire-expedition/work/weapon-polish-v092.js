/* Interior-only equipment machining. Extrema and muzzle/tip geometry stay unchanged. */
const weaponMachiningBase=weaponGeometryV080;
function weaponDetailRegion(parts){return parts.filter(r=>r[2]>=6&&r[3]>=3).sort((a,b)=>b[2]*b[3]-a[2]*a[3])[0];}
weaponGeometryV080=function(id){const parts=weaponMachiningBase(id).map(r=>r.slice()),w=WEAPONS.find(v=>v.id===id),body=weaponDetailRegion(parts);if(!body||!w)return parts;
 const [x,y,width,height]=body,span=Math.max(1,Math.floor(width-2)),p=EQUIPMENT_ART_V080,idx=WEAPONS.indexOf(w),accent=w.slot==='melee'?'#c8e2df':['flame','explosive','cluster'].includes(w.pattern)?'#eeb583':['ice','beam','charge','chain'].includes(w.pattern)?'#a8e3e2':'#c2d0d1';
 const add=(rx,ry,rw,rh,c)=>{if(rw>0&&rh>0)parts.push([rx,ry,rw,rh,c]);};
 add(x+1,y+1,Math.max(1,Math.floor(span*.63)),1,accent);if(height>=4)add(x+1,y+height-2,Math.max(1,Math.floor(span*.48)),1,p.ink);
 add(x+width-2,y+1,1,1,p.edge);if(width>=11)add(x+3,y+height-2,1,1,p.edge);
 const bands=1+idx%3;if(width>=12&&height>=5)for(let i=0;i<bands;i++)add(x+Math.min(width-3,5+i*3),y+2,1,Math.max(1,height-4),p.ink);
 return parts;
};
const machinedWeaponDrawBase=drawWeaponModel;
drawWeaponModel=function(id,x,y,dir,scale=1,angle=0,alpha=1){machinedWeaponDrawBase(id,x,y,dir,scale,angle,alpha);const w=WEAPONS.find(v=>v.id===id);if(!w||w.slot==='melee'||typeof player==='undefined'||!player||id!==weaponDef().id)return;
 const parts=weaponMachiningBase(id),body=weaponDetailRegion(parts);if(!body)return;const [rx,ry,rw,rh]=body,a=weaponAmmo[id];ctx.save();ctx.translate(x,y);ctx.scale(dir*scale,scale);ctx.rotate(angle);ctx.globalAlpha*=alpha;
 if(gunKick>0){const slide=Math.min(2,gunKick*9);rect(rx+1+slide,ry+1,Math.max(1,Math.min(rw-4,6)),1,'#f0e1b8');}
 if(a&&a.remaining>0&&a.duration>0){const t=1-a.remaining/a.duration,dip=Math.sin(t*Math.PI)*8,mx=rx+Math.min(rw-5,Math.max(1,rw*.3));ctx.globalAlpha*=.85;rect(mx,ry+rh-1+dip,4,6,'#273d4c');rect(mx+1,ry+rh+dip,2,3,t<.5?'#899da8':'#d1b880');rect(mx,ry+rh-1+dip,4,1,'#ced9d0');}
 ctx.restore();};

