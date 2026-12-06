const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.resolve(__dirname,'../outputs/横版射击Demo.html'),'utf8');
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function makeGame(options={}){
 const store=options.store||new Map(),elements={},events={},drawn={world:[],labels:[]};
 function context(name){
  let matrix={a:1,b:0,c:0,d:1,e:0,f:0},stack=[];
  const base={setTransform(a,b,c,d,e,f){matrix={a,b,c,d,e,f}},getTransform(){return {...matrix}},save(){stack.push({...matrix})},restore(){matrix=stack.pop()||matrix},translate(x,y){matrix.e+=matrix.a*x+matrix.c*y;matrix.f+=matrix.b*x+matrix.d*y},scale(x,y){matrix.a*=x;matrix.b*=x;matrix.c*=y;matrix.d*=y},fillText(...args){drawn[name].push(args)},measureText(){return {width:10}},beginPath(){},closePath(){},moveTo(){},lineTo(){},fill(){},stroke(){},arc(){},createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}}};
  return new Proxy(base,{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true}});
 }
 const contexts={game:context('world'),labels:context('labels')};
 const noop=()=>{};
 function element(id){
  return elements[id]??={
   id,textContent:'',innerHTML:'',value:'',checked:false,hidden:false,dataset:{},style:{},open:false,
   classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},
   addEventListener:noop,removeEventListener:noop,setAttribute:noop,getAttribute:()=>null,
   showModal(){this.open=true},close(){this.open=false},
   getContext:()=>contexts[id]||context('world'),
   getBoundingClientRect:()=>({width:options.width||960,height:options.height||540}),
   querySelectorAll:()=>[],querySelector:()=>null,closest:()=>null
  };
 }
 const document={getElementById:element,querySelectorAll:()=>[],querySelector:()=>null,addEventListener:(e,f)=>events[e]=f,fullscreenElement:null,exitFullscreen:()=>Promise.resolve(),documentElement:{}};
 const localStorage={getItem(k){if(options.failRead)throw Error('blocked');return store.get(k)??null},setItem(k,v){if(options.failWrite)throw Error('blocked');store.set(k,v)},removeItem(k){store.delete(k)}};
 const sandbox={document,window:{devicePixelRatio:options.dpr||1,addEventListener:(e,f)=>events[e]=f,requestAnimationFrame:noop},localStorage,requestAnimationFrame:noop,setTimeout:(f)=>0,clearTimeout:noop,setInterval:()=>1,clearInterval:noop,Math,JSON,console,Promise,ResizeObserver:undefined};
 vm.createContext(sandbox);vm.runInContext(code,sandbox);
 return {run:s=>vm.runInContext(s,sandbox),sandbox,store,elements,events,drawn};
}
module.exports={makeGame,html,code};
