const assert=require('node:assert/strict');const {defaults,calculate}=require('./calc.js');
const s={...defaults,eurRate:100};const p=(price,weight=1,shipping=0,extra={})=>({kind:'foreign',price,weight,shipping,rate:100,fee:0,...extra});
const near=(a,b)=>assert.ok(Math.abs(a-b)<0.00001,`${a} != ${b}`);
for(const val of [199,200]){let r=calculate(p(val),s);near(r.newDuty,0);near(r.oldDuty,0);near(r.vat,val*100*.22);}
let r=calculate(p(201),s);near(r.oldDuty,15);near(r.newDuty,1005);near(r.vat,4643.1);near(r.newTotal,25748.1);
r=calculate(p(201,40),s);near(r.oldDuty,1800);near(r.newDuty,4000);near(r.newTotal,29402);
r=calculate(p(199,1,20),s);near(r.newDuty,0);near(r.newTotal,26278); // 19900 + 2000 + 4378
r=calculate(p(122,1,0,{vatIncluded:true}),s);near(r.newTotal,12200);
r=calculate({kind:'local',price:50,shipping:10,fee:2},s);near(r.newTotal,62);
assert.equal(calculate(p(100),defaults),null);
console.log('PASS: 8 scenarios (threshold, weight, shipping, VAT included, RUB, no rate)');
