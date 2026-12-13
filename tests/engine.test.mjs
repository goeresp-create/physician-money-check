// Regression tests for the shared money engine (site/engine.js). Run: node site/tests/engine.test.mjs
// No dependencies: engine.js is loaded into a sandbox with a minimal browser stub.
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import {fileURLToPath} from "node:url";
const dir=path.dirname(fileURLToPath(import.meta.url));
const stubEl=()=>({querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},append(){},classList:{add(){},remove(){}},style:{}});
const store={};
const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,Intl,
  document:Object.assign(stubEl(),{createElement:stubEl,body:stubEl(),head:stubEl(),documentElement:stubEl()}),
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},
  sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},
  location:{pathname:"/site/test.html",search:"",hash:"",origin:"http://x",href:"http://x/site/test.html"},
  fetch:()=>Promise.reject(new Error("offline")),addEventListener(){},dispatchEvent(){},ResizeObserver:class{observe(){}},
  navigator:{},crypto:{getRandomValues:a=>a}};
ctx.window=ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir,"..","engine.js"),"utf8")+"\n;globalThis.__E={T,personalTax,provTax,provDetail,PROV,cppParts,brackets};",ctx);
const E=ctx.__E;
let pass=0, fail=0;
const near=(name,got,want,tol=0.01)=>{ const ok=Number.isFinite(got)&&Math.abs(got-want)<=tol; ok?pass++:fail++; console.log(`${ok?"PASS":"FAIL"}  ${name}: got ${typeof got==="number"?got.toFixed(2):got}, want ${want}`); };
const truthy=(name,ok,detail="")=>{ ok?pass++:fail++; console.log(`${ok?"PASS":"FAIL"}  ${name}${detail?": "+detail:""}`); };
const marg=(f,x)=>(f(x+1000)-f(x))/1000;

// CPP 2026: employee maximum $4,646.45 = base 5.95% × (74,600 − 3,500) + CPP2 4% × (85,000 − 74,600)
const c=E.cppParts(300000); near("CPP employee maximum 2026",c.total,4646.45); near("CPP base credit part",c.credit,3519.45); near("CPP deducted part",c.ded,1127);
// Top marginal rates, Ontario (published 2026: 53.53% salary; non-eligible dividends 47.74% in 2026, 48.89% from 2027)
near("ON top marginal rate, salary (engine T)",marg(x=>E.personalTax(x),400000)*100,53.53,0.02);
near("ON top marginal rate, non-eligible dividends (2027 credit)",marg(x=>E.personalTax(0,x),400000)*100,48.89,0.05);
near("ON top marginal rate, salary (PROV table)",marg(x=>E.provTax(E.PROV.ON,x),400000)*100,53.53,0.02);
near("ON top marginal, non-eligible dividends (PROV, 2026 credit)",marg(x=>E.provTax(E.PROV.ON,0,x),400000)*100,47.74,0.05);
// Both Ontario tax paths agree on ordinary income
for(const inc of [60000,150000,250000,500000]) near(`ON engine vs PROV table at $${inc/1000}k`,E.personalTax(inc),E.provTax(E.PROV.ON,inc),1);
// RRSP deduction with only dividends: $100k non-eligible dividends (grossed up $115k) less $30k RRSP = $85k taxable
near("RRSP deduction not lost when salary is 0",E.personalTax(-30000,100000),E.personalTax(85000-115000,100000),0.001);
truthy("…and it lowers tax",E.personalTax(-30000,100000)<E.personalTax(0,100000));
// Federal basic personal amount clawback ends at $258,482
near("Federal BPA clawback complete above $258,482",(E.personalTax(300000)-E.personalTax(299000))/1000*100,53.53,0.02);
// Properties
truthy("Tax never negative",[0,1000,-5000].every(x=>E.personalTax(x)>=0));
truthy("More income never means less after-tax cash",[50e3,100e3,200e3,300e3].every(x=>x+10000-E.personalTax(x+10000)>x-E.personalTax(x)));
truthy("Every province: no NaN, tax rises with income",Object.entries(E.PROV).every(([k,P])=>{ const a=E.provTax(P,100000), b=E.provTax(P,200000); return Number.isFinite(a)&&b>a; }));
// Donation credit: $1,000 at $60,000 in Ontario = $359.38 (published 2026 figure); a $0 gift saves $0 everywhere
near("ON donation credit, $1,000 at $60k",E.provTax(E.PROV.ON,60000)-E.provTax(E.PROV.ON,60000,0,1000),359.38,0.01);
truthy("Zero gift saves $0 (all provinces, PROV path)",Object.values(E.PROV).every(P=>[60000,250000].every(i=>Math.abs(E.provTax(P,i)-E.provTax(P,i,0,0))<1e-9)));
// Coast FI benchmark (pure formula used by the page): $3M target, 20 years at 4% real
near("Coast FI target today",3000000/1.04**20,1369160.84,0.01);
// Canadian mortgage, semi-annual compounding: $1.2M, 4.2%, 30 years = $5,842.82/month
{ const i=(1+.042/2)**(1/6)-1, n=360; near("Mortgage payment benchmark",1200000*i/(1-(1+i)**-n),5842.82,0.01); }
// LOC benchmark: $250k at 6%, $500/month, monthly compounding, 12 months
{ let b=250000; for(let m=0;m<12;m++) b=b*(1+.06/12)-500; near("LOC unpaid interest capitalised, 12 months",b,259251.67,0.01); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
