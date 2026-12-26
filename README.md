# Rainbounds

[Explore the station records · 打开交互演示](https://loaff123.github.io/rainbounds/)

A California gauge reported 2.8 mm over three days. Could all three days have received less than 1 mm? With daily amounts in tenths of a millimetre the answer is no. With continuous amounts, 0.99 + 0.99 + 0.82 works. That one choice changes the upper bound for the longest dry spell in this record from **10 to 13 days**.

Rainbounds shows what daily observations, accumulated totals and missing readings actually constrain. It constructs a daily allocation for each extreme and one for a date you select. A gauge volunteer or data analyst can check what survives aggregation before reporting a single duration.

## Reproduce the station example

Use Node 22 or later. No packages or network are needed for the CLI.

```sh
node cli.mjs
node cli.mjs --real
node cli.mjs --real hollister-2023.csv 1 - 2023-02-12 > daily.csv
node audit.mjs hollister-2023.csv daily.csv
```

The first two commands return 8–10 and 8–13 days respectively, for 33 reporting days starting on 2023-01-16. The audit checks the source blocks, all daily amounts and the three example runs. The selected day can belong to a 13-day spell in continuous mode. The values are feasible constructions. They do not recover the actual daily weather.

For the interactive view, serve this folder with `python3 -m http.server 3000 --bind 127.0.0.1` and open http://127.0.0.1:3000/ . Choose **Continuous** and calculate. Click a date or use the slider with the arrow keys. In **Central Park · Test**, reveal the original daily observations after inspecting the grouped ones. **Edit CSV** lets you save the input or use a local file. **Daily CSV** saves the current constructions. Editing stays in this tab. Save your input before reloading.

## Your data

```csv
end,days,mm
2024-02-28,2,0
2024-02-29,1,?
2024-03-03,3,2.8
```

Each row ends on the given date, inclusive. Order rows from earliest to latest with no overlap or skipped days. Mark unknown totals with `?`. Keep the full span of each accumulation. Never split a crossing block at a window boundary unless you know the subtotals. Use plain unquoted CSV, up to 1 MB and 36,525 days, years 1000–9999. Totals, threshold and optional daily cap use mm with at most one decimal place up to 100000. Threshold and cap must be positive.

`node cli.mjs [--real] [FILE [THRESHOLD_MM [CAP_MM|- [FOCUS_DATE]]]]` prints a JSON summary or, given a focus date, daily CSV. Use `-` for no cap. The default threshold is 1 mm. A day at the threshold is wet. The minimum and maximum columns describe entire sequences. They do not bound each day's rainfall. The possible span column answers a separate question for each day. Block totals repeat on every row of a block, so count each block only once. For verification, supply the original input alongside the daily export. Check the settings printed by the audit.

## Evidence and limits

- In 120 months of Central Park data grouped into three-day blocks, the measured longest run fell within the bounds every time. Spreading totals evenly gave the correct duration in 27 months. Putting everything on the last day did so in 38. Only one month had a uniquely determined duration. These are retrospective checks on one station.
- The window has no carry-in or carry-out. Totals are exact by assumption. Trace codes use the recorded zero. Rounding, storm physics, spatial correlation and observation errors are outside the model. Both endpoints are attainable. Intermediate lengths may be impossible. This is a feasibility analysis, with no probability or forecast attached.
- Run `sh tests/run.sh` offline. For browser checks install the locked test tools with `npm ci --ignore-scripts` and use `BROWSER_TESTS=1 sh tests/run.sh`. Set CHROMIUM if Chromium is outside /usr/bin/chromium. Set CAPTURE to an existing output directory for screenshots. Build a standalone site with `sh tests/static.sh ../rainbounds` using a fresh destination.
- [Method, proof and results](REPORT.md) · [Raw results](results.json) · [Acceptance gates](ACCEPTANCE.md) · [NOAA station data and citations](DATA.md) · [MIT licence](LICENSE)

## 简体中文

加州霍利斯特 2 号站连续三天记录到 2.8 毫米降水。如果日量只能按 0.1 毫米分配，就至少有一天达到 1 毫米。如果允许连续实数，0.99、0.99、0.82 毫米也是可行分配。对这一窗口，最长连续干日的上界因此从 10 天变为 13 天，下界均为 8 天。

运行 `node cli.mjs` 查看默认模型，运行 `node cli.mjs --real` 查看连续模型。按上方四条命令可导出并核对逐日分配。网页可切换简体中文，点选日期或用键盘移动滑块查看经过该日的最长可行干期。选择中央公园验证案例，可先看三日合并后的范围，再揭示原始逐日观测。

CSV 每行依次填写结束日期、覆盖天数、累计毫米数。日期含末日且必须连续，未知量填问号。总量与阈值至多一位小数。日量严格低于阈值才算干日。日上限可留空。导出表的三组日量分别对应全窗口最小值、最大值和选中日示例。每个日期的最大可能天数可能来自不同分配，同一块的总量不要重复相加。输入只在页面内处理，刷新前请先保存。

两端均可达到，中间长度未必都能达到。结果只覆盖指定窗口，假定累计量准确，未计入测量舍入、天气过程及窗口外延续。示例分配不代表当天的实际降水。验证命令为 `sh tests/run.sh`，方法、原始数据来源和限制见上方链接。
