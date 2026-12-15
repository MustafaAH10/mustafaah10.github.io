"use strict";
const $=id=>document.getElementById(id);
const page=$("page"), MAX=4095;
document.querySelector(".skip").onclick=event=>{event.preventDefault();page.focus()};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(v,n=2)=>v==null?"—":Number(v).toFixed(n).replace("-","−");
const sign=(v,n=2)=>(v>0&&Math.abs(v)>=.5*10**-n?"+":"")+fmt(v,n);
const rate=(a,b,m=1)=>b?fmt(m*a/b):"—", pc=x=>fmt(100*x,1)+"%";
const money=v=>v==null?"—":"₹"+fmt(v/100)+"\u00a0cr";
const lakh=v=>"₹"+Number(v).toLocaleString("en-IN")+"L";
const colour=v=>v>.0005?"pos":v<-.0005?"neg":"muted";
const signed=(v,n=2)=>`<span class="${colour(v)}">${sign(v,n)}</span>`;
const count=v=>v.toString(2).split("1").length-1;
const opt=(v,t,active)=>`<option value="${esc(v)}" ${String(v)===String(active)?"selected":""}>${esc(t)}</option>`;
const tiny=(text)=>`<span class="badge">${text}</span>`;
const head=(text,sub="",side="")=>`<div class="bar heading"><div><h2>${text}</h2>${sub?`<p class="note">${sub}</p>`:""}</div>${side}</div>`;
const card=(body,cls="")=>`<section class="card pad ${cls}">${body}</section>`;
const hero=(label,title,controls="")=>`<div class="bar hero"><div><h1>${title}</h1><div class="byline">${label}</div></div><div class="actions">${controls}</div></div>`;
const table=(cols,rows)=>`<div class="ledger"><table><thead><tr>${cols.map(c=>`<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c??"—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const metrics=(rows)=>`<div class="metrics card">${rows.map(([k,v,h])=>`<div class="metric"><span class="label">${k}</span><span class="big">${v}</span><small>${h}</small></div>`).join("")}</div>`;
const pairs=rows=>`<div class="totals">${rows.map(([a,b])=>`<div class="row"><span>${a}</span><strong class="number">${b}</strong></div>`).join("")}</div>`;
const svg=(d,w=18)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const lens=svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>');
const download=svg('<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',16);
const chevron=svg('<path d="m6 9 6 6 6-6"/>',14);
const shuffle=svg('<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>');
const shirtColours={
 CSK:["#f9c529","#1978b9"], DC:["#1c57ba","#ec4039"], GT:["#172a45","#cba860"],
 KKR:["#513778","#e2b64a"], LSG:["#2893d7","#f58429"], MI:["#0658ac","#ffe199"],
 PBKS:["#d93437","#fff4e6"], RCB:["#d5272f","#222734"], RR:["#ed66aa","#16458a"], SRH:["#f47726","#272729"]
};
function shirt(key){
 const [body,trim]=shirtColours[key];
 return `<svg aria-hidden="true" viewBox="0 0 32 30" width="24" height="23"><path d="M11 2c1 4 9 4 10 0l7 3 3 8-6 2-1-3v16H8V12l-1 3-6-2 3-8z" fill="${body}" stroke="#17261d30"/><path fill="${trim}" d="M8 10h16v3H8zM11 2c1 4 9 4 10 0l1 .5c-2 6-10 6-12 0z"/></svg>`;
}
const shortTeam=name=>{
 const earlier={"Delhi Daredevils":"DD","Kings XI Punjab":"KXIP","Rising Pune Supergiants":"RPS","Rising Pune Supergiant":"RPS","Gujarat Lions":"GL","Royal Challengers Bangalore":"RCB","Pune Warriors":"PWI","Kochi Tuskers Kerala":"KTK","Deccan Chargers":"DC"};
 return earlier[name]||Object.keys(db.books).find(k=>db.books[k].name===name)||name.split(" ").map(x=>x[0]).join("").slice(0,4);
};

const sectionTabs=(items,selected,attr,cls="tabs")=>`<div class="${cls}">${items.map(t=>`<button data-${attr}="${t}" aria-pressed="${t===selected}" class="${t===selected?"on":""}">${t}</button>`).join("")}</div>`;

