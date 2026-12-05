# 来源目录验证 · 2026-12-05

本记录验证来源同步，不是游戏兼容性或授权验收。

- `python3 -m unittest discover -s game-library/btoy -p 'test_*.py'`：19 项离线回归通过，包括异常分页、重复作品、总数变化、HTTP 错误、字段白名单及失败时保留旧文件。
- 首次完整来源采集：117 页，所有响应均报告 `total=5839`，获得 5,839 个唯一作品。采集结束时间为 `2026-12-05T15:55:30.779726Z`。
- 用最终 `sync.py` 的 `collect_inventory` 重放这 117 个真实响应，再用 `write_inventory` 生成提交的 `inventory.json`；全部规范化记录与首次采集的原始数据逐项相符，`complete=true`，无重复 ID。输出仅含审核元数据；5,839 款均为 `unreviewed`。
- 另执行了一次完整线上 `python3 game-library/btoy/sync.py`：采集中服务端总数发生变化，命令按预期以退出码 1 拒绝写入，提示 `Incomplete snapshot; output unchanged: total changed during traversal`。这次没有冒充完整同步，也没有用变化中的结果替换前一轮稳定快照。
- `catalog.json` 的 `games` 为空。没有向现有 `web/catalog.json` 或客户端登记任何 btoy 游戏，没有下载/移植游戏代码，没有实际游戏输入或实机验收。

提交的 `inventory.json`：1,709,470 字节，SHA256：

```text
4ffc27f6c441fd3c5bb9d130d0a7768d7c46a0588d57e82c5af72378e2d920e1
```

原始响应仅位于本次工作环境的 `/workspace/scratch/btoy-research/pages/`，属于临时调查资料，后续可能不存在。仓库保留规范化快照及计数，不保留其中的游戏游玩链接。后续可运行同步工具获取新的公开来源，但实时数据的数量、内容和哈希不应被要求与本次相同。若采集失败或总数漂移，保留旧快照，并在后续重新采集。

当前限制及解除方式见 [RIGHTS.md](RIGHTS.md)；只有逐款授权、适配与真实游玩验收通过后才能发布游戏。
