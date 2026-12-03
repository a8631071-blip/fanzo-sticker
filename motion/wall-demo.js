(() => {
'use strict';
// Rehearse the actual specimen controls in an inert miniature, not an animated placeholder.
const one=(h,s)=>{const e=h.querySelector(s);if(!e)throw Error('Missing preview control: '+s);return e;};
const click=(h,s='button',i=0)=>{const b=h.querySelectorAll(s)[i];if(!b)throw Error('Missing preview button: '+s+' '+i);b.click();};
const send=(e,t)=>e.dispatchEvent(new Event(t,{bubbles:true}));
const edit=(h,s,v,t='input')=>{const e=one(h,s);e.value=v;send(e,t);};
const key=(e,t,k,extra={})=>e.dispatchEvent(new KeyboardEvent(t,{key:k,bubbles:true,cancelable:true,...extra}));
const vector=(e,type,x=.5,y=.5)=>{
  const b=e.getBoundingClientRect();
  e.dispatchEvent(new PointerEvent(type,{clientX:b.left+b.width*x,clientY:b.top+b.height*y,bubbles:true,pointerId:1,detail:1}));
};
const point=(s,type='pointermove')=>(h,p)=>vector(one(h,s),type,.17+.66*p,.5+.20*Math.sin(Math.PI*2*p));
const play=fn=>({beats:[[.12,fn]]}), tap=(s,i)=>h=>click(h,s,i);
const series=(...f)=>({beats:f.map((x,i)=>[.12+i*.69/Math.max(1,f.length-1),x])});
const slide=(sel,a=0,b=100)=>({draw(h,p){edit(h,sel,Math.round(a+(b-a)*p));}});
const cursor=s=>({draw(h,p){point(s)(h,p);}});
const drag=(s,a=.15,b=.85)=>({beats:[[.05,h=>{const e=one(h,s);e.setPointerCapture=()=>{};e.hasPointerCapture=()=>true;vector(e,'pointerdown',a,.5);}],[.69,h=>vector(one(h,s),'pointerup',b,.58)]],draw(h,p){if(p>=.05&&p<.69)vector(one(h,s),'pointermove',a+(b-a)*p/.69,.5+Math.sin(p*13)*.11);}});
const toggle=(s='button')=>series(tap(s),tap(s));
const steps=(selector,indices)=>series(...indices.map(i=>tap(selector,i)));
const scroller=(h,p,id)=>{
  const f=one(h,'.work-scroll,.scroll-pad,.skew-scroll'),max=f.scrollHeight-f.clientHeight;
  const q=id==='v1-156'?1-Math.abs(2*p-1):id==='v1-198'?Math.min(1,p*2.6):id==='v1-275'?Math.round(p*4)/4:p;
  if(max>0)f.scrollTop=q*max;
};
const p={
  85:cursor('.work-disperse'),89:steps('button',[1,2,3]),91:toggle(),
  95:cursor('.mag-field'),
  97:{beats:[[.08,h=>{const e=one(h,'.drift-card'),b=e.getBoundingClientRect();e.setPointerCapture=()=>{};e.hasPointerCapture=()=>true;e.dataset.demoX=b.left+b.width/2;e.dataset.demoY=b.top+b.height/2;vector(e,'pointerdown');}],[.60,h=>vector(one(h,'.drift-card'),'pointerup')]],draw(h,t){if(t<.08||t>=.60)return;const e=one(h,'.drift-card');e.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:+e.dataset.demoX+170*t,clientY:+e.dataset.demoY-53*Math.sin(t*4)}));}},
  102:toggle(),103:toggle(),107:cursor('.work-gridlight'),111:toggle(),112:toggle(),113:cursor('.work-cardlight .press-card'),
  116:slide('input[type=range]',18,84),
  122:series(h=>vector(one(h,'.work-water'),'click',.3,.38),h=>vector(one(h,'.work-water'),'click',.7,.61)),
  124:cursor('.work-torch'),133:play(tap('button',0)),139:play(tap('button',0)),
  144:steps('button',[2,1,0]),146:play(tap('button')),147:steps('button',[1,1,0]),
  148:series(h=>{one(h,'.work-floating-label').classList.add('demo-focus');},h=>edit(h,'input','楔形試印'),h=>{one(h,'.work-floating-label').classList.remove('demo-focus');edit(h,'input','');}),
  149:steps('button',[3,4,1]),
  151:series(h=>{edit(h,'input','7');click(h);},h=>{edit(h,'input','M-28');click(h);}),
  162:toggle(),163:toggle(),165:toggle(),166:steps('button',[1,3,4]),167:steps('button',[0,2,1]),168:steps('button',[1,2,3]),169:toggle(),171:toggle(),
  180:drag('.scratch-sheet',.13,.86),221:play(tap('button')),
  232:series(h=>key(one(h,'button'),'keydown',' '),h=>key(one(h,'button'),'keyup',' ')),
  233:series(tap('button'),tap('button')),
  235:{draw(h,p){if(p<.80)edit(h,'input[type=range]',Math.min(100,Math.round(p*128)));},beats:[[.80,h=>vector(one(h,'input'),'pointerup')]]},
  236:series(h=>key(one(h,'button'),'keydown',' '),h=>key(one(h,'button'),'keyup',' ')),
  237:toggle(),240:toggle(),242:steps('input',[0,1,2]),
  245:slide('input[type=range]',15,87),
  247:series(tap('button'),h=>edit(h,'input','印刷'),tap('button')),
  248:series(tap('.work-demo-dropdown > button'),tap('.work-drop-list button',1)),
  249:series(h=>{edit(h,'input','紙樣');key(one(h,'input'),'keydown','Enter');},h=>{edit(h,'input','刻版');key(one(h,'input'),'keydown','Enter');},tap('.work-tag')),
  251:play(h=>{const dt=new DataTransfer();dt.items.add(new File(['試印樣本'],'試印樣本.txt',{type:'text/plain'}));one(h,'.drop-demo').dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:dt,cancelable:true}));}),
  256:cursor('.cross-field'),257:cursor('.eyes-demo'),262:toggle(),
  291:series(...[1,4,7].map(i=>h=>vector(h.querySelectorAll('td')[i],'pointerenter'))),
  302:series(h=>key(one(h,'.order-row'),'keydown','ArrowDown',{altKey:true}),h=>key(one(h,'.order-row'),'keydown','ArrowDown',{altKey:true})),
  307:steps('button',[0,3,2,4]),321:series(tap('button'),h=>edit(h,'input','校'),h=>key(one(h,'input'),'keydown','Enter')),
  'v47-1':series(tap('.v47-demo-tools button',0),tap('.patch-tile',5),tap('.v47-demo-tools button',2),tap('.v47-demo-tools button',1)),
  'v47-2':slide('.track-scrub'),
  'v47-46':slide('input[type=range]',0,7),
  'v47-inkflow':{keep:true,draw(h,p){if(h.dataset.inkstate==='ready')edit(h,'input[type=range]',Math.round(p*15));},beats:[[.02,h=>{if(!h.dataset.inkstate)click(h,'.work-bar button');}]]}
};
const resolve=id=>p[id]||p[id.slice(3)]||(window.InteractiveDesk.get(id)?.trigger==='捲動'?{draw:(h,q)=>scroller(h,q,id)}:null);
function create(id,root){
  const spec=resolve(id);if(!spec)throw Error('No preview for '+id);
  let unmount,h,round=-1,beat=-1;
  const fit=()=>root.style.setProperty('--mini-scale',root.parentElement.clientWidth/460);
  const ro=new ResizeObserver(fit);ro.observe(root.parentElement);fit();
  function reset(){unmount?.();unmount=window.InteractiveDesk.mount(id,root);h=root.firstElementChild;beat=-1;}
  reset();
  return {
    paint(ms,cycle){const q=Math.min(1,ms/3600);
      if(round!==cycle){if(round!==-1&&!spec.keep)reset();else beat=-1;round=cycle;}
      const beats=spec.beats||[];while(beat+1<beats.length&&q>=beats[beat+1][0])beats[++beat][1](h);
      spec.draw?.(h,q);root.dataset.frame=Math.round(q*1000);
    },
    dispose(){ro.disconnect();unmount?.();delete root.dataset.frame;}
  };
}
window.WallDemo={create,has:id=>!!resolve(id)};
})();
