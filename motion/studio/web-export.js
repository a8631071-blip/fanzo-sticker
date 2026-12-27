// Browser-only export. PNG frames come from the browser's native lossless encoder.
window.FanzoExport=(()=>{
 const bytes=(...v)=>Uint8Array.of(...v),int=n=>bytes(n>>>24,n>>>16,n>>>8,n)
 const table=Uint32Array.from({length:256},(_,v)=>{for(let k=0;k<8;k++)v=v&1?0xedb88320^(v>>>1):v>>>1;return v})
 function chunk(name,...parts){
  const type=new TextEncoder().encode(name);let crc=-1,n=0
  for(const a of [type,...parts]){n+=a.length;for(const x of a)crc=(crc>>>8)^table[(crc^x)&255]}
  return [int(n-4),type,...parts,int(~crc)]
 }
 async function png(canvas){
  const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'))
  const buf=new Uint8Array(await blob.arrayBuffer()),view=new DataView(buf.buffer),data=[]
  for(let at=8;at<buf.length;){
   const n=view.getUint32(at)
   if(view.getUint32(at+4)===0x49444154)data.push(buf.subarray(at+8,at+8+n))
   at+=12+n
  }
  if(!data.length||buf[25]!==6)throw Error('RGBA')
  return {head:buf.slice(0,33),data}
 }
 // Detect the largest connected silhouette on the rendered frame, ignoring transparent padding.
 const map=document.createElement('canvas');map.width=map.height=128
 const mc=map.getContext('2d',{willReadFrequently:true}),q=new Int32Array(16384),marks=new Int32Array(16384)
 function watermark(canvas){
  mc.clearRect(0,0,128,128);mc.drawImage(canvas,0,0,128,128)
  const a=mc.getImageData(0,0,128,128).data
  let best=0,bounds,id=0,chosen
  marks.fill(0)
  for(let i=0;i<16384;i++){
   if(marks[i]||a[i*4+3]<16)continue
   let lo=128,hi=0,t=128,b=0,end=1,weight=0
   marks[i]=++id;q[0]=i
   for(let j=0;j<end;j++){
    const v=q[j],x=v%128,y=v>>7
    weight+=a[v*4+3];lo=Math.min(lo,x);hi=Math.max(hi,x);t=Math.min(t,y);b=Math.max(b,y)
    for(let yy=Math.max(0,y-1);yy<=Math.min(127,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(127,x+1);xx++){
     const z=yy*128+xx
     if(!marks[z]&&a[z*4+3]>=16){marks[z]=id;q[end++]=z}
    }
   }
   weight*=1-.12*Math.abs((lo+hi)/2-64)/64
   if(weight>best){best=weight;bounds=[lo,hi,t,b];chosen=id}
  }
  if(!best)return false
  const [l,r,t,b]=bounds,w=r-l+1,h=b-t+1,m=(l+r)/2
  let anchor=m,y=t+.72*h,score=-Infinity
  for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
   const z=j*128+i
   if(marks[z]!==chosen)continue
   const s=a[4*z+3]/255*.35-((i-m)/w)**2*3-((j-t-.72*h)/h)**2*9
   if(s>score){score=s;anchor=i;y=j}
  }
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  let span=Math.max(56,w*W/128*.62),text=span<123?'✳ Fanzo':'✳ Fanzo Motion Studio'
  span=Math.min(span,W*.88)
  const x=Math.max(span/2+2,Math.min(W-span/2-2,(anchor+.5)*W/128))
  c.save();c.font='bold 32px Arial,sans-serif'
  const size=Math.max(10,Math.min(H*.11,32*span/c.measureText(text).width))
  c.font='bold '+size+'px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.lineJoin='round';c.lineWidth=Math.max(2,size*.15);c.strokeStyle='#10182b';c.fillStyle='#fff'
  const py=Math.max(size*.6,Math.min(H-size*.6,(y+.5)*H/128))
  c.globalAlpha=.58;c.strokeText(text,x,py,span);c.globalAlpha=.78;c.fillText(text,x,py,span);c.restore()
  return true
 }
 async function encode(canvas,render,mode,background,count,progress){
  const gif=mode!=='apng',transparent=mode==='gif',w=canvas.width,h=canvas.height
  const enc=gif?FanzoGIF.GIFEncoder():null,parts=[],c=canvas.getContext('2d',{willReadFrequently:true})
  let seq=0
  for(let i=0;i<count;i++){
   render(i/10)
   if(!watermark(canvas))throw Error('empty')
   if(gif){
    if(!transparent){c.save();c.globalCompositeOperation='destination-over';c.fillStyle=background;c.fillRect(0,0,w,h);c.restore()}
    const rgba=c.getImageData(0,0,w,h).data
    const palette=FanzoGIF.quantize(rgba,255,{format:'rgb565'}),index=FanzoGIF.applyPalette(rgba,palette,'rgb565')
    if(transparent){
     palette.unshift([0,0,0])
     for(let j=0;j<index.length;j++)index[j]=rgba[4*j+3]<96?0:index[j]+1
    }
    enc.writeFrame(index,w,h,{palette,transparent,transparentIndex:0,dispose:2,delay:100,repeat:0})
   }else{
    const {head,data}=await png(canvas)
    if(i===0)parts.push(head,...chunk('acTL',int(count),int(0)))
    parts.push(...chunk('fcTL',int(seq++),int(w),int(h),int(0),int(0),bytes(0,1,0,10,0,0)))
    parts.push(...(i===0?chunk('IDAT',...data):chunk('fdAT',int(seq++),...data)))
   }
   progress(i+1,count)
   await new Promise(r=>setTimeout(r,0))
  }
  if(gif){enc.finish();return new Blob([enc.bytes()],{type:'image/gif'})}
  return new Blob([...parts,...chunk('IEND')],{type:'image/png'})
 }
 return {watermark,encode}
})()
