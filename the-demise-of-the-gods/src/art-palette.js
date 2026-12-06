// 统一的美术语法。
//
// 场景底板是照片质感的油画，剧情插画原本是平涂的矢量图，两者像两种介质。
// 这里让插画改用同一批底板当背景，只在前面压一层逆光的剪影、一层贴地的雾
// 和一个暗角。于是每一幅剧情图都是"这部片子里的一个镜头"，而不是另一套画法。
//
// 所有 id 都带序号：同一页会同时插进好几张 SVG，重复的 id 会让浏览器取错渐变。

import { EMBEDDED_ART } from './scene-art.js';

export const ACT_ART={
  prologue:{haze:'#8fa19c',ink:'#050c12',glow:'#f7e7bd',accent:'#c9a86c',wash:'#16303a'},
  district:{haze:'#8d9a92',ink:'#050b10',glow:'#ffd79a',accent:'#d09a5a',wash:'#1a2b31'},
  covenant:{haze:'#b3bdb0',ink:'#060f13',glow:'#f4f0d8',accent:'#c8c9a9',wash:'#22343a'},
  fate:{haze:'#8e91a6',ink:'#05070e',glow:'#efe4c8',accent:'#a9a8c6',wash:'#1a2033'},
  dawn:{haze:'#a08070',ink:'#080406',glow:'#ffd59b',accent:'#e0a05c',wash:'#2a1a19'},
  finale:{haze:'#c2c6b4',ink:'#080e11',glow:'#fff6dc',accent:'#e8dcb4',wash:'#2b3538'},
};

export function actArt(act){return ACT_ART[act]||ACT_ART.prologue;}
export function plateUrl(id){return EMBEDDED_ART?.[id]||new URL('../assets/art/v2/'+id+'.jpg',import.meta.url).href;}

let seq=0;
const nextId=()=>'a'+(seq++);
// 章节插画偶尔要自己开渐变，同样得拿不重复的 id。
export const uid=()=>nextId();

// 每一幅剧情图的取景：同一张底板，换缩放和偏移，就是另一台机位。
export function plateFrame(id,{zoom=1.16,x=-80,y=-100,wash=.16,fog=.6,fogY=340}={}){
  const p=actArt(id),k=nextId();
  const back=`<defs>`
    +`<radialGradient id="${k}v" cx=".5" cy=".46" r=".8"><stop offset=".36" stop-color="${p.ink}" stop-opacity="0"/><stop offset=".78" stop-color="${p.ink}" stop-opacity=".3"/><stop offset="1" stop-color="${p.ink}" stop-opacity=".72"/></radialGradient>`
    +`<linearGradient id="${k}f" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${p.ink}" stop-opacity="0"/><stop offset=".5" stop-color="${p.ink}" stop-opacity="${fog}"/><stop offset="1" stop-color="${p.ink}" stop-opacity=".98"/></linearGradient>`
    +`<linearGradient id="${k}g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${p.ink}" stop-opacity=".82"/><stop offset="1" stop-color="${p.ink}"/></linearGradient>`
    +`<radialGradient id="${k}l"><stop stop-color="${p.glow}" stop-opacity=".8"/><stop offset=".42" stop-color="${p.glow}" stop-opacity=".26"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>`
  +`</defs>`
  +`<image href="${plateUrl(id)}" x="${x}" y="${y}" width="${1200*zoom}" height="${700*zoom}" preserveAspectRatio="xMidYMid slice"/>`
  +`<rect width="1200" height="700" fill="${p.wash}" opacity="${wash}"/>`
  +`<rect y="${fogY}" width="1200" height="${700-fogY}" fill="url(#${k}f)"/>`;
  return {back,over:`<rect width="1200" height="700" fill="url(#${k}v)"/>`,k};
}

// 逆光剪影。形体沿用游戏里那套斗篷人，只是把颜色压成一个墨点，
// 再在右侧描一道很淡的边光——这是全片唯一的光源方向。
export function silhouette(x,y,h,{kind='traveler',staff=false,flip=false,rim}={}){
  const s=h/112,id=nextId(),ink='#050b10',edge=rim||'#f2ddab';
  const hood=kind==='king'?'M-19-112Q0-137 20-112L17-91H-17Z':'M-19-112Q0-137 20-112L17-91H-17Z';
  const body='M-34-4L-26-85Q0-109 25-83L35-4Z';
  const tool=staff?'<path d="M33-57L46-85L50 0" fill="none" stroke="#050b10" stroke-width="6"/>':'';
  const crown=kind==='king'?'<path d="M-18-120l-9-26 15 12 12-20 12 20 15-12-9 26Z" fill="#050b10"/>':'';
  return `<g transform="translate(${x} ${y}) scale(${flip?-s:s} ${s})">`
    +`<ellipse cx="4" cy="1" rx="42" ry="5" fill="#03080c" opacity=".45"/>`
    +`<clipPath id="${id}"><rect x="6" y="-170" width="90" height="190"/></clipPath>`
    +`<path d="M-16-12L-22 0M13-12L19 0" stroke="${ink}" stroke-width="14"/>`
    +`<path d="${body}" fill="${ink}"/>`
    +`<path d="M-19-72L-39-25M22-73L40-49" stroke="${ink}" stroke-width="13" stroke-linecap="round"/>`
    +`<path d="${hood}" fill="${ink}"/>`
    +crown+tool
    +`<g clip-path="url(#${id})" fill="none" stroke="${edge}" stroke-linecap="round">`
      +`<path d="M35-4C35-30 32-60 25-83" stroke-opacity=".09" stroke-width="4"/>`
      +`<path d="M35-4C35-30 32-60 25-83" stroke-opacity=".22" stroke-width="1.5"/>`
      +`<path d="M25-83Q14-96 4-99" stroke-opacity=".12" stroke-width="1.4"/>`
      +`<path d="M22-73L40-49" stroke-opacity=".1" stroke-width="1.4"/>`
    +`</g></g>`;
}

// 一条压在前景的地面线：边缘有一道几乎看不见的反光，人才站得住。
export function groundBand(d,act,{opacity=.94}={}){
  const p=actArt(act);
  return `<path d="${d}" fill="${p.ink}" opacity="${opacity}"/>`
    +`<path d="${d}" fill="none" stroke="${p.haze}" stroke-opacity=".09" stroke-width="1.4"/>`;
}

// 一团光。用真正的径向渐变，而不是几层同心圆——后者会露出圆环。
export function glowAt(x,y,r,act,opacity=.55){
  const p=actArt(act),k=nextId();
  return `<defs><radialGradient id="${k}">`
      +`<stop stop-color="${p.glow}" stop-opacity="${opacity}"/>`
      +`<stop offset=".38" stop-color="${p.glow}" stop-opacity="${opacity*.3}"/>`
      +`<stop offset="1" stop-color="${p.glow}" stop-opacity="0"/>`
    +`</radialGradient></defs>`
    +`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${k})"/>`;
}

export function ringAt(x,y,r,act,opacity=.3){
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${actArt(act).accent}" stroke-opacity="${opacity}" stroke-width="1.6"/>`;
}

export function cornerMarks(act){
  return `<path d="M18 75V18h70M1182 625v57h-70" fill="none" stroke="${actArt(act).accent}" stroke-opacity=".42"/>`;
}
