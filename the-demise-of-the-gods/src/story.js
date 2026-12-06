import {plateFrame,silhouette,groundBand,glowAt,cornerMarks,actArt} from './art-palette.js';

export const STORY_PANELS=[
  {
    "kicker": "I / THE COVENANT",
    "title": "人们献出记忆，\n换来白昼。",
    "body": "旧祭文写道，人们以记忆为契，以此换取神明庇护。烬在灰城醒来，本名已从记忆中消失。\n他记得怎样握剑，却记不起谁把剑交给了他。街边碑上名字的刻痕都已经随着时间褪尽了。",
    "quote": "「那时，我们把遗忘称作恩典。」"
  },
  {
    "kicker": "II / THE FALL",
    "title": "后来，\n太阳也死去了。",
    "body": "白昼战争以后，神骸坠落，化作群山。灰城尽头，钟声仍从死去的胸腔里传出。\n弥娅读过神殿的征收簿。被收走的记忆，存放在无名之门后。街上的人却仍向神骸跪下。",
    "quote": "弥娅：「如果你的名字真的存在过，它或许也在那里。」"
  },
  {
    "kicker": "III / THE LAST EMBER",
    "title": "最后一缕火，\n交到你的手中。",
    "body": "弥娅把太阳神之心交给烬：这是开启无名之门的核心钥匙，六道神锁还得沿途解开。\n她查过旧祭道，知道六神的残骸仍被祈祷回路束缚；开门才能归还记忆，让它们真正死去。烬只想先找到自己。",
    "quote": "烬：「我把它送到门前。你带我去找名字。」"
  },
  {
    "kicker": "IV / THE JOURNEY",
    "title": "为逝去的神，\n走完最后一程。",
    "body": "穿过灰城、圣所与神骸之桥，抵达无名之门。弥娅走在烬身旁，手杖点着尚未消失的石缝。\n掌中的余火没有熄灭，偶尔传来一声低低的哭。烬想不起自己何时见过这样的光，胸口却隐隐作痛。",
    "quote": "「先活着抵达。然后，听它说完。」"
  }
];

const ACT='prologue';
// 四幅都在灰城，只换机位、雾和光。远景是同一座城，人始终很小。
const FRAMES=[
  {zoom:1.1,x:-50,y:-80,wash:.14,fog:.56,fogY:352},
  {zoom:1.62,x:-600,y:-300,wash:.24,fog:.62,fogY:320},
  {zoom:1.95,x:-420,y:-660,wash:.34,fog:.66,fogY:290},
  {zoom:1.36,x:-360,y:-130,wash:.2,fog:.6,fogY:340},
];

export function storyArt(index){
  const f=FRAMES[index],frame=plateFrame(ACT,f);
  const ink=actArt(ACT).ink;
  let art='';
  if(index===0){
    // 两个人朝城走。城比神大，人比城小。
    art+=groundBand('M0 646l150-26 190 16 176-28 204 24 180-18 300 26v60H0Z',ACT);
    art+=silhouette(332,660,150,{staff:true});
    art+=silhouette(400,655,136,{});
    art+=`<path d="M348 468Q470 392 604 300M836 486Q744 380 604 300" fill="none" stroke="${actArt(ACT).accent}" stroke-opacity=".22" stroke-dasharray="2 13"/>`;
  }
  if(index===1){
    // 站在断柱之间抬头看。光在很远的地方，近处只剩一圈碎掉的环。
    art+=glowAt(760,286,200,ACT,.34);
    art+=`<g fill="none" stroke="${actArt(ACT).accent}" stroke-opacity=".26">`
      +`<circle cx="762" cy="286" r="132" stroke-width="2" stroke-dasharray="230 480"/>`
    +`</g>`;
    art+=`<g fill="${actArt(ACT).accent}" opacity=".45">${Array.from({length:20},(_,i)=>`<circle cx="${220+i*47}" cy="${330+(i*53%180)}" r="${1+i%3*.6}" opacity="${.25+(i%4)*.1}"/>`).join('')}</g>`;
    // 近景只留半截塌掉的矮墙：说明这里原先是殿，又不挡住城。
    art+=`<path d="M-20 700V520l82-26 96 10 74-22 60 30 92-14 42 24v178Z" fill="${ink}"/>`;
    art+=`<path d="M-20 520l82-26 96 10 74-22 60 30 92-14 42 24" fill="none" stroke="${actArt(ACT).haze}" stroke-opacity=".13" stroke-width="2"/>`;
    art+=groundBand('M0 636l210-34 196 22 214-30 190 26 390-18v90H0Z',ACT);
    art+=silhouette(404,678,176,{});
  }
  if(index===2){
    // 两个人隔着一颗火。全画只有这一点暖色。
    art+=glowAt(600,486,215,ACT,.85);
    art+=groundBand('M0 632l180-20 210 14 240-16 200 16 370-12v90H0Z',ACT);
    art+=silhouette(452,690,212,{flip:true});
    art+=silhouette(760,690,212,{});
    art+=`<path d="M600 544q-24-26-5-58q0 20 17 34q14 22-12 24Z" fill="${actArt(ACT).glow}" opacity=".95"/>`;
    art+=`<circle cx="601" cy="524" r="10" fill="#fff8dc"/>`;
  }
  if(index===3){
    // 一扇门，一个人，一盏灯。门比人高得多。
    art+=glowAt(858,348,210,ACT,.45);
    // 门只露出右半边，光从缝里出来。
    art+=`<path d="M858 700V196q190-186 380 0v504Z" fill="${ink}"/>`;
    art+=`<path d="M880 700V220q168-166 336 0v480" fill="none" stroke="${actArt(ACT).haze}" stroke-opacity=".13" stroke-width="2"/>`;
    art+=`<path d="M862 214v486" stroke="${actArt(ACT).glow}" stroke-opacity=".3" stroke-width="2.5"/>`;
    art+=groundBand('M0 652l190-22 220 16 200-20 190 18 400-16v60H0Z',ACT);
    art+=silhouette(392,690,168,{staff:true});
    art+=glowAt(438,600,58,ACT,.8);
    art+=`<circle cx="438" cy="602" r="5" fill="#fff3c8"/>`;
  }
  return `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${STORY_PANELS[index].title.replace('\n','')}" xmlns="http://www.w3.org/2000/svg">`
    +frame.back+art+frame.over+cornerMarks(ACT)+`</svg>`;
}
