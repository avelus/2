import {sliderCrank,sweptVolumeCc,fmt,portAreaAt,portTiming} from "./core/math.js";
import {analyze} from "./core/analysis.js";
import {optimize} from "./core/optimizer.js";
import {portmapSvg} from "./core/geometry.js";
const defaults={
 name:"Untitled 2T development project",mode:"new",objective:"balanced",
 engine:{bore:54,stroke:54,rod:110,piston:53.95,pin:12,cylinders:1,targetRpm:9500,minRpm:5000,maxRpm:11000,fuel:"Unleaded gasoline",application:"Enduro / trail",intake:"Reed valve",reedStiffness:0,rotaryOpen:0,rotaryClose:0,displacementTarget:123.7},
 cylinderHeight:70,
 ports:[
 {id:"ex1",name:"Exhaust main",type:"Exhaust",shape:"Rounded rectangle",top:24,height:18,width:25,count:1,cd:.75,angle:0,bridge:0},
 {id:"tr1",name:"Transfer main L",type:"Transfer",shape:"Rounded rectangle",top:32,height:12,width:9,count:2,cd:.65,angle:125},
 {id:"bo1",name:"Boost",type:"Boost",shape:"Oval",top:34,height:10,width:7,count:1,cd:.62,angle:180}
 ],
 combustion:{measuredCc:0,useMeasured:false,chamberCc:12,deck:.5,chamberDia:42,squishWidth:5,squishClearance:.9,headShape:"Dome"},
 exhaust:{tempC:650,waveSpeed:520,header:120,headerDia:28,diffuser:180,diffuserOut:78,belly:110,bellyDia:78,baffle:160,stingerDia:18,stingerLen:220},
 limits:{bridge:5,land:2,exhaustRatio:65,wall:2},
 candidates:[]
};
let state=load()||structuredClone(defaults), lastAnalysis;
function load(){try{return JSON.parse(localStorage.getItem("twoTProject"))}catch{return null}}
function save(){localStorage.setItem("twoTProject",JSON.stringify(state));document.querySelector("#saveState").textContent="Saved locally";}
function getPath(obj,path){return path.split(".").reduce((o,k)=>o?.[k],obj)}
function setPath(obj,path,val){const parts=path.split("."),key=parts.pop(),o=parts.reduce((x,k)=>x[k],obj);o[key]=val}
function number(v){return v===""?0:Number(v)}
function bindInputs(){
 document.querySelectorAll("[data-bind]").forEach(el=>{
  const path=el.dataset.bind, v=getPath(state,path);
  if(el.tagName==="SELECT") el.value=String(v);
  else el.value=v??"";
  el.addEventListener("change",()=>{let x=el.type==="number"?number(el.value):el.value;if(path==="combustion.useMeasured")x=x==="true";setPath(state,path,x);render();save()});
 });
}
function renderPorts(){
 const tbody=document.querySelector("#portRows");tbody.innerHTML="";
 state.ports.forEach(p=>{
  const tr=document.createElement("tr");
  const fields=[["name","text"],["type","select:Exhaust,Transfer,Boost,Intake"],["shape","select:Rectangle,Rounded rectangle,Oval,Trapezoid,D-shape"],["top","number"],["height","number"],["width","number"],["count","number"],["cd","number"],["angle","number"],["bridge","number"]];
  tr.innerHTML=fields.map(([k,t])=>`<td>${t.startsWith("select:")?`<select data-port="${p.id}" data-key="${k}">${t.slice(7).split(",").map(x=>`<option>${x}</option>`).join("")}</select>`:`<input data-port="${p.id}" data-key="${k}" type="${t}" value="${p[k]}">`}</td>`).join("")+`<td><button class="ghost danger" data-remove="${p.id}">Remove</button></td>`;
  tbody.append(tr);
  tr.querySelectorAll("[data-key]").forEach(el=>{el.value=p[el.dataset.key];el.addEventListener("change",()=>{const v=el.type==="number"?number(el.value):el.value;p[el.dataset.key]=v;render();save()})});
 });
 tbody.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{state.ports=state.ports.filter(p=>p.id!==b.dataset.remove);render();save()});
}
function metric(label,value,sub=""){return `<div class="kpi"><div class="label">${label}</div><div class="value">${value}</div><small>${sub}</small></div>`}
function table(rows,headers){return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
function render(){
 lastAnalysis=analyze(state);const a=lastAnalysis,e=state.engine;
 document.querySelector("#kpis").innerHTML=metric("Calculated displacement",fmt(a.displacement,1)+" cc","Bore × stroke × cylinders")+metric("Exhaust duration",fmt(a.events.find(p=>p.type==="Exhaust")?.duration,1)+"°","Geometric event from port height")+metric("Blowdown angle",fmt(a.blowdown,1)+"°","Exhaust opening to transfer opening")+metric("Geometric compression",fmt(a.compression.geometric,2)+":1","Clearance volume basis");
 document.querySelector("#displacementCheck").innerHTML=`Calculated swept volume: <b>${fmt(a.displacement,2)} cc</b> · Target/reference: ${fmt(e.displacementTarget,2)} cc · Difference: ${fmt(a.displacement-e.displacementTarget,2)} cc`;
 document.querySelector("#profile").innerHTML=[["Bore × stroke",`${e.bore} × ${e.stroke} mm`],["Connecting rod",`${e.rod} mm`],["Operating range",`${e.minRpm}–${e.maxRpm} rpm`],["Target speed",`${e.targetRpm} rpm`],["Intake",e.intake],["Fuel",e.fuel],["Application",e.application],["Ports",state.ports.length]].map(x=>`<div class="profile-item"><span>${x[0]}</span><b>${x[1]}</b></div>`).join("");
 document.querySelector("#statusList").innerHTML=[["Kinematic model","Exact slider-crank geometry"],["Port timing","Calculated from port top edges"],["Time-area","Numerical angular integration (1° step)"],["Power prediction","Not calibrated / not reported"],["Exhaust model","First-order wave travel only"],["Portmap","Developed-surface SVG"]].map(x=>`<div class="status-row"><span>${x[0]}</span><span class="muted">${x[1]}</span></div>`).join("");
 renderPorts();renderChecks();renderTiming();renderArea();renderCompression();renderExhaust();renderPortmap();renderReport();
}
function renderChecks(){
 const a=lastAnalysis;
 document.querySelector("#geometryChecks").innerHTML=`<div class="validation">${a.warnings.map(w=>`<div class="${w[0]}"><b>${w[0].toUpperCase()}</b> · ${w[1]}</div>`).join("")}</div>`;
}
function renderTiming(){
 const rows=lastAnalysis.events.map(p=>[p.name,p.type,fmt(p.open,1)+"°",fmt(p.close,1)+"°",fmt(p.duration,1)+"°",fmt(p.areaMax,1)+" mm²"]);
 document.querySelector("#timingTable").innerHTML=table(rows,["Port","Type","Open","Close","Duration","Max geometric area"]);
 drawTiming();drawPiston();
 document.querySelector("#pistonReadout").textContent=`At 90° ATDC: piston displacement ${fmt(sliderCrank(90,state.engine.stroke,state.engine.rod).x,3)} mm · at BDC: ${fmt(sliderCrank(180,state.engine.stroke,state.engine.rod).x,3)} mm.`;
}
function drawCanvas(id,series,xmax,ymax,xlabel,ylabel){
 const c=document.getElementById(id);if(!c)return;const dpr=window.devicePixelRatio||1,w=c.clientWidth||600,h=c.clientHeight||240;c.width=w*dpr;c.height=h*dpr;const ctx=c.getContext("2d");ctx.scale(dpr,dpr);
 const L=44,R=12,T=14,B=34,pw=w-L-R,ph=h-T-B;
 ctx.strokeStyle="#263951";ctx.fillStyle="#91a1b8";ctx.font="10px sans-serif";
 for(let i=0;i<=4;i++){let y=T+ph*i/4;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(w-R,y);ctx.stroke();ctx.fillText(fmt(ymax*(1-i/4),1),4,y+3)}
 for(let i=0;i<=6;i++){let x=L+pw*i/6;ctx.fillText(fmt(xmax*i/6,0),x-7,h-12)}
 series.forEach((s,j)=>{ctx.strokeStyle=s.color||["#5cc8b2","#69a7f5","#e7b65a"][j%3];ctx.lineWidth=2;ctx.beginPath();s.data.forEach((pt,i)=>{const x=L+pt[0]/xmax*pw,y=T+ph-(pt[1]/ymax)*ph;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()});
 ctx.fillStyle="#91a1b8";ctx.fillText(xlabel,L,h-2);ctx.save();ctx.translate(11,T+ph/2);ctx.rotate(-Math.PI/2);ctx.fillText(ylabel,0,0);ctx.restore();
}
function drawTiming(){
 const data=lastAnalysis.events.map(p=>({data:[[p.open,1],[p.close,1]],color:p.type==="Exhaust"?"#e36c55":p.type==="Transfer"?"#438acb":"#e7b65a"}));
 drawCanvas("timingChart",data,360,1.3,"Crank angle °","Open state");
}
function drawPiston(){const pts=[];for(let x=0;x<=360;x+=2)pts.push([x,sliderCrank(x,state.engine.stroke,state.engine.rod).x]);drawCanvas("pistonChart",[{data:pts}],360,state.engine.stroke,"Crank angle °","Piston displacement mm")}
function renderArea(){
 const a=lastAnalysis,e=state.engine;
 document.querySelector("#areaTable").innerHTML=table(a.area.map(p=>[p.name,p.type,fmt(p.maxArea,1),fmt(p.integral,0),fmt(p.effIntegral,0),fmt(p.timeSec,4),fmt(p.cd,2)]),["Port","Type","Max area mm²","∫A dθ mm²·deg","Effective integral","Area-time at target mm²·s","Cd"])+
 `<div class="result-strip">Total nominal area-time: <b>${fmt(a.totalIntegral/(6*e.targetRpm),5)} mm²·s</b> · Effective area-time: <b>${fmt(a.totalEffective/(6*e.targetRpm),5)} mm²·s</b><br>Specific nominal time-area: <b>${fmt(a.specificTA,6)} mm²·s/cc</b> · Effective specific time-area: <b>${fmt(a.effectiveSpecificTA,6)} mm²·s/cc</b><br>Blowdown exhaust TA: <b>${fmt(a.blowdownTA,1)} mm²·deg</b> · Cd-weighted: <b>${fmt(a.blowdownEffectiveTA,1)} mm²·deg</b></div>`;
 const series=state.ports.map(p=>{const data=[];for(let x=0;x<=360;x+=3)data.push([x,portAreaAt(x,p,e)]);return {data,color:p.type==="Exhaust"?"#e36c55":p.type==="Transfer"?"#438acb":"#e7b65a"}});
 drawCanvas("areaChart",series,360,Math.max(1,...series.flatMap(s=>s.data.map(x=>x[1])))*1.1,"Crank angle °","Open area mm²");
 const rpm=[];for(let r=e.minRpm;r<=e.maxRpm;r+=Math.max(100,Math.round((e.maxRpm-e.minRpm)/30/100)*100)){rpm.push([r,a.totalEffective/(6*r)])}
 drawCanvas("areaRpmChart",[{data:rpm}],e.maxRpm,Math.max(1,...rpm.map(x=>x[1]))*1.1,"RPM","Effective area-time mm²·s");
}
function renderCompression(){
 const c=lastAnalysis.compression;
 document.querySelector("#compressionResults").innerHTML=table([["Swept volume",fmt(lastAnalysis.swept,3)+" cc"],["Clearance volume basis",fmt(c.clearance,3)+" cc"],["Static geometric CR",fmt(c.geometric,3)+":1"],["Trapped volume at exhaust closure",fmt(c.trappedCc,3)+" cc"],["Trapped CR (exhaust closure)",fmt(c.trapped,3)+":1"],["Squish band area",fmt(c.squishArea,1)+" mm²"],["Squish volume",fmt(c.squishVol,3)+" cc"]],["Parameter","Result"]);
 document.querySelector("#compressionWarnings").innerHTML=`<p class="callout">CR definitions: geometric CR = (swept + clearance volume) / clearance volume. Trapped CR here uses the cylinder volume above the piston at exhaust-port closure plus the entered clearance volume. It is a geometric trapped ratio, not a pressure prediction.</p><p class="muted small">If chamber volume is not measured, the configured chamberCc is a user-entered estimate. Deck volume is added separately. Ensure chamber volume does not already include deck clearance to avoid double counting.</p>`;
}
function renderExhaust(){
 const x=lastAnalysis.exhaust;
 document.querySelector("#exhaustResults").innerHTML=table([["Physical centreline length sum",fmt(x.tunedLength,1)+" mm"],["Round-trip travel time",fmt(x.returnTime*1000,3)+" ms"],["Crank angle travelled at target RPM",fmt(x.crankDeg,1)+"°"],["Gas temperature input",state.exhaust.tempC+" °C"],["Wave speed input",state.exhaust.waveSpeed+" m/s"]],["Metric","Value"]);
}
function renderPortmap(){document.querySelector("#mapMeta").textContent=`Developed circumference: ${(Math.PI*state.engine.bore).toFixed(2)} mm · Port coordinates measured from deck · Nominal geometry`;document.querySelector("#portmapCanvas").innerHTML=portmapSvg(state)}
function renderReport(){
 const a=lastAnalysis;
 const html=`<div class="report-block"><h3>Engine</h3><p>${state.name} · ${state.engine.bore} × ${state.engine.stroke} mm · ${fmt(a.displacement,2)} cc · ${state.engine.targetRpm} rpm target</p></div>
 <div class="report-block"><h3>Port timing</h3>${a.events.map(p=>`<p>${p.name}: open ${fmt(p.open,2)}°, close ${fmt(p.close,2)}°, duration ${fmt(p.duration,2)}°.</p>`).join("")}<p>Blowdown angle: ${fmt(a.blowdown,2)}°.</p></div>
 <div class="report-block"><h3>Time-area</h3><p>Total nominal area integral: ${fmt(a.totalIntegral,1)} mm²·deg. Coefficient-weighted integral: ${fmt(a.totalEffective,1)} mm²·deg. Specific effective time-area: ${fmt(a.effectiveSpecificTA,6)} mm²·s/cc. Blowdown exhaust TA: ${fmt(a.blowdownTA,1)} mm²·deg. Coefficients are user inputs.</p></div>
 <div class="report-block"><h3>Compression and squish</h3><p>Geometric CR ${fmt(a.compression.geometric,3)}:1; trapped geometric CR ${fmt(a.compression.trapped,3)}:1; squish band area ${fmt(a.compression.squishArea,1)} mm²; squish volume ${fmt(a.compression.squishVol,3)} cc.</p></div>
 <div class="report-block"><h3>Exhaust model</h3><p>First-order length sum ${fmt(a.exhaust.tunedLength,1)} mm; round-trip travel time ${fmt(a.exhaust.returnTime*1000,3)} ms. Not a complete gas-dynamics prediction.</p></div>
 <div class="report-block"><h3>Warnings</h3>${a.warnings.map(w=>`<p>${w[0].toUpperCase()}: ${w[1]}</p>`).join("")}</div>
 <p class="muted small">Classification: mathematical calculations for geometry and kinematics; engineering-model estimate for simplified exhaust travel; no experimental measurements supplied. No actual power or torque prediction is generated.</p>`;
 document.querySelector("#reportPreview").innerHTML=html;
 document.querySelector("#validationReport").innerHTML=`<div class="validation"><div class="ok">Slider-crank equations implemented and unit-tested.</div><div class="ok">Port timing inverted numerically from physical port-top height.</div><div class="ok">Time-area integrated over 360° at 1° increments.</div><div class="warning">No calibrated scavenging, combustion, heat-transfer or 1-D gas-dynamics solver.</div><div class="warning">Portmap is nominal developed geometry; shape profiles are simplified window outlines.</div><div class="warning">Print scale depends on PDF viewer and printer settings; use the 50 mm control square.</div></div>`;
}
function navigate(tab){document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.id==="tab-"+tab));document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.tab===tab));}
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>navigate(b.dataset.tab));
document.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>navigate(b.dataset.goto));
document.querySelector("#addPort").onclick=()=>{state.ports.push({id:"p"+Date.now(),name:"New port",type:"Transfer",shape:"Rounded rectangle",top:30,height:10,width:8,count:1,cd:.65,angle:0,bridge:0});render();save()};
document.querySelector("#saveProject").onclick=save;
document.querySelector("#newProject").onclick=()=>{if(confirm("Start a new project? Current unsaved changes will be replaced.")){state=structuredClone(defaults);bindInputs();render();save()}};
document.querySelector("#exportJson").onclick=()=>download("2t-project.json",JSON.stringify(state,null,2),"application/json");
document.querySelector("#importJson").onclick=()=>document.querySelector("#importFile").click();
document.querySelector("#importFile").onchange=async ev=>{try{state=JSON.parse(await ev.target.files[0].text());bindInputs();render();save()}catch(e){alert("Invalid project JSON: "+e.message)}};
document.querySelector("#runOptimization").onclick=()=>{const n=Math.max(10,Math.min(200,number(document.querySelector("#candidateCount").value)||40));state.candidates=optimize(state,n,number(document.querySelector("#searchEx").value),number(document.querySelector("#searchTr").value),number(document.querySelector("#searchWidth").value));document.querySelector("#candidateRows").innerHTML=state.candidates.map(c=>`<tr><td>${c.index}</td><td>${fmt(c.exTop,2)}</td><td>${fmt(c.trTop,2)}</td><td>${fmt(c.exWidth,2)}</td><td>${fmt(c.exDuration,1)}</td><td>${fmt(c.trDuration,1)}</td><td>${fmt(c.blowdown,1)}</td><td>${fmt(c.score,3)}</td><td class="${c.valid?"ok":"error"}">${c.valid?"Pass basic checks":"Invalid"}</td></tr>`).join("");document.querySelector("#optimizationSummary").textContent=state.candidates.length?`Evaluated ${state.candidates.length} candidates. Best proxy score ${fmt(state.candidates[0].score,3)}. This is a relative geometric ranking only; it is not predicted engine power.`:"Define at least one exhaust and one transfer port.";save()};
document.querySelector("#downloadSvg").onclick=()=>download("cylinder-portmap.svg",portmapSvg(state),"image/svg+xml");
document.querySelector("#printMap").onclick=()=>printTarget("portmap");
document.querySelector("#printReport").onclick=()=>printTarget("reports");
function printTarget(id){document.querySelectorAll(".tab").forEach(x=>x.classList.remove("print-target"));document.querySelector("#tab-"+id).classList.add("print-target");window.print();document.querySelector("#tab-"+id).classList.remove("print-target");}
function download(name,data,type){const a=document.createElement("a"),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
bindInputs();render();save();
window.addEventListener("resize",()=>{if(document.querySelector("#tab-timing").classList.contains("active")){drawTiming();drawPiston()}if(document.querySelector("#tab-area").classList.contains("active"))renderArea()});
