// 两节腿的圆交点。只取朝行进方向凸出的膝盖，避免摆腿时反关节。
export function legJoints(hip,foot,upper=22,lower=23) {
  const dx=foot[0]-hip[0],dy=foot[1]-hip[1],raw=Math.hypot(dx,dy);
  const d=Math.max(.01,Math.min(upper+lower-.01,raw));
  const along=(upper*upper-lower*lower+d*d)/(2*d);
  const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
  const ux=dx/Math.max(raw,.01),uy=dy/Math.max(raw,.01);
  return {knee:[hip[0]+ux*along+uy*bend,hip[1]+uy*along-ux*bend],foot:[hip[0]+ux*d,hip[1]+uy*d]};
}
// 着地脚由前向后推地；后脚抬跟、收腿，再向前摆。左右腿错开半周期。
export function strideFoot(t,offset=0) {
  const phase=((t*2.6+offset)%1+1)%1;
  if(phase<.6)return [15-32*phase/.6,-2];
  const q=(phase-.6)/.4,e=q*q*(3-2*q);
  return [-17+32*e,-2-22*Math.sin(Math.PI*q)];
}
// 披风扩到 8 个点：根点钉在胸口，上缘向后下方展开、末端收尖，下摆再兜回胯后，
// 因此闭合后是有面积的宽披风而不是一条线。越靠末端摆幅越大、相位越滞后（次级运动）。
// 前端始终留在身体后侧与头部以下，避免遮脸；下摆走胯后而不是两腿之间。
const CAPE_X=[-8,-26,-50,-74,-98,-86,-56,-26];
const CAPE_Y=[-2,1,5,10,16,30,32,24];
// 摆幅沿链条向自由端增大；下摆三点收小，保证上下两缘不会互相穿插、面积始终成立。
const CAPE_WAVE=[1.2,2,2.8,3.6,5.2,4.6,3.4,2.4];
function capeChain(chest,t,running,air,tuck){
  const amp=(running?1:.55)*(air?1.15:1),spread=running?1:.95,lift=air?(tuck?5:2):0;
  const points=[];
  for(let i=0;i<CAPE_X.length;i++){
    const tail=i/(CAPE_X.length-1),lag=i*.45;
    const wave=Math.sin(t*10.5-lag)*amp*CAPE_WAVE[i];
    const sway=Math.cos(t*6.7-lag*.8)*amp*(.4+i*.4);
    const billow=air&&i>=5?3:0; // 腾空时下摆被风兜住，保持厚度
    points.push([chest[0]+CAPE_X[i]*spread+sway*.4,chest[1]+CAPE_Y[i]+billow-lift*tail-wave]);
  }
  return points;
}
// 滑铲时披风压低、向后平流；跪伏时整条披风顺着背脊落到地上。
const SLIDE_CAPE=[[-1,-17],[-26,-26],[-50,-27],[-72,-21],[-92,-27],[-81,-7],[-52,-4],[-24,-12]];
const KNEEL_CAPE=[[-2,-39],[-26,-38],[-50,-32],[-68,-22],[-76,-12],[-64,-4],[-38,-6],[-14,-20]];
// 时间连续的关节姿态，独立于显示器刷新率；物理脚点始终是局部原点。
export function runnerPose(p,t,running=true) {
  if(p.collapse>0){
    const base=runnerPose({...p,collapse:0,slideTime:0,grounded:true},t,false),q=Math.min(1,p.collapse);
    const kneel={hips:[-7,-16],chest:[9,-33],head:[18,-42],hand:[29,-13],elbow:[24,-25],backElbow:[-8,-20],backHand:[-19,-3],kneeA:[13,-3],footA:[-4,-3],kneeB:[-20,-4],footB:[-34,-3],cape:KNEEL_CAPE};
    for(const key of Object.keys(kneel)){if(key==='cape')base.cape=base.cape.map((pt,i)=>pt.map((v,k)=>v+(kneel.cape[i][k]-v)*q));else base[key]=base[key].map((v,k)=>v+(kneel[key][k]-v)*q);}
    return base;
  }
  const phase=t*2.6*Math.PI*2,cycle=Math.sin(phase),air=!p.grounded,slide=p.slideTime>0;
  // 滑铲：低伏前倾，头/手都压在横梁净空线下（净空与判定不变）。
  if(slide) return {hips:[-16,-11],chest:[8,-16],head:[26,-23],hand:[39,-13],elbow:[22,-10],backElbow:[-24,-16],backHand:[-38,-5],kneeA:[6,-7],footA:[30,-3],kneeB:[-27,-5],footB:[-44,-3],cape:SLIDE_CAPE.map(pt=>pt.slice()),squash:1};
  const compression=(p.landPose||0)*16;              // 落地压缩：髋比胸沉得更多，身体真的缩短
  const stretch=Math.min(1,(p.jumpPose||0)/.35)*7;   // 起跳拉伸：上半身先拔高
  const breath=air||running?0:Math.sin(t*1.6);       // 待机呼吸只在上半身放大
  const bob=air?0:running?Math.abs(cycle)*1.2:0;
  const tuck=(p.airSpin||0)>0?1:air&&p.vy<0?.6:0;    // 二段跳收束：膝抬到胸前沿、脚收到身下
  const hipX=running?Math.sin(phase)*1.3:breath*.3;
  const hips=[hipX,-41+compression-bob-breath*.45];
  // 髋向前送时胸向后补、头再补回来；跑动时头略抬、视线提前。
  const chestX=8-hipX*.7+(air?-2:running?0:1.1+breath*.6)+tuck*2;
  const chest=[chestX,-58+compression*.7-bob*.9-breath*1.2-stretch+tuck*2.5];
  const headX=8+hipX*.3+(air?(p.vy<0?-1.5:2.5):running?2.2:-.8)+tuck*5+breath*.4;
  const head=[headX,-73+compression*.5-bob*.8-breath*1.5-stretch*1.35+tuck*5];
  // 前手（持火）与后手反向摆；肩—肘—腕仍是同一条链，握火点不跳。
  const armSwing=running?cycle:Math.sin(t*1.5)*.3;
  const elbow=[13+armSwing*4+(air?-1:0),-39+compression*.7-bob*.55-breath*.6+(air?-2:0)-stretch*.25];
  const hand=[elbow[0]+13+armSwing*4,elbow[1]-4-(air?8:0)-stretch*.8+Math.sin(t*5)*.9];
  const backElbow=[-17-armSwing*6+(air?-2:0),-41+compression*.65+cycle*4-bob*.5];
  const backHand=[-20-armSwing*9,-30+compression*.8+cycle*2-bob*.4];
  const legA=legJoints(hips,air?(tuck?[6,-2-tuck*26]:[8,-2-tuck*18]):running?strideFoot(t):[9,-2]);
  const legB=legJoints(hips,air?(tuck?[-18,-4-tuck*20]:[-22,-4-tuck*12]):running?strideFoot(t,.5):[-11,-2]);
  return {hips,chest,head,hand,elbow,backElbow,backHand,
    kneeA:legA.knee,footA:legA.foot,kneeB:legB.knee,footB:legB.foot,
    cape:capeChain(chest,t,running,air,tuck),squash:1};
}
