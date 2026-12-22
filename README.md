<h1 align="center">RGB → CMYK Studio</h1>

<p align="center">
  <strong>印前批量转色 · 网页直接使用，原稿不上传</strong><br>
  Batch-convert RGB artwork with ICC profiles, compare previews and export CMYK files locally.
</p>

<p align="center">
  <img alt="Python 3.10+" src="https://img.shields.io/badge/Python-3.10%2B-009EDB?style=flat-square">
  <img alt="Pillow 10+" src="https://img.shields.io/badge/Pillow-10%2B-D91678?style=flat-square">
  <img alt="ICC profiles" src="https://img.shields.io/badge/ICC-Profiles-FFD229?style=flat-square">
  <img alt="Local processing" src="https://img.shields.io/badge/Local-Processing-1D2433?style=flat-square">
</p>

<p align="center">
  <a href="https://saya-k.github.io/RGB_to_CMYK_Tool/convert/"><strong>在线转换 →</strong></a> ·
  <a href="https://github.com/saya-k/RGB_to_CMYK_Tool/archive/refs/heads/main.zip"><strong>下载桌面版</strong></a> ·
  <a href="./README_使用说明.md">中文指南</a> ·
  <a href="./README.en.md">English</a> ·
  <a href="https://github.com/saya-k/RGB_to_CMYK_Tool/issues">反馈问题</a>
</p>

把一批包装图、插画或产品照片拖到本机浏览器，选好源 RGB 和印厂提供的 CMYK 配置。工具会为每张图提供下载和左右对比预览，并用一份 CSV 标出需要复核的高饱和颜色。

**[打开网页版](https://saya-k.github.io/RGB_to_CMYK_Tool/convert/)**，无需安装 Python。浏览器加载运行组件和所选 ICC，在本机完成转换。大图、自动备份和文件夹输出请使用桌面版。

## 同一块深蓝，为什么会有两组墨量？

以深蓝色 `#101828` 为例。保持源色不变，切换项目内的两份 Fogra39L 配置，四个印版的分色结果就会改变。

| 目标 ICC | C 青 | M 品红 | Y 黄 | K 黑 |
| :--- | ---: | ---: | ---: | ---: |
| Coated Fogra39L · 300% | 74.9% | 56.9% | 27.8% | 86.7% |
| Coated Fogra39L · 260% | 72.2% | 53.7% | 23.9% | 87.5% |

使用仓库中的 sRGB v4 ICC Preference、相对比色和关闭抖动的设置实测。数值为 8 位通道换算的百分比，四舍五入到一位小数。**300% / 260% 指配置的总墨量限制，不是这块色样的实际总墨量。**

## 快速开始

### 网页版 · 免安装

1. [选择图片](https://saya-k.github.io/RGB_to_CMYK_Tool/convert/)，指定源 RGB 和目标 CMYK。支持 RGB 和四通道 CMYK 预设，也可选本地 ICC / ICM。
2. 推荐导出 TIFF。每批最多 20 张，单张 ≤ 64 MiB，输出 ≤ 2400 万像素。首次使用会加载约 15 MB 组件及所选预设。
3. 核对左右预览，逐张下载或打包下载，另存 CSV。整批成品超过 128 MiB 时请逐张下载。刷新页面前请保存结果。

网页版复用桌面版的转换代码，以 Little CMS 完成分色。**精确对照**请两边使用相同配置、渲染意图和尺寸，关闭随机抖动，比较无损 TIFF 的通道值。不同版本的编解码器也可能造成差异。详见[组件与构建说明](./convert/NOTICE.txt)。

### Windows 桌面版

1. 安装 [Python 3.10 或更新版本](https://www.python.org/downloads/windows/)，启用 **Add Python to PATH**。
2. [下载项目](https://github.com/saya-k/RGB_to_CMYK_Tool/archive/refs/heads/main.zip)，解压到可写目录，双击 **打开网页转换CMYK.bat**。缺少 Pillow 时，脚本会尝试联网安装。
3. 浏览器打开后，拖入图片，确认 **Source RGB Profile** 和 **ICC Profile**。有印厂配置时，选择 **Custom Profile** 并载入 `.icc` 或 `.icm`。
4. 选择 **TIFF** 或 **JPG**，点击 **Convert RGB to CMYK**。打开 `CMYK_Output` 查看文件。

### 桌面版命令行

在解压后的项目根目录运行，建议使用独立的 Python 环境：

```bash
python -m pip install -r requirements.txt
python src/web_app.py
```

服务只监听 `127.0.0.1`，端口自动分配。若浏览器未弹出，复制终端里的完整地址。按 **Ctrl+C** 结束服务。

## 输入与交付

支持批量选择 JPG、JPEG、PNG、TIFF、TIF 和 WebP。透明区域将合成到白底，桌面版会另存原稿备份。

| 格式 | 输出色彩模式 | 用途 |
| :--- | :--- | :--- |
| **TIFF** · 默认 | CMYK | LZW 无损压缩，适合印前交付 |
| **JPG** | CMYK | 有损压缩，适合接收方要求较小文件时 |
| **PNG** | **RGB** | 仅供预览，不是 CMYK 印刷文件 |

成功使用目标 ICC 时，工具会将该配置嵌入 TIFF 和 JPG。若结果提示使用了通用转换，先核对 ICC 文件，再决定是否交付。

## 桌面版输出目录

| 位置 | 内容 |
| :--- | :--- |
| `CMYK_Output/` | 转换成品，默认文件名为 `原名_CMYK.tif` |
| `Preview_Report/` | 每张图的 RGB 原稿和 CMYK 屏幕预览，左右并排 |
| `convert_report.csv` | 本批次的源文件、输出路径、处理结果、饱和度风险与错误信息 |
| `RGB_Input/` · `Original_Backup/` | 导入文件和原稿备份 |
| `logs/` | 运行日志 |

> **交付前检查**：CSV 会在下一批转换时重写，需要留档请先另存。风险标记只用于筛查，屏幕预览不能代替实物打样。已有 CMYK 图会跳过重新分色，不要用它做 CMYK 到 CMYK 的配置转换。

## 网页版如何更新

GitHub Pages 从本仓库的 **main 分支根目录**发布。把更新推送或合并到 main，等待 Pages 部署完成后刷新[转换器](https://saya-k.github.io/RGB_to_CMYK_Tool/convert/)，无需另传网站。

- 转换逻辑：网页版加载 [桌面版转换模块](./src/convert_rgb_to_cmyk.py)，由 [浏览器适配层](./convert/adapter.py) 连接 Little CMS。
- 预设与默认值：两个版本共用 [RGB 与输出选项](./src/source_rgb_profiles.py) 和 [CMYK 预设](./src/icc_profiles.py)。新增预设时，连同对应的 ICC 文件一起提交到 profiles 下的预设目录；网页仅支持 RGB 和四通道 CMYK。
- 桌面界面、系统文件操作和新增依赖不会自动变成网页功能。修改转换接口、增加格式或换引擎时，请同步适配 [convert/](./convert/) 并用同一张稿件验证。

## 开发与配置

- [本机网页与接口](./src/web_app.py) · [色彩转换与报告](./src/convert_rgb_to_cmyk.py)
- [目标 ICC 预设](./src/icc_profiles.py) · [源 RGB 和输出选项](./src/source_rgb_profiles.py)
- [使用说明与常见问题](./README_使用说明.md) · [依赖](./requirements.txt)

ICC 配置、样例素材和第三方组件各有使用条件。商业使用或再分发前请核对对应授权。请勿把客户稿件、自定义配置或含本机路径的报告提交到公开仓库。