const message=t=>{$("message").hidden=!t;$("message").textContent=t};

function saveCSV(name,rows){
 const csv=rows.map(r=>r.map(x=>'"'+String(x??"").replaceAll('"','""')+'"').join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv"}));
 a.download=name+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function picker(){
 let find=$("find").value.trim().toLowerCase();
 $("found").innerHTML=db.players.filter(([id,name])=>name.toLowerCase().includes(find)||id===find)
  .map(([id,name,years])=>`<button data-player="${id}"><span>${esc(name)}</span><small>${years[0]}${years.length>1?"–"+years.at(-1):""}</small></button>`).join("")||'<p>No matching IPL record.</p>';
}
$("find").oninput=picker;
$("find").onkeydown=e=>{if(e.key==="Enter")$("found").querySelector("button")?.click()};
function choose(id,y){
 const list=db.players.find(r=>r[0]===id)[2];
 pid=id; year=y||(list.includes(year)?year:list.at(-1));gameId=null; showAll=false;
 if($("search").open)$("search").close(); window.scrollTo(0,0); draw();
}
function factorPanel(){
 let items="";
 db.factors.forEach(([name,note],i)=>{
   if([0,5,9].includes(i))items+=`<div class="group">${i===0?"Match situation":i===5?"Conditions & workload":"Era & player quality"}</div>`;
   const active=Boolean(mask&(1<<i)),effect=active?-q.toggle[i]:q.toggle[i];
   items+=`<label title="${esc(note)}" class="factor"><span class="check"><input type="checkbox" aria-label="${esc(name)}" data-factor="${i}" ${active?"checked":""}>${name}</span><span class="effect ${active?colour(effect):"muted"}">${active?sign(effect,3):"Off"}</span></label>`;
 });
 return `<aside class="card panel ${expanded?"expanded":""}"><div class="bar"><h3>Model factors</h3>${tiny(count(mask)+" of 12")}</div>

 <div class="bar filters"><div class="pair"><button class="bare" data-mask="4095">Select all</button> · <button data-mask="0" class="bare">Clear</button></div><button class="bare mini-show" id="expand">${expanded?"Hide":"Edit factors"} ▾</button><span class="small">Δ WAR</span></div>
 <div class="factor-list">${items}<div class="factors-foot small">Δ WAR shows what each factor adds when the other settings stay fixed. The effects can overlap.</div></div></aside>`;
}
function chart(){
 const career=scope==="Seasons";
 let a=0,b=0;
 const rows=career?q.history.map(h=>[h.year,h.career,h.fullCareer,h.team,h.year]):
   q.games.map((m,i)=>[i+1,a+=m.bat+m.bowl,b+=m.base,m.vs,m.date,m]);
 const ref=career?"Full model":"No factors";
 const width=Math.max(262,Math.round($("plot").clientWidth)),mobile=width<550,H=mobile?206:268;
 const L=mobile?36:45,R=mobile?48:60,T=16,B=H-34,W=width-L-R;
 const vals=rows.flatMap(r=>[r[1],r[2]]);
 const lo=Math.min(...vals,0),hi=Math.max(...vals,0);
 const step=[.01,.02,.05,.1,.2,.25,.5,1,2,3,4,5,10].find(x=>x*5>=hi-lo)||10;
 let min=Math.floor(lo/step)*step,max=Math.ceil(hi/step)*step;
 if(min===max)max+=step;
 const x=i=>L+W*(rows.length>1?i/(rows.length-1):.5),y=v=>B-(B-T)*(v-min)/(max-min);
 const path=k=>rows.map((r,i)=>`${i?"L":"M"}${x(i)} ${y(r[k])}`).join(" ");
 let grid="";
 for(let j=0;j<=Math.round((max-min)/step);j++){
  let v=min+j*step;
  grid+=`<line x1="${L}" y1="${y(v)}" x2="${width-R}" y2="${y(v)}" stroke="${Math.abs(v)<1e-6?"#a6ada6":"#dfe3dc"}" stroke-dasharray="${Math.abs(v)<1e-6?"0":"3 4"}"/><text x="${L-10}" y="${y(v)+4}" text-anchor="end">${+v.toFixed(3)}</text>`;
 }
 const last=rows.at(-1),overlap=Math.abs(y(last[1])-y(last[2]))<27;
 const tag=(k,c)=>`<g transform="translate(${width-R+4} ${y(last[k])})"><rect x="0" y="-12" width="${R-4}" height="24" rx="1" fill="${c}"/><text x="${(R-4)/2}" y="5" text-anchor="middle" class="tag">${fmt(last[k])}</text></g>`;
 const every=Math.ceil(rows.length/(W/(career?45:38)));
 const marks=rows.map((r,i)=>{
  const tick=career?(mobile?"’"+String(r[0]).slice(2):r[0]):shortTeam(r[3]);
  return `<circle cx="${x(i)}" cy="${y(r[1])}" r="${i===rows.length-1?5:3.6}" fill="#006549" stroke="white" stroke-width="1.5"/>${i%every===0?`<text x="${x(i)}" y="${H-10}" text-anchor="middle">${esc(tick)}</text>`:""}`;
 }).join("");
 const hit=rows.map((r,i)=>`<rect class="hit" tabindex="0" role="button" aria-label="${esc(r[3])}, ${fmt(r[1])} WAR" x="${Math.max(0,x(i)-W/Math.max(1,rows.length-1)/2)}" width="${Math.min(width,x(i)+W/Math.max(1,rows.length-1)/2)-Math.max(0,x(i)-W/Math.max(1,rows.length-1)/2)}" y="0" height="${B+3}" data-dot="${i}"/>`).join("");
 $("plot").innerHTML=`<svg width="${width}" height="${H}" viewBox="0 0 ${width} ${H}" aria-label="Cumulative wins above replacement by ${career?"season":"match"}">${grid}
  <path d="${path(2)}" fill="none" stroke="#bf4737" stroke-width="2.2" stroke-dasharray="6 5" stroke-linecap="round"/>
 <path d="${path(1)}" stroke="#006549" stroke-width="3" fill="none" stroke-linejoin="round"/>${marks}${tag(1,"#006549")}${overlap?"":tag(2,"#b43d30")}${hit}</svg><div id="tip" hidden></div>`;
 $("plot").querySelectorAll(".hit").forEach(el=>{
  const i=+el.dataset.dot,r=rows[i],tip=$("tip");
  el.onmouseenter=el.onfocus=()=>{tip.hidden=false;tip.style.top="7px";tip.style.left=Math.max(0,Math.min(width-196,x(i)+(x(i)>width/2?-204:8)))+"px";
   const m=r[5],line=m?[m.faced||m.outs?`${m.runs}${m.outs?"":"*"} (${m.faced})`:"",m.bowled||m.conceded?`${m.wickets}/${m.conceded}`:""].filter(Boolean).join(" · "):"";
   tip.innerHTML=`<b>${esc(r[3])}</b><span>${r[4]}${line?"<br>"+line:""}</span>Selected · ${fmt(r[1],3)} WAR<br>${ref} · ${fmt(r[2],3)} WAR`};
  el.onmouseleave=el.onblur=()=>tip.hidden=true;
  el.onclick=()=>{if(career)choose(pid,r[0]);else{gameId=r[5].id;detail="Ball by ball";renderDetail();$("detail").scrollIntoView({block:"start"})}};
  el.onkeydown=e=>{if(e.key==="Enter")el.onclick()};
 });
}
function drawPlayer(){
 const s=q.current,idx=q.ranking.findIndex(r=>r.id===pid)+1,delta=s.war-q.games.reduce((n,m)=>n+m.base,0);
 const controls=`<button class="selectable" id="player">${lens} Find a player</button><select id="year" aria-label="IPL season">${q.history.slice().reverse().map(r=>opt(r.year,"IPL "+r.year,year)).join("")}</select>`;
 const record=[esc(s.team),s.matches+(s.matches===1?" match":" matches"),s.faced?`${s.runs} run${s.runs===1?"":"s"} off ${s.faced} ball${s.faced===1?"":"s"}`:"",s.bowled?`${s.wickets}/${s.charged} in ${Math.floor(s.bowled/6)}${s.bowled%6?"."+s.bowled%6:""} ${s.bowled===6?"over":"overs"}`:""].filter(Boolean).join(" &nbsp;·&nbsp; ");
 page.innerHTML=hero(record,esc(s.player),controls)+`<div class="app">${factorPanel()}<div class="stack">
 ${metrics([["Season WAR",fmt(s.war,3),`<b>${signed(delta,3)}</b> vs no factors`],["Career WAR",fmt(s.career,3),"Through "+year],["Season rank","#"+idx,"of "+q.ranking.length+" players"],["90% range",s.band?fmt(s.band[0],2)+"–"+fmt(s.band[1],2):"—",s.band?"Match resampling":"Under 5 matches"]])}
 <section class="card plot"><div class="bar"><h2>Cumulative impact</h2>${sectionTabs(["Matches","Seasons"],scope,"scope","segment")}</div>
 <div class="bar chart-intro"><div class="legend"><span><i class="key"></i>Selected model</span><span><i class="key ref"></i>${scope==="Matches"?"No factors":"Full model"}</span></div><span class="small">Wins above replacement</span></div>
 <div id="plot" class="chart"></div><div class="bar underplot"><span class="small">${scope==="Matches"?"Opponents in match order":"Career total by season"}${mask!==MAX?" &nbsp;·&nbsp; "+signed(s.war-s.full,3)+" WAR vs all factors":""}</span><button class="link" data-detail="${scope==="Matches"?"Ball by ball":"Career"}">${scope==="Matches"?"Ball by ball":"Season totals"} →</button></div></section>
 <section id="detail" class="card pad"></section>
 <section id="ranks" class="card pad"></section></div></div>`;
 chart();renderDetail();ranking();
}
function renderDetail(){
 const s=q.current;
 let html=head("Season breakdown","",`<button class="link" id="export">${download} Export CSV</button>`)+
  sectionTabs(["Scorecard","Impact math","Phases","Chase state","Opponents","Ball by ball","Career"],detail,"detail");
 if(detail==="Scorecard"){
  const [bd,od]=q.dist;
  const line=(v,n)=>v+" · "+(n?pc(v/n):"—");
  html+=`<div class="two"><div><div class="bar"><h3>Batting</h3>${tiny(sign(s.batWar,3)+" WAR")}</div>
  ${pairs([["Runs / balls",s.runs+" / "+s.faced],["Strike rate",rate(s.runs,s.faced,100)],["Expected strike rate",rate(s.runs-s.speed,s.faced,100)],["Average",rate(s.runs,s.outs)],["Dismissals / expected",s.outs+" / "+fmt(s.xd)],["Dot balls",line(bd[0],s.faced)],["Singles / twos",bd[1]+" / "+bd[2]],["Fours / sixes",bd[3]+" / "+bd[4]],["Runs above par per 100",rate(s.speed,s.faced,100)]])}</div>
  <div><div class="bar"><h3>Bowling</h3>${tiny(sign(s.bowlWar,3)+" WAR")}</div>
  ${pairs([["Conceded / legal balls",s.charged+" / "+s.bowled],["Economy",rate(s.charged,s.bowled,6)],["Expected economy",rate(s.charged+s.contain,s.bowled,6)],["Average / strike rate",rate(s.charged,s.wickets)+" / "+rate(s.bowled,s.wickets)],["Wickets / expected",s.wickets+" / "+fmt(s.xw)],["Dots on legal balls",line(od[0],s.bowled)],["Wide / no-ball runs",q.extras.join(" / ")],["Fours / sixes conceded",od[3]+" / "+od[4]],["Runs saved per 100",rate(s.contain,s.bowled,100)]])}</div></div>
  <div class="rule"></div><p class="note">Named fielding events in these appearances &nbsp; · &nbsp; ${q.field[0]} catches &nbsp; · &nbsp; ${q.field[1]} stumpings &nbsp; · &nbsp; ${q.field[2]} run-out involvement${q.field[2]===1?"":"s"}. These counts carry no WAR credit.</p>`;
 }else if(detail==="Impact math"){
  const r=[["Scoring above expected",s.speed],["Wicket survival",s.survival],["Bowling containment",s.contain],["Wicket taking",s.strike],["Batting replacement allowance",-s.faced*q.floors[0]],["Bowling replacement allowance",-s.bowled*q.floors[1]]];
  html+=table(["Contribution","Runs","Wins"],r.map(([k,v])=>[k,signed(v),signed(v/q.rpw,4)]).concat([["Total",fmt(s.war*q.rpw),fmt(s.war,4)]]));
  html+=`<p class="note sub">${fmt(q.rpw)} runs per win. The unpriced wicket balance is ${sign(s.xd-s.outs)} batting and ${sign(s.wickets-s.xw)} bowling. A dismissal’s run cost depends on when it falls.</p>`+
    pairs([["All 12 factors",fmt(s.full,4)],["Selected model",fmt(s.war,4)],["Change in wins",signed(s.war-s.full,4)]]);
 }else if(detail==="Career"){
  html+=table(["Season","Matches","Runs","Wkts","Bat WAR","Bowl WAR","Season","Career","All factors · season"],q.history.map(r=>[`<button data-year="${r.year}" class="pick">${r.year}</button>`,r.matches,r.runs,r.wickets,fmt(r.batWar,3),fmt(r.bowlWar,3),fmt(r.war,3),fmt(r.career,3),fmt(r.full,3)]));
 }else if(detail==="Ball by ball"){
  if(!q.games.some(g=>g.id===gameId))gameId=q.games[0]?.id;
  const m=q.games.find(g=>g.id===gameId);
  html+=`<select id="match" aria-label="Match">${q.games.map(g=>opt(g.id,g.date+" · "+g.vs,gameId)).join("")}</select>
  <p class="note" style="margin:12px 0">Match WAR ${signed(m.bat+m.bowl,3)}. Score, balls left and target are pre-delivery. The last column shows the chasing team’s win chance before and after the event. It is separate from individual WAR.</p>`;
  const turns=q.turns.filter(r=>r[0]===gameId);
  html+=turns.length?table(["Event","Role","Opponent","Score","Left","Target","Runs","xRuns","Out","xOut","Wicket cost","RAR","Chase win %"],turns.map(r=>[
    r[1]+" · "+r[2],r[3]+(r[18]?"†":""),esc(r[4]),r[5],r[6],r[7]<0?"—":r[7],r[8]+(r[16]?" wd":r[17]?" nb":""),fmt(r[10]),r[9],fmt(r[11],3),fmt(r[12]),signed(r[13]),r[14]?r[14].map(x=>fmt(x,1)).join(" → "):"—"])):"<p>No batting or bowling actions in this appearance.</p>";
  html+='<p class="note sub">Event shows innings and over.sequence, including illegal balls. † Non-striker dismissal. RAR includes replacement credit. Wide and no-ball costs enter bowling, while expected bowling credit accrues on legal balls.</p>';
 }else{
  const rows=detail==="Phases"?q.phases:detail==="Chase state"?q.pressure:q.opponents;
  html+=table([detail,"Faced","Runs","xRuns","Outs","xOuts","Bat WAR","Bowled","Cost","xCost","Wkts","xWkts","Bowl WAR"],rows.map(r=>[esc(r.name),r.faced,r.runs,fmt(r.xb),r.outs,fmt(r.xd),signed(r.bat,3),r.bowled,r.conceded,fmt(r.xc),r.wickets,fmt(r.xw),signed(r.bowl,3)]));
  html+='<p class="note sub">x denotes the expected total in that slice. Rates in small samples can change sharply with one delivery.</p>';
 }
 $("detail").innerHTML=html;
}
function ranking(){
 $("ranks").innerHTML=head(year+" standings","Ranked by selected season WAR. Choose a player to inspect the same factors.",`<button class="link" id="all">${showAll?"Top 10":"View all "+q.ranking.length} ↗</button>`)+table(["Rank","Player","Runs","Wickets","Bat WAR","Bowl WAR","Selected","Full","Δ vs full"],q.ranking.slice(0,showAll?undefined:10).map((r,i)=>[i+1,`<button class="pick" data-player="${r.id}">${esc(r.player)}</button>`,r.runs,r.wickets,fmt(r.batWar,3),fmt(r.bowlWar,3),fmt(r.war,3),fmt(r.full,3),signed(r.war-r.full,3)]));
}


function exportData(){
 let rows;
 if(detail==="Ball by ball")rows=[["match","innings","event","side","opponent","score","balls_left","target","runs","dismissal","expected_runs","expected_wickets","cost","runs_above_replacement","chase_before_after_pct","team_runs","wides","noballs","non_striker"],...q.turns];
 else{
  const data=({"Phases":q.phases,"Chase state":q.pressure,"Opponents":q.opponents,"Career":q.history,"Scorecard":[{...q.current,batDots:q.dist[0][0],batSingles:q.dist[0][1],batTwos:q.dist[0][2],fours:q.dist[0][3],sixes:q.dist[0][4],bowlDots:q.dist[1][0],catches:q.field[0],stumpings:q.field[1],runOuts:q.field[2]}],"Impact math":[{...q.current,runsPerWin:q.rpw,batFloor:q.floors[0],bowlFloor:q.floors[1]}]}[detail]||q.ranking);
  if(!data.length)return;
  rows=[Object.keys(data[0]),...data.map(r=>Object.values(r))];
 }
 saveCSV("impact-"+pid+"-"+year+"-"+detail+"-"+q.mask,rows.map(r=>[...r,...db.factors.map(([k],i)=>r===rows[0]?k:+!!(q.mask&(1<<i)))]));
}

// Public project entry. The local auction-room routes have no equivalent here.
let db,q,req=0,detail="Scorecard",scope="Matches",gameId,showAll=false,expanded=false;
let pid="ba607b88",year=2016,mask=MAX;
const api=window.CreaseCloud;
const section=()=>{
 const key=location.hash.slice(1);
 if(key.startsWith("method-"))return "method";
 return ["research","players","method"].includes(key)?key:"prices";
};
async function draw(){
 const token=++req,view=section();
 page.dataset.section=view;
 const title={prices:"Auction prices",players:"Player impact",research:"Research",method:"Methodology"}[view];
 document.title=title+" · Crease Index";
 for(const a of document.querySelectorAll("nav a")){
  if(a.hash==="#"+view)a.setAttribute("aria-current","page");
  else a.removeAttribute("aria-current");
 }
 try{
  if(view==="prices")await PriceDetails.draw(token);
  else{
   if($("priceSheet").open)$("priceSheet").close();
   if(!db)db=await api("index");
   if(token!==req)return;
   if(view==="method")await Methodology.draw(token);
   if(view==="research")await ResearchTab(token);
   if(view==="players"){
    const result=await api("player",{pid,year,mask});
    if(token!==req)return;
    q=result;drawPlayer();
   }
  }
  if(token===req)message("");
 }catch(error){
  if(token===req){message(error.message);page.innerHTML='<p class="waiting">'+esc(error.message)+'</p>'}
 }
}
document.addEventListener("click",event=>{
 const b=event.target.closest("button");if(!b)return;
 const d=b.dataset;
 if(d.player)return choose(d.player);
 if(d.year)return choose(pid,+d.year);
 if(d.mask!=null){mask=+d.mask;return draw()}
 if(d.scope){scope=d.scope;return drawPlayer()}
 if(d.detail){detail=d.detail;renderDetail();if(!b.closest("#detail"))$("detail").scrollIntoView();return}
 switch(b.id){
  case "player":$("find").value="";picker();$("search").showModal();$("find").focus();break;
  case "expand":expanded=!expanded;drawPlayer();break;
  case "export":exportData();break;
  case "all":showAll=!showAll;ranking();break;
 }
});
document.addEventListener("change",event=>{
 const el=event.target;
 if(el.dataset.factor!=null){
  const i=+el.dataset.factor;
  mask=el.checked?mask|(1<<i):mask&~(1<<i);
  const scroll=el.closest(".panel").scrollTop;
  draw().then(()=>{
   const check=document.querySelector('[data-factor="'+i+'"]');
   if(check){check.focus({preventScroll:true});check.closest(".panel").scrollTop=scroll}
  });
 }else if(el.id==="year")choose(pid,+el.value);
 else if(el.id==="match"){gameId=+el.value;renderDetail()}
});
window.onhashchange=event=>{
 const previousHash=new URL(event.oldURL).hash;
 if(section()==="method"&&previousHash.startsWith("#method")&&$("m-guide")){
  Methodology.jump();return;
 }
 if(![previousHash,location.hash].every(h=>!h||h==="#prices"||/^#price-\d+$/.test(h)))window.scrollTo(0,0);
 draw();
};
window.addEventListener("resize",()=>{if($("plot"))chart()});
draw();
