"use strict";
// Static Worker assets. No request to the desktop, no private room decisions.
window.CreaseCloud=(()=>{
 const cache=new Map(), pending=new Map();
 let worker,serial=0;
 function load(name){
  const version=["methodology","fe93fd9d-2026","ba607b88-2016"].includes(name)?"?v=4":"";
  if(!cache.has(name))cache.set(name,fetch("./current/"+name+".json"+version).then(async res=>{
   if(!res.ok||res.redirected)throw Error("Could not open Crease Index. Reload to try again.");
   return res.json();
  }).catch(err=>{cache.delete(name);throw err}));
  return cache.get(name);
 }
 function calculate(action,args){
  if(!worker){
   worker=new Worker("./current/impact-worker.js?v=4");
   worker.onmessage=({data:{id,error,result}})=>{
    const req=pending.get(id);pending.delete(id);
    if(req)error?req.reject(Error(error)):req.resolve(result);
   };
   worker.onerror=()=>{
    for(const req of pending.values())req.reject(Error("Unable to open the match data. Please reload."));
    pending.clear();worker.terminate();worker=null;
   };
  }
  return new Promise((resolve,reject)=>{
   const id=++serial;pending.set(id,{resolve,reject});worker.postMessage({id,action,...args});
  });
 }
 return async function hosted(action,args){
  if(["prices","methodology","index"].includes(action))return load(action);
  if(action==="records"&&args.mask===4095)return load("records");
  if(action==="player"&&args.mask===4095){
   const name=args.pid+"-"+args.year;
   if(["fe93fd9d-2026","ba607b88-2016"].includes(name))return load(name);
  }
  if(action==="records"||action==="player")return calculate(action,args);
  throw Error("Unknown request.");
 };
})();