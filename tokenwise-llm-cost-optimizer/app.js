// TokenWise interactive prototype. Prices and model tiers below are illustrative demo data.
const CATALOG = [
  {provider:"OpenAI",models:[
    {name:"GPT-4.1",tier:3,input:2,output:8},{name:"GPT-4.1 mini",tier:2,input:.4,output:1.6},{name:"GPT-4.1 nano",tier:1,input:.1,output:.4}]},
  {provider:"Anthropic",models:[
    {name:"Claude Sonnet",tier:3,input:3,output:15},{name:"Claude Haiku",tier:2,input:.8,output:4},{name:"Claude Haiku small",tier:1,input:.25,output:1.25}]},
  {provider:"Google",models:[
    {name:"Gemini Pro",tier:3,input:1.25,output:5},{name:"Gemini Flash",tier:2,input:.3,output:2.5},{name:"Gemini Flash Lite",tier:1,input:.1,output:.4}]},
  {provider:"Mistral",models:[
    {name:"Mistral Large",tier:3,input:2,output:6},{name:"Mistral Small",tier:2,input:.2,output:.6},{name:"Ministral",tier:1,input:.1,output:.1}]},
  {provider:"DeepSeek",models:[
    {name:"DeepSeek Reasoner",tier:3,input:.55,output:2.19},{name:"DeepSeek Chat",tier:2,input:.27,output:1.1},{name:"DeepSeek Lite (demo)",tier:1,input:.14,output:.28}]},
  {provider:"Groq (hosted open-weight)",models:[
    {name:"Llama 3.3 70B",tier:3,input:.59,output:.79},{name:"Llama 3.1 8B",tier:2,input:.05,output:.08},{name:"Llama 3.2 3B",tier:1,input:.06,output:.06}]}
];
const $ = s => document.querySelector(s);
const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(n);
let lineCount = 0, lastReport = null;

