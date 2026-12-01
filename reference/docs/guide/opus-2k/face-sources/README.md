# 球员头部素材

《全场争锋》的十位球员各使用一张已署名的照片。每个人的 .jpg 曲面贴图及 faces/depth.js 中以其英文键名标记的深度数据沿用下表的摄影作品许可。保留原图作者署名和许可链接。CC BY-SA 素材的改编按同一版本的 CC BY-SA 提供。程序源码许可见仓库根目录。

| 球员 / 文件键 | 摄影作品 | 作者 | 许可 |
| --- | --- | --- | --- |
| Giannis Antetokounmpo / `antetokounmpo` | [Giannis Antetokounmpo (51915153421) (cropped).jpg](https://commons.wikimedia.org/wiki/File:Giannis_Antetokounmpo_%2851915153421%29_%28cropped%29.jpg) | Erik Drost | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Kobe Bryant / `bryant` | [DSC02663](https://commons.wikimedia.org/wiki/File:Kobe_Bryant_in_2010-3.jpg) | Bryan Horowitz | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| Stephen Curry / `curry` | [Steph Curry P20230117AS-1347 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Steph_Curry_P20230117AS-1347_%28cropped%29.jpg) | Adam Schultz / The White House | [Public domain](https://commons.wikimedia.org/wiki/Template:PD-USGov-POTUS) |
| Kevin Durant / `durant` | [Kevin Durant Day](https://commons.wikimedia.org/wiki/File:Kevin_Durant_Day_%2836573174561%29_%28cropped%29.jpg) | Maryland GovPics | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| James Harden / `harden` | [James Harden at NBA All-Star Weekend Center Court 2016](https://commons.wikimedia.org/wiki/File:All-Star_Game_Weekend_James_Harden_at_NBA_All-Star_Weekend_Center_Court_2016_%2824669790309%29.jpg) | lam_chihang | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Allen Iverson / `iverson` | [Allen Iverson 08 B.jpg](https://commons.wikimedia.org/wiki/File:Allen_Iverson_08_B.jpg) | Keith Allison | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| LeBron James / `james` | [LeBron James](https://commons.wikimedia.org/wiki/File:LeBron_James_-_51959723161_%28cropped%29.jpg) | Erik Drost | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Nikola Jokić / `jokic` | [Nikola Jokic (51914124577).jpg](https://commons.wikimedia.org/wiki/File:Nikola_Jokic_%2851914124577%29.jpg) | Erik Drost | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Dirk Nowitzki / `nowitzki` | [Dirk Nowitzki 2 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Dirk_Nowitzki_2_%28cropped%29.jpg) | Keith Allison | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| Shaquille O'Neal / `oneal` | [Shaquille O'Neal Free Throw.jpg](https://commons.wikimedia.org/wiki/File:Shaquille_O%27Neal_Free_Throw.jpg) | Keith Allison | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |

## 素材处理与复现

构建程序从照片提取 468 个面部地标，校正原照的俯仰、滚转和偏航，再把地标深度拟合到各自的头部网格。像素沿曲面重采样，分割模型提取发际和下颌。耳后及后脑的颜色由两侧可见区域估计。肤色与身体的基础色相匹配。游戏在本地载入烘焙好的贴图和深度，离线运行。

`sources.json` 保存原图下载地址、来源页面、精确裁剪、作者链接和文件 SHA-256。游戏内使用同一份数据生成的 `faces/credits.js`。原始摄影作品、构建依赖与识别模型单独下载。以下命令从仓库根目录执行，使用 Python 3.11 和 Node.js 的 ES 模块支持。

```sh
python3 -m venv /tmp/opus-faces-env
. /tmp/opus-faces-env/bin/activate
pip install 'mediapipe==0.10.21' 'numpy==1.26.4' 'opencv-contrib-python==4.11.0.86' 'scipy==1.17.1' 'Pillow==13.0.0'
export FACE_BUILD_DIR="$(mktemp -d)"
mkdir "$FACE_BUILD_DIR/photos"
curl -fLsS https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task -o "$FACE_BUILD_DIR/landmarker.task"
curl -fLsS https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite -o "$FACE_BUILD_DIR/segmenter.tflite"
curl -fLsS https://raw.githubusercontent.com/google-ai-edge/mediapipe/a908d668c730da128dfa8d9f6bd25d519d006692/mediapipe/modules/face_geometry/data/canonical_face_model.obj -o "$FACE_BUILD_DIR/canonical.obj"
python - <<'PYTHON'
import json, os, pathlib, urllib.request
directory = pathlib.Path(os.environ['FACE_BUILD_DIR']) / 'photos'
entries = json.loads(pathlib.Path('reference/docs/guide/opus-2k/face-sources/sources.json').read_text())
for entry in entries:
    request = urllib.request.Request(entry['originalUrl'], headers={'User-Agent': 'PlayLink offline face asset rebuild'})
    with urllib.request.urlopen(request) as response:
        (directory / (entry['key'] + '.jpg')).write_bytes(response.read())
PYTHON
python reference/docs/guide/opus-2k/face-sources/build.py --photos "$FACE_BUILD_DIR/photos" --model "$FACE_BUILD_DIR/landmarker.task" --segmenter "$FACE_BUILD_DIR/segmenter.tflite" --canonical "$FACE_BUILD_DIR/canonical.obj"
```

构建程序校验模型、参考网格及每张原图的哈希。输出为 `game-library/web/opus-2k/faces/` 中的十张 JPEG、`depth.js` 和 `credits.js`。可加 `--keys james antetokounmpo`，单独重建选定球员的头部。
