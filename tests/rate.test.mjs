import test from "node:test";
import assert from "node:assert/strict";
import {convert,decode,latest} from "../lib/rate.ts";
test("CNY to IDR and back, reject missing or invalid quotes",()=>{
 const q=decode("Coinbase",{data:{currency:"CNY",rates:{IDR:"2637.54"}}});
 assert.equal(convert(100,q.rate,"CNY"),263754);
 assert.equal(convert(263754,q.rate,"IDR"),100);
 assert.equal(convert(2,0,"IDR"),null);
 assert.equal(decode("Coinbase",{data:{currency:"USD",rates:{IDR:16400}}}),undefined);
 for(const n of [0,-100,1e9,"",NaN,Infinity])assert.equal(decode("Coinbase",{data:{currency:"CNY",rates:{IDR:n}}}),undefined);
});
test("label delayed and daily quotes, reject old replies and tolerate outages",async()=>{
 const now="2027-01-01T00:00:00Z";
 const delayed=decode("exchangerate.dev",{base:"CNY",effective_at:{IDR:"2026-12-31T23:44:00Z"},rates:{IDR:2700}},Date.parse(now));
 assert.equal(delayed.asOf,"2026-12-31T23:44:00Z");
 assert.equal(decode("Frankfurter",{base:"CNY",quote:"IDR",date:"2026-12-01",rate:2700},Date.parse(now)),undefined);
 const result=await latest(async url=>{if(!url.includes("frankfurter"))throw Error();return Response.json({base:"CNY",quote:"IDR",date:new Date().toISOString().slice(0,10),rate:2712.53})});
 assert.equal(result.source,"Frankfurter");
 assert.equal(await latest(async()=>new Response("",{status:503})),undefined);
});
