'use strict';
importScripts('ink-field.js');
onmessage=e=>{
  try{const frames=InkField.makeInk(e.data);postMessage({frames},frames.map(f=>f.buffer));}
  catch(err){postMessage({error:String(err.message||err)});}
};
