"use strict";
const PriceDetails=(()=>{
 let data;
 const modes={
  rivalry:["Stronger rivalry","Multiply each potential bidder’s entry odds by 1.5, holding the chance of a contract fixed."],
  quiet:["Quieter room","Divide each bidder’s entry odds by 1.5. The contract model stays fixed."],
  scarce:["No later substitutes","Remove the value of waiting for another player in this role."],
  relaxed:["Less budget pressure","Set the shadow cost of money to zero. The legal cash limit still applies."],
  neutral:["Equal depth by role","Remove differences in retained role depth between teams."],
  opening:["3 Dec availability","Reprice the original roster and catalogue with the same model and corrected player identities."],
  pbks:["Punjab at ₹25.60 cr","Use the reported Punjab purse before deducting the net ₹1 crore trade cost."],
  lsg:["Lucknow at ₹47.45 cr","Keep Marsh unavailable and remove the assumed ₹3.40 crore purse credit."],
  clock:["Competition model alone","Use the second-highest bidder estimate for both competition and price. The combined forecast also uses historical sales."]
 };
 const btns=()=>'<a class="link" href="#prices">← All prices</a>';
 const names={BAT:"Batter",WK:"Wicketkeeper",PACE:"Pace",SPIN:"Spin",AR:"All-rounder"};
 const pval=v=>v>0&&v<.001?"&lt;0.1%":pc(v);
 const diff=(v,x)=>Math.abs(v-x)<.5?"No change":(v>x?"+":"−")+money(Math.abs(v-x));
 function showVariation(row,key){
  const v=row.scenarios[key];
  $("variationText").textContent=modes[key][1];
  $("variationTable").innerHTML=table(["Measure","Current","Scenario","Change"],[
   ["Contract",pc(row.contract_prob),pc(v.contract_prob),sign(100*(v.contract_prob-row.contract_prob),1)+" pp"],
   ["Median if sold",money(row.median_lakh),money(v.median_lakh),diff(v.median_lakh,row.median_lakh)],
   ["Mean if sold",money(row.mean_lakh),money(v.mean_lakh),diff(v.mean_lakh,row.mean_lakh)],
   ["At reserve",pc(row.reserve_prob),pc(v.reserve_prob),sign(100*(v.reserve_prob-row.reserve_prob),1)+" pp"],
   ["10th–90th",range(row),range(v),"—"],
   ["League outlay",money(data.estimated_outlay_lakh),money(data.variants.scenario_outlays_lakh[key]),diff(data.variants.scenario_outlays_lakh[key],data.estimated_outlay_lakh)]
  ]);
 }
 const range=r=>"₹"+fmt(r.low_lakh/100)+"–"+fmt(r.high_lakh/100)+"&nbsp;cr";
 function chances(row){
  const price=+$("priceCut").value;
  const prob=row.distribution.reduce((s,[x,p])=>s+(x>=price?p:0),0);
  $("priceCut").setAttribute("aria-valuetext",money(price));
  $("cutReadout").innerHTML=`At least <b>${money(price)}</b>`;
  $("cutResults").innerHTML=`<b>${pval(prob)}</b> if signed &nbsp;·&nbsp; <b>${pval(prob*row.contract_prob)}</b> overall`;
 }
 function spectrum(row){
  const buckets=[["No contract",1-row.contract_prob],["At reserve",row.reserve_prob*row.contract_prob]];
  let start=row.base_lakh;
  for(const end of [100,200,500,1000,1500,2000,Infinity]){
   if(end<=start)continue;
   const amount=row.distribution.reduce((s,[x,p])=>s+(x>row.base_lakh&&x>=start&&x<end?p:0),0);
   const label="₹"+fmt(start/100,start%100?2:0)+(end===Infinity?"+":"–"+end/100)+" cr";
   buckets.push([label,amount*row.contract_prob]);start=end;
  }
  return buckets.map(([k,v],i)=>`<div class="spectrum-line"><span>${esc(k)}</span><div><i style="width:${100*v}%" class="${i===0?"none":i===1?"floor":""}"></i></div><b>${pval(v)}</b></div>`).join("");
 }
 function source(c){
  return `<p>${esc(c.detail)} <a class="link" href="${esc(c.url)}" rel="noreferrer" target="_blank">Source ↗</a></p>`;
 }
 function open(lot){
  const r=data.prices.find(p=>p.lot===lot);
  if(!r){location.hash="prices";return}
  const box=$("priceSheet");
  const header=`<div class="eyebrow">Lot ${r.lot} &nbsp; / &nbsp; ${esc(r.catalogue_set)} &nbsp; / &nbsp; ${esc(names[r.role])} &nbsp; / &nbsp; ${esc(r.country)}</div>
   <h2 id="priceHeading">${esc(r.player)}</h2>`;
  if(r.status!=="eligible"){
   const a=r.scenarios.if_listed;
   $("priceContent").innerHTML=header+`<h3>${a?"Re-entry pending":"Withdrawn"}</h3>${source(data.changes.find(c=>c.player===r.player))}
    <p>This lot is excluded from the main price forecast.</p>
    ${a?`<h3>What if the IPL reinstates him?</h3><p>The standard listing model gives ${pc(a.contract_prob)} for a contract, with a ${money(a.median_lakh)} median if sold. Limited playing availability could reduce both estimates. This scenario assumes normal availability.</p>`:""}`;
  }else{
   const sample=r.bat_balls+r.bowl_balls;
   $("priceContent").innerHTML=header+`<p class="sheet-line">${money(r.base_lakh)} reserve &nbsp;·&nbsp; ${r.overseas?"Overseas":"Domestic"} &nbsp;·&nbsp; 14 Dec 2026</p>
    <div class="price-highlights">
     <div><small>Contract chance</small><b>${pc(r.contract_prob)}</b></div>
     <div><small>Median if sold</small><b>${money(r.median_lakh)}</b></div>
     <div><small>Mean if sold</small><b>${money(r.mean_lakh)}</b></div>
     <div><small>Expected outlay</small><b>${money(r.outlay_lakh)}</b></div>
    </div>
    <div class="split-price"><section><h3>Where the price could land</h3>
    <p>The 10th–90th percentile range is ${range(r)}. Given a sale, the chance of paying only the reserve is ${pc(r.reserve_prob)}.</p>
    <div class="spectrum">${spectrum(r)}</div>
    <small>Reserve sales are counted separately. Each price band excludes its upper endpoint.</small>
    <div class="cut-test"><label for="priceCut" id="cutReadout"></label><input type="range" min="0" max="${Math.max(2000,r.distribution.at(-1)[0])}" step="5" value="1000" aria-label="Sale threshold in lakh" id="priceCut"><p id="cutResults" aria-live="polite"></p></div>
    </section><section>
    <h3>How competition changes the price</h3>
    <p>${r.eligible_teams} teams can afford to enter. The model estimates ${fmt(r.clock_bidders,1)} bidders on average when this player sells.</p>
    <select id="economics" aria-label="Change economic assumption">${Object.entries(modes).map(([k,[v]])=>opt(k,v,"rivalry")).join("")}</select>
    <p id="variationText" class="note"></p><div id="variationTable"></div>
    <small>Prices assume a sale. League outlay includes all players and counts unsold outcomes at zero. Effects can overlap. “pp” means percentage points.</small>
    </section></div>
    <section class="price-evidence"><h3>What if bids go above reserve?</h3>
    <p>${r.premium_median_lakh==null?"The opening budgets leave no room for a premium.":`The chance of a sale above ${money(r.base_lakh)} is <b>${pval(r.premium_prob)}</b> across all outcomes. Among those sales, the median rises to <b>${money(r.premium_median_lakh)}</b>.`}
    ${r.overseas?`The full bid leaves the team’s purse. With the ₹18 crore overseas fee cap, the player’s average fee if sold is ${money(r.mean_fee_lakh)}.`:""}</p>
    <h3>Evidence behind this estimate</h3>
    <p>${sample?`${r.bat_balls.toLocaleString()} balls faced and ${r.bowl_balls.toLocaleString()} bowled across the tracked competitions. ${r.ipl_games_2y} IPL games in two years. ${r.recent_balls||"No"} tracked balls in the last 180 days. ${sample<80?"The small sample makes this a low-confidence projection.":""}`:"There are no usable deliveries for this identity. Role and catalogue evidence carry the estimate. The player’s ability remains uncertain."} ${r.prior_price_lakh?`A previous matched sale was ${money(r.prior_price_lakh)}.`:""}</p>
    <p>The model discounts the value of a premium when another purchase would use scarce cash or a later alternative is available. For this player, the average shadow cost of cash is λ = ${fmt(r.budget_shadow,2)} and the option discount is ${pc(r.opportunity_discount)}. For each team, the model divides the potential premium by 1 + λ and applies the discount for later alternatives. A lone interested team pays the reserve.</p>
    <h3>Comparable sales</h3><small>Earlier sales with similar role, eligibility, experience and reserve. These examples are selected without using their final prices.</small>
    ${table(["Year","Player","Profile","Reserve","Sold"],r.comparables.map(c=>[c.season,esc(c.player),esc(c.reason),money(c.base_lakh),money(c.actual_lakh)]))}
    <p><a href="#checks" class="link">Backtests and model assumptions →</a> &nbsp; <a class="link" href="./sensitivities.csv" download>All sensitivity estimates ↓</a></p></section>`;
   $("economics").onchange=e=>showVariation(r,e.target.value);
   showVariation(r,"rivalry");
   $("priceCut").oninput=()=>chances(r);chances(r);
  }
  if(!box.open)box.showModal();
  box.scrollTop=0;
 }
 function changes(){
  page.innerHTML=`<section class="price-notes">${hero("Opening positions through 14 Dec 2026","Roster changes",btns())}
   <div class="split-price">
    <section><h2>Available funds</h2><p>182 retained players leave 68 squad places. A maximum of 27 of those places can go to overseas players.</p>
    ${table(["Team","Held","Slots","OS slots","Purse"],data.teams.map(t=>[t.team,t.retained_count,t.slots,t.overseas_slots,money(t.purse_lakh)]).concat([["Total",data.retained.length,68,27,money(data.teams.reduce((a,b)=>a+b.purse_lakh,0))]]))}
    <p class="note">The trade-adjusted Punjab balance is ₹18.60 + ₹0.30 − ₹1.30 + ₹7.00 crore. The reported ₹25.60 crore and an alternative without Lucknow’s refund can be tested in each forecast.</p>
    <p><a class="link" download href="./purses.csv">Purses ↓</a> &nbsp; <a class="link" download href="./retained.csv">Retained players ↓</a> &nbsp; <a class="link" download href="./changes.csv">Source log ↓</a></p>
    </section><section><h2>Availability and trades</h2>
    ${data.changes.slice().reverse().map(c=>`<article><h3>${esc(c.player)} <small>${esc(c.date.slice(-2))} ${c.date.slice(5,7)==="12"?"Dec":"Nov"}</small></h3>${source(c)}</article>`).join("")}</section>
   </div><section><h2>Retained squads</h2>
   ${data.teams.map(t=>`<details><summary>${t.team} · ${t.retained_count} players</summary>${table(["Player","Role","Country","Fee"],data.retained.filter(r=>r.team===t.team).map(r=>[esc(r.player),r.role,esc(r.country),money(r.retention_lakh)]))}</details>`).join("")}
   </section></section>`;
 }
 function checks(){
  const a=data.validation;
  const list={forecast:"Price forecast",archive:"Earlier price model",clock:"Competition alone",reserve:"Reserve only"};
  const label={all:"2023–26",mini:"Mini-auctions",2023:"2023",2024:"2024",2025:"2025 mega",2026:"2026",domestic:"Domestic",overseas:"Overseas",limited:"Thin or missing"};
  const fmtRow=(n,d)=>[n,money(d.mae_lakh),money(d.rmse_lakh),money(d.crps_lakh),fmt(d.brier,4),fmt(d.reserve_brier,4),pc(d.coverage)];
  page.innerHTML=`<section class="price-notes">${hero("Each season uses only earlier auction outcomes for training","Testing the prices",btns())}
    <p class="px-intro">Across ${a.all.forecast.sold} sales the median missed by ${money(a.all.forecast.mae_lakh)} on average. Most of the improvement came from the 2025 mega-auction. Across ${a.mini.forecast.sold} mini-auction sales, the difference from the previous model was under ₹1 lakh.</p>
    <div class="bar"><h2>Historical error</h2><select id="testGroup" aria-label="Backtest group">${["all","mini",2023,2024,2025,2026,"domestic","overseas","limited"].map(k=>opt(k,label[k],"mini")).join("")}</select></div>
    <div id="scoreGrid"></div>
    <p class="note">MAE uses the median, RMSE uses the mean and CRPS scores the whole price distribution. Lower is better for each error and both Brier scores. The contract score covers the full shortlist. Coverage shows how often the sale fell within the forecast’s 10th–90th percentiles.</p>
    <p><a class="link" href="./scores.csv" download>All results ↓</a> &nbsp; <a class="link" href="./validation.csv" download>Every historical prediction ↓</a></p>
    <div class="split-price"><section>
     <h2>How prices form</h2>
     <h3>1. Will he get a contract?</h3>
     <p>Separate models learn from all listings and from documented outcomes. The forecast limits expected contracts by squad and overseas places. Reserve, auction wave, role, age, IPL usage, previous sales, form and projected performance inform these estimates.</p>
     <h3>2. Who can keep bidding?</h3>
     <p>Each of ten potential buyers has a budget and a role shortage. An available alternative reduces the incentive to bid now. A shared valuation shock lets several teams prize the same player. Each higher price requires two teams willing and able to pay.</p>
     <p>The competition model estimates the second-highest affordable limit on a bid ladder. The other estimate uses historical premiums from similar players and fitted residuals. The two estimates get equal weight for a reserve sale. Above reserve the competition model gets ${pc(data.premium_weight)} and historical prices get ${pc(1-data.premium_weight)}.</p>
     <p>Marquee sets receive a size adjustment in the historical tests. This mini-auction has no marquee set. If expected outlay exceeds the league purse, we shift probability toward lower prices until the forecast fits. This happened in the 2025 test. There is no minimum spend.</p>
     <p>See <a class="link" href="https://crest.science/RePEc/wpstorage/2019-15.pdf" target="_blank" rel="noreferrer">IPL bidding research ↗</a> and <a class="link" href="https://business.columbia.edu/sites/default/files-efs/pubfiles/5765/besbes_repeated_auctions.pdf" target="_blank" rel="noreferrer">budget-constrained auctions ↗</a>.</p>
    </section><section>
     <h2>What these tests miss</h2>
     <p>We compared model variants on these four editions. The figures are development backtests. One unmatched ₹20 lakh sale in 2023 has no player-level label. Later calls and private bids are absent from the historical archive.</p>
     <p>In 2026, always predicting reserve had a smaller average absolute error than our model (${money(a[2026].reserve.mae_lakh)} against ${money(a[2026].forecast.mae_lakh)}). Rare breakouts remain difficult. Prashant Veer and Kartik Sharma each sold for ₹14.20 crore in 2026 against forecast medians of ₹30 lakh.</p>
     <h3>Why so many reserve prices?</h3>
     <p>In the three mini-auctions, 143 of 228 matched sales went at reserve. The current conditional median equals reserve for ${data.prices.filter(x=>x.median_lakh===x.base_lakh).length} players. Each player page also shows the chance and median price of a sale above reserve.</p>
     <h3>Expected outlay</h3>
     <p>The forecast implies ${fmt(data.expected_contracts,1)} expected contracts at a combined cost of ${money(data.estimated_outlay_lakh)}, or ${pc(data.estimated_outlay_lakh/data.teams.reduce((s,t)=>s+t.purse_lakh,0))} of available cash. Stronger competition lifts the estimate to ${money(data.variants.scenario_outlays_lakh.rivalry)}. The model holds opening budgets fixed throughout and cannot predict individual closing purses.</p>
     <p>Explore the <a href="#method-price" class="link">price equations</a>, <a href="#method-auction" class="link">step through a bid</a> or review the <a href="#method-tests" class="link">validation methods</a>.</p>
    </section></div></section>`;
  function display(){
   const v=a[$("testGroup").value],d=v.forecast;
   $("scoreGrid").innerHTML=`<p>${d.n.toLocaleString()} listings · ${d.sold} matched sales · ${d.above_high} above the forecast’s upper bound · ${d.below_low} below its lower bound</p>`+
    table(["Estimate","MAE","RMSE","CRPS","Contract Brier","Reserve Brier","Coverage"],Object.keys(list).map(k=>fmtRow(list[k],v[k])));
  }
  $("testGroup").onchange=display;display();
 }
 async function draw(token){
  if(!data)data=await api("prices");
  if(token!==req)return;
  const route=location.hash,detail=route.match(/^#price-(\d+)$/);
  if(!detail&&$("priceSheet").open)$("priceSheet").close();
  if(route==="#changes")changes();
  else if(route==="#checks")checks();
  else{
   if(!$("px-rows"))PriceBoard.draw(data);
   if(detail)open(+detail[1]);
  }
 }
 document.addEventListener("click",e=>{
  const b=e.target.closest("button");
  if(b?.dataset.price)showPrice(+b.dataset.price);
  if(b?.dataset.marketView)location.hash=b.dataset.marketView;
 });
 document.addEventListener("close",e=>{
  if(e.target.id==="priceSheet"&&/^#price-\d+$/.test(location.hash)){
   history.replaceState(null,"","#prices");document.title="Auction prices · Crease Index";
  }
 },true);
 return {draw};
})();
function showPrice(lot){location.hash="price-"+lot}

