import { STORY_PANELS, storyArt } from './story.js';
import { FATE_STORY } from './story-fate.js';
import { DAWN_STORY } from './story-dawn.js';
import { FINALE_STORY } from './story-finale.js';
import { endingIllustration } from './ending-media.js';
import { plateFrame, silhouette, groundBand, glowAt, ringAt, cornerMarks, actArt, uid } from './art-palette.js';

// 每个已发布章节都要有 opening / ending。世界真相只在对应进度显示。
export const CHAPTER_STORIES={
  finale:FINALE_STORY,
  fate:FATE_STORY,
  dawn:DAWN_STORY,
  "prologue": {
    "opening": STORY_PANELS,
    "ending": [
      {
        "kicker": "PROLOGUE / SEVEN GODLOCKS",
        "title": "六道神锁，\n封住长夜。",
        "body": "烬把神心送近门缝，火亮了一些，门却没有动。\n弥娅读过锁痕：太阳锁已断，其余六道仍完整，连着门后的祭道。侧边那条裂缝刚够人通过。",
        "quote": "弥娅：「先去解锁。第一道在河边。」",
        "art": "godlocks"
      },
      {
        "kicker": "NEXT / THE NAMELESS QUARTER",
        "title": "余火深处，\n还有人未归。",
        "body": "烬俯身再听，那声音近得像就在掌心，却没有回答自己的名字。\n弥娅在河边见过三个还没撤离的人。他们挡在灰潮前，也在去道路锁的那条路上。",
        "quote": "余火中的声音：「别让他们……再成为神。」",
        "art": "plates"
      }
    ]
  },
  "district": {
    "opening": [
      {
        "kicker": "ACT I / THE NAMELESS QUARTER",
        "title": "失名之地，\n灯火未绝。",
        "body": "烬随弥娅穿过裂缝。旧地图上找不到国名，街边的窗里却仍有人影。\n弥娅停在一块空白门牌前，叫了一声韩蕙。屋里应了。",
        "quote": "弥娅：「是这里。先接她去河边。」",
        "art": "street"
      },
      {
        "kicker": "THREE NAMES / THREE LIVES",
        "title": "三枚名字，\n一条归路。",
        "body": "韩蕙收药，常晚守钟，岑渡留在渡口。烬跟着弥娅读过三枚名字牌，把路线记住。\n接上韩蕙后，弥娅先去桥头查看道路锁；烬继续到钟楼和渡口接人。",
        "quote": "烬：「把人接齐，我们一起过河。」",
        "art": "plates"
      },
      {
        "kicker": "THE ROAD LOCK",
        "title": "河吞旧岸，\n桥待故人。",
        "body": "从街尾能看见河面和断桥。渡口仍有船影，烬打算先去看看。\n道路锁就在北岸。要找回门后的记忆，先得让这几个人和自己都过河。",
        "quote": "弥娅：「铜片带好。见到岑渡，叫他等一等。」",
        "art": "bridge"
      }
    ],
    "ending": [
      {
        "kicker": "THE FIRST LOCK / ROAD",
        "title": "名字越过河流。",
        "body": "军官退到桥边。烬把神心送到道路锁前，火沿刻纹转了一圈，铜环裂开。\n弥娅数过剩下的锁，六道中已解一道。韩蕙、常晚和岑渡在对岸叫着彼此，桥没有再消失。",
        "quote": "弥娅：「还剩五道。火里……有声音。」",
        "art": "roadlock"
      },
      {
        "kicker": "ONE NIGHT / ONE PROMISE",
        "title": "天亮以后，\n他就能回家。",
        "body": "烬在火里看见一个孩子。有人替他写下约定：只守一夜，天亮就回来。\n后来，又有人求他等庄稼、等过冬。烬看着同一张脸渐渐长大，始终没走出火。",
        "quote": "孩子：「我母亲还在家里等。」",
        "art": "song"
      },
      {
        "kicker": "THE CHILD WAS THE SUN",
        "title": "火里的孩子，\n就是太阳神。",
        "body": "记忆中的人戴上太阳冠，掌心的孩子轻声说：“他们后来叫我太阳神。”\n烬这才认出那是同一张脸。孩子记得一夜的约定，也记得母亲。他怎么死去的，火里没有出现。",
        "quote": "余火：「她说，天亮就能回来。」",
        "art": "revelation"
      }
    ]
  },
  "covenant": {
    "opening": [
      {
        "kicker": "ACT II / THE MISSING CLAUSES",
        "title": "旧契蒙尘，\n新账未休。",
        "body": "北岸的灯有人接着照料，烬仍想找回自己的名字。可他一直记着街上的欠单，和岑渡想不起的那张脸。\n弥娅指向三域祭道：风、潮汐、丰收的旧契约都存放在那里。",
        "quote": "烬：「去看看。现在这些规矩，总得有个来处。」",
        "art": "windarchive"
      },
      {
        "kicker": "WIND / TIDES / HARVEST",
        "title": "风过海堤，\n种子待春。",
        "body": "旧地图画到粮仓背后的封门为止。那里的三条链，既连着神锁，也锁着领还记忆的通道。\n弥娅翻过地图，让烬看退潮时能走的石路。运粮栈道缺了木板，到了那里还得小心落脚。",
        "quote": "弥娅：「风坡旧祠有抄本。先去那里。」",
        "art": "threecontracts"
      }
    ],
    "ending": [
      {
        "kicker": "FOUR OF SIX / MEMORIES RETURN",
        "title": "她想起了\n女儿扎辫子的样子。",
        "body": "三锁已解，六道中累计解开四道。领还通道打开，弥娅按册请人领回祖先的部分记忆。\n老妇人也想起来一点，握着欠单说了很久。烬没有催她。照料者留下守种子，名字仍留在册上。",
        "quote": "烬：「至少这份账，别再收了。」",
        "art": "openexit"
      },
      {
        "kicker": "A MARK / AN UNKNOWN PAST",
        "title": "这道缺口，\n一寸不差。",
        "body": "断链扯下铁板，烬把剑贴进门上旧痕，每一处缺口都对上了。弥娅问他记不记得，烬答不上来。\n手却自己握紧了剑。照料者说封门记录在命运域；两人决定去查。还剩命运、安眠两锁。",
        "quote": "弥娅：「我们去找记录。你别把剑收起来。」",
        "art": "swordmark"
      }
    ]
  }
};
// 幕间只读剧情，不注册成模拟关卡。
export const INTERMISSION_PANELS=[
  {
    "kicker": "INTERMISSION / SEVEN NIGHTS",
    "title": "军令下面，\n还有一张配给表。",
    "body": "陆承带他们走进收容所。靠窗床上的孩子是他女儿，杯里的水结着冰。\n他摊开配给表，给烬指粮煤和人数：只够七夜。折回配给表以后，他又看了一眼床上的孩子。",
    "quote": "陆承：「我也想问王要拿什么去烧。可她先得过今晚。」",
    "art": "supplies"
  },
  {
    "kicker": "A SMALL FLAME",
    "title": "先烧一碗热水。",
    "body": "烬把空灯托近神心，问孩子能不能分一点火。岑渡拨开灯芯，韩蕙把药碗放上炉。\n火落进灯里，掌心仍亮着。常晚添了煤，等水慢慢热起来。",
    "quote": "烬：「只给这张床就好。你试试。」",
    "art": "littlefire"
  },
  {
    "kicker": "A SHIFT / MANY HANDS",
    "title": "灯亮着。\n门外还没有天亮。",
    "body": "孩子喝下半碗水。韩蕙留下守床，常晚列夜班，岑渡去修炭车。烬看着住户接过煤铲。\n陆承仍带军令回去。他会说这盏灯救了人，可一间暖屋还回答不了整座城的寒夜。",
    "quote": "常晚：「下一班谁接，写在这里。别又漏了。」",
    "art": "shelter"
  },
  {
    "kicker": "A NAME / BEFORE THE CROWN",
    "title": "阿昼。",
    "body": "弥娅问孩子，要把什么名字刻在灯架上。烬听见他讲母亲叫他回家吃饭，声音比桥上轻了些。\n铜片刻好后，孩子念了一遍。像很久没人再这样叫过他。",
    "quote": "余火：「她叫我阿昼。」",
    "art": "littlefire"
  },
  {
    "kicker": "NEXT / THREE DOMAINS",
    "title": "北面的祭道，\n风声没停。",
    "body": "夜班有人接了。弥娅收起名册，问烬还走不走。他把神心托稳，望向北面的祭道。\n门后或许能找回自己。可在那之前，他想查清神殿为何一直在收。",
    "quote": "烬：「走。先去看原契。」",
    "art": "windroad"
  }
];

