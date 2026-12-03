'use strict';
// Independent translucent pigment solver, designed for the demonstration rather than the desktop export engine.
(function(scope){
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function makeInk({w,h,mask,count=16,source='side',strength=.7,retreat=.55,seed=14,onFrame}){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<16||h<16||w*h>25000||mask.length!==w*h||!Number.isInteger(count)||count<5||count>20)throw Error('Invalid ink field dimensions');
  const n=w*h, frames=[], d=new Float32Array(n), next=new Float32Array(n), vx=new Float32Array(n),vy=new Float32Array(n), deposit=new Float32Array(n);
  let p=new Float32Array(n), q=new Float32Array(n);
  const sample=(field,x,y)=>{x=clamp(x,0,w-1);y=clamp(y,0,h-1);const a=Math.floor(x),b=Math.floor(y),j=b*w+a,u=x-a,v=y-b,w2=a<w-1?1:0,h2=b<h-1?w:0;return (field[j]*(1-u)+field[j+w2]*u)*(1-v)+(field[j+h2]*(1-u)+field[j+w2+h2]*u)*v;};
  // Soft target potential provides distributed attraction across the printable glyph, not a center-point magnet.
  for(let k=0;k<38;k++){
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;q[i]=(p[i-1]+p[i+1]+p[i-w]+p[i+w])*.237+mask[i]*.018;}
    [p,q]=[q,p];
  }
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const flow=Array.from({length:5},()=>2+rng()*4);
  const draw=(t)=>{const rgba=new Uint8ClampedArray(n*4);for(let i=0;i<n;i++){const x=i%w,y=Math.floor(i/w),flowing=clamp(d[i],0,1),settled=deposit[i],blend=settled/(settled+flowing+.001);rgba[i*4]=100-66*blend+22*Math.sin(y*.17);rgba[i*4+1]=34+26*blend+22*Math.sin(x*.12);rgba[i*4+2]=122-45*blend;rgba[i*4+3]=255*clamp((1-(1-flowing*.88)*(1-settled))*1.06,0,1);}frames.push(rgba);onFrame?.(rgba,t);};
  draw(0);
  const steps=(count-1)*6;
  for(let t=1;t<=steps;t++){
    const end=t/steps,falloff=end>.55?(end-.55)/.45:0;
    const ramp=source==='swirl'?[(.5+.35*Math.sin(t*.13))*w,(.51+.36*Math.cos(t*.13))*h]:[w*.13+.065*w*Math.sin(t*.104),h*(.39+.26*Math.sin(t*.068))];
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;
      const phase=t*.068,rx=(x-w*.5)/w,ry=(y-h*.5)/h,angle=Math.exp(-2.9*(rx*rx+ry*ry));
      vx[i]=(source==='swirl'?-2.4*ry*angle:1.28)*(1-falloff*.87)+strength*(Math.sin(y*.137+flow[0]+phase)*.8+Math.cos(x*.17+y*.12-phase+flow[1])*.65)+26*(p[i+1]-p[i-1]);
      vy[i]=(source==='swirl'?2.4*rx*angle:.12)*(1-falloff*.8)+strength*(Math.sin(x*.16+flow[2]-phase)*.74+Math.cos(y*.18+x*.13+phase+flow[3])*.47)+26*(p[i+w]-p[i-w]);
      const xx=x-vx[i],yy=y-vy[i],incoming=sample(d,xx,yy)*.69+(sample(d,xx-1,yy)+sample(d,xx+1,yy)+sample(d,xx,yy-1)+sample(d,xx,yy+1))*.0775;
      const core=Math.exp(-((x-ramp[0])**2*.113+(y-ramp[1])**2*.077)),emitter=end<.58?core*(.45+.14*Math.sin(t*.16))*(1-end*.6):0;
      const catchment=mask[i]*incoming*(.055+end*.25);
      deposit[i]=clamp(deposit[i]+catchment*(1-deposit[i])*.65,0,1);
      next[i]=clamp(incoming*(.987-falloff*(.055+.16*retreat)*(1-mask[i]))-catchment*.78+emitter,0,1);
    }
    d.set(next);
    if(t%6===0)draw(t);
  }
  return frames;
}
if(typeof module!=='undefined')module.exports={makeInk};else scope.InkField={makeInk};
})(typeof self!=='undefined'?self:globalThis);
