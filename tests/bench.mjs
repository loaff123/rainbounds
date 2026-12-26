import {readFileSync} from 'node:fs'
import {cpus} from 'node:os'
import assert from 'node:assert/strict'
import {solve,run} from '../engine.mjs'
import {parse} from '../io.mjs'
const months=JSON.parse(readFileSync('tests/months.json','utf8'))
const cases=[],summary=[]
const sum=a=>a.reduce((n,x)=>n+x,0)
const mean=a=>sum(a)/a.length
const fixed=blocks=>blocks.flatMap(({n,total})=>Array.from({length:n},(_,i)=>Math.floor(total/n)+Number(i<total%n)))
const last=blocks=>blocks.flatMap(({n,total})=>[...Array(n-1).fill(0),total])
for(const span of [3,7]){
  const batch=[]
  for(const [month,days] of Object.entries(months)){
    const blocks=[]
    for(let i=0;i<days.length;i+=span){
      const chunk=days.slice(i,i+span)
      blocks.push({n:chunk.length,total:sum(chunk)})
    }
    const truth=run(days,10).length
    const flat=run(fixed(blocks),10).length
    const tail=run(last(blocks),10).length
    const {lo,hi,possible}=solve(blocks)
    const continuous=solve(blocks.map(b=>({n:b.n,total:10*b.total})),100,null,10)
    assert(continuous.lo===lo&&continuous.hi>=hi)
    const erased=solve(blocks.map(b=>b.n>1?{...b,total:null}:b))
    assert(lo<=truth&&truth<=hi)
    assert(lo>=erased.lo&&hi<=erased.hi)
    assert([flat,tail].every(x=>x>=lo&&x<=hi))
    for(let i=0;i<days.length;i++){
      if(days[i]>=10) continue
      let a=i,b=i
      while(a>0&&days[a-1]<10)a--
      while(b+1<days.length&&days[b+1]<10)b++
      assert(possible[i]>=b-a+1)
    }
    batch.push({span,month,truth,lo,hi,flat,tail,continuousHi:continuous.hi,erasedWidth:erased.hi-erased.lo})
  }
  const baseline=key=>({exact:batch.filter(x=>x[key]===x.truth).length,
    tooLong:batch.filter(x=>x[key]>x.truth).length,tooShort:batch.filter(x=>x[key]<x.truth).length,
    mae:mean(batch.map(x=>Math.abs(x[key]-x.truth)))})
  assert.equal(batch.length,120)
  summary.push({span,count:batch.length,unique:batch.filter(x=>x.lo===x.hi).length,
    width:mean(batch.map(x=>x.hi-x.lo)),erased:mean(batch.map(x=>x.erasedWidth)),
    higherContinuous:batch.filter(x=>x.continuousHi>x.hi).length,
    narrower:batch.filter(x=>x.erasedWidth>x.hi-x.lo).length,flat:baseline('flat'),tail:baseline('tail')})
  cases.push(...batch)
}
const sample=parse(readFileSync('hollister-2023.csv','utf8')).blocks
const stress=Array.from({length:36525},(_,i)=>({n:1,total:i%41===0?10:i%17===0?null:0}))
function timing(fn){
  const ms=[]
  for(let j=0;j<36;j++){
    const a=performance.now()
    fn()
    if(j>=6)ms.push(performance.now()-a)
  }
  const sorted=ms.slice().sort((a,b)=>a-b)
  return {median:(sorted[14]+sorted[15])/2,p95:sorted[28],ms}
}
const times={}
for(const [name,input] of Object.entries({sample,stress})){
  times[name]={
    solve:timing(()=>solve(input)),
    ...name==='sample'?{even:timing(()=>run(fixed(input),10)),last:timing(()=>run(last(input),10))}:{}
  }
}
assert(times.sample.solve.p95<50&&times.stress.solve.p95<1000)
console.error(summary,times.sample.solve.p95,times.stress.solve.p95)
const environment={cpu:cpus()[0].model,node:process.version,platform:process.platform}
if(process.argv[2]==='--record')console.log(JSON.stringify({environment,summary,times,cases},null,2))
else{
  const expected=JSON.parse(readFileSync('results.json','utf8'))
  assert.deepEqual(summary,expected.summary)
  assert.deepEqual(cases,expected.cases)
}