function scenePerson(x,y,color,kind='traveler',scale=1){
  if(kind==='elder')return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-25-8L-31 0M10-8L15 0" stroke="#25343a" stroke-width="12"/><path d="M-40-4L-36-72Q-25-101 0-87L25-8Z" fill="#7d8374"/><path d="M-34-77Q-47-97-31-118Q-7-132 9-111L3-84Z" fill="#9a9d90"/><path d="M-30-110Q-12-121 1-106L-2-92L-21-93Z" fill="#c4b695"/><path d="M-30-68L-10-36L20-49" stroke="#7d8374" stroke-width="13" fill="none"/><rect x="-5" y="-56" width="27" height="36" fill="#c4b28a" transform="rotate(12)"/><path d="M1-46L14-44M-1-37L12-35" stroke="#77674f" stroke-width="2"/><path d="M-30-18Q-8-5 14-12" stroke="#a5aa94" stroke-width="3" fill="none"/></g>`;

  const hood=kind==='bell'?'M-22-118Q0-149 22-118L17-91H-18Z':'M-19-112Q0-137 20-112L17-91H-17Z';
  const tool=kind==='mia'?'<path d="M33-57L46-85L50 0" fill="none" stroke="#bcae85" stroke-width="5"/><path d="M-17-111H17" stroke="#e4d8b5" stroke-width="6"/><rect x="-35" y="-53" width="19" height="28" fill="#b59562"/>':kind==='ferry'?'<path d="M39-5L64-175" stroke="#9f9476" stroke-width="7"/>':kind==='healer'?'<path d="M17-63Q42-40 57-63" fill="#b7a47d" stroke="#d0be94" stroke-width="3"/>':'';
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-16-12L-22 0M13-12L19 0" stroke="#14272d" stroke-width="14"/><path d="M-34-4L-26-85Q0-109 25-83L35-4Z" fill="${color}"/><path d="M-19-72L-39-25M22-73L40-49" stroke="${color}" stroke-width="13" stroke-linecap="round"/><path d="${hood}" fill="#3e5153"/><path d="M-12-111L14-111L11-97H-10Z" fill="#bba98a"/><path d="M-5-102L7-102" stroke="#293f43" stroke-width="2"/>${tool}<path d="M-11-77L-8-17" stroke="#d2b477" stroke-opacity=".22" stroke-width="3"/></g>`;
}


export function encounterKind(scene,page){
  if(page.speaker==='弥娅')return 'mia';
  if(page.speaker==='烬')return 'jin';
  if(page.speaker==='老妇人')return 'elder';
  if(page.speaker==='太阳')return 'sun';
  if(page.speaker==='城中人')return 'villager';
  // 第四幕：王与守卫都要能一眼与同行者区分开。
  if(page.speaker==='执炬王')return 'king';
  if(scene.kind==='bridge')return {韩蕙:'healer',岑渡:'ferry',常晚:'bell'}[page.speaker]||'bridge';
  return scene.kind;
}

export function encounterPortrait(kind){
  if(kind==='sun')return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="90" cy="90" r="73" fill="none" stroke="#ccb97f" opacity=".6"/><path d="M26 229L37 123L90 108L143 123L156 229Z" fill="#9b9169"/><path d="M66 113L58 70L90 56L122 76L112 115Z" fill="#baa87c"/><path d="M61 77L47 29L70 43L86 10L105 43L131 28L119 77Z" fill="#baab79"/><path d="M70 87l13 4M97 91l13-5M83 105h15" stroke="#514f3b" stroke-width="3"/><path d="M90 132V229" stroke="#dfca8f" stroke-opacity=".6" stroke-width="3"/></svg>`;
  // visual-kit 概念图的兜帽和旧金轮廓，用本项目的暗红披风重绘为原生 SVG。
  if(kind==='jin')return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="89" cy="106" r="70" fill="none" stroke="#bda773" opacity=".35"/><path d="M29 226L39 120L75 94L129 119L151 226Z" fill="#844d44"/><path d="M57 119L58 219H117L124 125L94 106Z" fill="#223b42"/><path d="M49 100L58 52L87 31L122 64L129 103L97 123Z" fill="#1e343c" stroke="#b49b69" stroke-width="3"/><path d="M66 72L88 56L110 77L100 103L77 100Z" fill="#5f7976"/><path d="M71 77L83 80M93 81L104 78" stroke="#213239" stroke-width="3"/><path d="M64 128L72 163M114 130L108 166" stroke="#b59c69" stroke-width="3"/><path d="M48 143L28 202M124 143L137 172" stroke="#844d44" stroke-width="14" stroke-linecap="round"/><path d="M133 175L155 164" stroke="#b8aa85" stroke-width="9"/><path d="M150 161Q136 141 153 125Q152 141 163 147Q171 159 157 165Z" fill="#e9c181"/><path d="M40 227H142" stroke="#b49b69" stroke-opacity=".45"/></svg>`;
  if(kind==='elder')return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="90" cy="103" r="70" fill="none" stroke="#a4b49e" opacity=".35"/>${scenePerson(98,232,'#7d8374','elder',1.54)}</svg>`;

  if(kind==='lamp')return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="90" cy="130" r="72" fill="#ddb675" opacity=".09"/><path d="M45 213V83H135V213Z" fill="#233b40" stroke="#a99d73" stroke-width="4"/><path d="M32 83L90 51L148 83M90 51V28" fill="none" stroke="#a99d73" stroke-width="4"/><path d="M65 194Q48 148 88 104Q76 143 108 159Q130 180 115 194Z" fill="#e9c080"/><path d="M75 195Q63 169 88 142Q87 169 102 176V195Z" fill="#fff0b3"/></svg>`;
  if(kind==='father')return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="90" cy="103" r="70" fill="none" stroke="#adbdaf" opacity=".35"/>${scenePerson(90,242,'#536773','father',1.45)}<path d="M103 130L123 140L114 207L97 199Z" fill="#a65e52"/><rect x="45" y="167" width="34" height="48" fill="#c6b58b"/></svg>`;
  // 执炬王：已经半个身子是光。轮廓要有"尚未成形的太阳"的观感，
  // 所以头冠上留一圈火，而不是画一张人脸。
  if(kind==='king')return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="90" cy="104" r="76" fill="url(#sceneFire)" opacity=".55"/><circle cx="90" cy="92" r="66" fill="none" stroke="#e6c884" opacity=".5"/><path d="M28 228L40 122L84 96L140 120L154 228Z" fill="#6f5836"/><path d="M56 120L60 214H124L128 126L92 108Z" fill="#2a3138"/><path d="M52 100L58 54L90 30L124 58L128 102L96 120Z" fill="#8a6c3e" stroke="#e0c184" stroke-width="3"/><path d="M58 48L44 6L70 26L90 -2L110 26L138 2L124 50Z" fill="#e9c181"/><path d="M66 76L80 80M100 81L114 78" stroke="#382f21" stroke-width="4"/><path d="M78 100H102" stroke="#efe0b6" stroke-width="3"/><path d="M136 140L160 196" stroke="#c8a765" stroke-width="11" stroke-linecap="round"/><path d="M40 228H144" stroke="#e0c184" stroke-opacity=".5"/></svg>`;
  // 城里的普通人（守夜人、被记名的人）：刻意朴素，与大人物拉开距离。
  if(kind==='townsfolk')return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="90" cy="103" r="70" fill="none" stroke="#a9b3a4" opacity=".3"/>${scenePerson(90,242,'#7e8879','townsfolk',1.45)}<path d="M24 226H156" stroke="#a9b3a4" opacity=".45"/></svg>`;
  const colors={jin:'#80463f',mia:'#526d68',granary:'#7a805d',healer:'#667267',bell:'#5c6379',ferry:'#776751',bridge:'#80584b',warden:'#4a5560'};
  // 追索军官不用同行者的剪影：他更高、有甲胄和赤色披带，
  // 玩家一眼就要认出"这个人和前面三个不是一类"。
  if(kind==='warden'){
    return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="90" cy="103" r="70" fill="none" stroke="#bba474" opacity=".35"/>
      <path d="M32 226L38 118H142L148 226Z" fill="#3b444d"/>
      <path d="M116 124L140 134L112 196L88 186Z" fill="#8a4640"/>
      <path d="M33 128L74 104L124 112L112 132Z" fill="#555f66"/>
      <path d="M62 112V60L90 36L118 58V110Z" fill="#2f3a44"/>
      <path d="M70 76H110" stroke="#e0b781" stroke-width="5"/>
      <path d="M126 148L148 204" stroke="#3d4750" stroke-width="10" stroke-linecap="round"/>
      <path d="M24 226H156" stroke="#bba474" opacity=".5"/></svg>`;
  }
  return `<svg viewBox="0 0 180 240" aria-hidden="true"><circle cx="90" cy="103" r="70" fill="none" stroke="#bba474" opacity=".35"/>${scenePerson(90,242,colors[kind]||colors.bridge,kind,1.45)}<path d="M24 226H156" stroke="#bba474" opacity=".5"/></svg>`;
}

// ── 统一的美术语汇 ───────────────────────────────────────────────
// 每一幅章节插画都是"同一部片子的一个镜头"：底板是这一幕自己的场景图，
// 前面压一层逆光剪影、一条贴地的暗带、一层暗角。这样它和世界画面同源，
// 不再是另一套平涂的矢量画。
const FAMILY={prologue:'prologue',district:'district',intermission:'district',covenant:'covenant',fate:'fate',dawn:'dawn',finale:'finale'};

