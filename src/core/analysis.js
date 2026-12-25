import {sliderCrank,portTiming,portAreaAt,sweptVolumeCc,fmt} from "./math.js";
export function analyze(state) {
 const e=state.engine, ports=state.ports;
 const displacement=sweptVolumeCc(e.bore,e.stroke)*e.cylinders;
 const events=ports.map(p=>({...p,...portTiming(p,e),areaMax:portAreaAt(180,p,e)}));
 const ex=events.filter(p=>p.type==="Exhaust"), tr=events.filter(p=>p.type==="Transfer");
 const exTiming=ex.length?Math.min(...ex.map(p=>p.open)):null;
 const trTiming=tr.length?Math.min(...tr.map(p=>p.open)):null;
 const blowdown=exTiming!==null&&trTiming!==null?trTiming-exTiming:null;
 const results=[];
 for(const p of ports){
   let integral=0, effIntegral=0, maxArea=0;
   const step=1;
   for(let a=0;a<360;a+=step){
     const area=portAreaAt(a+step/2,p,e);
     integral+=area*step; effIntegral+=area*step*p.cd; maxArea=Math.max(maxArea,area);
   }
   const timeSec=integral/(6*e.targetRpm);
   results.push({id:p.id,name:p.name,type:p.type,integral,effIntegral,timeSec,maxArea,cd:p.cd});
 }
 const totalIntegral=results.reduce((s,r)=>s+r.integral,0);
 const totalEffective=results.reduce((s,r)=>s+r.effIntegral,0);
 const totalArea=ports.reduce((s,p)=>s+portAreaAt(180,p,e),0);
 const blowdownTA=exTiming!==null&&trTiming!==null&&trTiming>exTiming
   ? Array.from({length:Math.ceil(trTiming-exTiming)},(_,i)=>exTiming+i+.5)
       .reduce((sum,ang)=>sum+ex.reduce((v,p)=>v+portAreaAt(ang,p,e),0),0)
   : 0;
 const blowdownEffectiveTA=exTiming!==null&&trTiming!==null&&trTiming>exTiming
   ? Array.from({length:Math.ceil(trTiming-exTiming)},(_,i)=>exTiming+i+.5)
       .reduce((sum,ang)=>sum+ex.reduce((v,p)=>v+portAreaAt(ang,p,e)*p.cd,0),0)
   : 0;
 const combustion=state.combustion;
 const boreArea=Math.PI*e.bore*e.bore/4;
 const swept=sweptVolumeCc(e.bore,e.stroke);
 const deckVol=boreArea*combustion.deck/1000;
 const measured=combustion.measuredCc;
 const chamber=combustion.useMeasured&&measured>0?measured:(combustion.chamberCc||0);
 const clearance=chamber+deckVol;
 const geometric=(swept+clearance)/clearance;
 const exPort=events.find(p=>p.type==="Exhaust");
 let trappedCc=clearance;
 if(exPort){
   const closeAngle=exPort.close;
   const x=sliderCrank(closeAngle,e.stroke,e.rod).x;
   const remaining=(e.stroke-x);
   trappedCc=clearance+boreArea*remaining/1000;
 }
 const trapped=trappedCc/clearance;
 const sq=combustion.squishWidth, inner=e.bore-2*sq;
 const squishArea=Math.max(0,boreArea-Math.PI*Math.max(0,inner)**2/4);
 const squishVol=squishArea*combustion.squishClearance/1000;
 const exhaust=state.exhaust;
 const tunedLength=exhaust.header+exhaust.diffuser+exhaust.belly+exhaust.baffle;
 const waveSpeed=exhaust.waveSpeed;
 const exClose=exPort?exPort.close:0;
 const returnTime=(2*tunedLength/1000)/waveSpeed;
 const crankDeg=returnTime*e.targetRpm*6;
 const estimatedRpm=crankDeg>0?e.targetRpm*(exClose/Math.max(crankDeg,1)):0;
 return {displacement,swept,events,exTiming,trTiming,blowdown,area:results,totalIntegral,totalEffective,totalArea,blowdownTA,blowdownEffectiveTA,specificTA:totalIntegral/(6*e.targetRpm*Math.max(displacement,1e-9)),effectiveSpecificTA:totalEffective/(6*e.targetRpm*Math.max(displacement,1e-9)),compression:{clearance,geometric,trapped,trappedCc,chamber,deckVol,squishArea,squishVol},exhaust:{tunedLength,returnTime,crankDeg,estimatedRpm},warnings:validate(state,events,blowdown)};
}
export function validate(state,events,blowdown){
 const out=[], e=state.engine, L=state.limits;
 if(!(e.bore>0&&e.stroke>0&&e.rod>e.stroke/2)) out.push(["error","Invalid basic dimensions: require positive bore/stroke and rod length greater than crank radius."]);
 if(e.targetRpm<=0||e.minRpm<=0||e.maxRpm<=e.minRpm) out.push(["error","RPM range is invalid."]);
 if(Math.abs(sweptVolumeCc(e.bore,e.stroke)*e.cylinders-state.engine.displacementTarget)>Math.max(1,state.engine.displacementTarget*.05)) out.push(["warning","Entered displacement target differs from bore × stroke calculation."]);
 const ex=events.filter(p=>p.type==="Exhaust");
 for(const p of ex) if(p.width*p.count/e.bore*100>L.exhaustRatio) out.push(["warning",`${p.name}: exhaust width / bore exceeds the user-defined ${L.exhaustRatio}% limit.`]);
 if(blowdown!==null&&blowdown<=0) out.push(["warning","Transfer timing is not later than exhaust timing; review port heights and intended sequence."]);
 if(state.combustion.squishClearance<=0) out.push(["error","Squish clearance must be positive."]);
 if(state.combustion.squishClearance>0&&state.combustion.squishClearance<.3) out.push(["warning","Very small entered squish clearance: verify hot running clearance, rod stretch, bearing play and thermal growth physically."]);
 const bridge=state.ports.find(p=>p.type==="Exhaust"&&p.bridge>0);
 if(bridge&&bridge.bridge<L.bridge) out.push(["warning",`Exhaust bridge ${bridge.bridge} mm is below your project limit ${L.bridge} mm.`]);
 if(!bridge) out.push(["warning","No exhaust bridge dimension supplied; bridge strength cannot be assessed."]);
 if(!state.ports.length) out.push(["error","No ports defined."]);
 if(!out.length) out.push(["ok","No configured constraint violations detected. This is not a complete mechanical safety certification."]);
 return out;
}
