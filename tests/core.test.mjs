import assert from "node:assert/strict";
import {sliderCrank,sweptVolumeCc,angleAtDisplacement,portTiming} from "../src/core/math.js";
const close=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const stroke=54,rod=110;
close(sliderCrank(0,stroke,rod).x,0);
close(sliderCrank(180,stroke,rod).x,stroke);
close(sliderCrank(360,stroke,rod).x,0);
// Independent finite-difference check of analytic first derivative.
for(const a of [15,45,90,135,165]) {
 const h=1e-4;
 const xp=sliderCrank(a+h,stroke,rod).x, xm=sliderCrank(a-h,stroke,rod).x;
 const numeric=(xp-xm)/(2*h); // mm per degree
 close(sliderCrank(a,stroke,rod).dx, numeric/(Math.PI/180), 2e-5);
}
for(const a of [10,35,90,135,180]) {
 const x=sliderCrank(a,stroke,rod).x;
 close(sliderCrank(360-a,stroke,rod).x,x,1e-7);
}
close(sweptVolumeCc(54,54),Math.PI/4*54*54*54/1000);
for(const h of [5,10,20,30,40]) close(sliderCrank(angleAtDisplacement(h,stroke,rod),stroke,rod).x,h,1e-7);
const p=portTiming({top:24}, {stroke:54,rod:110});
close(p.open+p.close,360,1e-8);
assert.ok(p.duration>0&&p.duration<360);
console.log("PASS: slider-crank endpoints/symmetry, displacement, inverse position, timing symmetry");

import {analyze} from "../src/core/analysis.js";
const project=JSON.parse(await (await import("node:fs/promises")).readFile(new URL("../examples/example-project.json",import.meta.url),"utf8"));
const result=analyze(project);
close(result.displacement, sweptVolumeCc(project.engine.bore,project.engine.stroke), 1e-9);
assert.ok(result.blowdownTA>0);
close(result.compression.trapped, result.compression.trappedCc/result.compression.clearance, 1e-10);
assert.ok(result.specificTA>0 && result.effectiveSpecificTA>0);
console.log("PASS: analysis displacement, blowdown TA, trapped CR definition and specific time-area");