// 每幕几台机位。同一张底板的缩放和偏移不同，就是不同景别。
const CAM={
  prologue:[{zoom:1.18,x:-90,y:-110,wash:.16,fog:.52,fogY:382},{zoom:1.44,x:-430,y:-210,wash:.22,fog:.56,fogY:352},{zoom:1.32,x:-150,y:-170,wash:.18,fog:.5,fogY:392}],
  district:[{zoom:1.22,x:-140,y:-130,wash:.18,fog:.52,fogY:384},{zoom:1.5,x:-330,y:-250,wash:.26,fog:.56,fogY:356},{zoom:1.34,x:-520,y:-140,wash:.2,fog:.5,fogY:392},{zoom:1.66,x:-210,y:-330,wash:.3,fog:.58,fogY:344}],
  covenant:[{zoom:1.24,x:-200,y:-150,wash:.2,fog:.54,fogY:376},{zoom:1.46,x:-60,y:-260,wash:.24,fog:.56,fogY:354},{zoom:1.6,x:-460,y:-200,wash:.28,fog:.58,fogY:344}],
  fate:[{zoom:1.26,x:-260,y:-120,wash:.22,fog:.54,fogY:378},{zoom:1.52,x:-120,y:-280,wash:.26,fog:.56,fogY:352},{zoom:1.68,x:-480,y:-240,wash:.3,fog:.58,fogY:342}],
  dawn:[{zoom:1.2,x:-100,y:-140,wash:.2,fog:.52,fogY:386},{zoom:1.46,x:-380,y:-230,wash:.26,fog:.56,fogY:356},{zoom:1.62,x:-160,y:-300,wash:.3,fog:.58,fogY:344}],
  finale:[{zoom:1.16,x:-70,y:-100,wash:.16,fog:.5,fogY:390},{zoom:1.4,x:-420,y:-190,wash:.24,fog:.54,fogY:356},{zoom:1.58,x:-180,y:-280,wash:.28,fog:.56,fogY:346}],
};


// 地面：每幅画的坡线不一样，构图才不会像同一张底片反复冲洗。
function ground(f,i,{y=646,amp=18}={}){
  const r=k=>{const v=Math.sin((i+1)*12.9898+k*78.233)*43758.5453;return v-Math.floor(v);};
  let d=`M0 ${y}`;
  for(let k=1;k<6;k++)d+=`L${k*200} ${Math.round(y+(r(k)-.5)*amp*2)}`;
  d+=`L1200 ${y+6}V700H0Z`;
  return groundBand(d,f);
}

// 河面：上缘要化开，不能是一条平直的色带，否则像贴上去的纸。
function river(f,y,opacity=.55){
  const p=actArt(f),g=uid();
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">`
      +`<stop stop-color="${p.ink}" stop-opacity="0"/>`
      +`<stop offset=".18" stop-color="${p.ink}" stop-opacity="${opacity}"/>`
      +`<stop offset="1" stop-color="${p.ink}" stop-opacity="${Math.min(.95,opacity+.16)}"/>`
    +`</linearGradient></defs>`
    +`<rect y="${y-26}" width="1200" height="${726-y}" fill="url(#${g})"/>`
    +Array.from({length:4},(_,k)=>`<path d="M${90+k*120} ${y+26+k*22}q${110+k*12} -9 ${210+k*14} 0" fill="none" stroke="${p.haze}" stroke-opacity="${.12-k*.022}" stroke-width="1.4"/>`).join('');
}

function deck(f,y){
  const p=actArt(f);
  return `<path d="M-20 ${y+26}V${y}Q300 ${y-46} 618 ${y-10}Q940 ${y-52} 1220 ${y}V${y+26}Q940 ${y-26} 618 ${y+14}Q300 ${y-22} -20 ${y+26}Z" fill="${p.ink}" fill-opacity=".9"/>`
    +`<path d="M-20 ${y-2}Q300 ${y-48} 618 ${y-12}Q940 ${y-54} 1220 ${y-2}" fill="none" stroke="${p.haze}" stroke-opacity=".2" stroke-width="1.6"/>`
    +`<path d="M-20 ${y+22}Q300 ${y-2} 618 ${y+12}Q940 ${y-24} 1220 ${y+22}" fill="none" stroke="${p.ink}" stroke-opacity=".5" stroke-width="12"/>`;
}

// 屋：留一点透明度，底板上的屋脊、灯窗还能透出来，才不会变成黑色剪纸。
// 檐口比墙宽出一点，屋顶才不像一个尖顶帐篷。
function house(x,base,w,h,f,{lit=.5}={}){
  const p=actArt(f),r=base-h,peak=r-w*.5,e=w*.07;
  const win=(wx,wy,ww,wh)=>`<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="${p.glow}" opacity="${lit*.42}"/>`
    +`<path d="M${wx+ww/2} ${wy}V${wy+wh}" stroke="${p.ink}" stroke-opacity=".55" stroke-width="1.2"/>`;
  return `<path d="M${x} ${base}V${r}H${x+w}V${base}Z" fill="${p.ink}" fill-opacity=".88"/>`
    +`<path d="M${x-e} ${r}L${x+w/2} ${peak}L${x+w+e} ${r}Z" fill="${p.ink}" fill-opacity=".95"/>`
    +`<path d="M${x-e} ${r}L${x+w/2} ${peak}L${x+w+e} ${r}" fill="none" stroke="${p.haze}" stroke-opacity=".2" stroke-width="1.6"/>`
    +`<path d="M${x-e} ${r}H${x+w+e}" stroke="${p.haze}" stroke-opacity=".26" stroke-width="1.8"/>`
    +win(x+w*.16,base-h*.44,w*.17,h*.16)
    +win(x+w*.56,base-h*.44,w*.17,h*.16)
    +win(x+w*.36,r+h*.12,w*.2,h*.13)
    +`<path d="M${x} ${base-h*.2}H${x+w}" stroke="${p.haze}" stroke-opacity=".08" stroke-width="1.2"/>`;
}

// 门洞：门本身几乎全黑，靠门缝的一线光、门框的边缘光和两道石缝被认出来。
function arch(x,base,w,top,f,{light=.32,mass=.97}={}){
  const p=actArt(f),c=x+w/2,g=uid();
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">`
      +`<stop stop-color="${p.ink}" stop-opacity="${mass*.9}"/>`
      +`<stop offset="1" stop-color="${p.ink}" stop-opacity="${mass}"/>`
    +`</linearGradient></defs>`
    +`<path d="M${x} ${base}V${top+w*.52}Q${c} ${top-w*.2} ${x+w} ${top+w*.52}V${base}Z" fill="url(#${g})"/>`
    +`<path d="M${x} ${base}V${top+w*.52}Q${c} ${top-w*.2} ${x+w} ${top+w*.52}" fill="none" stroke="${p.haze}" stroke-opacity=".28" stroke-width="2.2"/>`
    +`<path d="M${x+10} ${base}V${top+w*.55}Q${c} ${top-w*.12} ${x+w-12} ${top+w*.55}" fill="none" stroke="${p.glow}" stroke-opacity="${light*.2}" stroke-width="1.4"/>`
    +`<path d="M${x} ${top+w*.92}H${x+w}M${x} ${base-34}H${x+w}" stroke="${p.haze}" stroke-opacity=".14" stroke-width="1.6"/>`
    +`<path d="M${c} ${top+w*.34}V${base}" stroke="${p.glow}" stroke-opacity="${light}" stroke-width="2.6"/>`
    +`<path d="M${c} ${top+w*.7}V${base-40}" stroke="${p.glow}" stroke-opacity="${light*.35}" stroke-width="9"/>`;
}

// 铜片：暗铜底、暖字，二指宽的一线高光。挂绳必须画，否则像悬空的卡片。
function plaque(x,y,rot,text,f,s=1){
  const p=actArt(f),g=uid();
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">`
    +`<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">`
      +`<stop stop-color="#3b3426" stop-opacity=".97"/><stop offset=".42" stop-color="#231f18" stop-opacity=".97"/><stop offset="1" stop-color="#141613" stop-opacity=".98"/>`
    +`</linearGradient></defs>`
    +`<path d="M0 ${-y-10}V-98" stroke="${p.accent}" stroke-opacity=".5" stroke-width="1.8"/>`
    +`<circle cx="0" cy="-100" r="3.4" fill="${p.accent}" opacity=".55"/>`
    +`<rect x="-46" y="-80" width="92" height="152" rx="2" fill="url(#${g})" stroke="${p.accent}" stroke-opacity=".7" stroke-width="1.8"/>`
    +`<rect x="-40" y="-74" width="80" height="140" fill="none" stroke="${p.accent}" stroke-opacity=".24"/>`
    +`<path d="M-46-66H46" stroke="${p.accent}" stroke-opacity=".38" stroke-width="1.4"/>`
    +`<path d="M46-70V62" stroke="${p.glow}" stroke-opacity=".2" stroke-width="2"/>`
    +`<path d="M-46 62L46-70" stroke="#fff8e0" stroke-opacity=".035" stroke-width="24"/>`
    +`<text y="-2" fill="${p.glow}" fill-opacity=".9" text-anchor="middle" font-family="serif" font-size="24">${text}</text>`
    +`</g>`;
}

