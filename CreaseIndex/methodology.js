"use strict";
// The examples read the same APIs as Player impact and Prices. Controls in the
// guide are local, so trying an assumption never changes a saved research view.
const Methodology=(()=>{
 const chapters=[["war","WAR"],["ball","Match context"],["value","Projections"],["price","Prices"],["auction","Auction"],["tests","Validation"]];
 let guide,market,playerResult,example="fe93fd9d",season=2026,used=4095,lotNumber=6,revision=0;
 const nf=x=>x.toLocaleString("en-IN");
 const eq=(heading,...lines)=>`<div class="m-eqn"><small>${heading}</small>${lines.map(x=>`<div class="m-expression">${x}</div>`).join("")}</div>`;
 const frac=(top,bot)=>`<span class="m-frac"><span>${top}</span><span>${bot}</span></span>`;
 const more=(name,body)=>`<details><summary>${name}</summary><div>${body}</div></details>`;
 const figureTitle=(title,unit="")=>`<div class="m-legend"><span>${title}</span><span class="m-unit">${unit}</span></div>`;
 const facts=rows=>`<dl class="m-facts">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
 const tally=rows=>`<div class="m-tally">${rows.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join("")}</div>`;
 const heading=(ix,title,options="")=>`<div class="m-heading"><div><div class="m-no">0${ix+1} &nbsp; / &nbsp; ${chapters[ix][1]}</div><h2>${title}</h2></div>${options}</div>`;
 const sectionOf=(ix,body)=>`<section class="m-part" id="method-${chapters[ix][0]}">${body}</section>`;
 const chart=(title,content,height=224)=>`<svg class="m-svg" viewBox="0 0 464 ${height}" role="img" aria-label="${esc(title)}">${content}</svg>`;
 const line=(x,y,x2,y2,cl="m-grid")=>`<line x1="${x}" x2="${x2}" y1="${y}" y2="${y2}" class="${cl}"/>`;
 const label=(x,y,txt,anchor="middle",cl="")=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cl}">${esc(txt)}</text>`;
 const dot=(x,y,c="var(--green)",r=5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="var(--paper)" stroke-width="1.5"/>`;
 const path=(d,c,weight=2.6)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${weight}" stroke-linejoin="round"/>`;
 const legend=items=>`<div class="m-legend-line">${items.map(([name,color])=>`<span><i class="${color||""}"></i>${name}</span>`).join("")}</div>`;
 const total=(a,fn)=>a.reduce((s,item)=>s+fn(item),0);
 const playerYears=id=>db.players.find(r=>r[0]===id)[2].slice().sort((x,y)=>y-x);
 const seasonOptions=()=>playerYears(example).map(y=>opt(y,y,season)).join("");
 const numOdds=n=>n===0?"0%":n<.001?"&lt;0.1%":n>.999&&n<1?"&gt;99.9%":pc(n);
 const term=(n,places=2)=>(n<0?"− ":"+ ")+fmt(Math.abs(n),places);
 const formatPrice=n=>n==null?"—":n>0&&n<1?"&lt;₹0.01 cr":money(n);
 function warBars(q){
  const p=q.current,[a,b]=q.floors;
  const terms=[["Scoring",p.speed],["Survival",p.survival],["Batting floor", -a*p.faced],
   ["Containment",p.contain],["Wickets",p.strike],["Bowling floor",-b*p.bowled]];
  const pos=Math.max(1,...terms.map(r=>r[1])),neg=Math.max(0,...terms.map(r=>-r[1]));
  const zero=100*neg/(pos+neg),scale=100/(pos+neg);
  return `${figureTitle("Where the runs came from","Runs above replacement")}
    <div class="m-bars" style="--zero:${zero}%">${terms.map(([k,v],i)=>`<div class="m-bar ${i===3?"m-subtotal":""}"><span>${k}</span>
      <div class="m-rail"><i class="${v<0?"m-negative":""}" style="left:${Math.min(zero,zero+v*scale)}%;width:${Math.abs(v)*scale}%"></i></div><b>${sign(v,2)}</b></div>`).join("")}</div>
    ${legend([["Runs added"],["Runs lost","m-neg"]])}
    <figcaption>The floor adjustments move each discipline from an average player to a replacement player. Both scale with workload.</figcaption>`;
 }
 function warReading(q){
  const p=q.current,[a,b]=q.floors,rr=p.war*q.rpw,bat=p.batWar*q.rpw,bowl=p.bowlWar*q.rpw;
  const text=p.faced+p.bowled?`${esc(p.player)} faced <b>${nf(p.faced)}</b> balls and bowled <b>${nf(p.bowled)}</b> legal deliveries for ${esc(p.team)}. The model credits ${sign(bat)} batting runs and ${sign(bowl)} bowling runs above replacement.`:
   `${esc(p.player)} had no recorded batting or bowling workload in this season. Appearances alone earn no credit.`;
  return `<p class="m-lead">${text}</p>
   <div class="m-reading"><span class="m-big">${sign(p.war,3)} WAR</span><small>${p.matches} matches · ${count(q.mask)} of 12 factors</small></div>
   <div class="m-aside">${sign(rr)} runs ÷ ${fmt(q.rpw)} runs per win</div>
   ${tally([["Batting WAR",sign(p.batWar,3)],["Bowling WAR",sign(p.bowlWar,3)],["Career to "+p.year,sign(p.career,3)]])}
   <p class="m-fine">${p.band?`90% match-resampling range <b>${fmt(p.band[0],3)} to ${fmt(p.band[1],3)}</b>.`:"Fewer than five games, so no resampling range is shown."}
   ${q.mask===MAX?"":`Change from all factors <b>${sign(p.war-p.full,3)} wins</b>.`} <a href="#method-assumptions">Compare assumptions ↓</a></p>`;
 }
 function switches(){
  return `<div class="m-switch-row"><span id="m-state" role="status"></span>
     <div class="actions"><button class="link" data-m-all="1">All factors</button><button class="link" data-m-all="0">No factors</button></div></div>
   <p class="m-fine">Each number shows the change in WAR from flipping that switch alone. The first eleven switches change the expected performance on each ball. The last sets the price of a wicket. Your selection only affects this guide.</p>
   <div class="m-switches">${db.factors.map(([k,n],i)=>`<label class="m-choice">
    <input type="checkbox" data-m-factor="${i}" ${used&(1<<i)?"checked":""}><span><strong>${esc(k)}</strong><small>${esc(n)}</small></span>
    <b id="m-shift-${i}"></b></label>`).join("")}</div>`;
 }
 // Change the reference for the entire league before comparing a player's position.
 function rerank(q,[bat,bowl]){
  const shift=r=>+((r.speed+r.survival+r.contain+r.strike-bat*r.faced-bowl*r.bowled)/q.rpw).toFixed(6);
  const war=shift(q.current);
  return {war,rank:1+q.ranking.filter(r=>shift(r)>war).length};
 }
 function comparisons(title,rows,base,limit){
  return `<table class="m-effects" aria-label="${title}">
   <thead><tr><th scope="col">${title}</th><th scope="col">Wins</th><th scope="col">Change</th><th scope="col">Rank</th></tr></thead>
   <tbody>${rows.map(([name,r])=>{
    const d=r.war-base.war;
    return `<tr><th scope="row">${name}</th><td>${sign(r.war,3)}</td><td><span class="m-diff">
     <i aria-hidden="true" style="--amount:${50*Math.abs(d)/limit}%" class="${d<0?"m-loss":""}"></i>
     ${Math.abs(d)<.0005?"0.000":sign(d,3)}</span></td><td>${r.rank}</td></tr>`;
   }).join("")}</tbody></table>`;
 }
 function sensitivity(q){
  const p=q.current,y=p.year,b=guide.benchmarks,rank=1+q.ranking.filter(r=>r.war>p.war).length;
  const average=rerank(q,[0,0]),base={war:p.war,rank};
  const alternatives=[["20th percentile",b.lower[y]],["30th percentile",b.higher[y]],["No extra balls",b.raw[y]],
    ["60 extra balls",b.stronger[y]]].map(([k,rates])=>[k,rerank(q,rates)]);
  alternatives.push(["League average",average]);
  const changes=q.switches.map((row,j)=>[j===11?(q.mask&2048?"Flat 10-run wicket":"Variable wicket value"):
    (q.mask&(1<<j)?"Off · ":"On · ")+esc(db.factors[j][0]),row,j])
    .sort((a,b)=>Math.abs(b[1].war-p.war)-Math.abs(a[1].war-p.war));
  const swing=changes[0],where=swing[1].rank;
  const span=y===2009?"2008":`${Math.max(2008,y-3)}–${y-1}`;
  const pool=y===2008?"With no earlier IPL seasons, the first four rows use the starting rate of −0.15 runs per ball.":`The first four rows use ${span} player records. Each changes one assumption. The last sets both replacement rates to zero and measures wins above average.`;
  const action=swing[2]===11?(q.mask&2048?"Pricing every wicket at ten runs":"Using the fitted wicket curve"):
   `Switching ${q.mask&(1<<swing[2])?"off":"on"} “${esc(db.factors[swing[2]][0])}”`;
  $("m-reference-name").textContent=`${p.player} · ${y} · ${count(q.mask)} of 12 factors`;
  $("m-reference-line").innerHTML=`${esc(p.player)} ranks <b>${rank} of ${q.ranking.length}</b> with <b>${sign(p.war,3)} WAR</b>. That includes <b>${sign(average.war,3)}</b> wins relative to average and <b>${sign(p.war-average.war,3)}</b> for the gap between average and replacement.`;
  const limit=Math.max(.001,...[...alternatives,...changes].map(([,r])=>Math.abs(r.war-p.war)));
  $("m-floors").innerHTML=comparisons("Benchmark",alternatives,base,limit)+`<p class="m-fine">${pool}</p>`;
  $("m-scenarios").innerHTML=comparisons("Factor change",changes,base,limit)+
   `<p class="m-fine">${Math.abs(swing[1].war-p.war)<.0005?"No single switch changes the estimate by 0.0005 wins or more.":`${action} has the largest effect. It takes the estimate to <b>${sign(swing[1].war,3)} WAR</b> and ${where===rank?"leaves the rank unchanged":"moves the player to rank "+where}.`} The effects overlap, so their changes do not add up.</p>`;
 }
 function warChapter(){
  const picker=`<div class="m-instruments"><label>Player<select id="m-player">${db.players.map(([id,n])=>opt(id,n,example)).join("")}</select></label>
   <label>Season<select id="m-season">${seasonOptions()}</select></label></div>`;
  return sectionOf(0,heading(0,"Wins above replacement",picker)+`
   <div class="m-spread"><div id="m-war-read" aria-live="polite"></div><figure class="m-figure" id="m-war-bars"></figure></div>
   ${more('Change the 12 factors and recalculate WAR <span class="m-extended" id="m-toggle-title"></span>',switches())}
   <div id="method-assumptions" class="m-rule">
    <div class="m-legend"><span>Assumptions</span><span id="m-reference-name" class="m-unit"></span></div>
    <h3>What changes the ranking?</h3>
    <p id="m-reference-line"></p>
    <div class="m-columns">
     <div><h4>Change the replacement player</h4>
      <p>We use the 25th percentile as a stand-in for a fringe IPL player and add 30 average balls to steady short records. Both are modelling choices. A weaker replacement gives the same performance more credit.</p>
      <div id="m-floors"></div></div>
     <div><h4>Change one match factor</h4>
      <p>Each row flips one switch for the whole league and recalculates the standings. The replacement rates stay fixed. The biggest changes in the selected player’s WAR come first.</p>
      <div><div id="m-scenarios"></div><button id="m-all-ranks" class="link" aria-expanded="false" aria-controls="m-scenarios">Show all 12 changes</button></div></div>
    </div>
    <p class="m-fine">Each change is relative to the current selection. Players tied to six decimal places share a rank. <a href="#method-war">Change the player, season or factors ↑</a></p>
   </div>
   <div class="m-columns m-rule"><div>
    <h3>What would a replacement have done?</h3>
    <p>Give a replacement player the same deliveries in the same circumstances. Value the difference in runs, then convert the season total to marginal wins. Negative seasons reduce a career total. A win here is a unit of estimated contribution, so it can be fractional.</p>
    ${eq("01   /   Season total",
     `<math aria-label="Wins above replacement equal batting runs above replacement plus bowling runs above replacement divided by season runs per win"><mi mathvariant="normal">WAR</mi><mo>=</mo><mfrac><mrow><msub><mi>R</mi><mtext>bat</mtext></msub><mo>+</mo><msub><mi>R</mi><mtext>bowl</mtext></msub></mrow><msub><mi>K</mi><mi>y</mi></msub></mfrac></math>`,
     "R<sub>bat</sub> = S + V − ρ<sub>bat</sub> F","R<sub>bowl</sub> = C + W − ρ<sub>bowl</sub> L")}
    <p><i>S</i> and <i>V</i> measure scoring and survival. <i>C</i> and <i>W</i> measure containment and wicket-taking. <i>F</i> counts balls faced and <i>L</i> counts legal balls bowled. Each ρ is a replacement rate in runs per ball. <i>K<sub>y</sub></i> is the season’s runs per win.</p>
    <div id="m-season-math"></div>
   </div><div><h3>Four ways to change the score</h3>
    <p>For each event <i>t</i>, use the match state immediately before the ball. Sum the following contributions over a player’s season.</p>
    ${eq("02   /   Batting and bowling residuals",
     "S = ∑<sub>striker</sub> (r<sub>t</sub> − xB<sub>t</sub>)",
     "V = ∑<sub>striker</sub> c<sub>t</sub> xD<sub>t</sub> − ∑<sub>dismissed</sub> c<sub>t</sub>",
     "C = ∑<sub>bowler</sub> (xC<sub>t</sub> − a<sub>t</sub>)",
     "W = ∑<sub>bowler</sub> c<sub>t</sub> (k<sub>t</sub> − xW<sub>t</sub>)")}
    <p><b>Batting.</b> Compare runs off the bat <i>r</i> with expected runs <i>xB</i>. Surviving earns the wicket cost <i>c</i> times expected dismissal risk <i>xD</i>. The full cost follows the player dismissed, even for a non-striker run-out.</p>
    <p><b>Bowling.</b> Subtract actual charge <i>a</i> from expected charge <i>xC</i>. Compare credited wickets <i>k</i> with expected wickets <i>xW</i>. A run-out costs the batter a wicket but earns the bowler none. Wides and no-balls count against the bowler. Byes, leg byes and penalties do not.</p>
    <p class="m-fine">Batting and bowling use different expectations. These estimates do not form a zero-sum split of the match result.</p>
   </div></div>
   ${more("Why the 25th percentile, 30 extra balls and a different runs-per-win figure each season?",`
    <div class="m-columns"><div><h3>Who counts as replacement?</h3>
    <p>Build two pools from up to three preceding seasons. Each player-season with a positive workload contributes once per relevant discipline. Let <i>A</i> be its full-factor runs above average and <i>n</i> its number of balls.</p>
    ${eq("03   /   Lower quartile of shrunk player rates","ρ<sub>d,y</sub> = min(0, Q<sub>0.25</sub>("+frac("A<sub>d</sub>","n<sub>d</sub> + 30")+"))")}
    <p>Adding average balls pulls an extreme rate toward zero. A batter ten runs below average after five balls goes from −2.00 to −0.29 runs per ball. A batter thirty below average after 300 balls barely moves, from −0.100 to −0.091.</p>
    ${eq("Weight on the observed rate",frac("A","n + 30")+" = "+frac("A","n")+" × "+frac("n","n + 30"))}
    <div class="m-weights">${[5,15,30,100,300,600].map(n=>`<div><span>${n} balls</span><i aria-hidden="true" style="width:${100*n/(n+30)}%"></i><b>${pc(n/(n+30))}</b></div>`).join("")}</div>
    <p>This adjustment applies only to players in the reference pool. The player being scored keeps every run of observed performance. With no prior seasons, the model starts at −0.15 per ball in both disciplines.</p>
    <p>Batting and bowling have separate benchmarks. Availability, nationality and role could make an actual replacement harder to find, especially for a domestic wicketkeeper or death bowler. These constraints enter squad decisions separately.</p>
    <p>A career is the sum of season WAR. Using a single conversion on all career runs would give the wrong weight to different scoring eras.</p></div>
    <div><h3>How many runs buy a win?</h3>
    <p>Use earlier, decided 20-over IPL matches with a known first-innings score. Exclude ties and matches with revised methods. Subtract the overall mean and venue and year offsets from the score to get <i>z</i>. The offsets shrink toward zero with 35 and 25 extra matches respectively.</p>
    ${eq("04   /   Local slope of win probability",
      "p<sub>i</sub> = σ(α + β z<sub>i</sub>)",
      "K<sub>y</sub> = [ (1/N) ∑<sub>i</sub> β p<sub>i</sub>(1 − p<sub>i</sub>) ]<sup>−1</sup>")}
    <p>The average slope measures the change in win probability for one more run. Take its reciprocal. Below 80 matches, or for a slope at most 0.001, use 120 runs per win. This is a local approximation applied symmetrically to scoring and saving runs.</p>
    <div id="m-win-sample"></div></div></div>`)}
   ${more("What the uncertainty range covers",`<p>For a season with <i>n</i> ≥ 5 matches, sample <i>n</i> matches with replacement, retaining a whole match’s batting and bowling together. Sum their WAR and repeat 2,000 times with seed 45671. The displayed endpoints are the 5th and 95th percentiles.</p>
    <p>These draws describe how sensitive the total is to the mix of appearances. They hold the fitted coefficients, replacement rates, playing role and match count fixed. A future season can fall outside this range. Fielding chances, drops, wicketkeeping quality, captaincy and tactical instructions receive no separate WAR.</p>`)}`);
 }
 function showWar(q){
  const p=q.current,[a,b]=q.floors;
  $("m-war-read").innerHTML=warReading(q);
  $("m-war-bars").innerHTML=warBars(q);
  sensitivity(q);
  $("m-season-math").innerHTML=eq(esc(p.player)+"   /   "+p.year+" in runs",
   `R<sub>bat</sub> ≈ ${fmt(p.speed)} ${term(p.survival)} ${term(-a*p.faced)} ≈ <b>${fmt(p.batWar*q.rpw)}</b>`,
   `R<sub>bowl</sub> ≈ ${fmt(p.contain)} ${term(p.strike)} ${term(-b*p.bowled)} ≈ <b>${fmt(p.bowlWar*q.rpw)}</b>`)+
   `<p class="m-fine">Replacement per ball in ${p.year} &nbsp;·&nbsp; batting ${fmt(a,4)} &nbsp;·&nbsp; bowling ${fmt(b,4)}. Displayed terms are rounded.</p>`;
  const years=Object.keys(guide.resources).map(Number).filter(y=>y<=p.year).slice(-5);
  $("m-win-sample").innerHTML=`<p>In ${p.year}, one additional run is worth about <b>${fmt(100/q.rpw,3)} percentage points</b> of win probability on average. A particular delivery can carry much more or less weight.</p>`+
   table(["Season","Prior matches","Runs / win"],years.map(y=>[y,nf(guide.resources[y].win_fit_matches),fmt(guide.resources[y].runs_per_win)]));
  $("m-state").textContent=`${count(q.mask)} of 12 active · ${sign(p.war,3)} WAR · ${sign(p.war-p.full,3)} vs all`;
  q.toggle.forEach((v,i)=>{$("m-shift-"+i).textContent=sign(v,4)});
  $("m-toggle-title").textContent=`${count(q.mask)} of 12 factors active · ${sign(p.war,3)} WAR`;
 }

 function ballChapter(){
  return sectionOf(1,heading(1,"The value of a single ball")+`
  <div class="m-spread"><div>
   <p class="m-lead">A wicket with 60 balls left can change the innings. A wicket on the last legal ball removes no future scoring time. The model prices that difference using earlier first innings.</p>
   ${eq("05   /   Remaining runs lost to one wicket",
    "u = clip((B − ℓ) / 120, 0, 1)",
    "c<sub>t</sub> = a<sub>h</sub> u<sup>0.72</sup> + b<sub>h</sub> u<sup>1.45</sup>")}
   <p><i>B</i> is the legal balls left before the event, <i>ℓ</i> is 1 for a legal ball and 0 otherwise, and <i>h</i> is wickets in hand before the dismissal. Both innings use this cost. A wide consumes no legal ball. Turning off the last WAR factor fixes the cost at ten runs.</p>
   <p>We chose the powers <b>0.72</b> and <b>1.45</b> to allow two shapes. The first keeps some value even when few balls remain. The second puts more weight on time early in the innings. Earlier IPL scores determine how much of each shape to use for every wicket.</p>
   <p id="m-resource-read" class="m-fine"></p>
  </div><figure class="m-figure">
   ${figureTitle("Cost of losing one wicket","Runs")}
   <div id="m-resource-chart"></div>
   <label class="m-control" for="m-hands">Wickets in hand <output id="m-hands-out"></output></label>
   <input id="m-hands" type="range" min="1" max="10" value="6">
   <label class="m-control" for="m-left">Legal balls after delivery <output id="m-left-out"></output></label>
   <input id="m-left" type="range" min="0" max="119" value="60">
   <figcaption id="m-cost-live" aria-live="polite"></figcaption>
  </figure></div>
  ${more("Compare wicket values across match situations",`
    <div class="m-columns">
     <div><h3>Same score, different risk</h3>
      <p id="m-wicket-contrast"></p>
      <p>Each cell shows how many future runs a side stands to lose. Pick a value to move the sliders on the curve above. Darker cells indicate a larger loss.</p>
      <p class="m-fine">The curve learns from first innings. In a chase, the required rate changes expected scoring and dismissal risk, but the target does not directly change the cost of the wicket. A separate curve for chases would test that assumption.</p></div>
     <figure><div id="m-wicket-map"></div><figcaption id="m-wicket-picked" aria-live="polite"></figcaption></figure>
    </div>`)}
  <div class="m-columns m-rule">
   <div><h3>Reconstruct a delivery</h3>
    <p>Choose a recorded event from the season above. The score is the state before the delivery. The sequence number includes illegal deliveries.</p>
    <label class="m-minilabel">Match and event<select id="m-event"></select></label>
    <div id="m-example" class="m-guide-event" aria-live="polite"></div>
   </div>
   <div><h3>From an event to a fair comparison</h3>
   <p>Estimate two run means μ and three probabilities π. A batter faces every non-wide, including no-balls. Let <i>f</i> denote that indicator. A bowler’s workload is counted in legal balls. The model spreads the expected cost of illegal deliveries across legal ones.</p>
   ${eq("06   /   Event exposure","xB = f μ<sub>bat</sub> &nbsp; &nbsp; xD = f π<sub>out</sub>",
   "e = "+frac("ℓ","max(0.75, π<sub>legal</sub>)"),
   "xC = e μ<sub>charge</sub> &nbsp; &nbsp; xW = e π<sub>wicket</sub>")}
   <p>A wide adds its full charge immediately with zero expected allowance on that event. When π<sub>legal</sub> is 0.96, the next legal ball carries 1/0.96 ≈ 1.042 events of expectation. The 0.75 floor bounds that correction.</p>
   <p class="m-fine">A credited wicket is bowled, caught, caught and bowled, hit wicket, lbw or stumped. Retired hurt, retired not out and absent hurt are excluded from dismissals. Super overs are excluded throughout.</p>
   </div>
  </div>
  ${more("How the required rate, the clock and the score enter the model",`
   <div class="m-columns">
    <div><h3>How urgent is the chase?</h3>
     <p>Divide the runs needed by legal balls left, then multiply by six. We centre the required rate at eight runs per over and divide by six to express the difference per ball.</p>
     ${eq("Chase pressure",`q = ${frac("clip(RRR, 0, 24) − 8","6")}`)}
     <p>The cap of 24 limits the influence of extreme finishes on this term. The model also groups required rates into bands and lets pressure vary with time and wickets lost. It masks revised targets that might have been unknown on the ball.</p>
     <p>Needing 12 off 6 and 120 off 60 both give <i>q</i> = 0.667. The time interaction <i>q</i> × (1 − <i>B</i>/120) rises from 0.333 with 60 balls left to 0.633 with six. The two situations can therefore produce different expectations.</p>
    </div><div><h3>How fast is the side scoring?</h3>
     <p>The tempo calculation starts with 24 runs off 18 balls, equivalent to eight per over. That keeps a single early boundary from dominating the estimate. Its influence fades as the innings develops.</p>
     ${eq("Scoring tempo",`pace = clip(${frac("score + 24","legal balls used + 18")} − 1.33, −1, 1.5)`)}
     <p>We also compare the most recent 12 delivery events, including extras, with a reference of 1.33 runs per event. The window covers up to 12 events already played, never the ball being scored.</p>
     <p class="m-fine">The reference rates, windows and caps are choices about how to represent the match. The regression estimates their effects on scoring and wicket probabilities.</p>
    </div>
   </div>`)}
  ${more("How the five expectations are fitted",`
   <div class="m-columns"><div>
    <h3>A forward fit for every season</h3>
    <p>Fit batting on balls faced and bowling on all delivery events. Only observations from seasons <i>s</i> before test year <i>y</i> enter the fit. Age weights halve every three seasons. Annual predictions use a log link for runs and a logistic link for binary outcomes.</p>
    ${eq("07   /   Links and recency",
      "w<sub>s,y</sub> = 2<sup>−(y−1−s)/3</sup> &nbsp; &nbsp; η = η₀ + xᵀβ",
      "μ = exp(η) &nbsp; &nbsp; σ(η) = "+frac("1","1 + exp(−η)"))}
    <p>The initial means are 1.13 runs and 4.8% dismissal risk per ball faced. Bowling starts at 1.20 charged runs, 4.2% wicket probability and 96.4% legal probability per event.</p>
    ${eq("08   /   Minimize for each response",
       "ℒ(β) = ∑<sub>t</sub> w<sub>t</sub> [A(η<sub>t</sub>) − y<sub>t</sub> η<sub>t</sub>] + ½ ∑<sub>k</sub> λ<sub>k</sub> β<sub>k</sub>²",
       "A(η) = exp(η) &nbsp; for runs",
       "A(η) = log(1 + exp(η)) &nbsp; for indicators")}
    <p>The first loss targets the mean without requiring run counts to have Poisson variance. The second term shrinks uncertain coefficients toward zero. It matters most when the model has seen few examples.</p>
   </div><div>
    <h3>What a switch does</h3>
    <p>The model learns both opponents’ histories together. When measuring one player, replace that player’s identity contribution with its training mean. Otherwise a consistently exceptional batter would face a higher benchmark simply for having been exceptional.</p>
    ${eq("09   /   Selected factor set M",
     "η<sub>M</sub> = η₀ + x̄ᵀβ + ∑<sub>g ∈ M</sub> (x<sub>g</sub> − x̄<sub>g</sub>)ᵀβ<sub>g</sub>",
     "Δ<sub>g</sub> = WAR(M △ {g}) − WAR(M)")}
    <p>The weighted mean x̄ comes from training exposures. The first eleven switches restore the centered effect of each block. The twelfth chooses the wicket price. This gives 2¹² = 4,096 settings. Compute the new expectations on every event, with no refit. The symbol △ flips membership of a single block.</p>
    <p>Interactions remain attached to their own block. Required rate enters with time left and wickets lost. Recent scoring considers the previous 12 events. Ground, batter set, bowler workload and opponent effects vary by phase. The scoring-era term splits at 2023 and can only learn from completed years.</p>
    <p>Changing two switches together can produce a different result from adding two one-switch changes. The exponential and logistic links are nonlinear. Partnership length and balls already faced may themselves reflect good earlier batting.</p>
   </div></div>`)}
  ${more("Why older seasons count less and rare matchups get less weight",`
   <div class="m-columns">
    <div><h3>How much history to keep</h3>
     <p>A three-season half-life gives more weight to recent tactics while retaining evidence on less common situations. For the wicket curve we use four seasons because its sample contains only qualifying first innings.</p>
     <div id="m-age-weights"></div>
     <p class="m-fine">Weights are relative to the most recent completed season. Both half-lives are assumptions. To test them, fit alternative settings on earlier seasons and compare errors on later seasons.</p>
    </div>
    <div><h3>Why the penalties differ</h3>
     <p>The model sees many powerplay deliveries, but fewer from a particular bowler at the death. A larger ridge penalty asks for more evidence before accepting an extreme estimate.</p>
     ${table(["Selected model terms","Base penalty"],[
       ["Phase",45],["Wickets lost",90],["Required rate",110],["Balls faced × phase",125],["Opponent",155],
       ["Partnership length",180],["Recent tempo",200],["Opponent × phase",290],["Ground",370],["Ground × phase",600]])}
     <p class="m-fine">These values were set by hand. For λ, multiply each by the starting run mean for counts or π(1 − π) for binary outcomes. A penalty of 600 is neither a run value nor a measure of a ground’s importance.</p>
    </div>
   </div>`)}
  ${more("How the wicket curve and chase probability are estimated",`
   <div class="m-columns"><div><h3>Remaining resources</h3>
    <p>At the start of each over of a complete, unrevised, 120-ball first innings, record remaining runs, balls and wickets. An all-out innings qualifies. Fit a surface for the sum of the values of all wickets still available.</p>
    ${eq("10   /   Remaining run potential",
      "R(u,h) = ∑<sub>j=1…h</sub> (a<sub>j</sub> u<sup>0.72</sup> + b<sub>j</sub> u<sup>1.45</sup>)",
      "c = R(u,h) − R(u,h−1)")}
    <p>Both coefficient vectors are nonnegative. Training counts decay with a four-season half-life. The objective adds a penalty of 15 on squared departures from the prior and 20 on squared first differences of those departures. The prior splits 42% and 58% between the powers, starting from 26 runs for the last wicket and 7 for the first at a full innings of time.</p>
    <p>The resource curve measures scoring capacity. Match urgency is handled separately in the event predictors.</p></div>
    <div><h3>A separate team win curve</h3>
    <p>For standard, decided chases, let <i>N</i> be runs needed and <i>B</i> balls left. With <i>d</i> wickets lost, two inputs to the logistic fit are the scoring surplus and wicket depletion.</p>
    ${eq("11   /   Chase state",
      "z = "+frac("1.36 B − N","√max(B,1)")+" &nbsp; &nbsp; w = "+frac("d − (120−B)/22","3"),
      "P(win) = σ(θᵀx) &nbsp; &nbsp; ΔP = P<sub>after</sub> − P<sub>before</sub>")}
    <p>The design includes clipped surplus, depletion, time interactions, additional losses beyond six wickets and target size. A ridge penalty of 35 on squared distance from a structural prior stabilizes early seasons. The terminal after-event value equals the observed result.</p>
    <p>Revised or unknown targets are masked in pre-ball pressure inputs. Team probability swings include extras and other players’ actions. Adding them to WAR would count the same delivery twice.</p></div></div>`)}`);
 }
 function historicalWeights(year){
  const ages=[0,1,2,3,4,5,6,9].filter(n=>year-1-n>=2008);
  $("m-age-weights").innerHTML=ages.length?figureTitle("Weight in the "+year+" fit","Relative to "+(year-1))+
   table(["Season","Ball model","Wicket curve"],ages.map(n=>[year-1-n,pc(2**(-n/3)),pc(2**(-n/4))])):
   '<p class="m-fine">The inaugural season uses starting assumptions because there are no earlier IPL seasons.</p>';
 }
 function wicketMap(year){
  const [a,d]=guide.resources[year].resource_coefficients;
  const value=(h,b)=>a[h-1]*(b/120)**.72+d[h-1]*(b/120)**1.45;
  const hands=[10,8,6,3,1],balls=[90,60,30,12,6,0];
  const peak=Math.max(...hands.map(h=>value(h,90)));
  $("m-wicket-contrast").innerHTML=`With 60 legal balls left, the ${year} curve values a wicket at <b>${fmt(value(8,60))} runs</b> for a team on 90/2. At 90/7 that rises to <b>${fmt(value(3,60))} runs</b>. Losing a wicket costs ${fmt(value(3,60)/value(8,60))} times as much when only three remain.`;
  $("m-wicket-map").innerHTML=figureTitle("Wickets in hand","Runs lost · "+year)+
   `<table aria-label="Runs lost by balls left and wickets in hand"><thead><tr><th scope="col">Balls left</th>${hands.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead>
   <tbody>${balls.map(b=>`<tr><th scope="row">${b}</th>${hands.map(h=>{
    const cost=value(h,b),shade=cost/peak;
    return `<td><button data-hands="${h}" data-balls="${b}" style="--shade:${shade};color:${shade>.6?"white":"var(--ink)"}" aria-label="${h} wickets in hand, ${b} balls left, ${fmt(cost)} runs">${fmt(cost)}</button></td>`;
   }).join("")}</tr>`).join("")}</tbody></table>`;
 }
 function resourcePlot(){
  const h=+$("m-hands").value,b=+$("m-left").value,source=guide.resources[playerResult.current.year];
  const [a,d]=source.resource_coefficients.map(v=>v[h-1]);
  const cost=x=>a*(x/120)**.72+d*(x/120)**1.45;
  const cap=Math.max(15,Math.ceil(cost(119)/5)*5);
  const X=x=>39+(119-x)*402/119,Y=y=>185-y*158/cap;
  const trace=Array.from({length:120},(_,i)=>`${i?"L":"M"}${X(i)},${Y(cost(i))}`).join(" ");
  const c=cost(b);
  $("m-hands-out").textContent=String(h);
  $("m-left-out").textContent=String(b);
  for(const el of $("m-wicket-map").querySelectorAll("button"))el.setAttribute("aria-pressed",String(+el.dataset.hands===h&&+el.dataset.balls===b));
  $("m-wicket-picked").textContent=`Curve selection · ${h} in hand, ${b} legal balls left, ${fmt(c)} runs at stake.`;
  $("m-resource-chart").innerHTML=chart("Estimated wicket value as balls run out. At the selected position it is "+fmt(c)+" runs.",
   Array.from({length:cap/5+1},(_,n)=>line(39,Y(5*n),441,Y(5*n))+label(30,Y(5*n)+4,5*n,"end")).join("")+
   [119,90,60,30,0].map(x=>label(X(x),205,x)).join("")+
   `<path d="${trace}L39 185Z" fill="#006549" opacity=".08"/>`+
   line(39,Y(10),441,Y(10),"m-guide-line")+path(trace,"var(--green)")+
   line(X(b),Y(c),X(b),185,"m-guide-line")+dot(X(b),Y(c),"var(--rust)")+
   label(X(b)+(b<50?-8:8),Y(c)-11,fmt(c),b<50?"end":"start","m-em"),217)+
   `<div class="m-split-caption"><small>Start of innings</small><small>Legal balls left</small></div>`;
  $("m-cost-live").innerHTML=`At ${b} balls left, losing one of ${h} wickets costs <strong>${fmt(c)} runs</strong> on the fitted curve. The dashed horizontal line is the fixed ten-run setting. The current WAR calculation uses ${playerResult.mask&2048?"the fitted curve":"ten runs"}.`;
  $("m-resource-read").innerHTML=`${playerResult.current.year} · ${nf(source.resource_fit_innings)} earlier qualifying innings. With ${h} in hand, a = ${fmt(a,3)} and b = ${fmt(d,3)}. The curve uses the selected season’s coefficients.`;
 }
 function showEvent(){
  const q=playerResult,t=q.turns[+$("m-event").value];
  if(!t){$("m-example").textContent="No batting, dismissal or bowling event for this season.";return}
  const [id,inn,seq,side,opp,score,remaining,target,actual,wicket,expected,hazard,cost,rar,win,,wides,noballs,other]=t;
  const bat=side==="Bat",work=bat?Number(!other&&!wides):Number(!wides&&!noballs);
  const runs=bat?actual-expected:expected-actual,wk=cost*(bat?hazard-wicket:wicket-hazard);
  const credit=-q.floors[bat?0:1]*work;
  const game=q.games.find(g=>g.id===id);
  $("m-example").innerHTML=`<p><strong>${esc(q.current.player)} · ${other?"Non-striker":bat?"Batting":"Bowling"}</strong> against ${esc(opp)}, ${esc(game?.date)}. Innings ${inn}, event ${seq}. ${score} with ${remaining} balls left${inn===2&&target>0?" chasing "+target:""}.</p>
   ${facts([[bat?"Runs off bat / expected":"Charged / expected",actual+" / "+fmt(expected,3)],
    [bat?"Dismissed / expected":"Credited / expected",wicket+" / "+fmt(hazard,4)],["Wicket cost",fmt(cost)+" runs"],
    ["Workload",work+(work?" ball":" balls")+(wides?" · wide":noballs?" · no-ball":"")]])}
   ${eq("Event credit   /   runs above replacement",
     `${bat?"Scoring":"Containment"} = ${bat?actual+" − "+fmt(expected,3):fmt(expected,3)+" − "+actual} ≈ ${sign(runs,3)}`,
     `${bat?"Survival":"Wickets"} = ${fmt(cost)} × (${bat?fmt(hazard,4)+" − "+wicket:wicket+" − "+fmt(hazard,4)}) ≈ ${sign(wk,3)}`,
     `${fmt(runs,3)} ${term(wk,3)} ${term(credit,3)} ≈ <b>${fmt(rar,3)}</b>`)}
   ${inn===2&&target>0?`<p class="m-fine">Before the ball, the side needed ${target-Number(score.split("/")[0])} from ${remaining}. Required rate <b>${fmt(6*(target-Number(score.split("/")[0]))/remaining)}</b> per over.</p>`:""}
   <p class="m-fine">Run difference + wicket effect + replacement adjustment. The model uses unrounded expectations.${win?` Chase win probability moved from ${fmt(win[0],1)}% to ${fmt(win[1],1)}%.`:""}</p>`;
 }
 function events(q){
  const select=$("m-event"),prior=select.value;
  select.disabled=!q.turns.length;
  const boundary=q.turns.findIndex(t=>t[0]===1527689&&t[1]===2&&t[2]==="12.1"&&t[3]==="Bat"&&t[8]===4);
  const preferred=boundary>=0?boundary:Math.max(0,q.turns.findIndex(t=>t[9]===1));
  select.innerHTML=q.turns.map((t,i)=>opt(i,`${q.games.find(g=>g.id===t[0])?.date||t[0]} · ${t[3]} ${t[2]} · ${t[4]}${t[9]?" · wicket":""}`,preferred)).join("");
  if(select.dataset.record===example+season&&prior!=="")select.value=prior;
  select.dataset.record=example+season;
  historicalWeights(q.current.year);wicketMap(q.current.year);showEvent();resourcePlot();
 }

 const active=()=>market.prices.filter(r=>r.status==="eligible");
 const chosen=()=>market.prices.find(r=>r.lot===lotNumber);
 const nomineePicker=id=>`<div class="m-instruments"><label>Auction player<select id="${id}">${active().sort((a,b)=>a.player.localeCompare(b.player)).map(r=>opt(r.lot,r.player,lotNumber)).join("")}</select></label></div>`;
 function projectionChapter(){
  return sectionOf(2,heading(2,"Projecting the next season",nomineePicker("m-prospect"))+`
    <div class="m-spread"><div>
     <p class="m-lead">Season WAR describes opportunities a player already had. An auction buyer must estimate the player’s role, future ability and probability of making the XI. The forward model uses records from 20 competitions.</p>
     ${eq("12   /   Projected wins if rostered",
       "RAR = (g − g<sub>rep</sub>) × G × "+frac("n","n + 30"),
       "WAR<sub>proj</sub> = RAR / K<sub>proj</sub>")}
     <p><i>g</i> is the expected net run contribution per game. <i>g<sub>rep</sub></i> is the fringe player’s rate for that role and eligibility group. <i>G</i> is expected appearances on a 14-match scale. The reliability fraction uses the observed total of balls faced and legal balls bowled, <i>n</i>.</p>
     <p>Zero evidence pulls the estimate to replacement. It leaves the underlying ability unknown. Thin records have 1–79 balls. An observed profile has at least 80.</p>
    </div><figure class="m-figure" id="m-projected" aria-live="polite"></figure></div>
    <div class="m-columns m-rule"><div>
     <h3>Translate performance to an IPL role</h3>
     <p>Aggregate each player’s observations by competition and phase. Overs 1–6 are the powerplay, 7–15 the middle and 16–20 the death. A ball <i>d</i> days old carries weight 2<sup>−d/420</sup>. Subtract the competition-phase baseline with partial venue and opposing-team adjustments.</p>
     ${eq("13   /   Phase-specific skill",
      "δ<sub>p</sub> = "+frac("E<sub>p</sub> + 115 × 0.45 × δ<sub>other</sub>","n<sub>p</sub> + 115"),
      "δ<sub>other</sub> = "+frac("∑<sub>q≠p</sub> E<sub>q</sub>","150 + ∑<sub>q≠p</sub> n<sub>q</sub>"))}
     <p>Apply this to runs and wickets separately. <i>E</i> is the weighted, translated residual sum and <i>n<sub>p</sub></i> is effective phase workload. A small sample borrows from other phases without using its own observations twice.</p>
     <p class="m-fine">An external ball receives 0.58 of the weight of an equally recent IPL ball. Translation uses players with at least 25 effective balls in both competitions for that discipline. The cross-competition offset shrinks toward zero with 800 units of prior weight.</p>
    </div><div>
     <h3>Estimate workload before pricing skill</h3>
     <p>Per-match batting and bowling workloads borrow six games from the role prior and are capped at 42 and 24 balls. Phase share is (n<sub>p</sub> + 10) / (∑ n<sub>q</sub> + 30). Multiplying that share by workload gives <i>m<sub>dp</sub></i>.</p>
     ${eq("14   /   Runs per projected appearance",
      "g = ∑<sub>d,p</sub> s<sub>d</sub> m<sub>dp</sub> (δ<sup>runs</sup><sub>dp</sub> − c<sub>p</sub> δ<sup>wkts</sup><sub>dp</sub>)")}
     <p>The sign <i>s</i> is +1 for batting and −1 for bowling. Projection uses phase-average wicket costs estimated from complete first innings. The delivery-level WAR model has exact match states. Future deliveries do not have known states.</p>
     ${facts(Object.entries(guide.phaseCosts).map(([name,v])=>[name[0].toUpperCase()+name.slice(1)+" wicket",fmt(v,3)+" runs"]))}
    </div></div>
    ${more("Appearances, fringe players and the reference salary",`
    <div class="m-columns"><div><h3>Expected appearances</h3>
    <p>A logistic model estimates probability <i>p</i> of playing at least once if rostered. A regularized regression estimates appearances <i>m</i> among players who appear. A second usage estimate <i>u</i> is the smaller of 14 and (recent IPL games + 4) / 2.3, or 3 when there are none.</p>
    ${eq("15   /   Opportunity","G = clip(½[p × clip(m, 1, 14) + u], p, 14p)")}
    <p>The fringe pool contains observed players with 1–10 IPL appearances in two seasons. Pool the role’s lower quartile toward the overall quartile using 12 prior observations. Repeat for domestic or overseas status within the role. Pace and spin share a bowling group.</p>
    <p>For an approximate 90% skill interval, add and subtract 1.645 × SE(g) × G / K<sub>proj</sub>. Phase errors are treated as independent. Role, match count and wicket prices stay fixed. This misses injuries, selection changes and uncertainty in league translation.</p></div>
    <div><h3>Fair value in lakh</h3>
    <p>Rank the reference player pool by projected WAR. Allow 250 contracts, up to 80 overseas. Give starter weight to 110 places with at most 40 overseas. Depth players carry half weight.</p>
    ${eq("16   /   Reference salary",
     "u<sub>i</sub> = max(0, WAR<sub>proj,i</sub>) × depth weight",
     "F<sub>i</sub> = round(30 + u<sub>i</sub> "+frac("10 × 13,000 − 250 × 30","∑<sub>selected j</sub> u<sub>j</sub>")+")")}
    <p>This allocates a hypothetical full salary budget after ₹30 lakh per slot. Retained players enter the reference salary calculation. Only available auction money enters the bidding constraints. A team can pay above <i>F</i> for a scarce fit or get the same player at reserve if nobody counters.</p>
    <p>The example uses the saved projection and its full precision for the run calculation. Displayed game counts and replacement rates are rounded. Changing a historical WAR switch leaves projected salaries and the price board fixed.</p></div></div>`)}`);
 }
 function showProjection(){
  const r=chosen(),v=guide.projections[r.lot],n=r.bat_balls+r.bowl_balls;
  $("m-projected").innerHTML=figureTitle(esc(r.player),"Lot "+r.lot)+
   `<div class="m-reading"><span class="m-big">${sign(v.war,3)}</span><small>projected WAR if rostered</small></div>
    <div class="m-fine">Approximate skill range ${fmt(v.war_low,3)} to ${fmt(v.war_high,3)} WAR</div>`+
   facts([["Balls faced + bowled",nf(r.bat_balls)+" + "+nf(r.bowl_balls)],
    ["Evidence weight",pc(n/(n+30))],["Chance of playing if rostered",v.p_play_if_rostered==null?"—":pc(v.p_play_if_rostered)],["Expected games",fmt(v.projected_games)],
    ["Net runs per game",sign(v.game_impact,3)],["Fringe runs per game",sign(v.replacement_runs_per_game,3)],
    ["Runs above replacement",sign(v.runs_above_replacement,3)],["Runs per win",fmt(guide.projectedScale)],["Cricket fair value",money(r.fair_value_lakh)]])+
   `<figcaption>${n?`${fmt(v.runs_above_replacement,3)} ÷ ${fmt(guide.projectedScale)} ≈ ${fmt(v.war,4)} projected wins. The price chart below follows this player.`:"No linked match sample. The projection starts at replacement, while the price model still observes the catalogue and reserve."}</figcaption>`;
 }
 function pricingChapter(){
  const available=active(),teams=market.teams,pool=total(teams,t=>t.purse_lakh),slots=total(teams,t=>t.slots);
  return sectionOf(3,heading(3,"What a buyer might pay",nomineePicker("m-nominee"))+`
   <div class="m-spread"><div>
    <p class="m-lead">Three outcomes matter. The player gets no contract, sells at reserve or sells above reserve. The last outcome requires competition. A lone buyer has no reason to outbid itself.</p>
    <div id="m-price-example" aria-live="polite"></div>
    ${eq("17   /   Contract, hammer and outlay",
      "P(no contract) = 1 − s",
      "P(at reserve) = s · f(r)",
      "P(above reserve) = s [1 − f(r)]",
      "E[outlay] = s ∑<sub>p</sub> p f(p)")}
    <p><i>s</i> is the probability of a contract. <i>f(p)</i> is the probability of a winning bid of <i>p</i> given a sale, and <i>r</i> is reserve. The median is the first legal tick where cumulative conditional probability reaches 50%. Apply 10% and 90% for the displayed interval.</p>
   </div><figure class="m-figure">
    <div id="m-distribution"></div>
    <label class="m-control" for="m-threshold">Winning bid of at least <output id="m-price-threshold"></output></label>
    <input type="range" id="m-threshold" min="5" max="4200" value="1000" step="5">
    <div id="m-tail" aria-live="polite"></div>
    <figcaption>Green includes the chance of going unsold. Gold shows only sales. The drop in green just after reserve is the probability of selling at reserve. Move the marker to see how often a bid reaches your price.</figcaption>
   </figure></div>
   <div class="m-columns m-rule"><div><h3>Who gets a contract?</h3>
   <p>There are ${available.length} eligible players for ${slots} vacancies. A published name may never be called. Fit one logistic regression to the whole shortlist and another to named outcomes only. Use the second estimate as a ceiling <i>u<sub>i</sub></i> on the first.</p>
   ${eq("18   /   Capacity-adjusted contract probability",
      "s<sub>i</sub> = min(u<sub>i</sub>, σ(x<sub>i</sub>ᵀβ + a<sub>g</sub>))",
      "∑<sub>i ∈ g</sub> s<sub>i</sub> = min(T<sub>g</sub>, ∑<sub>i ∈ g</sub> u<sub>i</sub>)")}
   <p>Solve for one common shift <i>a<sub>g</sub></i> per domestic or overseas group. The target <i>T</i> comes from observed fill rates, smoothed with nine signings per ten vacancies. The overseas target is capped by available places. The rest of expected contracts go to the domestic group. Unaffordable reserves receive zero.</p>
   <p>The fit uses role, capped status, reserve relative to cash per slot, lot order, catalogue wave, prior prices, age, playing evidence, IPL and international usage, and format interactions. Same-format seasons carry weight 1, others 0.35. Standardized slopes have ridge weight 30.</p>
   </div><div><h3>What can a team afford to lose?</h3>
   <p>Use the ten opening ledgers. A full roster or a filled overseas quota for an overseas player blocks entry. Otherwise protect the minimum needed for an 18-player squad after this purchase. The league has ${money(pool)} available, averaging ${money(pool/slots)} per open place.</p>
   ${eq("19   /   Buyer j, money in lakh",
    "L<sub>j</sub> = max(0, B<sub>j</sub> − 30 max(0, 17 − n<sub>j</sub>))",
    "o<sub>j</sub> = "+frac("0.5 N<sub>j</sub>","1 + N<sub>j</sub>")+" &nbsp; &nbsp; λ<sub>j</sub> = "+frac("D<sub>j</sub>","D<sub>j</sub> + L<sub>j</sub>"))}
   <p>The ceiling <i>L</i> is cash <i>B</i> after mandatory cover for roster size <i>n</i>. More credible later substitutes <i>N</i> increase the option discount <i>o</i>. More future demand <i>D</i> raises the shadow cost λ of tying up money now.</p>
   <p>The forecast keeps the opening ledger fixed. It values future opportunities without assigning those signings to a buyer. This lets us price a player even when we cannot identify the winning franchise.</p></div></div>
   ${more("How role shortages, alternatives and future demand are counted",`
    <div class="m-columns"><div><h3>How short is this squad?</h3>
    <p>The reference mix is four batters, two keepers, five all-rounders, five pace bowlers and two spinners. For fair value <i>F</i> and annual cap per squad place <i>A</i>, an incumbent supplies 0.5 + F/(F+A) depth units. Unknown skill counts as one.</p>
    ${eq("20   /   Role shortage and opportunity share",
     "d<sub>j</sub> = max(−1, 1 − depth<sub>j</sub> / reference)",
     "v<sub>k</sub> = max(30, F<sub>k</sub>, ½ prior price<sub>k</sub>)",
     "w<sub>kj</sub> ∝ 1{r<sub>k</sub> ≤ v<sub>k</sub> ≤ L<sub>kj</sub>} (1 + 0.5d<sub>kj</sub>)")}
    <p>Normalize each later candidate’s weights across teams that could buy him. An inaccessible candidate adds nothing. The depth targets are modeling assumptions.</p></div>
    <div><h3>When is waiting attractive?</h3>
    <p>Sum the shares for later players in the same role with reference value at least 75% of max(today’s reserve, today’s reference value). This gives <i>N</i>. The discount tends to 50% as alternatives accumulate.</p>
    <p>For <i>D</i>, rank later opportunities across all roles by value. Truncate the fractional shares at remaining overseas and total squad capacities. Sum their weighted values and remove the minimum salaries already protected for those places. The same cash cannot fund two roles.</p>
    <p>Order matters. A substitute at an earlier lot is no longer an option. Changing the order, needs or cash can change competition for the same player.</p></div></div>`)}
   <div class="m-columns m-rule"><div>
    <h3>The second bidder sets the pressure</h3>
    <p>A buyer enters with probability <i>q<sub>j</sub></i>. At a higher tick <i>p</i>, it must still want the player and be able to pay. A shared normal shock <i>z</i> allows several teams to like the same player at once.</p>
    ${eq("21   /   Starting and staying in",
      "η<sub>j</sub> = xᵀα + 0.52d<sub>j</sub> − 0.40λ<sub>j</sub> − 0.55o<sub>j</sub>",
      "q<sub>j</sub> = 1{L<sub>j</sub> ≥ r} σ(η<sub>j</sub>)",
      "m<sub>j</sub> = xᵀγ + 0.26d<sub>j</sub> + log "+frac("1 − o<sub>j</sub>","1 + λ<sub>j</sub>"),
      "u<sub>j</sub> = m<sub>j</sub> + 0.55z − log((p − r)/C)",
      "b<sub>j</sub>(p,z) = q<sub>j</sub> 1{L<sub>j</sub> ≥ p} σ(u<sub>j</sub>/τ)")}
    <p><i>C</i> is cash per open place. The shared signal <i>z</i> has unit variance, while τ = ${fmt(market.fit[market.season].scale,3)} is fitted dispersion in individual log premiums. The coefficients on shortage, substitutes and budget pressure are explicit assumptions. The player effects α and γ are fitted.</p>
    <p>Each 1{…} is one when its condition holds and zero otherwise. The logistic function σ turns a real number into a probability.</p>
   </div><div>
    <h3>How high can the bidding go?</h3>
    <p>At a given tick and shared shock, conditionally independent bidders have probabilities <i>b</i> of staying in. Compute the probabilities of no bidder and exactly one bidder. Everything left is the chance of at least two.</p>
    ${eq("22   /   Survival above reserve, p > r",
      "H₀(b) = ∏<sub>j</sub> (1 − b<sub>j</sub>)",
      "H₁(b) = ∑<sub>j</sub> b<sub>j</sub> ∏<sub>k≠j</sub> (1 − b<sub>k</sub>)",
      "S(p) = "+frac("E<sub>z</sub>[1 − H₀(b) − H₁(b)]","1 − H₀(q)"),
      "f<sub>clock</sub>(p) = S(p) − S(next tick)")}
    <p>Normalize by the chance of at least one entrant. This gives a distribution conditional on sale, starting at S(r) = 1. The separate contract model supplies the overall probability <i>s</i>. Multiplying by the entry probability again would double-count the risk of going unsold.</p>
    <p>For two buyers each able to keep bidding with independent probability ½, both stay in with probability ¼. One eager buyer can have a very high ceiling and still pay only reserve.</p>
    <p class="m-fine">A five-node Gaussian quadrature integrates the shared shock. A count recurrence tracks zero, one and at least two bidders. The second-highest limit approximates the winning bid. Alternating paddles can move the actual hammer by a tick.</p>
   </div></div>
   ${more("Likelihood, historical premiums and the final probability distribution",`
    <div class="m-columns"><div><h3>Fit from prices that were observed</h3>
    <p>The competition fit uses ${market.fit[market.season].sales} matched earlier sales. A sale at reserve contributes the mass below the first increment. An off-grid premium is assigned to the nearest positive rung. No losing ceiling is observed.</p>
    ${eq("23   /   Penalized negative log likelihood",
      "−∑<sub>i</sub> w<sub>i</sub> log(f<sub>clock,i</sub>(p<sub>i</sub>) + 10<sup>−11</sup>) + ½ ∑<sub>k</sub> λ<sub>k</sub>(θ<sub>k</sub> − θ₀<sub>k</sub>)²")}
    <p>Use zero-centered slope priors with penalty ${market.shrink}. The two intercepts shrink toward −1.85 and 0 with weight 0.5. Dispersion shrinks toward 0.86 with weight 9 and stays between 0.3 and 1.6. The fit uses a bounded quasi-Newton optimization with analytic derivatives.</p>
    <h4>What historical sales add</h4>
    <p>Half the historical estimate comes from earlier sale premiums divided by cash per slot. Weight similar players by exp(−distance), using weighted absolute feature differences and a 0.55 penalty for a different role. The other half fits the chance of a premium and its log size.</p>
    ${eq("24   /   Cross-fitted premium residual",
      "y<sub>i</sub> = log((p<sub>i</sub> − r<sub>i</sub>)/C<sub>i</sub>)",
      "e<sub>i</sub> = "+frac("y<sub>i</sub> − x<sub>i</sub>ᵀβ","max(0.05, 1 − h<sub>ii</sub>)"))}
    <p>Here h<sub>ii</sub> is ridge leverage. Add each residual to the new fitted log premium and map back to money. This retains dispersion that an in-sample fitted mean would discard.</p>
    </div><div><h3>Combine probability masses</h3>
    <p>Move the historical distribution to the nearest admissible bid ticks, with two affordable buyers required above reserve. The nearest-tick rule favors the lower tick on a tie. Reserve sales and price levels above reserve use different weights.</p>
    ${eq("25   /   Mixture on the bid ladder",
     "f(r) = 0.50 f<sub>clock</sub>(r) + 0.50 f<sub>hist</sub>(r)",
     "g(p) = 0.20 g<sub>clock</sub>(p) + 0.80 g<sub>hist</sub>(p)",
     "f(p) = [1 − f(r)] g(p), &nbsp; p > r")}
    <p>Each <i>g</i> is normalized using only the mass above reserve. If either branch has negligible premium mass, average the two full distributions. With no admissible premium tick, a sale clears at reserve.</p>
    <p>Marquee sets get an exploratory historical premium multiplier √2 × (vacancies/125)<sup>¼</sup>. The current mini-auction has no marquee group.</p>
    <h4>Keep expected outlay affordable</h4>
    ${eq("26   /   League cash constraint",
     "f̃<sub>i</sub>(p) ∝ f<sub>i</sub>(p) exp[−t(p − r<sub>i</sub>)/100]",
     "∑<sub>i</sub> s<sub>i</sub> ∑<sub>p</sub> p f̃<sub>i</sub>(p) ≤ ∑<sub>j</sub> B<sub>j</sub>")}
    <p>Use the smallest nonnegative <i>t</i> that satisfies the constraint and normalize within each player. This minimizes the contract-weighted relative entropy change while preserving contract probabilities. When cash is plentiful, t = 0. No money is added to hit a spending target.</p>
    <p>The player forecasts sum to ${money(market.estimated_outlay_lakh)} and ${fmt(market.expected_contracts,2)} expected contracts. These marginal estimates alone cannot produce individual closing purses.</p></div></div>`)}`);
 }
 function showPrice(){
  const r=chosen(),s=r.contract_prob,reserve=s*r.reserve_prob;
  $("m-price-example").innerHTML=`<h3>${esc(r.player)}</h3>
   <div class="m-sequence" aria-hidden="true"><span style="background:#87918b;width:${100*(1-s)}%"></span><span style="background:var(--ochre);width:${100*reserve}%"></span><span style="background:var(--green);width:${100*r.premium_prob}%"></span></div>
   <div class="m-price-split">${[["No contract",1-s],["At reserve",reserve],["Above reserve",r.premium_prob]].map(([k,p])=>`<div><small>${k}</small><b>${numOdds(p)}</b></div>`).join("")}</div>
   <p>At a reserve of ${money(r.base_lakh)}, the model gives a <b>${pc(s)}</b> contract chance. Conditional on a sale, the median is <b>${money(r.median_lakh)}</b> and the mean is <b>${money(r.mean_lakh)}</b>. Weighting the mean by contract probability gives <b>${formatPrice(r.outlay_lakh)}</b> of expected outlay.</p>
   <p class="m-fine">${r.eligible_teams} teams can afford reserve. The competition estimate averages ${fmt(r.clock_bidders,2)} entrants given a sale. <a href="#price-${r.lot}">Open the player forecast →</a></p>`;
  $("m-threshold").min=r.base_lakh;
  $("m-threshold").max=Math.max(2000,Math.ceil(r.distribution.at(-1)[0]/500)*500);
  tailChart();
 }
 function tailChart(){
  const r=chosen(),el=$("m-threshold"),v=+el.value,max=+el.max;
  const X=p=>40+p/max*402,Y=p=>182-p*158;
  function curve(start){
   let survival=1,trace=`M40,${Y(start)}`;
   for(const [p,w] of r.distribution){
    survival-=w;
    trace+=`H${X(p).toFixed(2)}V${Y(survival*start).toFixed(2)}`;
   }
   return trace+"H442";
  }
  const trace=curve(r.contract_prob);
  const cond=v<=r.base_lakh?1:total(r.distribution,([p,w])=>p>=v?w:0),prob=cond*r.contract_prob;
  $("m-price-threshold").innerHTML=money(v);
  el.setAttribute("aria-valuetext",money(v));
  $("m-distribution").innerHTML=figureTitle("Chance of reaching a price","₹ crore")+
    chart("Chance of reaching each bid for "+r.player+", overall and conditional on a sale",
     [0,.25,.5,.75,1].map(p=>line(40,Y(p),442,Y(p))+label(33,Y(p)+4,Math.round(p*100)+"%","end")).join("")+
     Array.from({length:max/500+1},(_,i)=>label(X(i*500),204,i*5)).join("")+
     `<path d="${trace}L40 182Z" fill="#006549" opacity=".08"/>`+
     path(curve(1),"var(--ochre)")+path(trace,"var(--green)")+
     line(X(v),24,X(v),182,"m-guide-line")+dot(X(v),Y(cond),"var(--ochre)")+dot(X(v),Y(prob)),216)+
    legend([["Overall"],["If sold","m-gold"]]);
  $("m-tail").innerHTML=tally([["Overall",numOdds(prob)],["If sold",numOdds(cond)],["If above reserve · median",money(r.premium_median_lakh)]])+
   `<p class="m-fine">Chance of reaching ${money(v)} = contract chance × chance if sold.</p>
   <div class="m-aside">${numOdds(r.contract_prob)} × ${numOdds(cond)} ≈ <b>${numOdds(prob)}</b></div>`;
 }

 function auctionChapter(){
  const roles=["Legal XI, displacement, absence cover and feasible combinations","Seven batting assignments, phase fit and scoring gain","Overs replaced, workload, phase economy and attack depth","Both disciplines, evidence quality and upside at a finite cost","Public rival demand, missed contests and remaining supply","Affordable combinations and the opportunity lost by buying now","Recent IPL performance, shrunk for sample size","Recent contested prices relative to their market estimates"];
  return sectionOf(4,heading(4,"How bidding works")+`
    <p class="m-lead">The price forecast integrates over possible bidders. The auction room asks a separate question. Given a particular squad, budget and set of instructions, which bids would actually be accepted? Its rules are programmed decisions, and its simulated hammers do not train the forecast.</p>
    <div class="m-steps">${[
     ["Prepare","Rank feasible upgrades and set a finite limit for each priority and fallback."],
     ["Decide","Eight advisers inspect the same pre-lot state. A single head per team may submit a limit or pass."],
     ["Bid","The auctioneer moves between eligible teams. No ceiling can change while the player is on offer."],
     ["Settle","Deduct the hammer once. Update the roster, available places and next feasible alternative."]].map(([k,v])=>`<div class="m-step"><b>${k}</b><p>${v}</p></div>`).join("")}</div>
    <div class="m-spread m-rule"><div>
     <h3>Follow a lot through the room</h3>
     <p>This example uses three fictional teams, ₹10 crore each and a ₹90 lakh reserve. The auction engine fixes the order A, B, C using seed 4. A can spend up to ₹2.20 crore and C up to ₹1.30 crore. Move B’s ceiling, then step through the offers.</p>
     ${eq("27   /   Next ask in lakh",
       "Δ(p) = 5 if p &lt; 100",
       "Δ(p) = 10 if 100 ≤ p &lt; 200",
       "Δ(p) = 20 if p ≥ 200",
       "Accept if ask ≤ standing limit")}
     <p>Open at reserve. Add Δ to the standing price, stopping at each band boundary. A team that passes at the opening stays out. Once in, a team exits when it cannot cover the next ask. A rejected ask leaves the price unchanged. Skip the leader and stop when no rival will counter. With one entrant the hammer is reserve. Without one the lot is unsold.</p>
     <p class="m-fine">These are the simulator’s bid increments. Public bidding can include discretionary calls and accelerated rounds. The example isolates the auctioneer, with the three limits supplied directly.</p>
    </div><figure class="m-figure">
     ${figureTitle("The ascending auction","Illustration · ₹ lakh")}
     <div id="m-demo-plot"></div>
     <div class="m-legend-line">${[["A","var(--green)"],["B","#995b00"],["C","#436ba2"]].map(([t,c])=>`<span><i style="background:${c}"></i>Team ${t}</span>`).join("")}<span>× Exit</span></div>
     <label class="m-control" for="m-limit">Team B’s ceiling <output id="m-limit-read"></output></label>
     <input id="m-limit" type="range" min="80" max="300" value="180" step="5">
     <div class="m-sim-controls"><button id="m-first">Start</button><button id="m-back">← Back</button><small id="m-counter"></small><button id="m-next">Next →</button><button id="m-last">Finish</button></div>
     <p id="m-turn" class="m-turn" aria-live="polite"></p>
     <div id="m-hammer"></div>
     <figcaption>Try ₹85 lakh to keep B out, then ₹240 lakh to let B counter A’s limit. Moving a ceiling inside one bid interval can leave the result unchanged.</figcaption>
    </figure></div>
    <div class="m-columns m-rule">
    <div><h3>Which purchase improves the XI?</h3>
     <p>Maximize the sum of projected WAR over a feasible XI. Calculate the difference when the nominee must start. That difference can be negative if he displaces a stronger player or uses a scarce overseas spot.</p>
     ${eq("28   /   Marginal XI wins",
     "V(S) = max<sub>X ⊆ S, X feasible</sub> ∑<sub>i ∈ X</sub> WAR<sub>proj,i</sub>",
     "ΔV = V<sub>require i</sub>(S ∪ {i}) − V(S)")}
     <p>Require 11 players, a keeper, at least five nominal bowling options, no more than four overseas players and capacity for 20 overs. Testing the loss of a starter measures depth. It supplies no evidence that the player will be injured.</p>
     <h4>Can the attack deliver its overs?</h4>
     <p>Give each bowler up to min(4, ⌈projected balls per game / 6⌉) overs. Require 24 observed bowling balls, positive projected workload and all three phase economies for any capacity. Allocate 6 powerplay, 9 middle and 5 death overs at the lowest projected cost, then verify an over order with no successive overs by one bowler.</p>
    </div><div><h3>How the head resolves disagreement</h3>
     <p>Each enabled adviser returns a multiplier <i>m</i> and evidence. A neutral opinion is 1. Work in logarithms so a 1.25 multiplier and its reciprocal 0.8 offset at equal weight. Penalize the gap between the most positive and negative weighted opinions, including zero.</p>
     ${eq("29   /   Aggregate advice",
      "ℓ<sub>j</sub> = w<sub>j</sub> log(m<sub>j</sub>)",
      "D = max(0, ℓ₁, …) − min(0, ℓ₁, …)",
      "E = exp(clip(∑ ℓ<sub>j</sub> − 0.16 D, −0.6, 0.6))",
      "P = 1 + min(0.32, 0.037 × points)")}
     <p>Six specialist shortlists award 3, 2 and 1 points for the first three choices. <i>P</i> captures that preparation, while <i>E</i> reflects live advice. The bound keeps any one round of feedback from multiplying value without limit.</p>
     <p class="m-fine">The weights encode policy choices. Advisers have no authority to bid or modify a rival’s roster. Their evidence is simulated from public information and their own team’s plan.</p>
    </div></div>
    ${more("Eight adviser weights, impact evidence and price updates",`
     <div class="m-switches">${guide.seats.map(([k,w],i)=>`<div class="m-scene"><div class="m-split-caption"><strong>${esc(k)}</strong><b>× ${fmt(w)}</b></div><p class="m-fine">${roles[i]}.</p></div>`).join("")}</div>
     <div class="m-columns m-rule"><div><h3>Recent IPL evidence</h3>
     <p>Discount 2023–26 IPL performance with a two-year half-life. For each discipline, divide weighted runs above average by weighted balls plus 150 neutral balls. Multiply the two rates by expected balls per game and sum to get <i>z</i> runs per game.</p>
     ${eq("30   /   Impact advice","m<sub>impact</sub> = 1 + 0.21 tanh(z / 2.4)")}
     <p>Missing linked IPL workload gives a neutral multiplier. Changing factors in the auction room changes this advice. The wider skill projection remains fixed.</p></div>
     <div><h3>Prices revealed so far</h3>
     <p>Use only above-reserve sales among the previous 60 lots. Divide each hammer by the larger of reserve and its reference median. Clip the log of that ratio to [−1, 1] to get <i>a</i>. Weight it by 2<sup>−age/25</sup>, with a further multiplier of 0.25 for a different role.</p>
     ${eq("31   /   Market advice","m<sub>market</sub> = exp(0.38 × "+frac("∑ w<sub>i</sub> a<sub>i</sub>","4 + ∑ w<sub>i</sub>")+")")}
     <p>Four units of prior weight damp early surprises. With no qualifying sale the multiplier is 1.</p></div></div>`)}
    ${more("How a priority, a fallback and unspent cash affect the next bid",`
      <div class="m-columns"><div><h3>Protect one target at a time</h3>
       <p>In ₹ lakh, use cricket fair value <i>F</i>, the room’s reference median <i>M</i>, reserve <i>r</i> and positive starting XI gain. The candidate amount is rounded to a whole lakh.</p>
       ${eq("32   /   Priority limit before rounding to a tick",
        "J = 0.70F + 0.30 max(M,r) + 400 max(0,ΔV)",
        "L<sub>priority</sub> = min(L, ⌊share × B⌋, max(r, round(J)))")}
       <p>Round down to an attainable bid. A protected insurance target with no positive gain is capped at reserve. While eligible, bid up to the approved limit. A loss activates the next remaining choice. A win ends the mandate. Skip an unavailable overseas fallback when reserving money for future lots.</p>
       <p>Discretionary bids leave ₹30 lakh for each other open place and hold the next protected ceiling above that floor. A future priority must still fit the squad and overseas quotas. This planning reserve is stricter than the legal minimum for 18 players.</p></div>
       <div><h3>How much demand remains?</h3>
       <p>Estimate expected spend above ₹30 lakh in the unsold catalogue, including the current lot. For each origin group, sum contract chance times the excess of expected hammer over that minimum. Allocate the domestic pool in proportion to all open places and the overseas pool by usable overseas places. Call the team’s combined share <i>O</i>.</p>
       ${eq("33   /   Budget pressure and a missed target",
        "R = 30 max(0, slots − 1)",
        "u = clip("+frac("max(0, B − R) + 100","O + 100")+", 0.65, 4)",
        "Q = clip((0.60F + 0.40M − 30)/180, 0, 1)",
        "U = min(4, u [1 + min(2, misses) Q a])")}
       <p><i>a</i> is 0.32 for the same role as a missed target and 0.12 otherwise. More discretionary cash relative to alternatives raises urgency. A team can still finish with cash if it wins cheaply, fills its places or finds no credible counterbid.</p>
       </div></div>`)}
    ${more("Exactly when a team enters, passes or reaches its limit",`
     <div class="m-columns"><div><h3>Generate interest</h3>
      <p>The lot’s shared value <i>H</i> is reserve plus a sampled premium scaled by exp(N(−0.006, 0.11²)). Each room has a buyer preference <i>b</i>. Weight it by free places <i>n</i>, its ratio of desired to held role depth <i>d</i> (add one on each side) and relative cash <i>c</i>.</p>
      ${eq("34   /   Shared demand",
       "c = clip(B / [n max(r,H)], 0.22, 2.2)",
       "w = b<sup>0.70</sup> (nd)<sup>0.75</sup> c<sup>0.65</sup>",
       "I = −1.28 log(max(0.01,1−s)) × balance × heat",
       "q = 1 − exp(−I w / ∑ w)")}
      <p>Use role targets of ${guide.depth.BAT} batters, ${guide.depth.WK} keepers, ${guide.depth.AR} all-rounders, ${guide.depth.PACE} pace bowlers and ${guide.depth.SPIN} spinners for this entry policy. Ineligible teams receive zero weight. For the player’s origin group, balance equals (initial expected contracts − actual signings + 2) / (remaining expected contracts + 2), clipped to [0.25, 2].</p>
      <p>Heat is 2.55 with probability 0.28 + 0.35 × the room’s conditional chance of a premium, and 0.24 otherwise. This common draw can generate several interested teams. The auctioneer never sees the advisers’ underlying preferences.</p>
      <h4>Entry hurdle</h4>
      ${eq("35   /   Ordinary entry",
       "x = max(0, U − 1)",
       "i = −1.52 log(max(10<sup>−9</sup>, 1−q)) (1 + 1.1x)",
       "a = 1 − exp(−i E<sup>1.55</sup> P)",
       "b = min(0.88, 0.35 Q U E P)",
       "T = min(0.995, [1 − (1−a)(1−b)(1−0.004c)] t)")}
      <p>Here <i>c</i> is a cover term min(1, slots/3) × min(1, free cash/reserve). An ordinary bidder passes when its uniform draw is at least <i>T</i>. Protected priorities and special squad-cover rules are evaluated separately.</p>
     </div><div><h3>Decide how far to go</h3>
      <p>For patience <i>t</i>, divide free cash above reserve by unprotected places, using at least one place. Call the result <i>h</i>. With more than 40 later lots, set <i>t</i> to the following expression. Otherwise use 1. After a miss, raise <i>t</i> to at least <i>Q</i>.</p>
      ${eq("36   /   Patience",
       "t = min(1, "+frac("max(F, M, 0.7r) + 35","max(1, 0.65h)")+")<sup>1.55</sup>")}
      <p>Blend common value with sporting value. A private multiplicative shock ξ has log mean 0.04 and log standard deviation 0.20. Compare this value with a pressure-adjusted sporting and market anchor.</p>
      ${eq("37   /   Candidate ceiling",
       "V = [0.84H + 0.16 min(F, 2.5H)] ξ",
       "A = (0.60F + 0.40M)(1.30 + 0.42x)",
       "J = round(max(V,A) E P max(0.92,U<sup>1.10</sup>))")}
      <p>For exposure, take the smallest of three safeguards, round to lakh and floor at reserve. <i>M₉₀</i> is the room’s upper price estimate.</p>
      ${eq("38   /   Exposure safeguards",
       "G₁ = (0.78 + 0.075x) B + 0.2F",
       "G₂ = (2.3M + 1.65F + r)(1 + 0.36x)",
       "G₃ = 1.25M₉₀ + 1.2F + r",
       "G = max(r, round(min(G₁,G₂,G₃)))")}
      <p>For an ordinary entrant, cap max(r, J) by the legal maximum, free cash and <i>G</i>. Pass if the result is below reserve, or if <i>J</i> is below reserve with <i>E</i> below 0.86. A team short of 18 late in the catalogue can bid reserve for a domestic minimum-price player. Scout options have separate team limits.</p>
      <p>After a sale, subtract the full hammer and add the player once. The modeled overseas fee is min(hammer, ₹18 crore). Check cash conservation, unique ownership, 18–25 players, at most eight overseas, and an executable XI and bowling plan. Paired runs keep the same random draws for the same seed and lot even when eligibility changes.</p>
     </div></div>`)}`);
 }
 let step=Infinity;
 function showAuction(){
  const limit=+$("m-limit").value,caseData=guide.auctions.find(r=>r.limits.B===limit);
  const {turns,winner,hammer,balance}=caseData,n=turns.length;
  step=Math.max(0,Math.min(n,step));
  const visible=turns.slice(0,step),offers=visible.filter(t=>t[2]),last=offers.at(-1),now=visible.at(-1);
  const X=i=>45+386*i/Math.max(1,n-1),Y=p=>186-(p-80)*.94;
  const colors={A:"var(--green)",B:"#995b00",C:"#436ba2"};
  const trace=visible.map(([t,p,yes],i)=>yes?`${i?"L":"M"}${X(i)},${Y(p)}`:"").join(" ");
  $("m-limit-read").textContent=money(limit);
  $("m-demo-plot").innerHTML=chart("Simulated offers and exits through turn "+step+" of "+n,
   [90,130,170,210,250].map(p=>line(41,Y(p),438,Y(p))+label(33,Y(p)+4,p,"end")).join("")+
   path(trace,"#89968c",1.5)+
   visible.map(([t,p,yes],i)=>{
    const x=X(i),y=Y(p),c=colors[t];
    return (yes?dot(x,y,c):path(`M${x-4},${y-4}l8,8m0,-8l-8,8`,c))+
      label(x,y+(yes?-11:19),t,"middle","m-em")
   }).join("")+
   label(42,210,"First ask","start")+label(438,210,"Turn "+step+" / "+n,"end"),222);
  $("m-counter").textContent=step+" / "+n;
  $("m-first").disabled=$("m-back").disabled=step===0;
  $("m-last").disabled=$("m-next").disabled=step===n;
  $("m-turn").innerHTML=!now?`Reserve is ${money(90)}. ${limit<90?"B passes before entry. ":""}A opens the bidding.`:
   now[2]?`<b>${now[0]} offers ${money(now[1])}.</b> The offer fits its ${money(caseData.limits[now[0]])} ceiling. ${step===1&&limit<90?"B passed before the first ask.":""}`:
   `<b>${now[0]} exits.</b> The ask of ${money(now[1])} exceeds its ${money(caseData.limits[now[0]])} limit. ${last[0]} still leads at ${money(last[1])}.`;
  $("m-hammer").innerHTML=step===n?tally([["Winner","Team "+winner],["Hammer",money(hammer)],["Cash left",money(balance)]]):
   tally([["Leader",last?"Team "+last[0]:"—"],["Standing bid",last?money(last[1]):"—"],["Next ask",money(turns[step][1])]]);
 }

 function validationChapter(){
  const v=db.validation.slice(1),scores=market.validation;
  const score=(k,j)=>{
   const n=total(v,r=>r[k].n),value=x=>fmt(j?x/n:Math.sqrt(x/n),j?5:4);
   return [k==="bat"?(j?"Dismissal":"Bat runs"):(j?"Credited wicket":"Bowler charge"),nf(n),...[0,1,2].map(m=>value(total(v,r=>r[k].sse[m][j])))];
  };
  const groups=["2023","2024","2025","2026","mini","all"];
  const groupName=g=>({all:"All editions",mini:"Mini only",2025:"2025 mega"}[g]||g);
  const mini=scores.mini.forecast,all=scores.all.forecast;
  const scale=Math.max(...groups.flatMap(g=>[scores[g].forecast.mae_lakh,scores[g].reserve.mae_lakh]));
  return sectionOf(5,heading(5,"What the tests can tell us")+`
   <div class="m-spread"><div>
    <p class="m-lead">The forecast median missed by <strong>${money(mini.mae_lakh)}</strong> on average across ${mini.sold} matched mini-auction sales. Across all ${all.sold} sales the error was ${money(all.mae_lakh)}. The mini-auction result is more relevant to this player list.</p>
    <p>Predicting the reserve for every mini-auction sale would miss by ${money(scores.mini.reserve.mae_lakh)} on average. The forecast reduces that error by ₹${fmt(scores.mini.reserve.mae_lakh-mini.mae_lakh,1)} lakh per sale across the three editions. In 2026 alone, the reserve price was more accurate.</p>
    <p>The price fit starts with 2022 outcomes. Each test year trains on earlier auctions only. The contract test includes all ${nf(all.n)} published listings across 2023–26. One additional ₹20 lakh signing in 2023 has no player-level match. It enters only the spending reconciliation.</p>
    <p>Of the ${mini.sold} mini-auction sales, 143 cleared at reserve. The inclusive 10th–90th percentile interval covered ${pc(mini.coverage)}. All ${mini.above_high} misses were above its upper endpoint. Ties at reserve can make an interval look well covered while still missing expensive breakouts.</p>
    <p class="m-fine">The mixture weights and penalties were explored on these same seasons. These are development backtests. They cannot establish the accuracy of an untouched future auction.</p>
   </div><figure class="m-figure">
    ${figureTitle("Mean absolute error","₹ crore · lower is better")}
    ${legend([["Forecast median"],["Always predict reserve","m-grey"]])}
    <div class="m-bars">${groups.map((g,i)=>{
     return `<div class="m-bar m-pair ${i===4?"m-subtotal":""}"><span>${groupName(g)}</span>${["forecast","reserve"].map(k=>{
      const error=scores[g][k].mae_lakh;
      return `<div class="m-rail" style="--zero:0%"><i style="width:${100*error/scale}%;background:${k==="forecast"?"var(--green)":"#87918b"}"></i></div><b aria-label="${k} error ${fmt(error/100)} crore">${fmt(error/100)}</b>`;
     }).join("")}</div>`
    }).join("")}</div>
    <figcaption>Each matched sale receives equal weight. The 2025 mega-auction accounts for ${scores["2025"].forecast.sold} sales. Pooling seasons gives that edition more influence than any single mini-auction.</figcaption>
   </figure></div>
   <div class="m-columns m-rule">
   <div><h3>How to read the errors</h3>
    ${eq("39   /   Point forecasts and probabilities",
      "MAE = (1/n) ∑ |p<sub>i</sub> − median<sub>i</sub>|",
      "RMSE = √[(1/n) ∑ (p<sub>i</sub> − mean<sub>i</sub>)²]",
      "Brier = (1/n) ∑ (π<sub>i</sub> − y<sub>i</sub>)²")}
    <p>Absolute error scores the median. Squared error penalizes large misses more heavily. A Brier score evaluates an event probability <i>π</i> against a zero or one observation <i>y</i>. Contract and ₹10 crore events use every listing. Reserve accuracy uses sales only.</p>
    ${eq("40   /   Score the whole sale distribution",
      "CRPS = ∫ [F(x) − 1{x ≥ p}]² dx")}
    <p>For a sale at <i>p</i>, integrate squared error between the predictive cumulative distribution and the observed step at <i>p</i>. CRPS has the same units as the price. Lower is better for these errors.</p>
   </div><div><h3>Forward tests of match expectations</h3>
    <p>Pool 2009–26 after the initial season. Run columns show RMSE per event. Dismissals and credited wickets use Brier scores. “Neutral” is the benchmark used for WAR with all factors. “Both” restores the rated player’s history, testing pure prediction.</p>
    ${table(["Outcome","Events","Baseline","Neutral","Both"],[score("bat",0),score("bat",1),score("bowl",0),score("bowl",1)])}
    <p class="m-fine">Baseline holds context at training means. The chase Brier score is ${fmt(total(v,r=>r.chaseSSE)/total(v,r=>r.chases),5)} across ${nf(total(v,r=>r.chases))} pre-ball states. Balls in one match are dependent. Predicting a score well cannot prove the allocation of individual credit.</p>
   </div></div>
   ${more("Price diagnostics by edition",table(["Edition","Listings","Sold","MAE (cr)","RMSE (cr)","CRPS (cr)","Contract Brier","Reserve Brier","Coverage"],groups.map(g=>{
    const f=scores[g].forecast;
    return [groupName(g),nf(f.n),f.sold,...[f.mae_lakh,f.rmse_lakh,f.crps_lakh].map(x=>fmt(x/100)),fmt(f.brier,4),fmt(f.reserve_brier,4),pc(f.coverage)];
   })))}
   ${more("Match model diagnostics by season",table(["Season","Bat RMSE","Dismissal","Bowling RMSE","Wicket","Chase"],v.map(r=>[r.year,...["bat","bowl"].flatMap(k=>[fmt(Math.sqrt(r[k].sse[2][0]/r[k].n),4),fmt(r[k].sse[2][1]/r[k].n,5)]),fmt(r.chaseSSE/r.chases,4)])))}
   <div class="m-columns m-rule m-ref">
    <div><h3>Data and calculations</h3>
     <p>The IPL sample contains ${nf(db.matches)} matches, ${nf(total(db.validation,r=>r.events))} regulation events, ${nf(db.players.length)} players and ${nf(total(db.players,p=>p[2].length))} player-seasons. Match data comes from <a href="https://cricsheet.org/" target="_blank" rel="noreferrer">Cricsheet</a>. Current availability and trade assumptions are documented in <a href="#changes">Roster changes</a>.</p>
     <p>Inspect <a href="#players">Player impact</a>, look up the <a href="#prices">auction prices</a> or compare players in <a href="#research">Research</a>. Money fields ending in <i>_lakh</i> use ₹ lakh. Divide by 100 for ₹ crore.</p>
     <p><a href="./impact-seasons.csv" download>Season WAR ↓</a> &nbsp; <a href="./forecast.csv" download>Player prices ↓</a> &nbsp; <a href="./sensitivities.csv" download>Price scenarios ↓</a></p>
    </div><div><h3>Further reading</h3>
     <p>Himanish Ganjoo’s <a href="https://hganjoo.github.io/t20basics/" target="_blank" rel="noreferrer">T20 metrics primer ↗</a> gives background on run and wicket value. Thomson, Perera and Swartz discuss <a href="https://www.sfu.ca/~tswartz/papers/contextual.pdf" target="_blank" rel="noreferrer">contextual batting and bowling ↗</a>.</p>
     <p>For auction economics, see Lamy, Patnam and Visser on <a href="https://crest.science/RePEc/wpstorage/2019-15.pdf" target="_blank" rel="noreferrer">IPL bidding ↗</a> and Balseiro, Besbes and Weintraub on <a href="https://business.columbia.edu/sites/default/files-efs/pubfiles/5765/besbes_repeated_auctions.pdf" target="_blank" rel="noreferrer">repeated auctions under budgets ↗</a>. The fitted coefficients, mixture and decision limits here belong to Crease Index.</p>
    </div>
   </div>`);
 }
 function refreshWar(){
  const q=playerResult;
  showWar(q);events(q);
  $("m-guide").querySelectorAll("[data-m-factor]").forEach(el=>el.checked=!!(used&(1<<Number(el.dataset.mFactor))));
 }
 const resultFor=()=>api("player",{pid:example,year:season,mask:used});
 async function recalculate(){
  const current=++revision,root=$("m-guide");
  $("m-state").textContent="Recalculating…";
  root.setAttribute("aria-busy","true");
  try{
   const next=await resultFor();
   if(current!==revision||root!==$("m-guide"))return;
   playerResult=next;refreshWar();message("");
  }catch(error){
   if(current!==revision||root!==$("m-guide"))return;
   example=playerResult.current.id;season=playerResult.current.year;used=playerResult.mask;
   $("m-player").value=example;$("m-season").innerHTML=seasonOptions();refreshWar();message(error.message);
  }finally{if(current===revision)root.removeAttribute("aria-busy")}
 }
 function connect(){
  $("m-guide").addEventListener("click",e=>{
   const link=e.target.closest("a");
   if(link && link.hash===location.hash && link.hash.startsWith("#method")){
    e.preventDefault();jump();
   }
  });
  $("m-player").onchange=e=>{
   example=e.target.value;
   const years=playerYears(example);
   if(!years.includes(season))season=years[0];
   $("m-season").innerHTML=seasonOptions();recalculate();
  };
  $("m-season").onchange=e=>{season=+e.target.value;recalculate()};
  for(const el of $("m-guide").querySelectorAll("[data-m-factor]"))el.onchange=()=>{
   const bit=1<<Number(el.dataset.mFactor);
   used=el.checked?used|bit:used&~bit;recalculate();
  };
  for(const el of $("m-guide").querySelectorAll("[data-m-all]"))el.onclick=()=>{
   used=+el.dataset.mAll?MAX:0;recalculate();
  };
  $("m-event").onchange=showEvent;
  const ranks=$("m-all-ranks");
  ranks.onclick=()=>{
   const show=$("m-scenarios").classList.toggle("m-show-all");
   ranks.setAttribute("aria-expanded",String(show));
   ranks.textContent=show?"Show five largest changes":"Show all 12 changes";
  };
  $("m-wicket-map").onclick=e=>{
   const el=e.target.closest("[data-hands]");if(!el)return;
   $("m-hands").value=el.dataset.hands;$("m-left").value=el.dataset.balls;resourcePlot();
  };
  $("m-hands").oninput=$("m-left").oninput=resourcePlot;
  $("m-nominee").onchange=$("m-prospect").onchange=e=>{
   lotNumber=+e.target.value;$("m-nominee").value=$("m-prospect").value=lotNumber;showPrice();showProjection();
  };
  $("m-threshold").oninput=tailChart;
  $("m-limit").oninput=()=>{step=Infinity;showAuction()};
  $("m-first").onclick=()=>{step=0;showAuction()};
  $("m-last").onclick=()=>{step=Infinity;showAuction()};
  $("m-next").onclick=()=>{step++;showAuction()};
  $("m-back").onclick=()=>{step--;showAuction()};
  const notes=Array.from($("m-guide").querySelectorAll("details"));
  const toggle=$("m-notes");
  const syncNotes=()=>{
   const open=notes.every(d=>d.open);
   toggle.textContent=open?"Collapse all notes":"Expand all notes";
   toggle.setAttribute("aria-expanded",String(open));
  };
  notes.forEach(d=>d.addEventListener("toggle",syncNotes));
  toggle.onclick=()=>{
   const open=notes.some(d=>!d.open);
   notes.forEach(d=>d.open=open);
  };
  $("m-print").onclick=()=>{
   const folded=notes.filter(d=>!d.open);
   folded.forEach(d=>d.open=true);
   window.addEventListener("afterprint",()=>folded.forEach(d=>d.open=false),{once:true});
   window.print();
  };
 }
 function mark(){
  const menu=$("m-menu");if(!menu)return;
  const bound=menu.offsetHeight+18;
  let activeId="method-war";
  for(const [key] of chapters)if($("method-"+key).getBoundingClientRect().top<=bound)activeId="method-"+key;
  for(const a of menu.querySelectorAll("a")){
   if(a.hash==="#"+activeId)a.setAttribute("aria-current","location");
   else a.removeAttribute("aria-current");
  }
 }
 function jump(){
  const target=chapters.find(([k])=>location.hash==="#method-"+k);
  if(location.hash==="#method-assumptions")$("method-assumptions").scrollIntoView({block:"start"});
  else if(target)$("method-"+target[0]).scrollIntoView({block:"start"});
  else window.scrollTo(0,0);
  mark();
 }
 window.addEventListener("scroll",mark,{passive:true});
 window.addEventListener("resize",mark);
 async function draw(token){
  const [params,prices,record]=await Promise.all([guide||api("methodology"),market||api("prices"),resultFor()]);
  if(token!==req)return;
  guide=params;market=prices;playerResult=record;step=Infinity;
  const asOf=new Date(prices.as_of).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  page.innerHTML=`<article id="m-guide">
    <div class="m-mast"><div><h1>Methodology</h1>
     <p>How Crease Index values each delivery, estimates a player’s price and settles a bid.</p></div>
     <div class="m-tools"><button id="m-notes" class="link" aria-expanded="false">Expand all notes</button>
     <button id="m-print" class="link">Print full guide ↗</button></div></div>
    <div id="m-menu" class="m-menu" role="navigation" aria-label="Methodology chapters">
     ${chapters.map(([k,label],i)=>`<a href="#method-${k}"><span>0${i+1}</span>${k==="ball"?"Context":label}</a>`).join("")}
     <a href="#method" aria-label="Back to methodology start">↑</a>
    </div>
    ${warChapter()}${ballChapter()}${projectionChapter()}${pricingChapter()}${auctionChapter()}${validationChapter()}
    <div class="m-signature">IPL 2008–2026 &nbsp; · &nbsp; Price estimates as of ${asOf}<a href="#method" class="link">Back to top ↑</a></div>
   </article>`;
  connect();refreshWar();showProjection();showPrice();showAuction();jump();
 }
 return {draw,jump};
})();
