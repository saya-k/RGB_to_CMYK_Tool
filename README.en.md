# RGB → CMYK Studio

**Local, ICC-based batch conversion for print designers.** Use a browser interface on your own computer to convert artwork, compare previews and review a batch report.

[**Convert in browser →**](https://saya-k.github.io/RGB_to_CMYK_Tool/convert/) · [Download ZIP](https://github.com/saya-k/RGB_to_CMYK_Tool/archive/refs/heads/main.zip) · [简体中文](./README.md)

## Browser edition

No installation required. Select artwork and the source and destination profiles, then download CMYK TIFF or JPEG files and a CSV report. Your artwork and custom ICC files stay in the browser. Limit: 20 files per batch, 64 MiB per file and 24 megapixels per output. Save results before closing the tab.

Both editions use the same image-processing code and Little CMS. For pixel comparisons, use the same profiles, size and intent, disable randomized dithering, and compare decoded TIFF pixels. Codec versions can also affect output.

## Desktop edition

Install Python 3.10 or newer and extract the project into a writable folder. From the project root, run:

```sh
python -m pip install -r requirements.txt
python src/web_app.py
```

On Windows you can also double-click **打开网页转换CMYK.bat**. The launcher tries to install Pillow if it is missing. The browser connects to a local server at `127.0.0.1` on an automatically selected port. If no tab opens, copy the URL from the terminal. Stop the server with **Ctrl+C**.

## Prepare a print job

1. Drop JPEG, PNG, TIFF or WebP files into **Upload Image**. Transparency is flattened over white.
2. Set **Source RGB Profile** to match the artwork. Under **ICC Profile**, choose the output profile for your press and paper, or select **Custom Profile** to load a printer-supplied ICC or ICM file.
3. Choose **TIFF** (lossless LZW) or **JPG** (lossy) for CMYK output. **PNG is RGB only**, regardless of the filename suffix.
4. Select **Convert RGB to CMYK**. Check the reported ICC profile, inspect the side-by-side previews and open the output in a color-managed application.

With an active output profile the tool embeds it in TIFF and JPG files. If profile setup fails, the tool can fall back to generic conversion. Check this before sending work to print. Already-CMYK files skip reseparation. This is not a CMYK-to-CMYK profile converter.

## What changes with the profile?

Here are the measured channel percentages for RGB `#101828` using sRGB v4 ICC Preference, relative colorimetric intent and dithering off:

| Destination | C | M | Y | K |
| --- | ---: | ---: | ---: | ---: |
| Coated Fogra39L 300% | 74.9% | 56.9% | 27.8% | 86.7% |
| Coated Fogra39L 260% | 72.2% | 53.7% | 23.9% | 87.5% |

The percentages in the profile names describe ink limits, not the ink coverage of every swatch.

## Publishing updates

GitHub Pages serves the root of main. The browser reads the shared conversion code, profile definitions and defaults from src/ and the selected ICC files from profiles/. Commit compatible changes to main and refresh after Pages deploys. Desktop-only UI, dependencies and new file types need separate browser integration in convert/.

## Desktop output and review

- `CMYK_Output/` — converted files. TIFF is the default.
- `Preview_Report/` — original RGB and CMYK preview side by side.
- `convert_report.csv` — paths, status, high-saturation flags and errors. Save a copy before processing the next batch.
- `RGB_Input/`, `Original_Backup/` and `logs/` — imported files, backups and logs.

A saturation flag is a review prompt, not a gamut measurement. A screen preview does not replace a physical proof. Keep client artwork and reports out of public commits. Check the applicable terms for third-party profiles and assets before redistribution.