function sheet(x,y,rot,f,{w=132,h=172,lines=7}={}){
  const p=actArt(f);
  let a=`<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="#171d1e" fill-opacity=".95" stroke="${p.accent}" stroke-opacity=".48" stroke-width="1.6"/>`;
  for(let k=0;k<lines;k++)a+=`<path d="M${-w/2+16} ${-h/2+26+k*20}h${k%3===2?w*.42:w*.62}" stroke="${p.glow}" stroke-opacity=".18" stroke-width="2"/>`;
  return a+`<path d="M${w/2} ${-h/2+8}V${h/2-8}" stroke="${p.glow}" stroke-opacity=".14" stroke-width="2"/></g>`;
}

// 石门：两根门柱、一条过梁，中间是空的。分成部件之后就不会读成一块黑色剪纸。
function doorway(x,base,w,top,f,{open=.24}={}){
  const p=actArt(f),j=w*.16,lint=24,g=uid(),iw=w-2*j,c=x+w/2;
  let a=`<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">`
      +`<stop stop-color="${p.ink}" stop-opacity=".7"/><stop offset="1" stop-color="${p.ink}" stop-opacity=".97"/>`
    +`</linearGradient></defs>`;
  a+=`<rect x="${x+j}" y="${top+lint}" width="${iw}" height="${base-top-lint}" fill="url(#${g})"/>`;
  if(open>0){
    a+=`<rect x="${x+j}" y="${top+lint}" width="${iw}" height="${base-top-lint}" fill="${p.glow}" opacity="${(open*.3).toFixed(2)}"/>`;
    a+=`<rect x="${c}" y="${top+lint}" width="${iw/2}" height="${base-top-lint}" fill="${p.glow}" opacity="${(open*.42).toFixed(2)}"/>`;
  }
  a+=`<rect x="${x}" y="${top}" width="${j}" height="${base-top}" fill="${p.ink}" fill-opacity=".96"/>`
    +`<rect x="${x+w-j}" y="${top}" width="${j}" height="${base-top}" fill="${p.ink}" fill-opacity=".96"/>`
    +`<rect x="${x-lint*.4}" y="${top}" width="${w+lint*.8}" height="${lint}" fill="${p.ink}" fill-opacity=".98"/>`;
  a+=`<path d="M${x-lint*.4} ${top}H${x+w+lint*.4}" stroke="${p.haze}" stroke-opacity=".32" stroke-width="2"/>`
    +`<path d="M${x+j} ${top+lint}H${x+w-j}" stroke="${p.haze}" stroke-opacity=".18" stroke-width="1.4"/>`
    +`<path d="M${x+j} ${top+lint}V${base}M${x+w-j} ${top+lint}V${base}" stroke="${p.haze}" stroke-opacity=".15" stroke-width="1.4"/>`
    +`<path d="M${x+j} ${top+lint}V${base}" stroke="${p.glow}" stroke-opacity="${open}" stroke-width="2.6"/>`
    +`<path d="M${x+w-j} ${top+lint}V${base}" stroke="${p.glow}" stroke-opacity="${(open*.3).toFixed(2)}" stroke-width="1.6"/>`;
  for(let k=1;k<4;k++)a+=`<path d="M${x} ${top+k*(base-top)/4}H${x+j}M${x+w-j} ${top+k*(base-top)/4}H${x+w}" stroke="${p.haze}" stroke-opacity=".07" stroke-width="1"/>`;
  for(let k=0;k<3;k++){const sw=w+j*2+k*30;a+=`<path d="M${c-sw/2} ${base+k*11}h${sw}" stroke="${p.haze}" stroke-opacity="${(.1-k*.025).toFixed(3)}" stroke-width="3"/>`;}
  return a;
}

// 剑：剑尖插进地里，剑柄朝上。斜二十六度、护手带点弧，才不会被看成十字。
function swordAt(x,y,s,f,{kneel=false}={}){
  const p=actArt(f),g=uid();
  let a=`<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0">`
      +`<stop stop-color="${p.ink}" stop-opacity=".98"/><stop offset=".6" stop-color="${p.ink}"/>`
      +`<stop offset="1" stop-color="${p.haze}" stop-opacity=".5"/></linearGradient></defs>`;
  a+=`<g transform="translate(${x} ${y}) rotate(-26) scale(${s})">`;
  a+=`<path d="M-11-340h22l6 310-17 44-17-44Z" fill="url(#${g})"/>`;
  a+=`<path d="M11-336l5 302-14 40" fill="none" stroke="${p.glow}" stroke-opacity=".34" stroke-width="2"/>`;
  a+=`<path d="M0-326V-20" stroke="${p.glow}" stroke-opacity=".1" stroke-width="2"/>`;
  a+=`<path d="M-72-344Q0-368 72-344L66-328Q0-352 -66-328Z" fill="${p.ink}"/>`;
  a+=`<path d="M-72-344Q0-368 72-344" fill="none" stroke="${p.haze}" stroke-opacity=".32" stroke-width="2"/>`;
  a+=`<path d="M-8-362h16v46h-16Z" fill="${p.ink}"/>`;
  for(let k=0;k<4;k++)a+=`<path d="M-8 ${-354+k*12}h16" stroke="${p.haze}" stroke-opacity=".15" stroke-width="1.6"/>`;
  a+=`<circle cx="0" cy="-372" r="11" fill="${p.ink}" stroke="${p.haze}" stroke-opacity=".28" stroke-width="1.8"/>`;
  a+=`</g>`;
  if(kneel)a+=silhouette(x-186,y-6,140,{});
  return a;
}

// 王座：三级台基，一把直靠背的椅子。横向的扶手和座面给出"坐具"的比例。
function throneAt(cx,base,f,{w=200}={}){
  const p=actArt(f);
  let a='';
  for(let s=0;s<3;s++){
    const bw=w*2.1+s*118,y=base-s*26;
    a+=`<path d="M${cx-bw/2} ${y}h${bw}v28h${-bw}Z" fill="${p.ink}" fill-opacity="${(.74+s*.07).toFixed(2)}"/>`
      +`<path d="M${cx-bw/2} ${y}h${bw}" stroke="${p.haze}" stroke-opacity="${(.1+s*.05).toFixed(2)}" stroke-width="2"/>`;
  }
  const b=base-58,seat=26,bt=b-168,bw=w*.46;
  a+=`<rect x="${cx-bw/2}" y="${bt}" width="${bw}" height="${b-bt}" fill="${p.ink}"/>`;
  a+=`<path d="M${cx-bw/2} ${bt}l-12-28 22 8 12-34 12 34 22-8-12 28Z" fill="${p.ink}"/>`;
  a+=`<path d="M${cx-bw/2} ${bt}h${bw}" stroke="${p.haze}" stroke-opacity=".26" stroke-width="2"/>`
    +`<path d="M${cx-bw/2} ${bt}V${b}" stroke="${p.haze}" stroke-opacity=".14" stroke-width="1.6"/>`;
  a+=`<rect x="${cx-w/2}" y="${b-seat}" width="${w}" height="${seat}" fill="${p.ink}"/>`
    +`<path d="M${cx-w/2} ${b-seat}h${w}" stroke="${p.haze}" stroke-opacity=".2" stroke-width="2"/>`;
  a+=`<rect x="${cx-w/2}" y="${b-seat-66}" width="15" height="66" fill="${p.ink}"/>`
    +`<rect x="${cx+w/2-15}" y="${b-seat-66}" width="15" height="66" fill="${p.ink}"/>`
    +`<rect x="${cx-w/2-9}" y="${b-seat-72}" width="${w+18}" height="10" fill="${p.ink}"/>`
    +`<path d="M${cx-w/2-9} ${b-seat-72}h${w+18}" stroke="${p.haze}" stroke-opacity=".18" stroke-width="1.4"/>`;
  a+=`<rect x="${cx-w/2+10}" y="${b-6}" width="18" height="42" fill="${p.ink}"/>`
    +`<rect x="${cx+w/2-28}" y="${b-6}" width="18" height="42" fill="${p.ink}"/>`;
  return a;
}

