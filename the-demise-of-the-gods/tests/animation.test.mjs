import test from 'node:test';
import assert from 'node:assert/strict';
import {runnerPose,strideFoot,legJoints} from '../src/animation.js';

const KEYS=['hips','chest','head','hand','elbow','backElbow','backHand','kneeA','footA','kneeB','footB','cape','squash'];
const RUN={grounded:true,slideTime:0,vy:0,landPose:0};
const AIR_UP={grounded:false,slideTime:0,vy:-600,airSpin:0};
const AIR_DOWN={grounded:false,slideTime:0,vy:320,airSpin:0};
const SPIN={grounded:false,slideTime:0,vy:-600,airSpin:.45};
const SLIDE={grounded:true,slideTime:.5,vy:0};

function pointSegmentDistance(p,a,b){
  const abx=b[0]-a[0],aby=b[1]-a[1],apx=p[0]-a[0],apy=p[1]-a[1];
  const length=abx*abx+aby*aby;
  const t=length?Math.max(0,Math.min(1,(apx*abx+apy*aby)/length)):0;
  return Math.hypot(p[0]-(a[0]+abx*t),p[1]-(a[1]+aby*t));
}
function finitePose(pose){
  for(const key of KEYS)assert.ok(key in pose,'pose 不能缺少既有键 '+key);
  assert.equal(pose.cape.length,8,'披风必须有 8 个点');
  for(const key of KEYS){
    if(key==='cape'){for(const pt of pose.cape){assert.equal(pt.length,2);assert.ok(pt.every(Number.isFinite),'披风坐标必须有限');}}
    else if(key==='squash')assert.ok(Number.isFinite(pose.squash));
    else{assert.equal(pose[key].length,2,key);assert.ok(pose[key].every(Number.isFinite),key+' 必须有限');}
  }
}

test('full stride, idle, jump and tuck keep the knee bend, bone lengths and ground contact',()=>{
  for(let t=0;t<2;t+=1/240){
    for(const {p,running} of [{p:RUN,running:true},{p:RUN,running:false},{p:AIR_UP,running:true},{p:AIR_DOWN,running:true},{p:SPIN,running:true}]){
      const pose=runnerPose(p,t,running);finitePose(pose);
      for(const leg of ['A','B']){
        const h=pose.hips,k=pose['knee'+leg],f=pose['foot'+leg];
        assert.ok(f[1]>h[1],'脚必须在髋下方，膝圆交才取到朝前的膝');
        const cross=(k[0]-h[0])*(f[1]-k[1])-(k[1]-h[1])*(f[0]-k[0]);
        assert.ok(cross>0,'膝盖不能反关节（'+leg+' 腿）');
        assert.ok(Math.abs(Math.hypot(k[0]-h[0],k[1]-h[1])-22)<.001,'大腿长 22');
        assert.ok(Math.abs(Math.hypot(k[0]-f[0],k[1]-f[1])-23)<.001,'小腿长 23');
      }
      if(!p.grounded)continue;
      assert.ok(pose.footA[1]<=-1.9,'脚底不能穿地 A');assert.ok(pose.footB[1]<=-1.9,'脚底不能穿地 B');
      if(p.slideTime===0){
        assert.ok(pose.hips[1]<=-40,'站立跑动髋不降到蹲跑');
        for(const leg of ['A','B'])if(pose['foot'+leg][1]>-2.1){
          const h=pose.hips,k=pose['knee'+leg],f=pose['foot'+leg];
          const cosine=((h[0]-k[0])*(f[0]-k[0])+(h[1]-k[1])*(f[1]-k[1]))/(22*23);
          assert.ok(Math.acos(Math.max(-1,Math.min(1,cosine)))>2,'支撑腿膝角大于约 115 度');
        }
      }
    }
  }
  assert.ok(strideFoot(.2/2.6)[0]>strideFoot(.4/2.6)[0],'支撑脚由前向后推地');
  assert.ok(strideFoot(.8/2.6)[1]<-15,'摆动脚抬起向前');
  const joints=legJoints([0,-41],[8,-2]);
  assert.ok(Math.abs(Math.hypot(joints.knee[0],joints.knee[1]+41)-22)<.001,'legJoints 仍按 22 腿长求解');
});

