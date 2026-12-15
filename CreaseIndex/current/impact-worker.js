"use strict";
// Browser counterpart of research/impact.py. Immutable model coefficients and
// Python's bootstrap indices are loaded only when a reader changes a selection.
const full=4095, seasons=new Map(), totals=new Map();
let meta,reference,draws,indexed,profiles,ready;
const round=(n,k=6)=>Number(n.toFixed(k));
async function read(path,packed=false){
 const res=await fetch(path);
 if(!res.ok||res.redirected)throw Error("Unable to load match data. Please try again.");
 if(!packed)return res.json();
 const decoded=res.body.pipeThrough(new DecompressionStream("gzip"));
 return new Response(decoded).arrayBuffer();
}
async function initialize(){
 [meta,reference,draws]=await Promise.all([read("meta.json"),read("records.json"),read("draws.bin",true)]);
 draws=new Uint8Array(draws);
 indexed=new Map(meta.ids.map((pid,i)=>[pid,i]));
 profiles=new Map();
 for(const row of reference.rows){
  const p=Object.fromEntries(reference.columns.map((name,i)=>[name,row[i]]));
  if(!profiles.has(p.id))profiles.set(p.id,[]);
  profiles.get(p.id).push(p);
 }
}
async function season(y){
 if(!seasons.has(y))seasons.set(y,read(y+".bin",true).then(buf=>{
  let offset=0;
  const n=buf.byteLength/4/meta.columns.reduce((s,c)=>s+c[2],0),f={n};
  if(!Number.isInteger(n))throw Error("Incomplete season data.");
  for(const [name,kind,size] of meta.columns){
   const C=kind==="<f4"?Float32Array:Int32Array;
   f[name]=new C(buf,offset,n*size);offset+=4*n*size;
  }
  return f;
 }).catch(e=>{seasons.delete(y);throw e}));
 return seasons.get(y);
}
function evaluate(f,mask){
 const n=f.n,bat=f.bat_effects,bowl=f.bowl_effects;
 const xb=new Float64Array(n),xd=new Float64Array(n),xc=new Float64Array(n),xw=new Float64Array(n);
 const cost=mask&2048?f.cost:new Float64Array(n).fill(10);
 const blocks=[0];
 for(let g=0;g<11;g++)if(mask&(1<<g))blocks.push(n*(g+1));
 for(let k=0;k<n;k++){
  let b=0,d=0,c=0,w=0,l=0;
  for(const offset of blocks){
   const i=k+offset;
   b+=bat[2*i];d+=bat[2*i+1];
   c+=bowl[3*i];w+=bowl[3*i+1];l+=bowl[3*i+2];
  }
  const exposure=f.legal[k]/Math.max(.75,1/(1+Math.exp(-l)));
  xb[k]=Math.exp(b)*f.faced[k];xd[k]=f.faced[k]/(1+Math.exp(-d));
  xc[k]=Math.exp(c)*exposure;xw[k]=exposure/(1+Math.exp(-w));
 }
 return {xb,xd,xc,xw,cost};
}
function summarize(f,y,mask){
 const key=y+":"+mask;
 if(totals.has(key))return totals.get(key);
 const v=evaluate(f,mask),rows=meta.ids.map(()=>({speed:0,survival:0,contain:0,strike:0,xd:0,xw:0,faced:0,bowled:0}));
 for(let k=0;k<f.n;k++){
  const bat=rows[f.bat[k]],bowl=rows[f.bowl[k]],out=f.out[k],c=v.cost[k];
  bat.speed+=f.bat_runs[k]-v.xb[k];bat.survival+=c*v.xd[k];
  bat.xd+=v.xd[k];bat.faced+=f.faced[k];
  if(out>=0)rows[out].survival-=c;
  bowl.contain+=v.xc[k]-f.charge[k];bowl.strike+=c*(f.credited[k]-v.xw[k]);
  bowl.xw+=v.xw[k];bowl.bowled+=f.legal[k];
 }
 for(const r of rows){
  r.batWar=(r.speed+r.survival-meta.floors[y][0]*r.faced)/meta.scale[y];
  r.bowlWar=(r.contain+r.strike-meta.floors[y][1]*r.bowled)/meta.scale[y];
  r.war=r.batWar+r.bowlWar;
 }
 if(totals.size>=56)totals.delete(totals.keys().next().value);
 totals.set(key,rows);return rows;
}
async function changes(years,mask){
 const result={};
 if(mask!==full){
  const todo=[...years];
  async function load(){while(todo.length){const y=todo.shift();result[y]=summarize(await season(y),y,mask)}}
  await Promise.all(Array.from({length:4},load));
 }
 return p=>{
  const r={...p};
  if(result[p.year])for(const [k,v] of Object.entries(result[p.year][indexed.get(p.id)]))r[k]=round(v);
  return r;
 };
}
function intervals(games){
 const n=games.length,sample=games.map(g=>g.bat+g.bowl),sums=new Float64Array(2000);
 let offset=1000*(n*(n-1)-20);
 for(let i=0;i<2000;i++)for(let j=0;j<n;j++)sums[i]+=sample[draws[offset++]];
 sums.sort();
 return [.05,.95].map(p=>{
  const i=p*1999,j=Math.floor(i);
  return round(sums[j]+(i-j)*(sums[j+1]-sums[j]),3);
 });
}
const empty=()=>({faced:0,runs:0,outs:0,conceded:0,wickets:0,bowled:0,xb:0,xd:0,xc:0,xw:0,bat:0,bowl:0});
function split(f,pid,y,mask){
 const i=indexed.get(pid),v=evaluate(f,mask),base=mask?evaluate(f,0):v;
 const floors=meta.floors[y],rpw=meta.scale[y],[a,b]=floors;
 const phases=meta.phases.map(name=>({name,...empty()})),states=meta.states.map(name=>({name,...empty()}));
 const opponents=new Map(),turns=[],field=[0,0,0],dist=[Array(5).fill(0),Array(5).fill(0)],extras=[0,0];
 const games=(meta.appearances[pid]?.[y]||[]).map(([key,team])=>{
  const m=meta.games[key],counts=meta.fielding[key]?.[pid]||[0,0,0];
  counts.forEach((c,j)=>field[j]+=c);
  return {id:+key,date:m.date,vs:m.team_b===team?m.team_a:m.team_b,...empty(),baseBat:0,baseBowl:0};
 });
 const byGame=new Map(games.map(g=>[g.id,g]));
 for(let k=0;k<f.n;k++){
  const bat=f.bat[k]===i,bowl=f.bowl[k]===i,out=f.out[k]===i;
  if(!bat&&!bowl&&!out)continue;
  const game=byGame.get(f.match_id[k]),idx=bowl?f.bat[k]:f.bowl[k],other=meta.ids[idx];
  if(!opponents.has(idx))opponents.set(idx,{name:meta.names[other],pid:other,...empty()});
  const chase=6*(f.target[k]-f.score[k])/f.remaining[k];
  const state=states[f.innings_no[k]===1?0:f.target[k]<0?4:chase<=8?1:chase<=10?2:3];
  state.used=true;
  const br=m=>(bat?f.bat_runs[k]-m.xb[k]+m.cost[k]*m.xd[k]-a*f.faced[k]:0)-(out?m.cost[k]:0);
  const cr=m=>bowl?m.xc[k]-f.charge[k]+m.cost[k]*(f.credited[k]-m.xw[k])-b*f.legal[k]:0;
  const batRuns=br(v),bowlRuns=cr(v);
  if(game){game.baseBat+=br(base);game.baseBowl+=cr(base)}
  for(const r of [game,phases[f.phase[k]],state,opponents.get(idx)]){
   if(!r)continue;
   if(bat){r.faced+=f.faced[k];r.runs+=f.bat_runs[k];r.xb+=v.xb[k];r.xd+=v.xd[k]}
   if(bowl){r.bowled+=f.legal[k];r.conceded+=f.charge[k];r.wickets+=f.credited[k];r.xc+=v.xc[k];r.xw+=v.xw[k]}
   r.outs+=Number(out);r.bat+=batRuns;r.bowl+=bowlRuns;
  }
  if(bowl){extras[0]+=f.wides[k];extras[1]+=f.noballs[k]}
  if(bat||bowl){
   const d=dist[+bowl],r=bowl?f.total_runs[k]:f.bat_runs[k];
   if((bowl?f.legal[k]:f.faced[k])&&r<3)d[r]++;
   if(f.boundary[k]&&[4,6].includes(f.bat_runs[k]))d[f.bat_runs[k]===4?3:4]++;
  }
  turns.push([f.match_id[k],f.innings_no[k],f.over_no[k]+"."+f.seq[k],bowl?"Bowl":"Bat",meta.names[other],
   f.score[k]+"/"+f.lost[k],f.remaining[k],f.target[k],bowl?f.charge[k]:bat?f.bat_runs[k]:0,bowl?f.credited[k]:+out,
   round(bowl?v.xc[k]:bat?v.xb[k]:0,3),round(bowl?v.xw[k]:bat?v.xd[k]:0,4),round(v.cost[k],2),round(batRuns+bowlRuns,4),
   f.wp[2*k]<0?null:[round(f.wp[2*k]*100,2),round(f.wp[2*k+1]*100,2)],f.total_runs[k],f.wides[k],f.noballs[k],out&&!bat]);
 }
 const pressure=states.filter(s=>s.used);
 for(const r of [...games,...phases,...pressure,...opponents.values()]){
  r.bat=round(r.bat/rpw);r.bowl=round(r.bowl/rpw);delete r.used;
  for(const k of ["xb","xd","xc","xw"])r[k]=round(r[k],3);
  if("baseBat" in r){r.base=round(r.baseBat/rpw)+round(r.baseBowl/rpw);delete r.baseBat;delete r.baseBowl}
 }
 const order=Array.from(opponents.keys()).sort((a,b)=>a-b).map(j=>opponents.get(j))
  .sort((a,b)=>(b.faced+b.bowled)-(a.faced+a.bowled));
 return {games,phases,pressure,opponents:order,turns,field,dist,extras,rpw,floors};
}
async function calculate({action,pid,year,mask}){
 if(!Number.isInteger(mask)||mask<0||mask>full)throw Error("Select valid model factors.");
 if(!ready)ready=initialize().catch(err=>{ready=null;throw err});
 await ready;
 if(action==="records"){
  const update=await changes(Object.keys(meta.scale).map(Number),mask);
  const rows=reference.rows.map(values=>{
   const r=update(Object.fromEntries(reference.columns.map((c,i)=>[c,values[i]])));
   return reference.columns.map(c=>r[c]);
  });
  return {...reference,rows,mask};
 }
 const record=profiles.get(pid);
 if(!record?.some(r=>r.year===year))throw Error("Select a recorded season.");
 const f=await season(year),update=await changes(record.map(p=>p.year),mask);
 const history=record.map(update),current=history.find(r=>r.year===year);
 let career=0,all=0;
 for(const p of history){career+=p.war;all+=p.full;p.career=round(career,5);p.fullCareer=round(all,5)}
 const ranking=[];
 for(const list of profiles.values()){
  const row=list.find(r=>r.year===year);
  if(row)ranking.push(update(row));
 }
 ranking.sort((a,b)=>b.war-a.war||(a.player<b.player?-1:a.player>b.player?1:0));
 const toggle=[];
 const switches=Array.from({length:12},(_,j)=>{
  const values=summarize(f,year,mask^(1<<j)),raw=values[indexed.get(pid)].war,war=round(raw);
  toggle.push(round(raw-current.war,5));
  const rank=1+ranking.filter(p=>round(values[indexed.get(p.id)].war)>war).length;
  return {war,rank};
 });
 const details=split(f,pid,year,mask);
 if(details.games.length>=5)current.band=intervals(details.games);
 return {current,history,ranking,mask,toggle,switches,...details};
}
self.onmessage=async({data})=>{
 try{self.postMessage({id:data.id,result:await calculate(data)})}
 catch(err){self.postMessage({id:data.id,error:err.message})}
};