// ── 每一页的构图 ────────────────────────────────────────────────
// 只画叙事必需的东西：几个人、一个光源、一处能说明地点的大形。
const SCENES={
  // 第一幕：城、河、桥
  street(f,i){
    // 街是两排屋夹出来的一条缝，中间留空，人才有地方走。
    const w=[214,186,236,198,222],h=[196,238,182,252,206];
    let a=glowAt(300,430,380,f,.16);
    [[-64,0],[-58,1],[96,2],[880,0],[1010,3],[1156,1]].forEach(([x,k])=>{
      a+=house(x,652,w[(k+i)%5],h[(k+i)%5]+(x>700?14:0),f,{lit:(x>400&&x<700)?.62:.44});
    });
    a+=ground(f,i,{y:646,amp:12});
    a+=glowAt(600,556,80,f,.66);
    a+=silhouette(516,684,162,{});
    a+=silhouette(614,678,148,{staff:true});
    return a;
  },

  plates(f,i){
    const p=actArt(f);
    let a=glowAt(600,318,330,f,.22);
    if(i%2===0)a+=river(f,598,.4);
    a+=`<path d="M362 0V250M602 0V224M844 0V252" stroke="${p.accent}" stroke-opacity=".13" stroke-width="1.4"/>`;
    a+=`<path d="M120 56H1082" stroke="${p.accent}" stroke-opacity=".44" stroke-width="4"/><path d="M120 40v34M1082 40v34" stroke="${p.accent}" stroke-opacity=".3" stroke-width="3"/><circle cx="362" cy="56" r="4" fill="${p.accent}" opacity=".4"/><circle cx="602" cy="56" r="4" fill="${p.accent}" opacity=".4"/><circle cx="844" cy="56" r="4" fill="${p.accent}" opacity=".4"/>`;
    a+=plaque(362,332,-6,'韩蕙',f,.94)+plaque(602,306,0,'常晚',f,1.06)+plaque(844,334,6,'岑渡',f,.94);
    a+=ground(f,i,{y:650,amp:14});
    a+=silhouette(516,690,154,{})+silhouette(676,684,144,{flip:true});
    return a;
  },

  bridge(f,i){
    let a=river(f,520,.62)+deck(f,532);
    a+=glowAt(600,432,300,f,.2);
    a+=`<path d="M150 556V700M1040 556V700" stroke="${actArt(f).ink}" stroke-width="26" opacity=".7"/>`;
    a+=silhouette(252,548,124,{})+silhouette(948,550,112,{});
    a+=ground(f,i,{y:664,amp:8});
    return a;
  },

  roadlock(f,i){
    const p=actArt(f);
    let a=river(f,522,.6)+deck(f,534);
    a+=glowAt(806,368,300,f,.46);
    a+=`<path d="M744 566V320h34M868 566V320h-34" fill="none" stroke="${p.accent}" stroke-opacity=".5" stroke-width="4"/>`;
    a+=`<circle cx="806" cy="368" r="62" fill="none" stroke="${p.accent}" stroke-opacity=".3" stroke-width="11" stroke-dasharray="118 44"/>`;
    a+=ringAt(806,368,62,f,.5);
    a+=silhouette(520,566,152,{})+silhouette(1144,556,116,{staff:true});
    a+=silhouette(928,558,96,{})+silhouette(992,558,98,{})+silhouette(1056,558,100,{});
    a+=ground(f,i,{y:666,amp:8});
    return a;
  },

  song(f,i){
    let a=glowAt(596,500,300,f,.4);
    a+=house(-126,668,330,224,f,{lit:.4});
    a+=`<path d="M368 668V516h78v152Z" fill="${actArt(f).ink}" fill-opacity=".95"/>`;
    a+=glowAt(406,588,110,f,.5);
    a+=silhouette(352,678,200,{});
    a+=silhouette(700,678,142,{});
    a+=`<path d="M640 512q-56 34-92 34" fill="none" stroke="${actArt(f).glow}" stroke-opacity=".26" stroke-width="6"/>`;
    a+=ground(f,i,{y:664,amp:10});
    return a;
  },

  revelation(f,i){
    const p=actArt(f);
    let a=glowAt(600,336,340,f,.8);
    a+=`<path d="M600 452Q520 406 540 322Q554 244 600 206Q646 244 660 322Q680 406 600 452Z" fill="${p.glow}" opacity=".18"/>`;
    a+=`<path d="M600 436Q548 398 562 330Q572 268 600 242Q628 268 638 330Q652 398 600 436Z" fill="${p.glow}" opacity=".46"/>`;
    a+=silhouette(600,440,96,{});
    a+=silhouette(250,680,144,{})+silhouette(392,676,136,{staff:true})+silhouette(772,676,140,{})+silhouette(880,672,132,{})+silhouette(984,676,136,{});
    a+=ground(f,i,{y:654,amp:14});
    return a;
  },

  together(f,i){
    let a=river(f,542,.5)+deck(f,550);
    a+=glowAt(600,468,250,f,.4);
    a+=silhouette(486,558,104,{})+silhouette(586,558,100,{})+silhouette(690,558,112,{staff:true});
    a+=ground(f,i,{y:668,amp:8});
    return a;
  },

  warden(f,i){
    let a=river(f,542,.5)+deck(f,550);
    a+=glowAt(906,428,250,f,.5);
    a+=`<path d="M906 470V372" stroke="${actArt(f).glow}" stroke-opacity=".66" stroke-width="4"/>`;
    a+=silhouette(906,568,192,{rim:'#e8b489'});
    a+=silhouette(300,558,132,{})+silhouette(438,558,120,{})+silhouette(560,558,114,{})+silhouette(676,558,118,{});
    a+=ground(f,i,{y:666,amp:8});
    return a;
  },

  godlocks(f,i){
    const p=actArt(f);
    let a=glowAt(980,320,320,f,.24);
    // 门只露出右半边，人站在门前，门比人高得多。
    a+=arch(930,690,300,236,f,{light:.3,mass:.97});
    ['白昼','道路','风','潮汐','丰收','命运','安眠'].forEach((n,k)=>{
      const x=990+(k%2)*146,y=306+Math.floor(k/2)*84;
      a+=`<circle cx="${x}" cy="${y}" r="27" fill="none" stroke="${p.accent}" stroke-opacity="${k?.62:.2}" stroke-width="${k?2.4:1.8}" ${k?'':'stroke-dasharray="46 27"'}/>`
        +`<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="${p.glow}" stroke-opacity="${k?.14:.06}" stroke-width="1"/>`
        +`<text x="${x}" y="${y+5}" text-anchor="middle" font-family="serif" font-size="14" fill="${p.glow}" fill-opacity=".62">${n}</text>`;
    });
    a+=ground(f,i,{y:660,amp:12});
    a+=silhouette(392,684,176,{staff:true})+silhouette(476,678,160,{});
    return a;
  },

  // 第二幕：三域
  windarchive(f,i){
    const p=actArt(f);
    let a=glowAt(300,320,330,f,.18);
    for(let k=0;k<5;k++)a+=`<path d="M-40 ${240+k*52}Q280 ${142+k*54} 620 ${254+k*42}" fill="none" stroke="${p.haze}" stroke-opacity="${.18-k*.022}" stroke-width="${2.2-k*.2}"/>`;
    a+=plaque(904,346,0,'原契',f,1.02);
    a+=silhouette(360,680,152,{})+silhouette(520,676,142,{staff:true});
    a+=ground(f,i,{y:652,amp:12});
    return a;
  },

  threecontracts(f,i){
    const p=actArt(f);
    let a=glowAt(600,338,340,f,.2);
    a+=`<path d="M300 0V268M600 0V242M900 0V268" stroke="${p.accent}" stroke-opacity=".2" stroke-width="1.4"/>`;
    a+=`<path d="M180 46H1020" stroke="${p.accent}" stroke-opacity=".4" stroke-width="4"/><circle cx="300" cy="46" r="4" fill="${p.accent}" opacity=".38"/><circle cx="600" cy="46" r="4" fill="${p.accent}" opacity=".38"/><circle cx="900" cy="46" r="4" fill="${p.accent}" opacity=".38"/>`;
    a+=plaque(300,352,-5,'风',f,.96)+plaque(600,326,0,'潮汐',f,1.02)+plaque(900,352,5,'丰收',f,.96);
    a+=`<path d="M236 566H964" stroke="${p.accent}" stroke-opacity=".16" stroke-width="2"/>`;
    a+=silhouette(452,682,148,{})+silhouette(672,676,142,{});
    a+=ground(f,i,{y:654,amp:12});
    return a;
  },

  openexit(f,i){
    const p=actArt(f),g=uid();
    let a=glowAt(880,354,330,f,.6);
    a+=`<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">`
      +`<stop stop-color="${p.glow}" stop-opacity=".03"/>`
      +`<stop offset=".58" stop-color="${p.glow}" stop-opacity=".28"/>`
      +`<stop offset="1" stop-color="${p.glow}" stop-opacity=".6"/>`
    +`</linearGradient></defs>`;
    a+=arch(756,690,300,210,f,{light:.6});
    a+=`<path d="M800 690V332q80-96 212 0v358Z" fill="url(#${g})"/>`;
    a+=`<path d="M800 690V332q80-96 212 0v358Z" fill="none" stroke="${p.glow}" stroke-opacity=".32" stroke-width="2"/>`;
    a+=silhouette(352,684,146,{})+silhouette(500,680,138,{staff:true})+silhouette(628,684,148,{});
    a+=ground(f,i,{y:654,amp:12});
    return a;
  },

  swordmark(f,i){
    const p=actArt(f);
    let a=glowAt(760,360,300,f,.3);
    // 石台：剑插在里面，只露半截
    a+=`<path d="M556 700l92-62 122-16 118 52 88 26Z" fill="${p.ink}" fill-opacity=".92"/>`;
    a+=`<path d="M648 638l122-16 118 52" fill="none" stroke="${p.haze}" stroke-opacity=".18" stroke-width="2"/>`;
    a+=`<path d="M700 640l60 46M840 632l-40 40" stroke="${p.ink}" stroke-opacity=".7" stroke-width="2"/>`;
    a+=swordAt(762,684,1.08,f,{});
    a+=`<path d="M846 690h64" stroke="${p.glow}" stroke-opacity=".2" stroke-width="4"/>`;
    a+=silhouette(452,690,158,{rim:'#e7d3a4'});
    a+=ground(f,i,{y:660,amp:12});
    return a;
  },

  // 幕间：收容所
  supplies(f,i){
    const p=actArt(f);
    let a=glowAt(430,500,320,f,.24);
    // 收容所的墙只剩一道檐和一根柱，其余交给雾和灯。
    a+=`<path d="M-20 200H1220" stroke="${p.ink}" stroke-opacity=".8" stroke-width="30"/>`;
    a+=`<path d="M940 200V700" stroke="${p.ink}" stroke-opacity=".7" stroke-width="26"/>`;
    a+=`<path d="M0 620Q600 578 1200 616V700H0Z" fill="${p.ink}" opacity=".45"/>`;
    a+=`<path d="M300 572h360v14H300Z" fill="${p.ink}" fill-opacity=".92"/>`;
    a+=`<path d="M330 586V700M630 586V700" stroke="${p.ink}" stroke-opacity=".8" stroke-width="9"/>`;
    a+=sheet(520,486,5,f,{w:132,h:158,lines:5});
    a+=silhouette(392,686,166,{})+silhouette(744,682,168,{});
    a+=ground(f,i,{y:652,amp:8});
    return a;
  },

  littlefire(f,i){
    const p=actArt(f);
    let a=glowAt(604,552,200,f,.82);
    a+=`<path d="M0 622Q560 566 1200 616V700H0Z" fill="${p.ink}" opacity=".5"/>`;
    a+=silhouette(356,692,168,{});
    a+=silhouette(790,688,160,{});
    a+=`<path d="M604 700V544" stroke="${p.accent}" stroke-opacity=".28" stroke-width="3"/>`;
    a+=`<rect x="566" y="474" width="76" height="88" fill="${p.ink}" stroke="${p.accent}" stroke-opacity=".4" stroke-width="2"/>`;
    a+=glowAt(604,516,128,f,.86);
    a+=`<circle cx="604" cy="520" r="5" fill="#fff6d8"/>`;
    a+=ground(f,i,{y:660,amp:10});
    return a;
  },

  shelter(f,i){
    const p=actArt(f);
    let a=glowAt(700,548,440,f,.5);
    // 屋顶只留梁：人在梁下，墙不必画。
    a+=`<path d="M-20 178H1220" stroke="${p.ink}" stroke-opacity=".85" stroke-width="32"/>`;
    a+=`<path d="M-20 236H1220" stroke="${p.ink}" stroke-opacity=".55" stroke-width="14"/>`;
    a+=`<path d="M120 140L600 54L1090 140" fill="none" stroke="${p.ink}" stroke-opacity=".7" stroke-width="24"/>`;
    a+=`<rect x="884" y="348" width="118" height="86" fill="${p.glow}" opacity=".22"/>`;
    a+=`<path d="M943 348V434M884 391H1002" stroke="${p.ink}" stroke-width="4" opacity=".75"/>`;
    a+=`<path d="M228 570h336v16H228Z" fill="${p.ink}" fill-opacity=".88"/>`;
    a+=glowAt(676,600,130,f,.62);
    a+=silhouette(300,694,152,{})+silhouette(430,690,144,{})+silhouette(700,694,148,{})+silhouette(830,690,140,{});
    a+=ground(f,i,{y:662,amp:8});
    return a;
  },

  windroad(f,i){
    const p=actArt(f);
    let a=glowAt(880,320,300,f,.22);
    a+=`<path d="M0 404L240 320L470 406L742 274L1200 374V700H0Z" fill="${p.ink}" opacity=".5"/>`;
    a+=`<path d="M0 668Q560 562 840 308L1010 302Q770 598 320 700H0Z" fill="${p.ink}" opacity=".18"/>`;
    a+=arch(838,354,176,212,f,{light:.28});
    for(let k=0;k<3;k++)a+=`<path d="M700 ${252+k*30}Q930 ${216+k*30} 1090 ${242+k*30}" fill="none" stroke="${p.haze}" stroke-opacity=".14" stroke-width="2"/>`;
    a+=silhouette(398,672,150,{})+silhouette(530,656,138,{staff:true});
    a+=ground(f,i,{y:642,amp:12});
    return a;
  },

  // 第三幕：命运域
  'fate-record'(f,i){
    const p=actArt(f);
    let a=glowAt(600,420,380,f,.26);
    // 卷库：一排排卷脊透光，不是一格格的窗。
    const off=(i%3)*46;
    for(let k=0;k<4;k++){
      const x=34+k*292+off,w=214,top=236,bot=690;
      a+=`<rect x="${x}" y="${top}" width="${w}" height="${bot-top}" fill="${p.ink}" fill-opacity=".92"/>`;
      a+=`<path d="M${x} ${top}H${x+w}" stroke="${p.haze}" stroke-opacity=".26" stroke-width="2"/>`;
      a+=`<path d="M${x+w} ${top}V${bot}" stroke="${p.haze}" stroke-opacity=".12" stroke-width="2"/>`;
      for(let r=0;r<6;r++){
        const y=top+18+r*70;
        a+=`<rect x="${x+8}" y="${y}" width="${w-16}" height="44" fill="${p.glow}" opacity="${(.09+((r+i)%3)*.035).toFixed(3)}"/>`;
        for(let c=0;c<8;c++)a+=`<path d="M${x+18+c*24} ${y+4}v36" stroke="${p.ink}" stroke-opacity=".5" stroke-width="2"/>`;
        a+=`<path d="M${x+4} ${y+46}H${x+w-4}" stroke="${p.ink}" stroke-opacity=".9" stroke-width="9"/>`;
      }
    }
    a+=glowAt(470,470,90,f,.46);
    a+=silhouette(462,694,162,{})+silhouette(590,688,148,{staff:true});
    a+=ground(f,i,{y:670,amp:10});

    return a;
  },

  'fate-light'(f,i){
    const p=actArt(f);
    let a=glowAt(760,300,340,f,.42);
    a+=`<path d="M700 0L990 0L820 700L620 700Z" fill="${p.glow}" opacity=".05"/>`;
    // 三块悬在雾里的石板：顶面被照亮，侧面压黑，才有厚度。
    for(let k=0;k<3;k++){
      const x=372+k*252,y=552-k*64,w=168;
      a+=`<path d="M${x} ${y}h${w}l-11 34h-${w-22}Z" fill="${p.haze}" fill-opacity=".14"/>`;
      a+=`<path d="M${x+5} ${y+34}h${w-10}l-9 32h-${w-28}Z" fill="${p.ink}" fill-opacity=".95"/>`;
      a+=`<path d="M${x} ${y}h${w}" stroke="${p.glow}" stroke-opacity=".52" stroke-width="2.6"/>`;
      a+=glowAt(x+w/2,y+4,92,f,.34);
    }
    a+=silhouette(268,634,156,{})+silhouette(404,624,146,{staff:true});
    a+=ground(f,i,{y:646,amp:8});

    return a;
  },

  'fate-war'(f,i){
    const p=actArt(f);
    let a=glowAt(700,380,400,f,.5);
    // 潮水漫上来的那一夜：人比门重要，画面里只留人和火。
    a+=`<path d="M0 520Q240 452 480 512T1200 486V700H0Z" fill="${p.ink}" opacity=".5"/>`;
    a+=`<path d="M0 566Q300 508 620 556T1200 530V700H0Z" fill="${p.ink}" opacity=".4"/>`;
    for(let k=0;k<12;k++)a+=`<circle cx="${140+((k*137)%960)}" cy="${300+((k*89)%240)}" r="${1.4+(k%3)*.7}" fill="${p.glow}" opacity="${.2+(k%4)*.08}"/>`;
    a+=silhouette(230,586,124,{})+silhouette(310,596,96,{})+silhouette(392,586,118,{})+silhouette(1060,590,112,{});
    a+=silhouette(600,690,176,{});
    a+=ground(f,i,{y:654,amp:14});
    return a;
  },

  'fate-close'(f,i){
    const p=actArt(f);
    let a=glowAt(880,340,320,f,.24);
    // 他要关的是"这扇门板"，不是一座门洞。
    a+=`<rect x="812" y="96" width="420" height="604" fill="${p.ink}" fill-opacity=".92"/>`;
    a+=`<path d="M812 96V700M1232 96V700" stroke="${p.haze}" stroke-opacity=".16" stroke-width="2"/>`;
    a+=`<path d="M1010 96V700" stroke="${p.glow}" stroke-opacity=".3" stroke-width="3"/>`;
    a+=`<path d="M812 300H1232M812 520H1232" stroke="${p.accent}" stroke-opacity=".12" stroke-width="3"/>`;
    a+=silhouette(826,690,208,{rim:'#e2cfa2'});
    a+=`<path d="M862 512h44" stroke="${p.ink}" stroke-width="15"/>`;
    a+=glowAt(1006,470,60,f,.5);
    a+=ground(f,i,{y:650,amp:10});

    return a;
  },

  'fate-sword'(f,i){
    const p=actArt(f);
    let a=glowAt(700,380,340,f,.3);
    a+=`<path d="M470 690l86-58 148-20 132 56 64 22Z" fill="${p.ink}" fill-opacity=".9"/>`;
    a+=`<path d="M556 632l148-20 132 56" fill="none" stroke="${p.haze}" stroke-opacity=".16" stroke-width="2"/>`;
    a+=swordAt(700,678,1.14,f,{kneel:true});
    a+=`<path d="M806 690h58" stroke="${p.glow}" stroke-opacity=".18" stroke-width="4"/>`;
    a+=ground(f,i,{y:658,amp:12});

    return a;
  },

  'fate-pyre'(f,i){
    const p=actArt(f);
    let a=glowAt(620,440,340,f,.8);
    a+=`<path d="M430 672L500 546h250l70 126Z" fill="${p.ink}"/>`;
    a+=glowAt(620,530,190,f,.6);
    a+=`<path d="M596 560q-56-58-10-134q0 44 42 74q36 52-32 60Z" fill="${p.glow}" opacity=".8"/>`
      +`<path d="M604 548q-30-34-6-78q2 26 24 42q20 30-18 36Z" fill="#fff0c4" opacity=".85"/>`;
    for(let k=0;k<3;k++)a+=`<path d="M620 ${470-k*46}q-48-44 10-88q38-32 4-70" fill="none" stroke="${p.haze}" stroke-opacity="${.16-k*.04}" stroke-width="3"/>`;
    for(let k=0;k<10;k++)a+=`<rect x="${690+k*40}" y="${330+(k*67%230)}" width="7" height="9" fill="${p.glow}" opacity=".36"/>`;
    a+=silhouette(320,684,154,{});
    a+=ground(f,i,{y:664,amp:12});
    return a;
  },

  'fate-parting'(f,i){
    const p=actArt(f);
    let a=glowAt(880,340,300,f,.22);
    // 两条岔路：一条朝灯，一条朝雾。用明暗分开，不用线。
    a+=`<path d="M-20 700L470 560L760 470L1000 700Z" fill="${p.ink}" opacity=".28"/>`;
    a+=glowAt(980,470,240,f,.3);
    a+=silhouette(430,664,152,{})+silhouette(556,664,146,{staff:true});
    a+=ground(f,i,{y:642,amp:10});
    return a;
  },

  'fate-ember'(f,i){
    const p=actArt(f);
    let a=glowAt(600,420,320,f,.8);
    a+=`<path d="M600 476q-28-30-4-68q0 24 19 38q17 26-15 30Z" fill="${p.glow}" opacity=".9"/>`;
    a+=`<circle cx="601" cy="424" r="8" fill="#fff6d8"/>`;
    for(let k=0;k<16;k++)a+=`<circle cx="${300+((k*97)%620)}" cy="${280+((k*131)%300)}" r="${1.4+(k%3)*.6}" fill="${p.glow}" opacity="${.18+(k%4)*.08}"/>`;
    a+=silhouette(600,694,210,{});
    a+=ground(f,i,{y:666,amp:12});
    return a;
  },

  'fate-rescue'(f,i){
    const p=actArt(f);
    let a=glowAt(620,470,320,f,.34);
    a+=`<path d="M0 620Q600 574 1200 616V700H0Z" fill="${p.ink}" opacity=".5"/>`;
    a+=silhouette(360,682,152,{})+silhouette(478,682,134,{})+silhouette(700,682,128,{});
    a+=`<path d="M660 564V504" stroke="${p.accent}" stroke-opacity=".36" stroke-width="3"/>`;
    a+=glowAt(660,504,84,f,.8);
    a+=ground(f,i,{y:654,amp:12});
    return a;
  },

  'fate-alone'(f,i){
    const p=actArt(f);
    let a=glowAt(880,340,300,f,.26);
    a+=`<rect x="856" y="120" width="376" height="580" fill="${p.ink}" fill-opacity=".9"/>`;
    a+=`<path d="M1044 120V700" stroke="${p.glow}" stroke-opacity=".24" stroke-width="3"/>`;
    a+=`<path d="M856 296H1232M856 516H1232" stroke="${p.accent}" stroke-opacity=".1" stroke-width="3"/>`;
    a+=silhouette(520,692,180,{rim:'#e6d2a4'});
    a+=ground(f,i,{y:656,amp:12});
    return a;
  },

  'fate-road'(f,i){
    let a=glowAt(860,330,300,f,.2);
    a+=`<path d="M0 672Q640 542 880 332L1040 324Q790 608 330 700H0Z" fill="${actArt(f).ink}" opacity=".2"/>`;
    a+=silhouette(470,664,150,{});
    a+=ground(f,i,{y:642,amp:12});
    return a;
  },

  // 第四幕：黎明域
  'dawn-refuge'(f,i){
    const p=actArt(f);
    let a=glowAt(620,540,320,f,.3);
    // 断墙比房子矮，人才露得出来
    a+=`<path d="M-20 700V566l120-22 78 18 66-16 96 20 74-14 82 22 60-18 96 24 68-20 120 22v128Z" fill="${p.ink}" fill-opacity=".9"/>`;
    a+=`<path d="M-20 566l120-22 78 18 66-16 96 20 74-14 82 22 60-18 96 24 68-20 120 22" fill="none" stroke="${p.haze}" stroke-opacity=".18" stroke-width="2"/>`;
    [[248,652,150,88],[364,660,128,76],[952,656,142,84]].forEach(([x,b,w,h])=>{
      a+=`<path d="M${x} ${b}L${x+w/2} ${b-h}L${x+w} ${b}Z" fill="${p.ink}" fill-opacity=".92"/>`
        +`<path d="M${x+w/2} ${b-h}L${x+w} ${b}" stroke="${p.haze}" stroke-opacity=".22" stroke-width="1.6"/>`
        +`<path d="M${x+w*.46} ${b}v-22q${w*.04}-12 ${w*.08} 0v22" fill="${p.glow}" opacity=".3"/>`;
    });
    a+=glowAt(646,624,124,f,.78);
    a+=`<path d="M646 646q-30-32-6-70q0 22 20 36q16 26-14 34Z" fill="${p.glow}" opacity=".85"/>`;
    a+=silhouette(562,690,156,{})+silhouette(728,690,148,{})+silhouette(810,686,132,{});
    a+=ground(f,i,{y:664,amp:10});
    return a;
  },

  'dawn-roster'(f,i){
    const p=actArt(f);
    let a=glowAt(540,420,340,f,.3);
    // 一整面名牌。名字太多，只能画成色块。
    a+=`<rect x="348" y="246" width="524" height="336" fill="${p.ink}" fill-opacity=".93"/>`;
    a+=`<rect x="348" y="246" width="524" height="336" fill="none" stroke="${p.accent}" stroke-opacity=".28" stroke-width="2"/>`;
    for(let r=0;r<4;r++)for(let c=0;c<7;c++){
      const tx=370+c*70+(r%2)*8,ty=272+r*76;
      a+=`<rect x="${tx}" y="${ty}" width="52" height="58" rx="2" fill="#1b1a17" stroke="${p.accent}" stroke-opacity="${((r*7+c+i)%4)?.44:.2}"/>`;
      a+=`<circle cx="${tx+26}" cy="${ty+9}" r="2.2" fill="${p.accent}" opacity=".55"/>`;
      if((r*7+c+i)%3)a+=`<path d="M${tx+12} ${ty+28}h28M${tx+12} ${ty+38}h18" stroke="${p.glow}" stroke-opacity=".26" stroke-width="2"/>`;
    }
    a+=`<path d="M348 246h524" stroke="${p.glow}" stroke-opacity=".16" stroke-width="7"/>`;
    a+=sheet(958,486,4,f,{w:132,h:176,lines:6});
    a+=silhouette(292,690,154,{})+silhouette(1006,688,160,{});
    a+=ground(f,i,{y:654,amp:10});
    return a;
  },

  'dawn-guard'(f,i){
    const p=actArt(f);
    let a=glowAt(600,360,320,f,.24);
    // 路障：两块石墩，两根乱钉的木板。临时拦起来的东西才像路障。
    a+=`<path d="M228 690V604h118v86ZM850 690V590h118v100Z" fill="${p.ink}" fill-opacity=".95"/>`;
    a+=`<path d="M228 604h118M850 590h118" stroke="${p.haze}" stroke-opacity=".22" stroke-width="2"/>`;
    a+=`<path d="M300 664L900 522l10 34-600 140Z" fill="${p.ink}" fill-opacity=".94"/>`
      +`<path d="M300 596L900 566l2 30-602 30Z" fill="${p.ink}" fill-opacity=".88"/>`;
    a+=`<path d="M300 664L900 522" stroke="${p.haze}" stroke-opacity=".16" stroke-width="1.6"/>`;
    a+=silhouette(486,678,172,{rim:'#e6c98f'})+silhouette(636,672,158,{})+silhouette(1010,690,160,{});
    a+=ground(f,i,{y:668,amp:8});
    return a;
  },

  'dawn-lockroad'(f,i){
    const p=actArt(f);
    let a=glowAt(760,440,300,f,.38);
    a+=`<path d="M0 664Q520 588 760 476L920 468Q700 646 300 700H0Z" fill="${p.ink}" opacity=".2"/>`;
    // 两根桩，一段垂下来的锁链
    a+=`<rect x="632" y="402" width="16" height="288" fill="${p.ink}" fill-opacity=".95"/>`
      +`<rect x="1076" y="376" width="16" height="314" fill="${p.ink}" fill-opacity=".95"/>`;
    a+=`<path d="M624 402h32M1068 376h32" stroke="${p.accent}" stroke-opacity=".34" stroke-width="6"/>`;
    a+=`<path d="M640 414Q860 566 1084 390" fill="none" stroke="${p.accent}" stroke-opacity=".44" stroke-width="3" stroke-dasharray="10 8"/>`;
    a+=`<circle cx="860" cy="526" r="17" fill="none" stroke="${p.accent}" stroke-opacity=".5" stroke-width="3"/>`;
    a+=silhouette(420,674,152,{})+silhouette(524,660,140,{staff:true});
    a+=ground(f,i,{y:646,amp:12});
    return a;
  },

  'dawn-supply'(f,i){
    const p=actArt(f);
    let a=glowAt(560,500,300,f,.34);
    // 一顶破棚：两根杆，一块斜布
    a+=`<path d="M188 690V414M722 690V440" stroke="${p.ink}" stroke-opacity=".9" stroke-width="12"/>`;
    a+=`<path d="M152 424L746 448l-14 42-594-24Z" fill="${p.ink}" fill-opacity=".86"/>`;
    a+=`<path d="M152 424L746 448" stroke="${p.haze}" stroke-opacity=".22" stroke-width="2"/>`;
    for(let k=0;k<3;k++)a+=`<rect x="${286+k*74}" y="${588-k*40}" width="66" height="48" fill="${p.ink}" fill-opacity=".95" stroke="${p.haze}" stroke-opacity=".12"/>`;
    a+=`<path d="M300 588h60M374 548h60M448 508h60" stroke="${p.accent}" stroke-opacity=".3" stroke-width="2"/>`;
    a+=`<circle cx="836" cy="620" r="64" fill="none" stroke="${p.ink}" stroke-opacity=".9" stroke-width="9"/>`;
    a+=`<path d="M836 556v128M772 620h128M791 575l90 90M881 575l-90 90" stroke="${p.ink}" stroke-opacity=".7" stroke-width="5"/>`;
    a+=silhouette(430,688,152,{})+silhouette(760,682,158,{});
    a+=ground(f,i,{y:650,amp:10});
    return a;
  },

  'dawn-throne'(f,i){
    const p=actArt(f);
    let a=glowAt(860,420,400,f,.82);
    a+=throneAt(860,660,f,{w:196});
    a+=silhouette(860,606,136,{kind:'king',rim:'#ffe9b4'});
    a+=`<path d="M788 664h144" stroke="${p.glow}" stroke-opacity=".16" stroke-width="6"/>`;
    a+=silhouette(382,690,164,{});
    a+=ground(f,i,{y:664,amp:12});
    return a;
  },

  'dawn-wedges'(f,i){
    const p=actArt(f);
    let a=glowAt(600,450,320,f,.3);
    // 三块倒下的碑，斜插进地里；顶面被天光削掉一角。
    [[470,704,150,372,-14],[700,710,118,300,9],[936,704,166,410,-7]].forEach(([x,y,w,h,rot],k)=>{
      a+=`<g transform="rotate(${rot} ${x} ${y})">`
        +`<path d="M${x-w/2} ${y}L${x-w/2+10} ${y-h}l${w-18} ${k%2?18:-12}L${x+w/2} ${y}Z" fill="${p.ink}" fill-opacity=".95"/>`
        +`<path d="M${x-w/2+10} ${y-h}l${w-18} ${k%2?18:-12}" stroke="${p.haze}" stroke-opacity=".26" stroke-width="2"/>`
        +`<path d="M${x-w/2+10} ${y-h}L${x-w/2} ${y}" stroke="${p.glow}" stroke-opacity=".14" stroke-width="2"/>`
        +`</g>`;
    });
    a+=silhouette(260,696,160,{})+silhouette(1096,692,152,{});
    a+=ground(f,i,{y:668,amp:8});
    return a;
  },

  'dawn-lock'(f,i){
    const p=actArt(f);
    let a=glowAt(760,360,340,f,.56);
    a+=doorway(612,690,436,190,f,{open:.55});
    a+=`<circle cx="760" cy="402" r="86" fill="none" stroke="${p.accent}" stroke-opacity=".3" stroke-width="3" stroke-dasharray="154 386"/>`;
    a+=`<path d="M756 402h8v22h-8Z" fill="${p.glow}" opacity=".5"/>`;
    a+=silhouette(410,688,158,{})+silhouette(492,684,140,{staff:true});
    a+=ground(f,i,{y:656,amp:12});
    return a;
  },

  // 终幕：无名之门
  'final-gate'(f,i){
    const p=actArt(f);
    let a=glowAt(600,340,380,f,.3);
    a+=doorway(388,690,424,196,f,{open:.16});
    a+=`<path d="M600 232v458" stroke="${p.glow}" stroke-opacity=".18" stroke-width="2"/>`;
    a+=silhouette(268,690,158,{})+silhouette(930,688,152,{kind:'king',rim:'#ffe6ac'});
    a+=ground(f,i,{y:664,amp:8});

    return a;
  },

  'final-throne'(f,i){
    const p=actArt(f);
    let a=glowAt(600,420,420,f,.7);
    a+=throneAt(600,664,f,{w:206});
    a+=silhouette(600,610,138,{kind:'king',rim:'#ffe6ac'});
    a+=silhouette(912,692,160,{});
    a+=ground(f,i,{y:666,amp:12});

    return a;
  },

  'final-open'(f,i){
    const p=actArt(f);
    let a=glowAt(600,360,420,f,.9);
    a+=`<path d="M520 690L470 0h260L680 690Z" fill="${p.glow}" opacity=".06"/>`;
    a+=doorway(376,690,448,182,f,{open:.85});
    a+=silhouette(600,696,190,{rim:'#fff4d2'});
    a+=ground(f,i,{y:672,amp:10});

    return a;
  },

  'final-night'(f,i){
    let a=glowAt(600,214,260,f,.1);
    a+=`<path d="M0 622Q600 544 1200 620V700H0Z" fill="${actArt(f).ink}" opacity=".55"/>`;
    for(let k=0;k<7;k++)a+=silhouette(220+k*126,688,108+(k%3)*12,{});
    a+=ground(f,i,{y:650,amp:14});
    return a;
  },

  'final-transfer'(f,i){
    let a=glowAt(680,420,320,f,.78);
    a+=`<path d="M540 472Q680 342 840 454" fill="none" stroke="${actArt(f).glow}" stroke-opacity=".36" stroke-width="8"/>`;
    a+=silhouette(480,692,164,{})+silhouette(866,690,168,{kind:'king',rim:'#ffe6ac'});
    a+=ground(f,i,{y:656,amp:10});
    return a;
  },

  'final-embers'(f,i){
    const p=actArt(f);
    let a=glowAt(600,400,380,f,.68);
    for(let k=0;k<24;k++)a+=`<circle cx="${160+((k*173)%880)}" cy="${260+((k*211)%330)}" r="${1.6+(k%4)*.8}" fill="${p.glow}" opacity="${.22+(k%5)*.09}"/>`;
    a+=ground(f,i,{y:662,amp:14});
    return a;
  },

  // 兜底：门，一个人。任何没有专门构图的页也不至于空。
  'default'(f,i){
    const p=actArt(f);
    let a=glowAt(820,360,320,f,.3);
    a+=doorway(720,690,380,190,f,{open:.34});
    a+=silhouette(500,688,168,{});
    a+=ground(f,i,{y:656,amp:12});
    return a;
  }
};
// 开场/章末各一幅独立构图，底色仍是这一幕自己的场景图。
export function chapterStoryArt(levelId,phase,index){
  if(levelId==='prologue'&&phase==='opening')return storyArt(index);
  const panel=levelId==='intermission'?INTERMISSION_PANELS[index]:CHAPTER_STORIES[levelId]?.[phase]?.[index];
  const kind=panel?.art||'street';
  if(levelId==='finale'){const illustration=endingIllustration(kind);if(illustration)return illustration;}
  const family=FAMILY[levelId]||'district';
  const n=index||0,cams=CAM[family],cam=cams[n%cams.length];
  const frame=plateFrame(family,{...cam,wash:cam.wash+(n%3)*.03,fog:Math.min(.78,cam.fog+(n%2)*.03)});
  const art=(SCENES[kind]||SCENES['default'])(family,n);
  return `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${panel?.title.replace('\n','')||'章节剧情'}" xmlns="http://www.w3.org/2000/svg">`
    +frame.back+art+frame.over+cornerMarks(family)+`</svg>`;
}
