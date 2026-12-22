"""Browser-only I/O. Reuse the desktop image operations, replacing Pillow's missing _imagingcms."""
import sys
from pathlib import Path
sys.path.insert(0, '/app')
import convert_rgb_to_cmyk as core
from PIL import Image, ImageCms

icc = Path('/target.icc')

def apply(image, preview):
    mode = "RGB" if preview else "CMYK"
    pixels = separate(image.tobytes(), preview).to_py()
    return Image.frombytes(mode, image.size, bytes(pixels))

ImageCms.applyTransform = lambda image, _: apply(image, False)
core.cmyk_preview_to_rgb = lambda image, _: apply(image, True)

def convert(fmt, scale, dither):
    with Image.open('/input') as test:
        if test.format not in ('JPEG', 'PNG', 'TIFF', 'WEBP'):
            raise ValueError('此文件格式不受支持')
        if test.width * test.height * scale**2 > 24000000:
            raise ValueError('输出超过 2400 万像素，请降低放大倍数或使用桌面版')
        if test.mode == 'CMYK':
            raise ValueError('原图已是 CMYK，已跳过以免误换 ICC')
        # Same chroma upsampling as desktop libjpeg-turbo. Apply EXIF exactly once.
        if test.format == 'JPEG' and test.mode == 'RGB':
            rgba = Image.frombytes('RGBA', test.size, bytes(decode_jpeg().to_py()))
            image = rgba.convert('RGB')
            del rgba
            image.info.update(test.info)
            image = core.ImageOps.exif_transpose(image)
        else:
            image = core.open_image_for_processing(Path('/input'))
    with image as original:
        risky = core.detect_high_saturation_risk(original)
        result = core.convert_rgb_to_cmyk(original, True, dither)
        result = core.upscale_image(result, scale)
        core.save_output_image(result, Path('/result'), fmt, icc)
        core.make_preview(original, result, Path('/preview'), 'RGB / CMYK', icc)
        return [result.width, result.height, risky, original.mode]


def shared_settings():
    """Use the same preset registry and defaults as the desktop UI."""
    import json
    import source_rgb_profiles as rgb
    import icc_profiles as ink

    def options(rows):
        # Seven-channel CMYKOGV is not a four-channel CMYK destination.
        return [[row["filename"], row["name"].split("|")[0].strip()]
                for row in rows if row.get("filename")
                and row["id"] != "aptec_cmykogv_coated_linearctv_2025"]

    return json.dumps({
        "source": options(rgb.SOURCE_RGB_PROFILES),
        "target": options(ink.PRESET_PROFILES),
        "defaults": {
            "source": rgb.source_profile_by_id(rgb.DEFAULT_SOURCE_RGB_ID)["filename"],
            "target": ink.preset_by_id(ink.DEFAULT_PROFILE_ID)["filename"],
            "intent": rgb.rendering_intent_value(rgb.DEFAULT_RENDERING_INTENT),
            "fmt": rgb.DEFAULT_OUTPUT_FORMAT,
            "dither": rgb.DEFAULT_DITHERING,
        },
    })
