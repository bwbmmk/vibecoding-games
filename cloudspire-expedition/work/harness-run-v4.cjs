// Test-only fixtures. Never concatenated into the game.
const fixtureSource=String.raw`
function fixtureEnterStage(){
 if(!EX_RUN)return false;
 if(![1,2].includes(EX_RUN.routeVersion))return exEnterStage();
 // Initial combat fixtures use a real offered choice, including its transaction.
 if(EX_RUN.stageIndex===0&&EX_RUN.phase==='route'){
  exResumeRunPhase();return exChooseRoute(EX_RUN.pending.options[0].id);
 }
 // Isolated boss/equipment tests deliberately jump ahead without playing earlier
 // stages. Supply coherent history, without pretending those stages awarded loot.
 for(let act=0;act<3;act++){
  const pool=EX_RUN.routePools[act],count=Math.max(0,Math.min(2,EX_RUN.stageIndex-act*3+1));
  pool.selected=pool.selected.slice(0,count);
  while(pool.selected.length<count)pool.selected.push(pool.candidates.find(o=>!pool.selected.includes(o.id)).id);
  for(let i=0;i<count;i++){const option=pool.candidates.find(o=>o.id===pool.selected[i]);Object.assign(EX_RUN.plan[act*3+i],{levelId:option.levelId,modifierId:option.modifierId});}
 }
 EX_RUN.phase='combat';EX_RUN.pending=null;EX_RUN.routeMod=exStage().kind==='normal'?exStage().modifierId:null;
 if(!exNormalizeRun(EX_RUN))throw Error('Invalid synthetic combat fixture');
 return exEnterStage();
}
`;

const base=require('./harness-v050.cjs');
module.exports={...base,makeGame(options){const g=base.makeGame(options);g.run(fixtureSource);return g;}};
