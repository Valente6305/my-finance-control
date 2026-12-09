/* My Finance Control · shared financial reconciliation v1
   No credentials, network activity, or localStorage writes. */
(function(root){
"use strict";
const round=v=>Math.round((Number(v)+Number.EPSILON)*100)/100;
const number=v=>v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v))?Number(v):null;
const norm=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
const key=(bank,a)=>String(bank).toLowerCase()+"|"+String(a?.account_ref||"");
const cardMatch=t=>/CAIXA CLASSIC|C CLASSIC|PAGAMENTO CARTAO|CARTAO CREDITO|PAG CARTAO|PAG\. CARTAO/.test(norm(t.description));
const carMatch=t=>/CREDIBOM/.test(norm(t.description));
function isCalendarDate(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const parsed=Date.parse(value+"T00:00:00.000Z");
 return Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===value;
}
function uniqueTransactions(s){
 const map=new Map();
 for(const t of (s.transactions||[])){
  if(!t||!/^\d{4}-\d{2}-\d{2}/.test(String(t.date||""))||number(t.amount)===null)continue;
  const id=t.import_id||[t.date,t.account,t.description,t.amount].join("|");
  if(!map.has(id))map.set(id,t);
 }
 return [...map.values()];
}
function snapshotDecision(s,incoming){
 const previous=s.bankSync?.generated_at||"";
 const ts=Date.parse(incoming||""),old=Date.parse(previous||"");
 if(!Number.isFinite(ts))return {accept:false,reason:"Data do snapshot inválida"};
 if(Number.isFinite(old)&&ts<old)return {accept:false,reason:"O snapshot é anterior ao já guardado ("+previous+")"};
 return {accept:true,reason:ts===old?"Mesmo snapshot":"Novo snapshot"};
}
function validateSnapshot(data){
 const errors=[],warnings=[],ids=new Set(),refs=new Set();
 if(!data||data.format!=="mfc-snapshot-v1")errors.push("Formato .mfc não suportado");
 const date=Date.parse(data?.generated_at||"");
 if(!Number.isFinite(date))errors.push("Data de geração inválida");
 else if(date>Date.now()+6*3600000)errors.push("Snapshot com data futura incompatível");
 if(!data?.banks||typeof data.banks!=="object"||Array.isArray(data.banks))errors.push("Estrutura de bancos inválida");
 let accounts=0,transactions=0;
 for(const [bank,b] of Object.entries(data?.banks||{})){
  if(!b||!Array.isArray(b.accounts)){errors.push("Contas inválidas: "+bank);continue;}
  for(const a of b.accounts){
   accounts++;
   if(!a||typeof a.account_ref!=="string"||!a.account_ref)errors.push("Referência de conta inválida em "+bank);
   const ref=key(bank,a);
   if(refs.has(ref))errors.push("Conta duplicada: "+bank);
   refs.add(ref);
   if(a.balance&&a.balance.amount!==null&&a.balance.amount!==undefined&&number(a.balance.amount)===null)errors.push("Saldo inválido: "+bank);
   if(a.balance?.currency&&a.balance.currency!=="EUR")warnings.push("Moeda não EUR em "+bank);
   if(!Array.isArray(a.transactions)){warnings.push("Movimentos ausentes em "+bank);continue;}
   for(const t of a.transactions){
    transactions++;
    if(!t||!isCalendarDate(t.date)||number(t.amount)===null){errors.push("Movimento inválido em "+bank);continue;}
    if(t.id){if(ids.has(bank+"|"+t.id))warnings.push("Identificador de movimento repetido em "+bank);ids.add(bank+"|"+t.id);}
    else warnings.push("Movimento sem identificador em "+bank);
   }
  }
 }
 if(!accounts)errors.push("Snapshot sem contas");
 return {valid:errors.length===0,errors:[...new Set(errors)].slice(0,12),warnings:[...new Set(warnings)].slice(0,12),accounts,transactions};
}
function snapshotDiff(previous,next){
 const prior={},current={},changes=[];
 for(const [bank,b] of Object.entries(previous?.banks||{}))for(const a of b.accounts||[])prior[key(bank,a)]={bank,amount:number(a.balance?.amount),currency:a.balance?.currency||"",ref:a.account_ref||""};
 for(const [bank,b] of Object.entries(next?.banks||{}))for(const a of b.accounts||[])current[key(bank,a)]={bank,amount:number(a.balance?.amount),currency:a.balance?.currency||"",ref:a.account_ref||""};
 for(const [ref,a] of Object.entries(current)){
  const old=prior[ref],comparable=old&&a.currency==="EUR"&&old.currency==="EUR"&&a.amount!==null&&old.amount!==null;
  changes.push({bank:a.bank,refSuffix:a.ref.slice(-6),type:old?"existing":"new",previous:comparable?old.amount:null,current:a.amount,delta:comparable?round(a.amount-old.amount):null});
 }
 for(const [ref,a] of Object.entries(prior))if(!current[ref])changes.push({bank:a.bank,refSuffix:a.ref.slice(-6),type:"missing",previous:a.amount,current:null,delta:null});
 return {changes,newAccounts:changes.filter(x=>x.type==="new").length,missingAccounts:changes.filter(x=>x.type==="missing").length};
}
function bankCash(s){
 const banks=s.bankSync?.banks||{},roles=s.accountRoles||{},items=[];
 for(const [bank,b] of Object.entries(banks))for(const a of (b.accounts||[])){
  const role=roles[key(bank,a)]||"unassigned",balance=number(a.balance?.amount);
  if((role==="current"||role==="savings")&&a.balance?.currency==="EUR"&&balance!==null)
   items.push({bank,account_ref:a.account_ref||"",role,balance});
 }
 if(items.length)return {value:round(items.reduce((x,a)=>x+a.balance,0)),count:items.length,items,asOf:s.bankSync?.generated_at||"",source:"bank"};
 // If a bank snapshot exists but no account is verified as cash, never
 // silently reuse a potentially stale legacy cash balance.
 if(s.bankSync?.generated_at)return {value:null,count:0,items:[],asOf:s.bankSync.generated_at,source:"unreconciled"};
 return {value:number(s.balance),count:0,items:[],asOf:s.balanceDate||"",source:"legacy"};
}
function anchorEstimate(s,kind,rows,cutoffTimestamp){
 const a=s.debtAnchors?.[kind];
 if(!a||!isCalendarDate(a.date)||number(a.balance)===null||number(a.balance)<0)return null;
 const name=kind==="car"?"Credibom":"Caixa Classic",usedBankIndexes=new Set(),manual=[],manualPaymentWarnings=[];
 const cutoff=Date.parse(cutoffTimestamp);
 const cutoffMs=Number.isFinite(cutoff)?cutoff:Date.now();
 const cutoffDate=new Date(cutoffMs).toISOString().slice(0,10);
 const snapshotTime=Date.parse(s.bankSync?.generated_at||""),snapshotDate=Number.isFinite(snapshotTime)?new Date(snapshotTime).toISOString().slice(0,10):cutoffDate;
 // Transaction dates are calendar dates, so use inclusive UTC-day boundaries.
 // Do not count dated bank entries later than either the valuation cutoff or
 // the snapshot that supplied them.
 const bankAsOfDate=snapshotDate<cutoffDate?snapshotDate:cutoffDate;
 const candidates=rows.filter(t=>t.import_id&&isCalendarDate(String(t.date||""))&&String(t.date)>a.date&&number(t.amount)<0&&(kind==="card"?cardMatch(t):carMatch(t)));
 for(const t of candidates)if(String(t.date)>bankAsOfDate)manualPaymentWarnings.push({period:String(t.date).slice(0,7),reason:"future-bank-transaction"});
 const matches=candidates.filter(t=>String(t.date)<=bankAsOfDate);
 const dayMs=86400000,matchWindowDays=7;
 for(const [period,items] of Object.entries(s.paymentConfirmations||{})){
  const record=items?.[name];if(!record)continue;
  const amount=number(record.amount),raw=String(record.confirmedAt||""),instant=Date.parse(raw);
  if(amount===null||amount<=0||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(raw)||!Number.isFinite(instant)||!isCalendarDate(raw.slice(0,10))){
   manualPaymentWarnings.push({period,reason:"invalid-confirmation"});continue;
  }
  const utc=new Date(instant).toISOString(),date=utc.slice(0,10),utcPeriod=utc.slice(0,7);
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)||period!==utcPeriod){
   manualPaymentWarnings.push({period,reason:"period-date-mismatch"});continue;
  }
  if(instant>cutoffMs){
   manualPaymentWarnings.push({period,reason:"future-confirmation"});continue;
  }
  if(date<=a.date)continue;
  const candidates=matches.map((t,index)=>({t,index})).filter(({t})=>{
   const txDay=Date.parse(String(t.date)+"T12:00:00.000Z"),confirmedDay=Date.parse(date+"T12:00:00.000Z");
   return Number.isFinite(txDay)&&Math.abs(txDay-confirmedDay)<=matchWindowDays*dayMs;
  });
  if(candidates.length===0){manual.push({date,amount});continue;}
  if(candidates.length===1&&Math.abs(Math.abs(Number(candidates[0].t.amount))-amount)<=0.01){
   if(usedBankIndexes.has(candidates[0].index)){
    manualPaymentWarnings.push({period,reason:"ambiguous-bank-match"});continue;
   }
   usedBankIndexes.add(candidates[0].index);continue;
  }
  // Nearby same-payee debits with different amounts or multiple candidates need human reconciliation.
  manualPaymentWarnings.push({period,reason:"ambiguous-bank-match"});
 }
 const bankPaid=matches.reduce((x,t)=>x-Number(t.amount),0),manualPaid=manual.reduce((x,p)=>x+p.amount,0),paid=round(bankPaid+manualPaid);
 const balance=Math.max(0,round(Number(a.balance)-paid)),asOf=[...matches.map(t=>String(t.date)),...manual.map(p=>p.date)].reduce((d,date)=>date>d?date:d,a.date);
 return {balance,anchorBalance:Number(a.balance),anchorDate:a.date,payments:paid,matches:matches.length,manualMatches:manual.length,manualPaymentWarnings,asOf,status:"estimated",source:"reference-minus-payments",basis:kind==="car"?"remaining-scheduled-payments-including-interest":"anchor-minus-payments",settled:false};
}
function creditCard(s,rows,cutoffTimestamp){
 const policies=s.creditPolicies||{},banks=s.bankSync?.banks||{},roles=s.accountRoles||{};
 const verified=[];
 for(const [bank,b] of Object.entries(banks))for(const a of (b.accounts||[])){
  if(bank.toLowerCase()!=="cgd"||roles[key(bank,a)]!=="credit")continue;
  const p=policies[key(bank,a)];
  if(!p||p.meaning!=="available-credit"||p.userVerified!==true||number(p.limit)===null||number(p.limit)<=0)continue;
  if(a.balance?.currency!=="EUR"||number(a.balance?.amount)===null)continue;
  const available=number(a.balance.amount),limit=number(p.limit);
  if(available<0||available>limit+0.01)continue;
  verified.push({accountRef:a.account_ref||"",limit,available,asOf:s.bankSync?.generated_at||""});
 }
 if(verified.length===1){
  const v=verified[0],balance=Math.max(0,round(v.limit-v.available)),settled=balance<=0.01;
  return {balance,limit:v.limit,available:v.available,accountRef:v.accountRef,asOf:v.asOf,status:settled?"settled":"active",settled,settledAt:settled?String(v.asOf).slice(0,10):"",source:"verified-available-credit",confidence:"bank-balance-user-verified",payments:0,matches:0};
 }
 const estimate=anchorEstimate(s,"card",rows,cutoffTimestamp);
 if(estimate)return {...estimate,status:"unverified-estimate",confidence:"estimated-only"};
 const legacy=number(s.cardBalance);
 return {balance:legacy!==null?Math.max(0,legacy):null,status:"unverified",source:"legacy-unverified",confidence:"unverified",settled:false,payments:0,matches:0,asOf:""};
}
function debtState(s,cutoffTimestamp=new Date().toISOString()){
 const rows=uniqueTransactions(s),card=creditCard(s,rows,cutoffTimestamp);
 const car=anchorEstimate(s,"car",rows,cutoffTimestamp)||{balance:number(s.carBalance),status:"unverified-estimate",source:"legacy-unverified",settled:false,payments:0,matches:0,manualMatches:0,manualPaymentWarnings:[],asOf:""};
 // No missing or legacy zero is evidence of debt settlement.
 const cardPayment=card.settled?0:(number(s.cardRegular)??231.25);
 const carPayment=car.settled?0:(number(s.carRegular)??210.74);
 // The car anchor represents remaining scheduled instalments, often including
 // interest. It is not confirmed principal and must not enter total liabilities.
 return {card,car,cardPayment,carPayment,activeDebtTotal:null,liabilityStatus:"incomplete-principal"};
}
function quality(s){
 const d=debtState(s),cash=bankCash(s),rows=uniqueTransactions(s).filter(t=>t.import_id);
 const accounts=Object.entries(s.bankSync?.banks||{}).flatMap(([bank,b])=>(b.accounts||[]).map(a=>({bank,role:s.accountRoles?.[key(bank,a)]||"unassigned"})));
 const unclassified=rows.filter(t=>["Uncategorised","Card purchase / review",""].includes(String(t.category||""))).length;
 const issues=[];
 if(!s.bankSync?.generated_at)issues.push("Snapshot bancário em falta");
 if(!cash.count)issues.push("Sem contas de caixa reconciliadas");
 if(accounts.some(a=>a.role==="unassigned"))issues.push("Existem contas não classificadas");
 if(d.card.source!=="verified-available-credit")issues.push("Semântica do saldo Caixa Classic por confirmar");
 if(unclassified)issues.push(unclassified+" movimento(s) por classificar");
 const t=Date.parse(s.bankSync?.generated_at||"");const days=Number.isFinite(t)?Math.max(0,Math.floor((Date.now()-t)/86400000)):null;
 if(days!==null&&days>2)issues.push("Snapshot desatualizado: "+days+" dia(s)");
 return {rows:rows.length,accounts:accounts.length,assigned:accounts.filter(a=>a.role!=="unassigned").length,cashCount:cash.count,unclassified,days,issues,status:issues.length?"attention":"reconciled"};
}
root.MFCFinance={version:"1.2.1",key,bankCash,debtState,quality,uniqueTransactions,snapshotDecision,validateSnapshot,snapshotDiff};
})(window);
