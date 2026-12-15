"use strict";

const PriceBoard=(()=>{
 const roles={BAT:"Batter",WK:"Wicketkeeper",AR:"All-rounder",PACE:"Pace",SPIN:"Spin"};
 const records={observed:"Observed",thin:"Thin record",prior_only:"Role prior only"};
 const statuses={eligible:"Eligible",withdrawn:"Withdrawn",pending:"Pending"};
 const columns={
  lot:"Lot",player:"Player",contract_prob:"Chance signed",base_lakh:"Reserve",median_lakh:"Median",
  high_lakh:"10th–90th",ten_cr_prob:"≥ ₹10 cr",outlay_lakh:"Expected outlay"
 };
 const sortLabels={median_lakh:"Median if sold",high_lakh:"90th percentile"};
 const defaults={query:"",role:"",origin:"",status:"",coverage:"",sort:"outlay_lakh",desc:true};
 const filters={...defaults};
 const ascending=key=>key==="lot"||key==="player";
 const normalise=s=>s.normalize("NFD").replace(/\p{Mark}/gu,"").toLowerCase().replace(/[^\p{Letter}\d]+/gu," ").trim();
 const probability=n=>n==null?"—":n>0&&n<.001?"&lt;0.1%":n<1&&n>.999?"&gt;99.9%":pc(n);
 const price=n=>n>0&&n<1?"&lt;₹0.01&nbsp;cr":money(n);

 function compare(a,b){
  const {sort,desc}=filters, x=a[sort],y=b[sort];
  // Inactive lots have no estimates. Never rank them as zero-price offers.
  if(x==null||y==null)return Number(x==null)-Number(y==null)||a.lot-b.lot;
  const diff=sort==="player"?x.localeCompare(y):x-y;
  return (desc?-diff:diff)||a.lot-b.lot;
 }

 function selector(key,label,all,items){
  return `<select id="px-${key}" aria-label="${label}">${opt("",all,filters[key])}${Object.entries(items).map(([v,name])=>opt(v,name,filters[key])).join("")}</select>`;
 }

 function controls(){
  return `<div class="px-filters" role="group" aria-label="Filter the auction list">
   <label class="px-search">${lens}<input type="search" id="px-query" value="${esc(filters.query)}" placeholder="Player, country or lot" aria-label="Find a player, country or lot" autocomplete="off"></label>
   ${selector("role","Playing role","All roles",roles)}
   ${selector("origin","Domestic or overseas","All players",{"0":"Domestic","1":"Overseas"})}
   ${selector("coverage","T20 record coverage","All T20 records",records)}
   ${selector("status","Availability","All statuses",statuses)}
   <div class="px-total"><span id="px-count" role="status"></span><button class="link" id="px-reset">Reset</button></div>
   <div class="px-order"><select id="px-sort" aria-label="Sort lots by">${Object.entries(columns).map(([key,name])=>opt(key,sortLabels[key]||name,filters.sort)).join("")}</select>
    <button id="px-direction"></button></div>
  </div>`;
 }

 function heading(key){
  const name=key==="ten_cr_prob"?"chance of ₹10 cr or more":sortLabels[key]||columns[key];
  return `<th scope="col" class="px-${key}"><button data-price-sort="${key}" title="Sort by ${name.toLowerCase()}" aria-label="Sort by ${name.toLowerCase()}">${columns[key]}<span aria-hidden="true"></span></button></th>`;
 }

 // Fix one linear scale across the full catalogue, including filtered views.
 function rail(r,max){
  if([r.low_lakh,r.high_lakh,r.median_lakh].some(v=>v==null))return "";
  const x=v=>(100*v/max).toFixed(3)+"%";
  return `<svg width="100%" height="18" aria-hidden="true" focusable="false">
   <line x2="100%" y1="9" y2="9" stroke="var(--line)"/>
   ${[0,25,50,75,100].map(p=>`<line x1="${p}%" x2="${p}%" y1="5" y2="13" stroke="var(--line)"/>`).join("")}
   <line x1="${x(r.low_lakh)}" x2="${x(r.high_lakh)}" y1="9" y2="9" stroke="var(--green)" stroke-width="3" stroke-linecap="round"/>
   <circle cx="${x(r.median_lakh)}" cy="9" r="4.8" fill="var(--green)" stroke="var(--paper)" stroke-width="1.5"/>
  </svg>`;
 }

 function lotRow(r,max){
  const eligible=r.status==="eligible";
  const range=r.low_lakh==null||r.high_lakh==null?"—":`₹${fmt(r.low_lakh/100)}–${fmt(r.high_lakh/100)}&nbsp;cr`;
  const cell=(key,value)=>`<td class="px-${key}"><span class="px-mini">${columns[key]}</span>${value}</td>`;
  const coverage=records[r.coverage]||"";
  return `<tr>
   <td class="px-lot">${r.lot}</td>
   <th scope="row" class="px-player"><button class="pick" data-price="${r.lot}" aria-label="View ${esc(r.player)}, lot ${r.lot}">${esc(r.player)}</button>
    <small><span class="px-mini">#${r.lot} · </span>${esc(r.country)} · ${esc(roles[r.role]||r.role)}${coverage?` · <span class="px-${esc(r.coverage)}">${coverage}</span>`:""}</small>
   </th>
   ${cell("contract_prob",probability(r.contract_prob))}
   ${cell("base_lakh",price(r.base_lakh))}
   ${cell("median_lakh",price(r.median_lakh))}
   ${cell("high_lakh",range)}
   <td class="px-interval">${rail(r,max)}</td>
   ${cell("ten_cr_prob",probability(r.ten_cr_prob))}
   ${eligible?cell("outlay_lakh",price(r.outlay_lakh)):`<td class="px-outlay_lakh px-inactive">${statuses[r.status]}</td>`}
  </tr>`;
 }

 function draw(report){
  const {teams}=report;
  // Ledger contributions of zero for excluded lots carry no price forecast.
  const prices=report.prices.map(r=>r.status==="eligible"?r:{...r,contract_prob:null,ten_cr_prob:null,
   outlay_lakh:null,median_lakh:null,low_lakh:null,high_lakh:null});
  const eligible=prices.filter(r=>r.status==="eligible").length;
  const total=key=>teams.reduce((n,t)=>n+t[key],0);
  const max=Math.max(1000,Math.ceil(Math.max(...prices.map(r=>r.high_lakh||0))/1000)*1000);
  const axis=[0,1,2,3,4].map(i=>`<span>${max*i/400}${i===4?" cr":""}</span>`).join("");
  const actions=`<button class="link" data-market-view="checks">Backtests</button>
   <button class="link" data-market-view="changes">Roster changes</button>
   <a class="btn primary" href="./forecast.csv" download>${download} Download CSV</a>`;
  const date=new Date(report.as_of||"2026-12-14").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  const byline=`Forecast as of ${date} &nbsp;·&nbsp; ${eligible} eligible players &nbsp;·&nbsp; ${total("slots")} open places (${total("overseas_slots")} overseas) &nbsp;·&nbsp; ${money(total("purse_lakh"))} available`;
  page.innerHTML=`<section class="price-board">
   ${hero(byline,"IPL 2027 auction prices",actions)}
   ${controls()}
   <p class="note px-key" id="px-key"><i class="key" aria-hidden="true"></i>Median and range assume a sale. Expected outlay and the chance of ₹10 cr or more count unsold outcomes at ₹0.</p>
   <div class="px-ledger" id="px-ledger" role="region" aria-label="Auction price forecasts">
    <table aria-label="IPL 2027 auction lots" aria-describedby="px-key">
     <thead><tr>${heading("lot")}${heading("player")}${heading("contract_prob")}${heading("base_lakh")}${heading("median_lakh")}${heading("high_lakh")}
      <th scope="col" class="px-interval" aria-label="Sale price range in crore"><div class="px-axis">${axis}</div></th>
      ${heading("ten_cr_prob")}${heading("outlay_lakh")}
     </tr></thead>
     <tbody id="px-rows"></tbody>
    </table>
    <p id="px-empty" hidden>No lots match these filters. Try a different name or reset the filters.</p>
   </div>
  </section>`;

  const ledger=$("px-ledger"),rows=$("px-rows"),keys=["role","origin","coverage","status"];
  const search=new Map(prices.map(r=>[r.lot,normalise(r.player+" "+r.country)]));
  rows.innerHTML=prices.map(r=>lotRow(r,max)).join("");
  const nodes=new Map(prices.map((r,i)=>[r.lot,rows.children[i]]));
  const headings=ledger.querySelectorAll("[data-price-sort]");
  function filter(){
   const query=normalise(filters.query),lot=query.match(/^(?:lot\s*)?(\d+)$/);
   let n=0;
   for(const r of prices){
    const show=(lot?r.lot===+lot[1]:search.get(r.lot).includes(query))
     &&(!filters.origin||String(r.overseas)===filters.origin)
     &&(!filters.role||r.role===filters.role)
     &&(!filters.status||r.status===filters.status)
     &&(!filters.coverage||r.coverage===filters.coverage);
    nodes.get(r.lot).hidden=!show;
    if(show)n++;
   }
   $("px-count").textContent=n===prices.length?`${n} lots`:`${n} of ${prices.length} lots`;
   $("px-empty").hidden=n>0;
  }
  function sort(){
   rows.append(...prices.slice().sort(compare).map(r=>nodes.get(r.lot)));
   const direction=filters.desc?"descending":"ascending",arrow=filters.desc?"↓":"↑";
   for(const button of headings){
    const active=filters.sort===button.dataset.priceSort;
    button.lastElementChild.textContent=active?arrow:"";
    if(active)button.parentElement.setAttribute("aria-sort",direction);
    else button.parentElement.removeAttribute("aria-sort");
   }
   $("px-sort").value=filters.sort;
   $("px-direction").textContent=arrow;
   $("px-direction").setAttribute("aria-label",`Sorted ${direction}. Reverse order`);
  }
  function orderBy(key){
   filters.desc=key===filters.sort?!filters.desc:!ascending(key);
   filters.sort=key;
   sort();
   // A sort on a sticky heading should show the new leaders.
   if(ledger.getBoundingClientRect().top<0)ledger.scrollIntoView({block:"start"});
  }
  for(const button of headings)button.onclick=()=>orderBy(button.dataset.priceSort);
  $("px-sort").onchange=e=>orderBy(e.target.value);
  $("px-direction").onclick=()=>orderBy(filters.sort);
  $("px-query").oninput=e=>{filters.query=e.target.value;filter()};
  for(const key of keys)$("px-"+key).onchange=e=>{filters[key]=e.target.value;filter()};
  $("px-reset").onclick=()=>{
   Object.assign(filters,defaults);
   for(const key of ["query",...keys])$("px-"+key).value="";
   sort();filter();$("px-query").focus();
  };
  sort();filter();
 }
 return {draw,open:lot=>showPrice(lot)};
})();
