// All amounts are integer grid units, default 0.1 mm. Days are zero-based.
export const MAX_DAYS=36525, MAX_AMOUNT=1_000_000
const valid=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
function prepare(blocks,t,cap,scale=1){
  if(![1,10,100,1000,10000,100000].includes(scale))throw Error('scale')
  const max=MAX_AMOUNT*scale
  if(!valid(t,1,max))throw Error('threshold')
  if(cap!==null&&!valid(cap,1,max))throw Error('cap')
  if(!Array.isArray(blocks)||!blocks.length)throw Error('empty')
  const groups=[]
  let size=0
  for(const b of blocks){
    if(!b||!valid(b.n,1,MAX_DAYS)||size+b.n>MAX_DAYS)throw Error('days')
    const {n,total}=b
    if(total!==null&&!valid(total,0,max))throw Error('amount')
    if(cap!==null&&total>cap*n)throw Error('infeasible '+(groups.length+1))
    const limit=cap??Math.max(t,total??0)
    const dryMax=Math.min(t-1,limit)
    const extra=(total??0)-n*dryMax
    const minWet=extra>0?Math.ceil(extra/(limit-dryMax)):0
    const maxWet=limit<t?0:total===null?n:Math.min(n,Math.floor(total/t))
    groups.push({start:size,n,total,limit,dryMax,minWet,maxWet})
    size+=n
  }
  return {groups,size,t}
}
// For a candidate run bound k, spend dry days as early as possible.
// At each block boundary retain only the shortest feasible trailing run.
function fit({groups},k,bits){
  let trail=0
  for(const {n,maxWet:w} of groups){
    let d=n-w
    if(d+trail>(w+1)*k)return false
    if(bits){
      for(let j=0;j<w;j++){
        const count=Math.min(d,k-(j===0?trail:0))
        for(let i=0;i<count;i++)bits.push(false)
        d-=count
        bits.push(true)
      }
      for(let i=0;i<d;i++)bits.push(false)
      trail=w?d:trail+d
    }else trail=Math.max(0,d+trail-w*k)
  }
  return true
}
// Longest admissible interval ending at each r. Maintain a decreasing
// queue of lengths among the intervals still covering the queried day.
function envelope({groups,size}){
  const left=[],possible=[],start=[],queue=[]
  let floor=0
  for(const g of groups){
    const allowance=g.n-g.minWet
    for(let j=0;j<g.n;j++){
      if(j>=allowance)floor=g.start+j+1-allowance
      left.push(floor)
    }
  }
  let next=0,head=0
  for(let i=0;i<size;i++){
    while(head<queue.length&&queue[head]<i)head++
    while(next<size&&left[next]<=i){
      const len=next+1-left[next]
      if(len>0){
        while(head<queue.length&&queue.at(-1)+1-left[queue.at(-1)]<len)queue.pop()
        queue.push(next)
      }
      next++
    }
    const r=queue[head]
    start.push(r===undefined?i:left[r])
    possible.push(r===undefined?0:r+1-left[r])
  }
  return {start,possible}
}
function fill({groups,t},bits){
  const out=bits.map(wet=>wet?t:0)
  for(const {n,start,total,limit,dryMax} of groups){
    if(total===null)continue
    let extra=total
    for(let i=start;i<start+n;i++)extra-=out[i]
    // Fill wet days first, then remaining dry capacity.
    for(const wet of [true,false]){
      for(let i=start;i<start+n&&extra>0;i++)if(bits[i]===wet){
        const delta=Math.min(extra,(wet?limit:dryMax)-out[i])
        out[i]+=delta
        extra-=delta
      }
    }
    if(extra!==0)throw Error('allocation')
  }
  return out
}
function reserve(input,a,length){
  const bits=Array(input.size).fill(false)
  for(const {n,start,minWet} of input.groups){
    let todo=minWet
    for(let i=start;i<start+n&&todo;i++)if(i<a||i>=a+length){
      bits[i]=true
      todo--
    }
    if(todo)throw Error('interval')
  }
  return fill(input,bits)
}
export function run(values,t){
  let best=0,start=0,len=0
  for(let i=0;i<values.length;i++){
    len=values[i]<t?len+1:0
    if(len>best){best=len;start=i+1-len}
  }
  return {length:best,start}
}
export function verify(blocks,t,cap,values,scale=1){
  const {size,groups}=prepare(blocks,t,cap,scale)
  if(!Array.isArray(values)||values.length!==size)throw Error('size')
  for(const {start,n,total} of groups){
    let sum=0
    for(let i=start;i<start+n;i++){
      if(!valid(values[i],0,cap??MAX_AMOUNT*scale))throw Error('value')
      sum+=values[i]
    }
    if(total!==null&&sum!==total)throw Error('sum')
  }
  return run(values,t).length
}
export function witness(blocks,t,cap,day,scale=1){
  const input=prepare(blocks,t,cap,scale)
  if(!valid(day,0,input.size-1))throw Error('date')
  const {start,possible}=envelope(input)
  return reserve(input,start[day],possible[day])
}
export function solve(blocks,t=10,cap=null,scale=1){
  const input=prepare(blocks,t,cap,scale)
  const {possible,start}=envelope(input)
  const hi=possible.reduce((a,b)=>Math.max(a,b))
  let lo=0,right=hi
  while(lo<right){
    const k=Math.floor((lo+right)/2)
    if(fit(input,k))right=k
    else lo=k+1
  }
  const bits=[]
  if(!fit(input,lo,bits))throw Error('construction')
  const low=fill(input,bits),high=reserve(input,start[possible.indexOf(hi)],hi)
  if(verify(blocks,t,cap,low,scale)!==lo||verify(blocks,t,cap,high,scale)!==hi)throw Error('verification')
  return {lo,hi,low,high,possible,start}
}
