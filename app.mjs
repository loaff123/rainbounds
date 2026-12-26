import {analyse,parse,units,mm,exportDaily,focus,dateAt} from './io.mjs'
import {run} from './engine.mjs'
const $=id=>document.getElementById(id)
const labels={
  method:['How it works','计算方法'],title:['How long was the dry spell?','最长连续干期有几天？'],
  record:['Observation window','观测窗口'],dry:['Dry below (mm)','干日低于 (mm)'],limit:['Daily cap (mm)','每日上限 (mm)'],
  model:['Daily amounts','逐日分配'],real:['Continuous','连续实数'],apply:['Calculate','计算'],edit:['Edit CSV','编辑 CSV'],
  format:['One row per observation. Use the last date, covered days and total mm (one decimal at most). Use ? for unknown totals. No skipped dates.','每行填写结束日期、覆盖天数和累计毫米数，至多一位小数。未知总量填 ?，日期必须连续。'],
  open:['Local CSV','本机 CSV'],sample:['Save input','下载输入'],use:['Use these rows','使用这些记录'],
  compare:['One record, three allocations','一份记录，三种分配'],download:['↓ Daily CSV','↓ 逐日 CSV'],
  dryKey:['Dry','干日'],wetKey:['Wet','湿日'],group:['Multi-day total','多日总量'],missing:['Unknown','未知'],
  inspect:['Selected day','选中日期'],go:['Inspect date','查看日期'],zoom:['Check the arithmetic','核对分配'],
  guide:['Pick a date on the chart or move the slider. The dark underline marks one run. The last row tests each day separately.','点选图表或移动滑块。深色下划线标出一段干期。末行对每一天分别求解。'],
  jump:['Go to longest','定位最长段'],
  assume:['A dry day has less precipitation than the threshold. This window stands alone. Totals are treated as exact. An optional daily cap applies to every day, including unknown days. Leave it blank for no cap.','日降水量严格低于阈值才算干日。仅计算窗口内的连续时段，假定总量准确。可选的日上限对所有日期都生效，包括未知日期。留空表示不限。'],
  proof:['Both endpoints can be reached. The examples preserve every reported total, but they are not recovered weather. Some intermediate lengths may be impossible. The possible span for each date can come from a different allocation.','两个端点都有符合记录的分配。示例保留所有已报总量，不能还原真实天气。中间某些长度可能无法达到。不同日期的最长可能干期可以来自不同分配。'],
  meaning:['Try Continuous on the 2023 record. A three-day total of 2.8 mm can split into 0.99, 0.99 and 0.82 mm, all below 1 mm. At 0.1 mm resolution one day must reach 1 mm. The models ignore rounding and physical storm patterns.','用 2023 年记录试试连续实数模式。三日合计 2.8 毫米可拆为 0.99、0.99 和 0.82 毫米，全部小于 1 毫米。按 0.1 毫米分配则至少有一天达到 1 毫米。模型未考虑测量舍入和真实降水过程。'],
  source:['Examples use US station observations from NOAA GHCN-Daily v3.35. Central Park grouping is an experiment. All calculations run here. Your edits stay in this tab.','示例采用 NOAA GHCN-Daily v3.35 美国站点观测。中央公园的合并为人为实验。计算在本机完成，编辑内容仅在此页面使用。'],
  credit:['Data and attribution','数据和引用']
}
const errors={
  header:['Start with end,days,mm and at least one record.','首行应为 end,days,mm，至少一条记录。'],
  columns:['Expected three columns.','应有三列。'],order:['Gap or overlap. Check the inclusive end date and days.','存在空缺或重叠，请检查结束日期与天数。'],
  date:['Use a valid YYYY-MM-DD date.','使用有效的 YYYY-MM-DD 日期。'],days:['Use positive whole days, at most 36,525 overall.','天数应为正整数，共不超过 36,525 天。'],
  amount:['Use 0 to 100000 mm with at most one decimal, or ?.','总量应为 0 至 100000 毫米，至多一位小数，或 ?。'],
  threshold:['Enter a threshold from 0.1 to 100000 mm with one decimal at most.','阈值 0.1 至 100000 毫米，至多一位小数。'],
  cap:['Use a positive cap up to 100000 mm with at most one decimal, or leave blank.','日上限应为正数且不超过 100000 毫米，至多一位小数，或留空。'],
  infeasible:['This total exceeds the daily cap times the number of days.','总量超过日上限乘以天数。'],
  size:['Use a CSV up to 1 MB.','CSV 最大 1 MB。'],load:['Could not load records. Try reloading.','无法加载记录，请刷新页面。']
}
let zh=false,r,day=0,local,code='',preset=0,shown=false,sequence=0
let samples=[],current=''
let alternate,customDraft=null,selectedTime
const tr=(en,cn)=>zh?cn:en
const txt=(id,value)=>{$(id).textContent=value}
const date=i=>dateAt(r.first,i)
const unit=x=>units(r,x)
const length=n=>tr(n+(n===1?' day':' days'),n+' 天')
const period=(i,n)=>n?date(i)+(n===1?'':' – '+date(i+n-1)):'—'
function warn(message){
  code=message
  const [key,row]=message.split(' ')
  $('error').hidden=!message
  txt('error',message?(row?tr('Record ','记录 ')+row+' · ':'')+tr(...(errors[key]??errors.load)):'')
}
function language(){
  document.documentElement.lang=zh?'zh-CN':'en'
  document.title='Rainbounds · '+tr('Dry spell explorer','连续干日分析')
  txt('lang',zh?'English':'简体中文')
  for(const el of document.querySelectorAll('[data-k]'))el.textContent=tr(...labels[el.dataset.k])
  $('cap').placeholder=tr('No limit','不限')
  $('prev').ariaLabel=tr('Previous day','前一天')
  $('next').ariaLabel=tr('Next day','后一天')
  const names=['Hollister 2 · 2023','Hollister 2 · 2024',tr('Central Park · Test','中央公园 · 验证'),tr('My data','我的数据')]
  $('preset').replaceChildren(...names.map((s,i)=>new Option(s,String(i))))
  $('preset').value=preset
  $('preset').lastChild.disabled=customDraft===null
  warn(code)
  if(r)render()
}
function draw(){
  const n=r.index.length,visible=Math.min(n,window.innerWidth<600?35:72)
  const a=Math.max(0,Math.min(n-visible,day-Math.floor(visible/2))),end=a+visible
  const strip=(html,cls='')=>'<div class="strip '+cls+'" style="grid-template-columns:repeat('+visible+',minmax(0,1fr))">'+html+'</div>'
  const title=(name,info)=>'<div class="lineTitle"><b>'+name+'</b><span>'+info+'</span></div>'
  let bars='',band=''
  const peak=r.blocks.reduce((v,b)=>Math.max(v,b.total??0),0)
  for(let i=a;i<end;){
    const b=r.blocks[r.index[i]]
    let j=i+1
    while(j<end&&r.index[j]===r.index[i])j++
    const label=b.total===null?'?':unit(b.total)
    const h=b.total===null?60:Math.sqrt(b.total/(peak||1))*100
    bars+='<div class="bar '+(b.total===null?'unknown':b.n>1?'aggregate':'gauge')+(i<=day&&day<j?' chosen':'')+'" style="grid-column:span '+(j-i)+';height:'+Math.max(h,4)+'%">'+
      (b.n>1&&j-i>=3&&visible<=44&&h<72&&label.length<6?'<em>'+label+'</em>':'')+'</div>'
    i=j
  }
  const series=(name,values,at)=>{
    const s=at?{start:r.start[day],length:r.possible[day]}:run(values,r.t)
    let cells=''
    for(let i=a;i<end;i++)cells+='<div class="cell'+(values[i]>=r.t?' wet':'')+
      (i>=s.start&&i<s.start+s.length?' mark':'')+(day===i?' chosen':'')+'"></div>'
    const span=s.length?date(s.start).slice(5)+' – '+date(s.start+s.length-1).slice(5)+' · ':''
    return title(name,(visible===n||!s.length?'':span)+length(s.length))+strip(cells)
  }
  for(let i=a;i<end;i++)band+='<div class="band'+(day===i?' chosen bar':'')+'"><i style="height:'+100*r.possible[i]/(r.hi||1)+'%"></i></div>'
  $('graph').dataset.first=a
  $('graph').dataset.count=visible
  $('graph').innerHTML=title(tr('Reported totals · mm','记录总量 · mm'),tr('√ scale · peak ','平方根刻度 · 峰值 ')+unit(peak))+
    strip(bars,'bars')+'<div class="axis"><span>'+date(a)+'</span><span>'+date(end-1)+'</span></div>'+
    series(tr('Minimum example','最小值示例'),r.low)+series(tr('Maximum example','最大值示例'),r.high)+
    series(tr('Through selection','经过选中日'),local,true)+
    title(tr('Possible span by day','逐日可能长度'),'0 – '+r.hi)+strip(band)
}
function select(i){
  day=i
  selectedTime=r.first+day*86400000
  local=focus(r,day)
  $('cursor').value=day
  $('cursor').ariaValueText=date(day)
  $('date').value=date(day)
  $('prev').disabled=!day
  $('next').disabled=day===r.index.length-1
  const spans=[r.low,r.high].map(v=>{const s=run(v,r.t);return period(s.start,s.length)})
  txt('runs',tr('Minimum and maximum example runs','最短与最长干期示例')+' · '+spans.join(' / '))
  const n=r.possible[day],b=r.blocks[r.index[day]]
  txt('detail',date(day)+' · '+(n?tr('A dry spell through this date can last ','经过这一天的干期最长可达 ')+length(n)+' · '+period(r.start[day],n):tr('This day must be wet.','该日必为湿日。')))
  const k=r.index.lastIndexOf(r.index[day])-b.n+1
  txt('block',period(k,b.n)+' · '+(b.total===null?tr('Total unknown','总量未知'):tr('Total ','合计 ')+unit(b.total)+' mm')+
    (b.n>9?tr(' · Nearby days shown',' · 仅显示附近日期'):'')+tr(' · Example amounts in mm',' · 示例日量单位为毫米'))
  const from=Math.max(k,Math.min(day-4,k+b.n-9))
  let html='<table><thead><tr>'+[tr('Day','日期'),tr('Min run','最小示例'),tr('Max run','最大示例'),tr('Focus','选中示例'),tr('Span','天数')].map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'
  for(let d=from;d<Math.min(k+b.n,from+9);d++)html+='<tr class="'+(d===day?'selected':'')+'"><th scope="row">'+date(d).slice(5)+'</th><td>'+unit(r.low[d])+'</td><td>'+unit(r.high[d])+'</td><td>'+unit(local[d])+'</td><td>'+r.possible[d]+'</td></tr>'
  $('values').innerHTML=html+'</tbody></table>'
  draw()
}
function render(){
  const n=r.index.length
  txt('station',[tr('Hollister 2 · California','霍利斯特 2 号站 · 加州'),tr('Hollister 2 · California','霍利斯特 2 号站 · 加州'),tr('Central Park · New York','中央公园 · 纽约'),tr('Custom record','自定义记录')][preset])
  txt('caption',period(0,n)+' · '+length(n)+' · '+r.blocks.length+tr(' readings',' 条记录'))
  $('range').innerHTML=r.lo+(r.lo===r.hi?'':'–'+r.hi)+' <small>'+tr(r.hi===1?'day':'days','天')+'</small>'
  txt('answerLabel',tr('Longest run · ','最长干期 · ')+(r.mode==='real'?tr('continuous','连续实数'):'0.1 mm'))
  $('challenge').hidden=preset!==2
  if(preset===2){
    txt('story',shown?tr('Original daily observations. Compare the measured run with the bounds.','原始逐日观测，可与合并前推算的范围比较。'):tr('We grouped June 2016 into three-day totals. Predict the longest run, then check the original readings.','将 2016 年 6 月记录合并为三日总量。先猜最长干期，再查看原始记录。'))
    txt('reveal',shown?tr('Group again','重新合并'):tr('Reveal daily data','揭示逐日数据'))
  }
  const missing=r.blocks.reduce((a,b)=>a+(b.total===null?b.n:0),0)
  txt('status',tr('Feasible examples, not observed sequences.','可行分配示例，不代表真实逐日观测。')+' '+tr('Dry','干日')+' < '+unit(r.t)+' mm · '+tr('Cap ','上限 ')+(r.cap===null?'—':unit(r.cap)+' mm')+' · '+tr('Unknown days ','未知天数 ')+missing)
  const diff=alternate.hi!==r.hi
  const modelLabel=alternate.mode==='real'?tr('Continuous','连续实数'):'0.1 mm'
  txt('comparison',diff?
    tr('Change only the daily resolution to ','仅将逐日分配切换为 ')+modelLabel+tr(' and the upper bound becomes ','，上界将变为 ')+length(alternate.hi)+'.':
    tr('Both daily resolutions give the same endpoints.','两种逐日分配精度得到相同的上下界。'))
  $('comparison').classList.toggle('different',diff)
  $('cursor').max=n-1
  $('date').min=date(0)
  $('date').max=date(n-1)
  $('output').hidden=false
  select(day)
}
function invalidate(){
  r=null
  $('output').hidden=true
  txt('station','Rainbounds')
  txt('caption',tr('Calculate to check the current inputs.','点击计算以核对当前输入。'))
  txt('range','—')
  txt('answerLabel','')
  warn('')
}
function editor(open){
  $('editor').hidden=!open
  $('edit').setAttribute('aria-expanded',String(open))
}
function calculate(input=current,id=preset,reveal=shown){
  sequence++
  const keep=id===preset&&(input===current||id===2)
  if(id===3)customDraft=input
  invalidate()
  try{
    const result=analyse(input,$('threshold').value.trim(),$('cap').value.trim(),$('mode').value)
    alternate=analyse(input,$('threshold').value.trim(),$('cap').value.trim(),result.mode==='tenths'?'real':'tenths')
    r=result
    current=input
    preset=id
    shown=reveal
    $('csv').value=current
    day=r.blocks.some(b=>b.n>1&&b.total>0)?r.index.findIndex(i=>r.blocks[i].n>1&&r.blocks[i].total>0):r.possible.indexOf(r.hi)
    if(id===0)day=26
    const previous=(selectedTime-r.first)/86400000
    if(keep&&previous>=0&&previous<r.index.length)day=previous
    editor(false)
    language()
  }catch(e){
    invalidate()
    warn(e.message)
  }
}
function group(csv){
  const {blocks}=parse(csv)
  const lines=['end,days,mm']
  for(let i=0;i<blocks.length;i+=3){
    const part=blocks.slice(i,i+3)
    lines.push([part.at(-1).end,part.length,mm(part.reduce((a,b)=>a+b.total,0))].join(','))
  }
  return lines.join('\n')+'\n'
}
function loadPreset(id){
  if(samples.length!==3&&id!==3){warn('load');return}
  $('mode').value='tenths'
  $('threshold').value='1.0'
  $('cap').value=''
  $('file').value=''
  if(id===3){
    $('csv').value=customDraft
    editor(true)
    calculate(customDraft,3,false)
  }else calculate(id===2?group(samples[id]):samples[id],id,false)
}
function download(name,csv){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('lang').onclick=()=>{zh=!zh;language();if(!r){const old=code;invalidate();warn(old)}}
$('preset').onchange=e=>loadPreset(+e.target.value)
$('reveal').onclick=()=>{
  if(!shown&&r.cap!==null&&parse(samples[2]).blocks.some(b=>b.total*r.scale>r.cap)){
    txt('story',tr('The original observations exceed this cap. Clear the cap and calculate before revealing.','实测日量超过该上限。请清空日上限并重新计算后再揭示。'))
    return
  }
  calculate(shown?group(samples[2]):samples[2],2,!shown)
}
$('controls').onsubmit=e=>{e.preventDefault();apply()}
function apply(){
  if($('csv').value!==current)calculate($('csv').value,3,false)
  else calculate()
}
$('use').onclick=apply
for(const key of ['threshold','cap','mode','csv'])$(key).oninput=()=>{
  sequence++
  if(key==='csv'){
    customDraft=$('csv').value
    $('preset').lastChild.disabled=false
  }
  invalidate()
}
$('edit').onclick=()=>editor($('editor').hidden)
$('file').onchange=async e=>{
  const file=e.target.files[0],seq=++sequence
  if(!file)return
  $('file').value=''
  $('csv').value=''
  invalidate()
  try{
    if(file.size>1000000)throw Error('size')
    const text=await file.text()
    if(seq===sequence){
      $('preset').lastChild.disabled=false
      $('csv').value=text
      calculate(text,3,false)
    }
  }catch(err){if(seq===sequence)warn(err.message)}
}
$('sample').onclick=()=>{
  try{parse($('csv').value);download('record.csv',$('csv').value)}
  catch(e){warn(e.message)}
}
$('download').onclick=()=>download('rainbounds-'+date(day)+'.csv',exportDaily(r,day))
$('cursor').oninput=e=>select(+e.target.value)
$('date').onchange=e=>{
  const i=(e.target.valueAsNumber-r.first)/86400000
  if(Number.isInteger(i)&&i>=0&&i<r.index.length)select(i)
  else e.target.value=date(day)
}
$('jump').onclick=()=>select(r.possible.indexOf(r.hi))
$('next').onclick=()=>select(day+1)
$('prev').onclick=()=>select(day-1)
$('graph').onclick=e=>{
  const el=$('graph'),rect=el.getBoundingClientRect()
  const size=+el.dataset.count
  select(+el.dataset.first+Math.min(size-1,Math.max(0,Math.floor(size*(e.clientX-rect.left)/rect.width))))
}
window.onresize=()=>{if(r)draw()}
language()
$('controls').inert=true
try{
  samples=await Promise.all(['hollister-2023','hollister-2024','central-park'].map(async name=>{
    const response=await fetch('./'+name+'.csv')
    if(!response.ok)throw Error('load')
    return response.text()
  }))
  loadPreset(0)
}catch{warn('load')}
finally{$('controls').inert=false}
