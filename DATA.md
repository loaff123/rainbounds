# Station data and attribution

The MIT licence covers the original software. The observations are a small selection of US factual records from NOAA. No ownership of those observations is claimed. Rainbounds produces its own examples and bounds. These are not official NOAA products and NOAA does not endorse the analysis. See the [dataset metadata](https://www.ncei.noaa.gov/metadata/geoportal/rest/metadata/item/gov.noaa.ncdc%3AC00861/html) and [NOAA use guidance](https://psl.noaa.gov/data/obs/download/DownloadUsage.html).

Menne, M.J., I. Durre, B. Korzeniewski, S. McNeill, K. Thomas, X. Yin, S. Anthony, R. Ray, R.S. Vose, B.E. Gleason, and T.G. Houston, 2012. [Global Historical Climatology Network – Daily (GHCN-Daily), Version 3](https://doi.org/10.7289/V5D21VHZ). NOAA National Climatic Data Center. US station subsets below, documentation version 3.35, accessed 2026-12-26 UTC.

Menne, M.J., I. Durre, R.S. Vose, B.E. Gleason, and T.G. Houston, 2012. [An Overview of the Global Historical Climatology Network-Daily Database](https://doi.org/10.1175/JTECH-D-11-00103.1). Journal of Atmospheric and Oceanic Technology 29, 897–910.

## Snapshots

- [USC00044025](https://www.ncei.noaa.gov/pub/data/ghcn/daily/all/USC00044025.dly), Hollister 2, California. Jan 16 through Feb 17 of 2023 and Jan 16 through Feb 16 of 2024. The two hollister CSVs contain daily PRCP and actual multiday MDPR observations with their DAPR durations. The report date is treated as the last covered date. Both windows have four three-day blocks, with no overlapping daily PRCP and no DWPR counts. These windows were chosen to illustrate different outcomes.
- [USW00094728](https://www.ncei.noaa.gov/pub/data/ghcn/daily/all/USW00094728.dly), NY City Central Park. Jan 2015 through Dec 2024. The June 2016 CSV contains daily PRCP. The interface groups consecutive triples for the exercise. All 120 months in tests/months.json contain recorded daily PRCP in tenths of a millimetre. Their grouping in the benchmark is synthetic.

[Field definitions](https://www.ncei.noaa.gov/pub/data/ghcn/daily/readme.txt). The extractor accepts nonnegative amounts with a blank quality flag, a source flag and a blank or trace measurement flag. The 336 trace entries in Central Park are treated at their encoded value of zero. Values are treated as exact even though actual measurements can be rounded. Station dates are reporting days. Snow water equivalent can contribute to recorded precipitation. These short windows are unsuitable for trend estimation.

## Rebuilding the snapshots

From the source root, give tests/extract.py a directory containing the two station files named above. Run the script in a separate copy because it writes the four snapshots. Python 3.12 and its standard library suffice. The complete upstream files change over time. The archived inputs used for tests are the extracted observations included in the repository.

```sh
python3 tests/extract.py ../stations
```

Original file SHA-256 values in station order

```text
3f943cb7d414ccfee09e926d8e03bcca4fca41b7006e9eb0981a1d7c47836512  USC00044025.dly
35087b23a2ddcc66ad4dd96b1123cfabf82b5b77541a5232a58a5a36ccc07c71  USW00094728.dly
```

## 中文

示例选自 NOAA GHCN-Daily 美国站点观测，引用和链接见上文。霍利斯特 2 号站保留原始多日累计。纽约中央公园站采用逐日记录，三日和七日合并属于人为验证实验。微量降水按记录中的零值处理。日界以报告日期为准。软件采用 MIT 许可，观测数据归原始来源，分析为独立计算结果。
