export function portmapSvg(state){
 const e=state.engine, circumference=Math.PI*e.bore, height=state.cylinderHeight||70, scale=3;
 const W=circumference*scale,H=height*scale, left=38, right=210, top=38, bottom=38;
 const colors={Exhaust:"#e36c55",Transfer:"#438acb",Boost:"#49a98b",Intake:"#d0a34c"};
 let shapes="";
 for(const p of state.ports){
  const y=p.top*scale, h=p.height*scale, w=p.width*scale;
  const count=Math.max(1,p.count);
  for(let n=0;n<count;n++){
   const angle=((p.angle||0)+(count>1?n*360/count:0)+360)%360;
   const x=angle/360*W-w/2;
   const rect=(rx)=>`<rect x="${rx.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${p.shape==="Rounded rectangle"?Math.min(w,h)*.15:0}" fill="${colors[p.type]||"#888"}" fill-opacity=".72" stroke="#111" stroke-width="1"/>`;
   const label=`<text x="${(x+w/2).toFixed(2)}" y="${(y+h/2).toFixed(2)}" text-anchor="middle" font-size="10" fill="#111">${escapeXml(p.name)}</text>`;
   shapes+=rect(x)+label;
   if(x<0) shapes+=rect(x+W);
   if(x+w>W) shapes+=rect(x-W);
  }
 }
 let ticks="";
 for(let mm=0;mm<=height;mm+=5) ticks+=`<line x1="-7" y1="${mm*scale}" x2="0" y2="${mm*scale}" stroke="#111"/><text x="-11" y="${mm*scale+3}" text-anchor="end" font-size="8" fill="#111">${mm}</text>`;
 const svgW=(W+left+right)/scale, svgH=(H+top+bottom)/scale;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}mm" height="${svgH}mm" viewBox="${-left} ${-top} ${W+left+right} ${H+top+bottom}">
 <rect x="${-left}" y="${-top}" width="${W+left+right}" height="${H+top+bottom}" fill="white"/>
 <text x="0" y="-22" font-size="12" font-weight="bold" fill="#111">2T ENGINE OPTIMIZER PRO · DEVELOPED CYLINDER SURFACE</text>
 <text x="0" y="-8" font-size="8" fill="#333">Bore ${e.bore} mm · Circumference ${circumference.toFixed(2)} mm · Height ${height} mm · dimensions in mm</text>
 <rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#111" stroke-width="1.5"/>
 ${ticks}${shapes}
 <line x1="${W/2}" y1="0" x2="${W/2}" y2="${H}" stroke="#777" stroke-dasharray="4 3"/>
 <rect x="${W+15}" y="${H/2-75}" width="150" height="150" fill="none" stroke="#111" stroke-width="1.2"/>
 <text x="${W+90}" y="${H/2-82}" font-size="8" text-anchor="middle" fill="#111">50 mm control square</text>
 <text x="${W/2}" y="${H+18}" text-anchor="middle" font-size="9" fill="#111">Developed circumference · ${circumference.toFixed(2)} mm</text>
 </svg>`;
}
function escapeXml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));}
