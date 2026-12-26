import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {verify,solve,witness} from '../engine.mjs'
import {analyse,parse,summary,exportDaily,units} from '../io.mjs'
const read=path=>readFileSync(path,'utf8')
const input=read('hollister-2023.csv')
const model=analyse(input)
assert.deepEqual([model.lo,model.hi,model.low.length],[8,10,33])
const continuous=analyse(input,'1','','real')
assert.deepEqual([continuous.lo,continuous.hi],[8,13])
assert.deepEqual(continuous.high.slice(26,29),[99,99,82])
assert.equal(summary(continuous).maximum_example[1],'2023-02-17')
const invariant=analyse(read('hollister-2024.csv'))
assert.deepEqual([invariant.lo,invariant.hi],[7,7])
for(const values of [model.low,model.high]){
  const corrupt=values.slice()
  corrupt[12]++
  assert.throws(()=>verify(model.blocks,10,null,corrupt),/sum/)
}
const bad=read('tests/bad.csv')
assert.throws(()=>parse(bad),/order/)
assert.equal(spawnSync(process.execPath,['cli.mjs','tests/bad.csv']).status,1)
const one=row=>'end,days,mm\n'+row
for(const row of ['2000-02-30,1,0','1800-02-29,1,0','1000-01-01,2,0','2000-02-01,1,','2000-01-01,1,0.01',
  '2000-01-01,1,=3','2000-01-01,1,-1','2000-01-01,0,0','2000-01-01,36526,0','2000-01-01,1,0,1',
  '2023-01-01,1,0\n2023-01-02,2,8'])assert.throws(()=>parse(one(row)))
assert.throws(()=>analyse(input,'0'),/threshold/)
assert.throws(()=>analyse(input,'1','12'),/infeasible 1/)
assert.throws(()=>witness(model.blocks,10,null,33),/date/)
const leap=analyse(one('2000-03-01,2,2'))
assert.equal(summary(leap).from,'2000-02-29')
const hole=analyse(one('2000-01-02,2,0\n2000-01-03,1,?\n2000-01-05,2,0'))
assert.deepEqual([hole.lo,hole.hi],[2,5])
assert.deepEqual(solve([{n:3,total:30}],10,10).possible,[0,0,0])
for(const n of [11,100,101,1000,1001,10001,36525]){
  const rain=analyse(one('2020-01-01,'+n+','+(n-0.1).toFixed(1)),'1','1','real')
  assert.equal(rain.hi,n)
  assert.equal(rain.lo,1)
  for(const x of rain.high)assert.equal(Math.round(+units(rain,x)*rain.scale*10),x)
}
const max=analyse(one('2020-01-01,36525,100000'),'100000','100000','real')
assert.equal(max.hi,36525)
assert.equal(max.lo,18262)
assert.equal(exportDaily(model,12).trim().split('\n').length,34)
console.log('Chronology, cap, threshold, corruptions, CLI, precision and size checks passed')

import {audit} from '../audit.mjs'
const report=exportDaily(continuous,27)
assert.equal(audit(input,report).span,13)
assert.throws(()=>audit(input,report.replace('0.99','0.98')),/block sum/)
assert.throws(()=>audit(input,report.replace('2023-01-16','2023-01-17')),/dates/)
const altered=report.trim().split('\n').map((s,i)=>{
  if(!i)return s
  const row=s.split(',')
  row[7]=row[6]
  return row.join(',')
}).join('\n')
assert.throws(()=>audit(input,altered),/endpoint/)
assert.equal(audit(input,exportDaily(model,0)).span,0)
console.log('Daily report audit rejected amount, date and false optimum')
