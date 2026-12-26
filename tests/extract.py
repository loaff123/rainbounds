"""Recreate compact snapshots from two NOAA fixed-width .dly station files."""
import calendar, datetime as dt, json, sys
from pathlib import Path
from collections import defaultdict
root = Path(sys.argv[1])
def read(station, start, stop):
    daily = defaultdict(dict)
    for line in (root / (station+'.dly')).read_text().splitlines():
        assert line[:11] == station
        year,month,field = int(line[11:15]),int(line[15:17]),line[17:21]
        if field not in ('PRCP','DAPR','MDPR','DWPR') or not start<=year<=stop:
            continue
        for i in range(calendar.monthrange(year,month)[1]):
            item = line[21+i*8:29+i*8]
            value = int(item[:5])
            if value>=0 and item[5] in ' T' and item[6]==' ' and item[7]!=' ':
                date=dt.date(year,month,i+1)
                assert field not in daily[date]
                daily[date][field]=value
    return daily

def rows(data, a, b):
    grouped = {}
    for end in sorted(data):
        item=data[end]
        n=item.get('DAPR',0)
        if not a<=end<=b or n<2 or 'MDPR' not in item: continue
        first=end-dt.timedelta(n-1)
        if first<a: continue
        assert 'DWPR' not in item
        for j in range(n):
            day=first+dt.timedelta(j)
            assert day not in grouped and 'PRCP' not in data.get(day,{})
            grouped[day]=None if day!=end else (n,item['MDPR'])
    for i in range((b-a).days+1):
        date=a+dt.timedelta(i)
        record=grouped.get(date,(1,data.get(date,{}).get('PRCP')))
        if record is not None: yield str(date),*record

if __name__=='__main__':
    daily=read('USW00094728',2015,2024)
    months={}
    for year in range(2015,2025):
        for month in range(1,13):
            values=[daily[dt.date(year,month,i+1)].get('PRCP') for i in range(calendar.monthrange(year,month)[1])]
            if None not in values: months[f'{year}-{month:02d}']=values
    Path('tests/months.json').write_text(json.dumps(months, separators=(',',':')).replace('],','],\n')+'\n')
    print(len(months),'complete months')
    data=read('USC00044025',2023,2024)
    for year,end in [(2023,17),(2024,16)]:
        selected=list(rows(data,dt.date(year,1,16),dt.date(year,2,end)))
        assert all(v is not None for _,_,v in selected)
        Path(f'hollister-{year}.csv').write_text('end,days,mm\n'+''.join(f'{d},{n},{v/10:.1f}\n' for d,n,v in selected))
    Path('central-park.csv').write_text('end,days,mm\n'+''.join(
        f'2016-06-{i+1:02d},1,{v/10:.1f}\n' for i,v in enumerate(months['2016-06'])))
