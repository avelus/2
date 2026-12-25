import {analyze} from "./analysis.js";
export function optimize(state,count=40,exRange=1.5,trRange=1,widthPct=8){
 const baseEx=state.ports.find(p=>p.type==="Exhaust"), baseTr=state.ports.find(p=>p.type==="Transfer");
 if(!baseEx||!baseTr) return [];
 const candidates=[];
 for(let i=0;i<count;i++){
  const t=(i+1)/(count+1), phase=(i*2.399963229728653);
  const s={...structuredClone(state),ports:structuredClone(state.ports)};
  const ex=s.ports.find(p=>p.id===baseEx.id), tr=s.ports.find(p=>p.id===baseTr.id);
  ex.top=Math.max(.2,baseEx.top+(2*t-1)*exRange);
  tr.top=Math.max(.2,baseTr.top+(Math.sin(phase)*trRange));
  ex.width=Math.max(1,baseEx.width*(1+Math.cos(phase*1.7)*widthPct/100));
  const a=analyze(s);
  const timingTarget=s.engine.targetRpm;
  const timingPenalty=Math.abs((a.events.find(p=>p.id===ex.id)?.duration??0)-190)/190;
  const bd=a.blowdown===null?0:Math.abs(a.blowdown-30)/30;
  const area=a.totalEffective/Math.max(1,sweptProxy(s));
  const objective=s.objective;
  const score=(objective==="peak"?1.2:objective==="torque"?.8:objective==="band"?1.05:1)*Math.log(1+area)*100 - timingPenalty*18-bd*12;
  const errors=a.warnings.filter(w=>w[0]==="error");
  candidates.push({index:i+1,exTop:ex.top,trTop:tr.top,exWidth:ex.width,exDuration:a.events.find(p=>p.id===ex.id).duration,trDuration:a.events.find(p=>p.id===tr.id).duration,blowdown:a.blowdown,score,valid:!errors.length,params:structuredClone(s)});
 }
 return candidates.sort((a,b)=>b.score-a.score);
}
function sweptProxy(s){return Math.PI*s.engine.bore*s.engine.bore/4*s.engine.stroke/1000;}
