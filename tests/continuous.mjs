// Independent continuous check. Enumerate binary weather patterns, then
// add their real intervals directly, retaining the open upper endpoints.
import assert from 'node:assert/strict'
import {analyse,dateAt,mm,focus} from '../io.mjs'
let seed=903701
const roll=n=>{seed=(Math.imul(seed,22695477)+1)>>>0;return Math.floor(seed/4294967296*n)}
function feasible(mask,blocks,threshold,cap){
  let i=0
  for(const {n,total} of blocks){
    let low=0,high=0,open=false
    for(let j=0;j<n;j++){
      if(mask & (1<<i++)){
        if(cap<threshold)return false
        low+=threshold
        high+=cap
      }else{
        high+=Math.min(cap,threshold)
        if(threshold<=cap)open=true
      }
    }
    if(total!==null&&(low>total||high<total||(open&&total===high)))return false
  }
  return true
}
const spans=s=>s.split('1').flatMap(x=>[...Array(x.length).fill(x.length),0]).slice(0,-1)
let patterns=0,different=0,checks=0
for(let test=0;test<1500;test++){
  let days=1+roll(11)
  const threshold=1+roll(14),cap=roll(3)?1+roll(16):Infinity
  const blocks=[]
  let input='end,days,mm\n'
  for(let i=0;i<days;){
    const n=1+roll(days-i)
    const total=roll(5)?roll(n*Math.min(cap,25)+1):null
    blocks.push({n,total})
    i+=n
    input+=[dateAt(Date.UTC(2024,1,26),i-1),n,total===null?'?':mm(total)].join(',')+'\n'
  }
  const args=[input,mm(threshold),isFinite(cap)?mm(cap):'']
  const real=analyse(...args,'real'),grid=analyse(...args)
  const possible=Array(days).fill(0)
  let lo=Infinity,hi=-1
  for(let m=0;m<2**days;m++){
    patterns++
    if(!feasible(m,blocks,threshold,cap))continue
    const a=spans(m.toString(2).padStart(days,'0').split('').reverse().join(''))
    for(let i=0;i<days;i++)possible[i]=Math.max(possible[i],a[i])
    lo=Math.min(lo,Math.max(...a));hi=Math.max(hi,...a)
  }
  assert.deepEqual([real.lo,real.hi,real.possible],[lo,hi,possible])
  assert.equal(real.lo,grid.lo)
  assert(hi>=grid.hi)
  if(hi>grid.hi)different++
  for(let i=0;i<days;i++){
    const v=focus(real,i)
    assert.equal(spans(v.map(x=>+(x>=real.t)).join(''))[i],possible[i])
    checks++
  }
}
console.log({seed:903701,continuousCases:1500,patterns,checks,different})
