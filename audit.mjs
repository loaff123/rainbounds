// Audit a saved daily file against its original input. This separately
// checks calendar order, sums, threshold runs and the selected day.
// Only optimality and the full span envelope rely on the original engine.
import {readFileSync,statSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {analyse,dateAt,parse} from './io.mjs'

function check(ok,reason){if(!ok)throw Error(reason)}
function micro(s){
  check(/^\d{1,6}(\.\d{1,6})?$/.test(s),'amount')
  const [whole,part='']=s.split('.')
  const x=Number(whole)*1000000+Number(part.padEnd(6,'0'))
  check(x<=100000000000,'range')
  return x
}
export function audit(input,report){
  const {first,blocks,index}=parse(input)
  const [header,...lines]=report.trim().split(/\r?\n/)
  check(header==='date,block_end,days,block_mm,threshold_mm,cap_mm,min_example_mm,max_example_mm,possible_run_days,focus_date,focus_example_mm,model','header')
  check(lines.length===index.length,'calendar length')
  const rows=lines.map(s=>s.split(','))
  const {4:threshold,5:cap,9:focus,11:mode}=rows[0]
  const solution=analyse(input,threshold,cap,mode)
  const t=micro(threshold),limit=cap===''?Infinity:micro(cap)
  const selected=rows.findIndex(row=>row[0]===focus)
  check(selected>=0,'focus')
  const series=[[],[],[]],sums=[0,0,0]
  for(const [i,row] of rows.entries()){
    const b=blocks[index[i]]
    const tag=' at day '+(i+1)
    check(row.length===12&&row[0]===dateAt(first,i)&&row[1]===b.end&&row[2]===String(b.n),'dates'+tag)
    check(b.total===null?row[3]==='?':micro(row[3])===b.total*100000,'total'+tag)
    check(row[4]===threshold&&row[5]===cap&&row[9]===focus&&row[11]===mode,'settings'+tag)
    check(row[8]===String(solution.possible[i]),'span'+tag)
    for(const [j,k] of [6,7,10].entries()){
      const x=micro(row[k])
      check(x<=limit&&!(mode==='tenths'&&x%100000),'daily value'+tag)
      series[j].push(x<t?'d':'w')
      sums[j]+=x
      if(row[0]===b.end){
        check(b.total===null||sums[j]===b.total*100000,'block sum'+tag)
        sums[j]=0
      }
    }
  }
  const longest=x=>x.join('').split('w').reduce((n,s)=>Math.max(n,s.length),0)
  check(longest(series[0])===solution.lo&&longest(series[1])===solution.hi,'endpoint')
  let span=0
  if(series[2][selected]==='d'){
    let a=selected,b=selected
    while(series[2][a-1]==='d')a--
    while(series[2][b+1]==='d')b++
    span=b-a+1
  }
  check(span===solution.possible[selected],'selected run')
  return {days:index.length,threshold,cap:cap||null,mode,lo:solution.lo,hi:solution.hi,focus,span}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const [a,b]=process.argv.slice(2)
    check(a&&b&&process.argv.length===4,'use node audit.mjs INPUT.csv DAILY.csv')
    check(statSync(a).size<=1000000&&statSync(b).size<=6000000,'file size')
    console.log(audit(readFileSync(a,'utf8'),readFileSync(b,'utf8')))
  }catch(e){console.error('Audit failed',e.code||e.message);process.exitCode=1}
}
