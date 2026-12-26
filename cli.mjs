import {readFileSync,statSync} from 'node:fs'
import {analyse,summary,exportDaily,dateAt} from './io.mjs'
const args=process.argv.slice(2)
const real=args[0]==='--real'
if(real)args.shift()
const [file=new URL('hollister-2023.csv',import.meta.url),threshold='1',cap='',date,...rest]=args
try{
  if(rest.length)throw Error('arguments')
  if(statSync(file).size>1000000)throw Error('size')
  const data=analyse(readFileSync(file,'utf8'),threshold,cap==='-'?'':cap,real?'real':'tenths')
  if(date===undefined)console.log(JSON.stringify(summary(data),null,2))
  else{
    const day=data.index.findIndex((_,i)=>dateAt(data.first,i)===date)
    if(day<0)throw Error('date')
    process.stdout.write(exportDaily(data,day))
  }
}catch(e){
  console.error('Invalid input ('+(e.code||e.message)+'). Usage: node cli.mjs [--real] [FILE [THRESHOLD_MM [CAP_MM|- [FOCUS_DATE]]]]')
  process.exitCode=1
}