test('idle breathing has visible amplitude without sinking into a squat or lifting a foot',()=>{
  let minHead=Infinity,maxHead=-Infinity,minHips=Infinity,maxHips=-Infinity;
  for(let t=0;t<4;t+=1/120){
    const pose=runnerPose({...RUN},t,false);finitePose(pose);
    minHead=Math.min(minHead,pose.head[1]);maxHead=Math.max(maxHead,pose.head[1]);
    minHips=Math.min(minHips,pose.hips[1]);maxHips=Math.max(maxHips,pose.hips[1]);
    assert.ok(pose.hips[1]<=-40,'呼吸时髋仍在站立高度，不能蹲下');
    assert.ok(pose.footA[1]===-2&&pose.footB[1]===-2,'待机双脚不离开地面');
    assert.ok(pose.chest[0]>pose.hips[0],'待机时身体朝持火的前手一侧倾');
  }
  assert.ok(maxHead-minHead>1.5,'待机呼吸要在头/胸上看得见（幅度 > 1.5px）');
  assert.ok(maxHips-minHips<1.2,'髋部只做轻微起伏');
  assert.ok(maxHips<=-40,'待机髋高不能降到蹲姿');
});

test('takeoff stretches, landing compresses hips more than chest, double jump tucks clearly',()=>{
  const ground=runnerPose({...RUN,jumpPose:0,landPose:0},.1,true);
  const rise=runnerPose({...AIR_UP,jumpPose:.35},.1,true);
  assert.ok(rise.head[1]<ground.head[1]-3,'起跳时上半身被拉长');
  assert.ok(rise.chest[1]<ground.chest[1]-2,'起跳拉伸要体现在胸口');
  assert.ok(rise.hand[1]<ground.hand[1]-2,'起跳时手臂向上伸展');
  const land=runnerPose({...RUN,landPose:.2},.1,true);
  const hipsDrop=land.hips[1]-ground.hips[1],chestDrop=land.chest[1]-ground.chest[1];
  assert.ok(hipsDrop>2,'落地压缩让髋明显下沉');
  assert.ok(hipsDrop>chestDrop+.5,'压缩是髋沉得比胸多，而不是整体平移');
  const air=runnerPose({...AIR_UP,jumpPose:0},.1,true);
  const spin=runnerPose({...SPIN,jumpPose:0},.1,true);
  assert.ok(spin.footA[1]<air.footA[1]-4,'二段跳收腿，脚收向身下');
  assert.ok(spin.kneeA[0]>spin.hips[0]+12,'收束时膝抬到身体前方，方向明确');
  assert.ok(spin.head[1]>air.head[1],'收束时头低向胸口');
});

