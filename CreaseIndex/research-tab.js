"use strict";
// Shared state belongs to the active model selection in impact.js.
const ResearchTab=(()=>{
 let archive,raw=[],shown=[],tab="Careers",sort="war",descending=true,term="",season="",side="",minimum=0;
 let compared=[],pageNo=0;
 const pageSize=35;
 const labels={matches:"Matches",runs:"Runs",faced:"Faced",sr:"SR",outs:"Outs",wickets:"Wkts",bowled:"Bowled",economy:"Econ",batWar:"Bat WAR",bowlWar:"Bowl WAR",war:"WAR",delta:"Δ vs full"};
 const totals=["matches","runs","faced","outs","wickets","bowled","charged","batWar","bowlWar","war","full","speed","survival","contain","strike","xd","xw"];
 const rounded=(r,k)=>r[k]==null?"—":k==="delta"?signed(r[k],3):["batWar","bowlWar","war"].includes(k)?fmt(r[k],3):["sr","economy"].includes(k)?fmt(r[k]):r[k];
 function group(){
  const filtered=raw.filter(r=>(!season||r.year===+season)&&(!side||r.team===side));
  let rows=filtered;
  if(tab==="Careers"){
   const map=new Map();
   for(const r of filtered){
    if(!map.has(r.id))map.set(r.id,{id:r.id,player:r.player,start:r.year,year:r.year,clubs:new Set(),...Object.fromEntries(totals.map(k=>[k,0]))});
    const a=map.get(r.id);
    for(const k of totals)a[k]+=r[k];
    a.start=Math.min(a.start,r.year);a.year=Math.max(a.year,r.year);a.clubs.add(r.team);
   }
   rows=Array.from(map.values()).map(a=>({...a,team:[...a.clubs].join(" / ")}));
  }
  return rows.filter(r=>r.matches>=minimum).map(r=>({...r,key:tab==="Careers"?r.id:r.id+"-"+r.year,
   era:r.start&&r.start!==r.year?r.start+"–"+r.year:r.year,sr:r.faced?100*r.runs/r.faced:null,
   economy:r.bowled?6*r.charged/r.bowled:null,delta:r.war-r.full}));
 }
 function paint(){
  const rows=group(),all=new Set(rows.map(r=>r.key));
  compared=compared.filter(k=>all.has(k));
  const selected=compared.map(k=>rows.find(r=>r.key===k));
  rows.sort((a,b)=>{
   if(a[sort]==null||b[sort]==null)return Number(a[sort]==null)-Number(b[sort]==null);
   const diff=sort==="player"?a.player.localeCompare(b.player):a[sort]-b[sort];
   return (descending?-1:1)*diff||a.player.localeCompare(b.player)||b.year-a.year;
  });
  const search=term.trim().toLowerCase();
  shown=rows.filter(r=>r.player.toLowerCase().includes(search)||r.id===search);
  const pages=Math.max(1,Math.ceil(shown.length/pageSize));
  pageNo=Math.min(Math.max(0,pageNo),pages-1);
  const header=(k,name)=>`<th scope="col" ${sort===k?`aria-sort="${descending?"descending":"ascending"}"`:""}><button data-rsort="${k}">${name}${sort===k?descending?" ↓":" ↑":""}</button></th>`;
  const keys=Object.keys(labels);
  $("recordRows").innerHTML=`<div class="bar result-count"><span>${shown.length.toLocaleString()} ${tab==="Careers"?"players":"player-seasons"} &nbsp;·&nbsp; Select up to four to compare</span>
   <button class="link" id="recordsExport" ${shown.length?"":"disabled"}>${download} Export filtered CSV</button></div>
   <div class="ledger research-grid"><table><thead><tr><th>#</th>${header("player","Player")}${header("year",tab==="Careers"?"Years":"IPL") }${keys.map(k=>header(k,labels[k])).join("")}</tr></thead>
   <tbody>${shown.slice(pageNo*pageSize,(pageNo+1)*pageSize).map((r,i)=>`<tr class="${compared.includes(r.key)?"picked":""}">
   <td>${pageNo*pageSize+i+1}</td><td><span class="pair"><input type="checkbox" aria-label="Compare ${esc(r.player)} ${r.era}" data-compare="${esc(r.key)}" ${compared.includes(r.key)?"checked":compared.length===4?"disabled":""}>
   <button class="pick" data-record="${esc(r.id)}" data-season="${r.year}">${esc(r.player)}</button></span></td>
   <td title="${esc(r.team)}">${r.era}</td>${keys.map(k=>`<td>${rounded(r,k)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
   ${!shown.length?'<p class="waiting">No players match. Try fewer filters.</p>':""}
   <div class="bar page-turn"><small>Page ${pageNo+1} of ${pages}</small><div class="actions"><button data-rpage="-1" ${pageNo?"":"disabled"}>Previous</button><button data-rpage="1" ${pageNo+1===pages?"disabled":""}>Next</button></div></div>`;
  $("compareRows").innerHTML=selected.length?`<div class="bar heading"><h3>Comparison</h3><button id="clearCompare" class="link">Clear selection</button></div>`+
   table(["Measure",...selected.map(r=>esc(r.player)+" · "+r.era)],["war","batWar","bowlWar","delta","matches","runs","sr","wickets","economy"].map(k=>[labels[k],...selected.map(r=>rounded(r,k))]).concat(
   [["Scoring vs expected","speed"],["Wicket survival","survival"],["Containment","contain"],["Wicket taking","strike"]].map(([name,k])=>[name+" (runs)",...selected.map(r=>signed(r[k]))]))):"";
 }
 function content(){
  const teams=[...new Set(raw.map(r=>r.team))].sort();
  const years=[...new Set(raw.map(r=>r.year))].sort((a,b)=>b-a);
  const filters=`<div class="record-filters"><label>Player<input type="search" id="rsName" value="${esc(term)}" placeholder="Name or player ID"></label>
   <label>Season<select id="rsYear">${opt("","All seasons",season)}${years.map(y=>opt(y,y,season)).join("")}</select></label>
   <label>Franchise<select id="rsSide">${opt("","All teams",side)}${teams.map(t=>opt(t,t,side)).join("")}</select></label>
   <label>Min. games<input id="rsMinimum" type="number" min="0" step="1" value="${minimum}"></label><button id="rsReset">Reset</button></div>
   <p class="note">${tab==="Careers"?"Totals include only the seasons and teams selected. A name opens the last matching season.":"Select a name to see its match-by-match record."} Δ compares selected WAR with all twelve factors.</p>
   <div id="compareRows"></div><div id="recordRows"></div>`;
  page.innerHTML=hero(`${db.players.length} players &nbsp;·&nbsp; ${raw.length.toLocaleString()} player-seasons &nbsp;·&nbsp; IPL ${years.at(-1)}–${years[0]}`,"Research",
   `<a class="btn" href="#changes">Current squads</a><a href="#players" class="btn">${count(mask)} of 12 factors →</a>`)+
   sectionTabs(["Careers","Seasons","Auction prices"],tab,"rview")+filters;
  paint();
 }
 function reset(){term="";season="";side="";minimum=0;pageNo=0;compared=[];sort="war";descending=true}
 document.addEventListener("input",e=>{
  const t=e.target;
  if(t.id==="rsName"||t.id==="rsMinimum"){
   term=$("rsName").value; minimum=Math.max(0,Math.floor(+$("rsMinimum").value));pageNo=0;paint();
  }
 });
 document.addEventListener("change",e=>{
  const t=e.target;
  if(t.id==="rsYear"||t.id==="rsSide"){season=$("rsYear").value;side=$("rsSide").value;pageNo=0;paint()}
  if(t.dataset.compare){
   const key=t.dataset.compare,scroll=$("recordRows").querySelector(".ledger");
   const [x,y]=[scroll.scrollLeft,scroll.scrollTop];
   compared=t.checked?[...compared,key]:compared.filter(v=>v!==key);paint();
   $("recordRows").querySelector(".ledger").scrollTo(x,y);
   document.querySelector('[data-compare="'+CSS.escape(key)+'"]')?.focus({preventScroll:true});
  }
 });
 document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  const d=b.dataset;
  if(d.rview==="Auction prices"){location.hash="prices";return}
  if(d.rview){tab=d.rview;reset();content()}
  if(d.rsort){descending=sort===d.rsort?!descending:d.rsort!=="player";sort=d.rsort;pageNo=0;paint()}
  if(d.rpage){pageNo+=+d.rpage;paint();$("recordRows").scrollIntoView()}
  if(d.record){pid=d.record;year=+d.season;gameId=null;detail="Scorecard";showAll=false;location.hash="players"}
  if(b.id==="rsReset"){reset();content()}
  if(b.id==="clearCompare"){compared=[];paint()}
  if(b.id==="recordsExport"){
   const keys=["id","player","team","era",...Object.keys(labels),"charged","speed","survival","contain","strike","full"];
   saveCSV("research-"+tab+"-"+mask,[[...keys,"mask"],...shown.map(r=>[...keys.map(k=>r[k]),mask])]);
  }
 });
 return async token=>{
  if(archive?.mask!==mask){
   const data=await api("records",{mask});
   if(token!==req)return;
   archive=data;
   raw=data.rows.map(values=>Object.fromEntries(data.columns.map((key,i)=>[key,values[i]])));
  }
  if(token===req)content();
 };
})();
