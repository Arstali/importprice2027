'use strict';
(function(global){
const defaults={eurRate:null,threshold:200,oldDuty:15,oldWeight:31,oldWeightFee:2,newDuty:5,newWeightFee:1,vat:22};
function calculate(p,s){
 const cost=Number(p.price),shipping=Number(p.shipping||0),fee=Number(p.fee||0);
 if(p.kind==='local')return {oldTotal:cost+shipping+fee,newTotal:cost+shipping+fee,oldDuty:0,newDuty:0,vat:0, local:true};
 const rate=Number(p.rate), eur=Number(s.eurRate), weight=p.weight==null||p.weight===''?null:Number(p.weight);
 if(!(rate>0&&eur>0))return null;
 const gross=cost*rate, ship=shipping*rate, vatRate=s.vat/100, netNew=p.vatIncluded?gross/(1+vatRate):gross, limit=s.threshold*eur;
 // Prevent binary floating point errors at the exact threshold.
 const oldVal=Math.round(gross*100)/100,newVal=Math.round(netNew*100)/100;
 const oldDuty=Math.max(Math.max(0,oldVal-limit)*s.oldDuty/100,weight==null?0:Math.max(0,weight-s.oldWeight)*s.oldWeightFee*eur);
 const newDuty=newVal>Math.round(limit*100)/100?Math.max(newVal*s.newDuty/100,weight==null?0:weight*s.newWeightFee*eur):0;
 const vat=(netNew+newDuty)*vatRate;
 return {oldTotal:gross+ship+fee+oldDuty,newTotal:netNew+ship+fee+newDuty+vat,oldDuty,newDuty,vat,base:gross,netNew,ship,fee,weightUnknown:weight==null};
}
const api={defaults,calculate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.ImportPriceCalc=api;
})(typeof globalThis!=='undefined'?globalThis:this);
