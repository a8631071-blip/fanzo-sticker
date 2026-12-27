/* Fanzo web preview. Normalized boxes refer to the uncropped original. */
window.FanzoPreview = function(view){
 const tau=2*Math.PI, n=512
 const make=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d',{willReadFrequently:true})}
 const src=make(),base=make(),layer=make(),lit=make(),result=make()
 let w,h,X,Y,ox,oy,pixels,parts=[],signature='',clip=false
 const box=r=>[Math.round(r[0]*w+X),Math.round(r[1]*h+Y),Math.round(r[2]*w),Math.round(r[3]*h)]
 function load(img){
  const s=410/Math.max(img.width,img.height)
  w=Math.max(1,Math.round(s*img.width));h=Math.max(1,Math.round(s*img.height));X=Math.floor((n-w)/2);Y=Math.floor((n-h)/2)
  src.clearRect(0,0,n,n);src.imageSmoothingQuality='high';src.drawImage(img,X,Y,w,h)
  pixels=src.getImageData(0,0,n,n).data;signature=''
 }
 function resize(size){
  const [a,b]=[[512,512],[320,270],[180,180]][size]
  if(a!==view.width||b!==view.height){view.width=a;view.height=b}
  ox=(a/b-1)*256;oy=0
 }
 function bounds(r=[0,0,1,1]){
  const [a,b,c,d]=box(r);return [(a+ox)/(512+2*ox),b/n,c/(512+2*ox),d/n]
 }
 function hit(x,y){return [(x*(512+2*ox)-ox-X)/w,(y*n-Y)/h]}
 function prepare(list){
  const key=JSON.stringify(list.map(t=>[t.rect,t.mode]))
  if(signature===key)return
  signature=key
  parts=list.map(t=>{
   if(!t.rect)return null
   const [x,y,a,b]=box(t.rect)
   let cut=false,ink=false
   for(let j=0;j<b;j++)for(let i=0;i<a;i++)if(pixels[((j+y)*n+x+i)*4+3]>12){
    ink=true;if(i<2||i>=a-2||j<2||j>=b-2)cut=true
   }
   return {x,y,a,b,ink,cut,detach:t.mode==='cut'||(!cut&&t.mode!=='soft')}
  })
 }
 function motion(t,time){
  let dx=0,dy=0,sx=1,sy=1,r=0,lights=[]
  for(const [k,e] of Object.entries(t.fx)){
   if(e.off||!e.power)continue
   const A=e.power/50,p=(time*e.speed/2*e.dir%1+1)%1,f=Math.sin(p*tau)*A
   switch(k){
    case 'breath':sx*=1+f*.025;sy*=1+f*.052;break
    case 'bounce':dy-=Math.sin(p*Math.PI)**2*.16*A;sy*=1-.05*A*Math.cos(p*tau);break
    case 'jelly':sx*=1+f*.115;sy*=1-f*.13;break
    case 'swayX':dx+=f*.13;break
    case 'swayY':dy+=f*.105;break
    case 'spin':r+=p*tau+(A-1)*Math.sin(p*tau)*.84;break
    case 'heartbeat':{const q=A*(Math.exp(-((p-.22)**2)*185)+.68*Math.exp(-((p-.45)**2)*260))*.14;sx*=1+q;sy*=1+q;break}
    case 'wag':r+=.25*f;break
    default:lights.push({k,p,A,color:e.color})
   }
  }
  return {dx,dy,sx,sy,r,lights}
 }
 function lighting(c,m,x,y,a,b){
  for(const {k,p,A,color} of m.lights){
   const wave=(1-Math.cos(tau*p))*.5
   c.save();c.globalCompositeOperation='source-atop';c.fillStyle=color
   if(k==='shine'){
    const u=x+a*(1.8*p-.4),g=c.createLinearGradient(u-a*.2,y,u+a*.2,y+a*.1)
    g.addColorStop(0,color+'00');g.addColorStop(.5,color);g.addColorStop(1,color+'00')
    c.fillStyle=g;c.globalAlpha=.44*A;c.fillRect(x,y,a,b)
   }else if(k==='flash'){c.globalAlpha=.34*A*wave;c.fillRect(x,y,a,b)}
   else if(k==='glow'){
    lit.clearRect(0,0,n,n);lit.drawImage(c.canvas,0,0);c.globalCompositeOperation='destination-over'
    c.globalAlpha=Math.min(1,A*(.25+.74*wave));c.shadowColor=color;c.shadowBlur=3+Math.min(a,b)*.09*A*wave;c.drawImage(lit.canvas,0,0)
   }else{
    c.globalCompositeOperation='source-over'
    for(let i=0;i<7;i++){
     const v=Math.max(0,Math.sin((p+i*.37)*tau)),s=Math.min(a,b)*.084*v*A
     c.save();c.translate(x+(.12+.76*((i*.57+.08)%1))*a,y+(.08+.8*((i*.31+.19)%1))*b);c.rotate(p*Math.PI)
     c.beginPath();for(let j=0;j<8;j++){const d=j%2?s*.22:s;c.lineTo(Math.cos(j*tau/8)*d,Math.sin(j*tau/8)*d)}
     c.fill();c.restore()
    }
   }
   c.restore()
  }
 }
 function stamp(c,m,x,y,a,b,whole=false){
  const {dx,dy,sx,sy,r}=m
  c.save();c.translate(x+a*(.5+dx),y+b*(.5+dy));c.rotate(r);c.scale(sx,sy);c.translate(-x-a/2,-y-b/2)
  const mat=c.getTransform()
  for(const u of [x,x+a])for(const v of [y,y+b]){
   const pt=mat.transformPoint({x:u,y:v});if(pt.x<0||pt.y<0||pt.x>512||pt.y>512)clip=true
  }
  c.drawImage(layer.canvas,0,0);c.restore()
 }
 // Blend displacement into the original at the four edges. Sampling never clears a rectangle.
 function deform(m,{x,y,a,b}){
  const data=base.getImageData(x,y,a,b),d=data.data,s=d.slice(),C=Math.cos(m.r),S=Math.sin(m.r)
  for(let j=0;j<b;j++)for(let i=0;i<a;i++){
   const edge=Math.min(i/(a*.24),j/(b*.24),(a-i-1)/(a*.24),(b-j-1)/(b*.24),1)
   const t=edge*edge*(3-2*edge),u=i-a*(.5+m.dx),v=j-b*(.5+m.dy)
   const px=Math.min(a-1,Math.max(0,i+t*((C*u+S*v)/m.sx+a/2-i))),py=Math.min(b-1,Math.max(0,j+t*((C*v-S*u)/m.sy+b/2-j)))
   const l=px|0,k=py|0,f=px-l,g=py-k,idx=4*(k*a+l),D=4*(j*a+i),R=l<a-1?4:0,B=k<b-1?a*4:0
   for(let z=0;z<4;z++){const q=idx+z;d[D+z]=(1-g)*((1-f)*s[q]+f*s[q+R])+g*((1-f)*s[q+B]+f*s[q+R+B])}
  }
  base.putImageData(data,x,y)
  if(!m.lights.length)return
  layer.clearRect(0,0,n,n);layer.drawImage(base.canvas,x,y,a,b,x,y,a,b);lighting(layer,m,x,y,a,b)
  base.save();base.beginPath();base.rect(x,y,a,b);base.clip();base.globalCompositeOperation='source-atop';base.drawImage(layer.canvas,0,0);base.restore()
 }
 function frame(targets,time,solo,original){
  prepare(targets);clip=false
  const active=i=>!original&&!targets[i].mute&&(solo==null||solo===i)&&Object.values(targets[i].fx).some(e=>!e.off&&e.power)
  base.clearRect(0,0,n,n);base.drawImage(src.canvas,0,0)
  parts.forEach((p,i)=>{if(p?.detach&&active(i))base.clearRect(p.x,p.y,p.a,p.b)})
  parts.forEach((p,i)=>{
   if(!p||!active(i))return
   const {x,y,a,b}=p,m=motion(targets[i],time)
   if(!p.detach)return deform(m,p)
   layer.clearRect(0,0,n,n);layer.drawImage(src.canvas,x,y,a,b,x,y,a,b);lighting(layer,m,x,y,a,b);stamp(base,m,x,y,a,b)
  })
  const c=view.getContext('2d');c.clearRect(0,0,view.width,view.height)
  if(active(0)){
   const m=motion(targets[0],time)
   layer.clearRect(0,0,n,n);layer.drawImage(base.canvas,0,0);lighting(layer,m,X,Y,w,h)
   result.clearRect(0,0,n,n);stamp(result,m,X,Y,w,h,true)
  }
  c.imageSmoothingQuality='high';c.drawImage(active(0)?result.canvas:base.canvas,ox*view.height/n,0,view.height,view.height)
  return {parts,clip}
 }
 return {load,resize,bounds,hit,frame}
}
