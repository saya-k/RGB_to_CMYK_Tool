# RGB → CMYK Studio 使用指南

[项目首页](./README.md) · [查看分色示例](https://saya-k.github.io/RGB_to_CMYK_Tool/#samples) · [English](./README.en.md)

## 免安装：直接在浏览器里转换

[打开网页版](https://saya-k.github.io/RGB_to_CMYK_Tool/convert/)，拖入图片，选择源和目标 ICC，点击转换。首次使用需要下载运行组件，不需要手动安装 Python，原稿和自定义 ICC 不会上传。单批最多 20 张，单张不超过 64 MiB，放大后的尺寸不超过 2400 万像素。网页版只提供下载，不会在硬盘建立备份目录。

与桌面版对照时，请保持 ICC、尺寸、渲染意图一致，关闭两边的抖动并比较 TIFF 通道数值。抖动带有随机性，文件编码和元数据也可能不同。生产前请按印厂要求打样。

以下步骤仅用于桌面版。

## 1. 启动本地工具

安装 Python 3.10 或更高版本，解压整个项目后，双击 **打开网页转换CMYK.bat** 或 **一键转换CMYK.bat**。两个脚本启动同一个工具。首次运行若缺少 Pillow，脚本会尝试联网安装。

如果未自动启动，在项目根目录执行：

```sh
python -m pip install -r requirements.txt
python src/web_app.py
```

请保留终端窗口，使用它显示的 `http://127.0.0.1:端口/`。端口会变化，不能靠收藏上一次的地址启动。**GitHub Pages 只展示色样与安装说明，不接收图片。**

## 2. 先选一张代表稿试转

1. 在 **Upload Image** 拖入一张含品牌色、渐变或暗部细节的 RGB 图。支持 JPG、JPEG、PNG、TIFF、TIF、WebP。工具会把透明区域铺在白底上。多图一次提交的整个请求限制为 600 MiB，含自定义配置和表单数据。
2. 在 **ICC Profile** 选择目标印刷条件。有印厂文件时点 **Custom Profile**，选中对应的 CMYK `.icc` 或 `.icm`。
3. 在 **Source RGB Profile** 指定原稿的 RGB 色彩空间。选用自己的 RGB 文件时点 **Custom sRGB**。程序按这里选择的源配置执行转换，不会根据每张原稿的内嵌配置自动切换。不同源色彩空间请分批处理。
4. 在 **Output Settings** 选好输出格式。首次建议保留 1×。点击 **Convert RGB to CMYK**。
5. 检查结果里的 ICC 信息，打开输出文件和预览。确认样稿后，再拖入同一批的其他文件。

## 3. 默认值与调整

| 选项 | 默认值 | 如何判断 |
| --- | --- | --- |
| 源 RGB | sRGB v4 ICC Preference | 核对原稿色彩空间，不要把 Adobe RGB 稿件当作 sRGB |
| 目标 CMYK | Coated Fogra39L_300% | 以印厂、纸张和实际生产条件为准 |
| 渲染意图 | Relative Colorimetric · 相对比色 | 需要时对照其他意图试转同一张图 |
| 抖动 | 开启 | 处理渐变时可保留；要比较纯色的通道数值请关闭 |
| 输出 | TIFF · 1× | 2×、4× 是重采样放大，不会恢复原图中没有的细节 |

默认预设使用 `profiles/source_rgb/presets/sRGB_v4_ICC_preference.icc` 和 `profiles/presets/Coated_Fogra39L_VIGC_300.icc`。预设名称并不保证文件可用。若看到通用转换、缺少源 ICC 或 ICC 加载失败提示，先检查实际文件与色彩空间。

## 4. 找到输出文件

例如导入 `poster.png`，默认生成以下结果。遇到重名时，文件名可能追加编号。

| 路径 | 内容 |
| --- | --- |
| `RGB_Input/poster.png` | 导入的原始文件 |
| `Original_Backup/poster.png` | 转换前的备份 |
| `CMYK_Output/poster_CMYK.tif` | 默认 CMYK TIFF；也可选 CMYK JPG |
| `Preview_Report/poster_preview.jpg` | 左侧 RGB 原图，右侧 CMYK 转回屏幕显示的预览 |
| `convert_report.csv` | 本批次的处理状态、路径、颜色风险和错误信息 |
| `logs/` | 按运行时间记录的日志 |

**注意**：选择 PNG 时，文件名虽然仍有 `_CMYK`，实际保存的是 RGB 预览。原稿已经是 CMYK 时工具跳过重新分色，请勿用这个流程替换已有 CMYK 图的印刷条件。

## 5. 常见问题

**报告中的“需要人工检查”代表失败吗？**
不是。这是高饱和颜色筛查，不是精确的色域检测。请检查鲜艳颜色、品牌色和渐变，再按印厂要求打样。

**为什么和在线色样的百分比不完全一样？**
示例固定使用 sRGB v4 ICC Preference、相对比色、1× 和关闭抖动。更换源配置、目标配置或开启抖动都可能改变结果。示例按 8 位通道值除以 255 后换算为百分比。

**之前的报告在哪里？**
`convert_report.csv` 每批都会重新写入，跨批留档请先另存。工具目录可能已有示例和历史结果，请按文件名和时间确认本次输出。

**如何结束运行？**
在终端按 **Ctrl+C**。关闭浏览器标签页不会停止 Python 服务。请保管好导入文件、原稿备份、自定义 ICC 和日志。
