# 陆家嘴城市场景几何构建

在 Intel Xeon Platinum 8573C 的 Linux x86-64 环境中，使用 Node 24.22.3 和游戏内置的 Three.js r187，交替启动五对独立进程。两组都读取 `237f86a` 的路网、建筑与街景，B 组使用按需扩容的类型化顶点缓冲。测量从调用 `createCityVisuals.init()` 开始，到几何构建完成为止。Canvas 绘图使用空实现。GPU 上传、首帧、实际游玩帧率和实体电视性能需单独测量。

| 五次运行的中位数 | 原版几何构建 | 类型化缓冲 |
| --- | ---: | ---: |
| 进程常驻内存增量 | 262.4 MiB | 107.5 MiB |
| 构建完成时 JavaScript 堆用量 | 153.9 MiB | 20.6 MiB |
| 进程 CPU 时间 | 1,071 ms | 840 ms |
| 经过时间 | 1,308 ms | 880 ms |

十次运行均生成 484 个网格、297,617 个三角形，几何缓冲区合计 30,400,474 字节。各网格的名称、顶点位置、法线、颜色、UV、索引、属性类型与包围球序列的 SHA-256 均为 `b300747c19c319d15c0c13233e5632e6ccfb3c02f34ec37eea22a6991df6dfcd`。另以 65,535 和 65,538 个顶点检查了 16 位到 32 位索引切换。

以下命令从仓库根目录运行。每一行 JSON 输出对应一次新进程。

```sh
work=$(mktemp -d)
game=game-library/web/lujiazui-drive
profile=reference/docs/guide/lujiazui-drive/mesh-profile.cjs
git archive 237f86a "$game" | tar -x -C "$work"
cp -R "$work/$game" "$work/typed"
cp "$game/city-mesh.js" "$work/typed/"
for run in 1 2 3 4 5; do
  node --expose-gc "$profile" "$work/$game"
  node --expose-gc "$profile" "$work/typed"
done
```
