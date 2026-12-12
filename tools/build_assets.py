"""Build the Sítio Belo WebP images, social preview and technical sheet."""
from pathlib import Path
from shutil import copyfile

from PIL import Image, ImageChops, ImageFilter, ImageOps

SOURCE = Path("/workspace/renders-projeto")
DRAWINGS = SOURCE / "desenhos_tecnicos"
OUT = Path(__file__).resolve().parents[1] / "assets"
STAGE = (1920, 1080)
LANCZOS = Image.Resampling.LANCZOS
RENDERS = {
    "r01_aerea_diurna": "render_08_diurno_vista_geral.jpg",
    "r02_aerea_golden": "v3_amargosa/v3_04_vista_aerea_implantacao.png",
    "r03_fachada_golden": "v3_amargosa/v3_01_fachada_principal_amargosa.png",
    "r04_varanda_golden": "v3_amargosa/v3_02_varanda_social_golden_hour.png",
    "r05_piscina_entardecer": "v3_amargosa/v3_03_piscina_lazer_entardecer.png",
    "r06_piscina_varanda_golden": "v2_realismo/render_05_piscina_para_varanda.jpg",
    "r07_piscina_varanda_noite": "v2_noturno/render_05_noturno_piscina_para_varanda.jpg",
    "r08_lounge_noite": "v2_noturno/render_02_noturno_lounge_fogo_de_chao.jpg",
    "r09_jardim_entorno": "v3_amargosa/v3_05_perspectiva_jardim_entorno.png",
    "r10_aerea_noite": "v2_noturno/render_07_noturno_vista_aerea_baixa.jpg",
}
SHEETS = {
    "01_planta_implantacao": "01_planta",
    "02_elevacao_frontal": "02_elevacao_frontal",
    "03_elevacao_lateral": "03_elevacao_lateral",
    "04_elevacao_posterior": "04_elevacao_posterior",
    "05_prancha_tecnica_sitio_belo": "05_prancha_completa",
}


def grade(image):
    lut = []
    for warmth in (2, 0, -3):
        for value in range(256):
            x = value / 255
            curve = 24 * x * (1 - x) * (2 * x - 1)
            lut.append(min(255, round(value + curve + warmth * x**3)))
    mask = Image.radial_gradient("L").point(lambda v: round(255 - 12 * (v / 255)**2))
    mask = mask.resize(STAGE, Image.Resampling.BILINEAR)
    return ImageChops.multiply(image.point(lut), mask.convert("RGB"))


def save_pair(image, name):
    path = OUT / (name + ".webp")
    image.save(path, quality=82)
    thumb = image.resize((640, round(640 * image.height / image.width)), LANCZOS)
    thumb.save(OUT / "thumbs" / path.name, quality=78)


def main():
    (OUT / "thumbs").mkdir(parents=True, exist_ok=True)
    for name, source in RENDERS.items():
        with Image.open(SOURCE / source) as original:
            image = ImageOps.fit(original.convert("RGB"), STAGE, LANCZOS)
        if name.startswith("r01"):
            image = image.filter(ImageFilter.UnsharpMask(1, 55, 3))
        image = grade(image)
        save_pair(image, name)
        if name.startswith("r02"):
            cover = ImageOps.fit(image, (1200, 630), LANCZOS)
            cover.save(OUT / "og_cover.jpg", quality=87, optimize=True)

    for source, name in SHEETS.items():
        with Image.open(DRAWINGS / (source + "_dark.png")) as original:
            image = original.convert("RGB")
        if source[:2] in ("01", "02"):
            padded = ImageOps.pad(image, STAGE, LANCZOS, color=image.getpixel((0, 0)))
            save_pair(padded, "d" + source)
        if image.width > 2000:
            image = image.resize((2000, round(2000 * image.height / image.width)), LANCZOS)
        save_pair(image, "prancha_" + name)

    pdf = "prancha_tecnica_sitio_belo.pdf"
    copyfile(DRAWINGS / ("05_" + pdf), OUT / pdf)
    total = 0
    for path in sorted(OUT.rglob("*")):
        if path.is_file():
            size = path.stat().st_size
            print(f"{size / 1024:8.1f} KiB  {path.relative_to(OUT)}")
            total += size
    print(f"Total {total / 1e6:.2f} MB")
    if total >= 12_000_000:
        raise SystemExit("Asset budget exceeded")


if __name__ == "__main__":
    main()
