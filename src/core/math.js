export const RAD = Math.PI/180;
export const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
export function sliderCrank(thetaDeg, stroke, rod) {
  const r=stroke/2, l=rod, t=thetaDeg*RAD;
  if (!(l>r && r>0)) throw new Error("Connecting rod must be longer than crank radius; stroke must be positive.");
  const root=Math.sqrt(l*l-r*r*Math.sin(t)**2);
  const x=r*(1-Math.cos(t))+l-root; // piston displacement from TDC
  const dx=r*Math.sin(t)+(r*r*Math.sin(t)*Math.cos(t))/root;
  const ddx=r*Math.cos(t)+(r*r*Math.cos(2*t))/root+(r**4*Math.sin(t)**2*Math.cos(t)**2)/(root**3);
  return {x,dx,ddx};
}
export function angleAtDisplacement(height, stroke, rod) {
  const s=clamp(height,0,stroke), r=stroke/2, l=rod;
  const target=r-s;
  const cosTheta=(target*target + l*l-r*r)/(2*l*target);
  // Numerically safer inversion via bisection on [0, pi].
  let lo=0, hi=Math.PI;
  for(let i=0;i<80;i++){const mid=(lo+hi)/2; if(sliderCrank(mid/RAD,stroke,rod).x<s) lo=mid; else hi=mid;}
  return (lo+hi)/2/RAD;
}
export function sweptVolumeCc(bore,stroke){return Math.PI/4*bore*bore*stroke/1000;}
export function portOpenFraction(thetaDeg, port, stroke, rod, samples=1) {
  const pos=sliderCrank(thetaDeg,stroke,rod).x;
  const uncovered=clamp(pos-port.top,0,port.height);
  if(uncovered<=0) return 0;
  // Rectangular window approximation for vertical edge exposure; width profile may be refined later.
  return clamp(uncovered/Math.max(port.height,1e-9),0,1);
}
export function portAreaAt(thetaDeg, port, engine) {
  const x=sliderCrank(thetaDeg,engine.stroke,engine.rod).x;
  const exposed=clamp(x-port.top,0,port.height);
  const width=port.width;
  // Constant-width rectangular window, with rounded/oval shape area correction.
  const shapeFactor={Rectangle:1, "Rounded rectangle":0.94, Oval:Math.PI/4, Trapezoid:0.88, "D-shape":0.9}[port.shape] ?? 1;
  return exposed*width*shapeFactor*port.count;
}
export function portTiming(port, engine) {
  const open=angleAtDisplacement(port.top,engine.stroke,engine.rod);
  const duration=360-2*open;
  return {open:open, close:360-open, duration, openBtdc:180-open, closeAbdc:180-open};
}
export function fmt(x,d=2){return Number.isFinite(x)?x.toFixed(d):"—";}