function modelByName(name){ for(const p of CATALOG){const m=p.models.find(x=>x.name===name);if(m)return {...m,provider:p.provider};} return null; }
function populateProvider(providerSelect, modelSelect, selectedProvider, selectedModel){
  providerSelect.innerHTML = CATALOG.map(p=>`<option ${p.provider===selectedProvider?"selected":""}>${p.provider}</option>`).join("");
  const p=CATALOG.find(x=>x.provider===providerSelect.value);
  modelSelect.innerHTML=p.models.map(m=>`<option ${m.name===selectedModel?"selected":""}>${m.name}</option>`).join("");
}
function addLine(data={}){
  lineCount++; const node=$("#lineTemplate").content.firstElementChild.cloneNode(true);
  node.querySelector(".line-title").textContent=`WORKLOAD ${String(lineCount).padStart(2,"0")}`;
  const provider=node.querySelector(".provider"), model=node.querySelector(".model");
  populateProvider(provider,model,data.provider||"OpenAI",data.model||"GPT-4.1");
  provider.addEventListener("change",()=>populateProvider(provider,model,provider.value));
  node.querySelector(".remove-line").addEventListener("click",()=>{node.remove();renumber();saveState();});
  ["cache","batch"].forEach(c=>node.querySelector("."+c).addEventListener("input",e=>e.target.nextElementSibling.value=e.target.value+"%"));
  if(data.requests) node.querySelector(".requests").value=data.requests;
  if(data.inputTokens) node.querySelector(".inputTokens").value=data.inputTokens;
  if(data.outputTokens) node.querySelector(".outputTokens").value=data.outputTokens;
  if(data.task) node.querySelector(".task").value=data.task;
  if(data.quality) node.querySelector(".quality").value=data.quality;
  if(data.cache!==undefined){node.querySelector(".cache").value=data.cache;node.querySelector(".cache").nextElementSibling.value=data.cache+"%";}
  if(data.batch!==undefined){node.querySelector(".batch").value=data.batch;node.querySelector(".batch").nextElementSibling.value=data.batch+"%";}
  $("#workloadList").appendChild(node);saveState();
}
function renumber(){[...document.querySelectorAll(".workload-line")].forEach((n,i)=>n.querySelector(".line-title").textContent=`WORKLOAD ${String(i+1).padStart(2,"0")}`);}
function collect(){
  return [...document.querySelectorAll(".workload-line")].map((n,i)=>({
    name:`Workload ${i+1}`,provider:n.querySelector(".provider").value,model:n.querySelector(".model").value,
    requests:+n.querySelector(".requests").value,inputTokens:+n.querySelector(".inputTokens").value,
    outputTokens:+n.querySelector(".outputTokens").value,task:n.querySelector(".task").value,
    quality:n.querySelector(".quality").value,cache:+n.querySelector(".cache").value,batch:+n.querySelector(".batch").value
  }));
}
function saveState(){try{localStorage.setItem("tokenwise-workloads",JSON.stringify(collect()));}catch(e){}}
function loadState(){try{const d=JSON.parse(localStorage.getItem("tokenwise-workloads")||"[]");if(d.length)d.forEach(addLine);else addLine();}catch(e){addLine();}}
function estimate(line){
  const current=modelByName(line.model); const candidates=CATALOG.flatMap(p=>p.models.map(m=>({...m,provider:p.provider})));
  const minTier=line.quality==="frontier"?3:line.quality==="balanced"?2:1;
  const suitable=candidates.filter(m=>m.tier>=minTier).sort((a,b)=>(a.input+a.output)-(b.input+b.output));
  // Conservative recommendation: keep frontier workloads on current model; otherwise select a lower-cost tier-compliant option.
  const recommended=line.quality==="frontier"?current:(suitable.find(m=>m.name!==current.name && (m.input+m.output)<(current.input+current.output))||current);
  const inputM=line.requests*line.inputTokens/1e6, outputM=line.requests*line.outputTokens/1e6;
  const cost=(m,cachePct=0,batchPct=0)=> {
    const cachedInput=inputM*cachePct/100;
    const normalInput=inputM-cachedInput;
    // Demo cache read price is assumed at 25% of normal input price; batch discount assumed 50%.
    let subtotal=normalInput*m.input + cachedInput*m.input*.25 + outputM*m.output;
    return subtotal*(1-batchPct/100*.5);
  };
  const currentCost=cost(current);
  // Apply levers sequentially to the recommended model, not on top of the old model's cost.
  const baseRecommended=cost(recommended);
  const afterCache=cost(recommended,line.cache,0);
  const afterBatch=cost(recommended,line.cache,line.batch);
  const routingShare=line.quality==="frontier"?0:.25;
  const small=candidates.filter(m=>m.tier>=1).sort((a,b)=>(a.input+a.output)-(b.input+b.output))[0];
  const afterRouting=afterBatch*(1-routingShare)+cost(small,line.cache,line.batch)*routingShare;
  const final=afterRouting*.8; // illustrative flat 20% committed-capacity discount
  return {line,current,recommended,currentCost,baseRecommended,cacheSaving:Math.max(0,baseRecommended-afterCache),batchSaving:Math.max(0,afterCache-afterBatch),routingSaving:Math.max(0,afterBatch-afterRouting),commitSaving:Math.max(0,afterRouting-final),final:Math.min(currentCost,final),small};
}
function calculate(){
  const lines=collect();
  if(!lines.length){alert("Add at least one workload first.");return;}
  if(lines.some(x=>!x.requests||x.requests<1||x.inputTokens<0||x.outputTokens<0)){alert("Please enter valid request and token counts.");return;}
  saveState();
  const estimates=lines.map(estimate);
  const current=estimates.reduce((s,x)=>s+x.currentCost,0), optimized=estimates.reduce((s,x)=>s+x.final,0);
  const levers={downgrade:estimates.reduce((s,x)=>s+Math.max(0,x.currentCost-x.baseRecommended),0),caching:estimates.reduce((s,x)=>s+x.cacheSaving,0),batch:estimates.reduce((s,x)=>s+x.batchSaving,0),routing:estimates.reduce((s,x)=>s+x.routingSaving,0),capacity:estimates.reduce((s,x)=>s+x.commitSaving,0)};
  lastReport={estimates,current,optimized,savings:Math.max(0,current-optimized),levers,created:new Date().toISOString()};
  render(lastReport);
  $("#results").classList.remove("hidden");$("#results").scrollIntoView({behavior:"smooth"});
}
function render(r){
  $("#currentSpend").textContent=money(r.current);$("#optimizedSpend").textContent=money(r.optimized);
  $("#monthlySavings").textContent=money(r.savings);$("#annualSavings").textContent=money(r.savings*12);
  const labels={downgrade:"Model downgrade",caching:"Prompt caching",batch:"Batch pricing",routing:"Smart routing",capacity:"Committed capacity"};
  const total=Object.values(r.levers).reduce((a,b)=>a+b,0)||1;
  $("#leverBars").innerHTML=Object.entries(r.levers).map(([k,v])=>`<div class="lever-row"><div class="lever-meta"><span>${labels[k]}</span><span>${money(v)}</span></div><div class="bar-track"><div class="bar-fill" style="width:${Math.max(0,v/total*100)}%"></div></div></div>`).join("");
  $("#recommendations").innerHTML=r.estimates.map(x=>`<div class="recommendation"><b>${x.line.name}: ${x.line.model} → ${x.recommended.name}</b><p>${x.recommended.name===x.current.name?"Keeping the current model avoids a downgrade that this demo tier rule cannot confidently justify.":"Lower illustrative token pricing while meeting the selected minimum tier. Test output quality on representative prompts before switching."}</p><span class="rec-tag">${money(Math.max(0,x.currentCost-x.final))} estimated total savings / mo</span></div>`).join("");
  $("#breakdownBody").innerHTML=r.estimates.map(x=>`<tr><td>${x.line.name}<br><small>${x.line.requests.toLocaleString()} requests</small></td><td>${x.current.name}</td><td>${x.recommended.name}</td><td>${money(x.currentCost)}</td><td>${money(Math.max(0,x.currentCost-x.final))}</td></tr>`).join("");
}
$("#addLine").addEventListener("click",()=>addLine());
$("#calculateBtn").addEventListener("click",calculate);
$("#editBtn").addEventListener("click",()=>$("#analyzer").scrollIntoView({behavior:"smooth"}));
$("#shareBtn").addEventListener("click",async()=>{
  if(!lastReport)return;
  const payload=btoa(unescape(encodeURIComponent(JSON.stringify({current:lastReport.current,optimized:lastReport.optimized,savings:lastReport.savings}))));
  const url=location.origin+location.pathname+"#report="+payload;
  try{await navigator.clipboard.writeText(url);$("#shareBtn").textContent="✓ Link copied";}catch(e){prompt("Copy your report link:",url);}
});
$("#leadForm").addEventListener("submit",e=>{
  e.preventDefault();const lead={email:$("#email").value,company:$("#company").value,savedAt:new Date().toISOString(),report:lastReport};
  const leads=JSON.parse(localStorage.getItem("tokenwise-demo-leads")||"[]");leads.push(lead);localStorage.setItem("tokenwise-demo-leads",JSON.stringify(leads));
  $("#leadMessage").textContent="Saved in this browser demo. No email has been sent.";e.target.reset();
});
// Basic demo-only extraction. This is intentionally not represented as an LLM integration.
$("#parseBtn").addEventListener("click",()=>{
  const text=$("#plainText").value.trim();if(!text){alert("Describe a workload in the text box first.");return;}
  const req=text.match(/([\d,]+)\s*(?:requests|reqs|chats|tickets)\s*(?:per|a|each)?\s*month/i);
  const tokens=text.match(/([\d,]+)\s*input\s*tokens?/i), out=text.match(/([\d,]+)\s*output\s*tokens?/i);
  const provider=CATALOG.find(p=>text.toLowerCase().includes(p.provider.toLowerCase()));
  const line={requests:req?+req[1].replace(/,/g,""):30000,inputTokens:tokens?+tokens[1].replace(/,/g,""):2000,outputTokens:out?+out[1].replace(/,/g,""):500,provider:provider?provider.provider:"OpenAI",model:provider?provider.models[0].name:"GPT-4.1"};
  if(/classif|extract|tag/i.test(text))line.task="Classification / extraction";
  else if(/summari/i.test(text))line.task="Summarisation";
  else if(/code|program/i.test(text))line.task="Code generation";
  else if(/rag|question.answer/i.test(text))line.task="RAG / Q&A";
  else if(/agent/i.test(text))line.task="Agentic / multi-step";
  if(/frontier|highest quality/i.test(text))line.quality="frontier";
  addLine(line);$("#plainText").value="";alert("A draft workload was added. Values not found in your description use demo defaults — review every field before calculating.");
});
loadState();
