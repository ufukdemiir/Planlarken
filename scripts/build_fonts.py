#!/usr/bin/env python3
"""
Baskı motorunun yazı tiplerini üretir.

Ekran önizlemesi (SVG), tarayıcıdan yazdırma, PDF ve PNG/JPEG çıktılarının
BİREBİR aynı görünmesi için hepsi aynı harf ölçülerini kullanır:
  * her yüz Latin + Türkçe alt kümesine indirilir,
  * kerning / ligatür tabloları atılır (PDF motoru bunları uygulamaz),
  * ekran için .woff2, PDF'e gömmek için .ttf yazılır,
  * harf genişlikleri metrics.json'a kaydedilir (yerleşim motoru bunu kullanır).

Kullanım:
  mkdir /tmp/fontsrc && cd /tmp/fontsrc
  for p in inter playfair-display caveat jetbrains-mono oswald; do
    npm pack @expo-google-fonts/$p
  done
  for f in *.tgz; do mkdir -p ${f%.tgz} && tar -xzf $f -C ${f%.tgz}; done
  pip install fonttools brotli
  python3 scripts/build_fonts.py /tmp/fontsrc
"""
import json
import pathlib
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "print" / "fonts"

# kimlik → (kaynak dosya adı, yeni aile adı)
FACES = {
    "inter-400": ("Inter_400Regular.ttf", "PLK Sans"),
    "inter-600": ("Inter_600SemiBold.ttf", "PLK Sans"),
    "inter-700": ("Inter_700Bold.ttf", "PLK Sans"),
    # Playfair Display "Reserved Font Name" taşıdığı için değiştirilmiş kopya yeniden adlandırılır
    "serif-400": ("PlayfairDisplay_400Regular.ttf", "PLK Serif"),
    "serif-700": ("PlayfairDisplay_700Bold.ttf", "PLK Serif"),
    "hand-400": ("Caveat_400Regular.ttf", "PLK Hand"),
    "hand-700": ("Caveat_700Bold.ttf", "PLK Hand"),
    "mono-400": ("JetBrainsMono_400Regular.ttf", "PLK Mono"),
    "mono-700": ("JetBrainsMono_700Bold.ttf", "PLK Mono"),
    "cond-400": ("Oswald_400Regular.ttf", "PLK Condensed"),
    "cond-700": ("Oswald_700Bold.ttf", "PLK Condensed"),
}

UNICODES = (
    "U+0020-007E,U+00A0-00FF,U+0100-017F,U+0218-021B,U+02BC,U+02C6-02DD,"
    "U+2010-2027,U+2030,U+2039-203A,U+20AC,U+20BA,U+2122,U+2190-2193,U+2212,U+25CF,U+2713-2714"
)


def lining_figures(font):
    """Eski stil rakamlı yazı tiplerinde (Playfair) rakamları düz hizalı yapar."""
    if "GSUB" not in font:
        return
    gsub = font["GSUB"].table
    lookups = set()
    for rec in gsub.FeatureList.FeatureRecord:
        if rec.FeatureTag == "lnum":
            lookups.update(rec.Feature.LookupListIndex)
    mapping = {}
    for index in sorted(lookups):
        for sub in gsub.LookupList.Lookup[index].SubTable:
            sub = getattr(sub, "ExtSubTable", sub)
            mapping.update(getattr(sub, "mapping", {}))
    for table in font["cmap"].tables:
        for code, glyph in list(table.cmap.items()):
            if chr(code).isdigit() and glyph in mapping:
                table.cmap[code] = mapping[glyph]


def rename(font, family, style):
    full = f"{family} {style}"
    values = {1: family, 2: style, 3: full, 4: full, 6: full.replace(" ", "-"), 16: family, 17: style}
    for record in font["name"].names:
        if record.nameID in values:
            record.string = values[record.nameID]


def main(src):
    src = pathlib.Path(src)
    OUT.mkdir(parents=True, exist_ok=True)
    metrics = {}
    for face, (filename, family) in FACES.items():
        matches = sorted(src.rglob(filename))
        if not matches:
            sys.exit(f"Bulunamadı: {filename}")
        font = TTFont(matches[0])
        lining_figures(font)

        options = subset.Options()
        options.layout_features = []
        options.hinting = False
        options.name_IDs = ["*"]
        options.name_languages = ["*"]
        options.notdef_outline = True
        options.drop_tables += ["GSUB", "GPOS", "kern", "GDEF", "DSIG"]
        subsetter = subset.Subsetter(options)
        subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
        subsetter.subset(font)
        rename(font, family, face.split("-")[1])

        font.save(OUT / f"{face}.ttf")
        font.flavor = "woff2"
        font.save(OUT / f"{face}.woff2")

        upm = font["head"].unitsPerEm
        hmtx = font["hmtx"]
        cmap = font.getBestCmap()
        widths = {str(code): round(hmtx[glyph][0] * 1000 / upm) for code, glyph in sorted(cmap.items())}
        os2 = font["OS/2"]
        metrics[face] = {
            "cap": round(getattr(os2, "sCapHeight", 700) * 1000 / upm),
            "asc": round(font["hhea"].ascent * 1000 / upm),
            "desc": round(-font["hhea"].descent * 1000 / upm),
            "w": widths,
        }
        print(f"{face:10s} {len(widths):4d} karakter  {(OUT / f'{face}.ttf').stat().st_size // 1024:4d} KB ttf  "
              f"{(OUT / f'{face}.woff2').stat().st_size // 1024:3d} KB woff2")

    (OUT / "metrics.json").write_text(json.dumps(metrics, separators=(",", ":")), encoding="utf-8")

    licenses = []
    for path in sorted(src.rglob("LICENSE_FONT")):
        text = path.read_text(encoding="utf-8")
        licenses.append(text.strip())
    (OUT / "OFL.txt").write_text(
        "Bu klasördeki yazı tipleri SIL Open Font License 1.1 ile dağıtılan yazı tiplerinin\n"
        "alt kümelenmiş ve yeniden adlandırılmış kopyalarıdır (Inter, Playfair Display, Caveat,\n"
        "JetBrains Mono, Oswald).\n\n" + "\n\n\n".join(licenses) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