function polygonArea(points){
  let sum=0;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    sum+=a[0]*b[1]-b[0]*a[1];
  }
  return Math.abs(sum)/2;
}
test('cape is a wide eight-point chain: area, behind the face, clear of the legs',()=>{
  const states=[{p:RUN,running:true},{p:RUN,running:false},{p:AIR_UP,running:true},{p:AIR_DOWN,running:true},{p:SPIN,running:true},{p:SLIDE,running:true}];
  for(const {p,running} of states)for(let t=0;t<2;t+=1/120){
    const pose=runnerPose(p,t,running),cape=pose.cape;
    assert.equal(cape.length,8);
    assert.ok(Math.hypot(cape[0][0]-pose.chest[0],cape[0][1]-pose.chest[1])<12,'披风根点钉在胸口');
    // 回归：披风必须是宽大有下摆的布，不是贴成一条线。用闭合面积与展开尺寸锁住。
    const xs=cape.map(pt=>pt[0]),ys=cape.map(pt=>pt[1]);
    assert.ok(polygonArea(cape)>1100,'披风要有面积（不能被压成细丝带）');
    assert.ok(Math.max(...xs)-Math.min(...xs)>55,'披风要向后展开');
    assert.ok(Math.max(...ys)-Math.min(...ys)>18,'披风要有垂下的下摆');
    assert.ok(Math.max(...ys)-cape[0][1]>12,'下摆低于肩后根点');
    for(let i=0;i<cape.length;i++){
      const next=cape[(i+1)%cape.length];
      assert.ok(Math.hypot(cape[i][0]-next[0],cape[i][1]-next[1])<40,'相邻点不能突然拉断');
    }
    for(let i=1;i<cape.length;i++){
      const dy=Math.abs(cape[i][1]-pose.head[1]),dx=Math.abs(cape[i][0]-pose.head[0]);
      assert.ok(!(dx<14&&dy<15),'披风不能遮住脸');
      assert.ok(cape[i][0]<pose.head[0]-6,'披风前端留在头后侧');
      for(const leg of ['A','B']){
        const h=pose.hips,k=pose['knee'+leg],f=pose['foot'+leg];
        assert.ok(pointSegmentDistance(cape[i],h,k)>2.5,'披风不穿大腿 '+leg);
        assert.ok(pointSegmentDistance(cape[i],k,f)>2.5,'披风不穿小腿 '+leg);
      }
    }
  }
});

test('cape tip moves more than the pinned root and stays continuous between frames',()=>{
  let rootMin=Infinity,rootMax=-Infinity,tipMin=Infinity,tipMax=-Infinity,previous=null;
  for(let t=0;t<2;t+=1/240){
    const pose=runnerPose({...RUN},t,true),cape=pose.cape;
    const tip=cape[4]; // 链条最外侧的自由端；0 是钉在胸口的根点
    rootMin=Math.min(rootMin,cape[0][1]);rootMax=Math.max(rootMax,cape[0][1]);
    tipMin=Math.min(tipMin,tip[1]);tipMax=Math.max(tipMax,tip[1]);
    if(previous)for(let i=0;i<cape.length;i++){
      const step=Math.hypot(cape[i][0]-previous[i][0],cape[i][1]-previous[i][1]);
      assert.ok(step<4,'披风逐帧连续，没有跳点');
    }
    previous=cape.map(pt=>pt.slice());
  }
  assert.ok(tipMax-tipMin>(rootMax-rootMin)*2,'披风末端做次级摆动，根点只随身体走');
});

test('pose is a pure function: same input, same output, never mutates the actor',()=>{
  for(const {p,running} of [{p:RUN,running:true},{p:RUN,running:false},{p:AIR_UP,running:true},{p:SPIN,running:true},{p:{...RUN,collapse:.6},running:false},{p:SLIDE,running:true}]){
    const before=JSON.stringify(p);
    const first=runnerPose(p,1.234,running),second=runnerPose(p,1.234,running);
    assert.deepEqual(first,second,'同一输入必须得到同一姿态');
    assert.equal(JSON.stringify(p),before,'姿态函数不能修改入参');
    if(!(p.collapse>0))assert.notEqual(first.hips,second.hips,'每次返回独立数组，材质层改不到缓存');
  }
});

test('slide keeps a low forward-leaning body under the tested beam clearance',()=>{
  const pose=runnerPose({...SLIDE},.37,true);finitePose(pose);
  assert.ok(pose.head[1]>=-31,'滑铲头顶仍在横梁净空线以下');
  assert.ok(pose.hand[1]>-43,'滑铲时持火手不低于测试净空线');
  assert.ok(pose.head[0]>pose.hips[0],'滑铲前倾，头在髋前');
  assert.ok(pose.head[0]>pose.chest[0],'滑铲时头探到胸前');
  assert.ok(pose.hips[1]>-16,'滑铲压低重心但不趴地');
});
