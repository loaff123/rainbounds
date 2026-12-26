import {MAX_AMOUNT,MAX_DAYS,solve,witness,run,verify} from './engine.mjs'
const DAY=86400000
export const dateAt=(first,i)=>new Date(first+i*DAY).toISOString().slice(0,10)
export const mm=x=>(x/10).toFixed(1)
export function amount(s,code='amount'){
  if(!/^\d{1,6}(\.\d)?$/.test(s))throw Error(code)
  const n=Math.round(Number(s)*10)
  if(n>MAX_AMOUNT||(!n&&code!=='amount'))throw Error(code)
  return n
}
export function parse(csv){
  if(typeof csv!=='string'||csv.length>1000000)throw Error('size')
  const [header,...lines]=csv.trim().split(/\r?\n/)
  if(header!=='end,days,mm'||!lines.length)throw Error('header')
  const blocks=[],index=[]
  let first,previous
  for(const [i,line] of lines.entries()){
    const parts=line.split(',').map(x=>x.trim())
    const [end,count,value]=parts
    const failure=code=>{throw Error(code+' '+(i+1))}
    if(parts.length!==3)failure('columns')
    const stamp=Date.parse(end+'T00:00:00Z')
    if(!/^[1-9]\d{3}-\d\d-\d\d$/.test(end)||!Number.isFinite(stamp)||dateAt(stamp,0)!==end)failure('date')
    const n=Number(count)
    if(!/^[1-9]\d{0,4}$/.test(count)||n+index.length>MAX_DAYS)failure('days')
    if(i&&stamp!==previous+n*DAY)failure('order')
    if(!i)first=stamp-(n-1)*DAY
    if(first<Date.UTC(1000,0,1))failure('date')
    previous=stamp
    let total
    try{total=value==='?'?null:amount(value)}catch{failure('amount')}
    blocks.push({n,total,end})
    for(let j=0;j<n;j++)index.push(i)
  }
  return {blocks,index,first}
}
// For real-valued allocations, a grid at least as fine as one recording
// unit divided by the largest block preserves every feasible dry/wet pattern.
export function analyse(csv,threshold='1.0',ceiling='',mode='tenths'){
  if(!['tenths','real'].includes(mode))throw Error('model')
  const input=parse(csv)
  let scale=1
  if(mode==='real')for(const b of input.blocks)while(scale<b.n)scale*=10
  const t=scale*amount(threshold,'threshold'),cap=ceiling===''?null:scale*amount(ceiling,'cap')
  const blocks=input.blocks.map(b=>({...b,total:b.total===null?null:scale*b.total}))
  return {...input,blocks,scale,mode,t,cap,...solve(blocks,t,cap,scale)}
}
export function units(r,x){
  const digits=1+Math.round(Math.log10(r.scale))
  return (x/(10*r.scale)).toFixed(digits).replace(/(\.\d*?[1-9])0+$/,'$1').replace(/\.0+$/,'.0')
}
export function focus(r,day){
  const values=witness(r.blocks,r.t,r.cap,day,r.scale)
  verify(r.blocks,r.t,r.cap,values,r.scale)
  return values
}
export function summary(r){
  const dates=series=>{
    const {start,length}=run(series,r.t)
    return length?[dateAt(r.first,start),dateAt(r.first,start+length-1)]:[]
  }
  return {model:r.mode,from:dateAt(r.first,0),to:dateAt(r.first,r.index.length-1),threshold_mm:units(r,r.t),
    cap_mm:r.cap===null?null:units(r,r.cap),days:r.index.length,blocks:r.blocks.length,
    unknown_days:r.blocks.reduce((a,b)=>a+(b.total===null?b.n:0),0),
    minimum:r.lo,maximum:r.hi,minimum_example:dates(r.low),maximum_example:dates(r.high)}
}
export function exportDaily(r,day){
  const local=focus(r,day)
  const lines=['date,block_end,days,block_mm,threshold_mm,cap_mm,min_example_mm,max_example_mm,possible_run_days,focus_date,focus_example_mm,model']
  for(const [i,id] of r.index.entries()){
    const {n,total,end}=r.blocks[id]
    lines.push([dateAt(r.first,i),end,n,total===null?'?':units(r,total),units(r,r.t),r.cap===null?'':units(r,r.cap),
      units(r,r.low[i]),units(r,r.high[i]),r.possible[i],dateAt(r.first,day),units(r,local[i]),r.mode].join(','))
  }
  return lines.join('\n')+'\n'
}
