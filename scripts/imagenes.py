"""Prepara las capturas del portafolio: las recorta a 16:10, las reduce y las
guarda en WebP en public/img. Las apps pensadas para el móvil se ponen sobre
un fondo difuminado de su propia captura, centradas como una pantalla.

Uso: python scripts/imagenes.py
"""
import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "public", "img")
W, H = 1200, 750

# salida: (origen, móvil)
SOURCES = {
    "ponteben": (os.path.join(ROOT, ".shots", "ponteben.png"), False),
    # Con datos ficticios (API simulada en el navegador): nada de pacientes reales.
    "ponteben-admin": (os.path.join(ROOT, ".shots", "ponte-m-admin.png"), True),
    "ponteben-agenda": (os.path.join(ROOT, ".shots", "ponte-m-agenda.png"), True),
    "ponteben-portal": (os.path.join(ROOT, ".shots", "ponte-m-reservar.png"), True),
    # Adaptador ELM327 simulado en el navegador (la app real es de escritorio, Electron).
    "obd-dashboard": (os.path.join(ROOT, ".shots", "obd-dashboard.png"), False),
    "obd-live": (os.path.join(ROOT, ".shots", "obd-live.png"), False),
    "obd-dtc": (os.path.join(ROOT, ".shots", "obd-dtc.png"), False),
    # Panel Titan Gym (frontal del equipo) sobre la Gym API simulada con datos ficticios.
    "gym-panel": (os.path.join(ROOT, ".shots", "gym-dashboard.png"), False),
    "gym-actividades": (os.path.join(ROOT, ".shots", "gym-actividades.png"), False),
    "gym-socios": (os.path.join(ROOT, ".shots", "gym-usuarios.png"), False),
    "familia-panel": (os.path.join(ROOT, ".shots", "familia_panel.png"), False),
    "familia-incidencia": (os.path.join(ROOT, ".shots", "familia_incidencia.png"), False),
    "lumen-dashboard": (r"D:\lumen-cinema\docs\capturas\dashboard.png", False),
    "lumen-taquilla": (r"D:\lumen-cinema\docs\capturas\taquilla.png", False),
    "lumen-caja": (r"D:\lumen-cinema\docs\capturas\caja.png", False),
    "entrevista": (os.path.join(ROOT, ".shots", "entrevista_card.png"), True),
    "parlare": (os.path.join(ROOT, ".shots", "parlare_m.png"), True),
    "abyss-superficie": (r"D:\Godot\project-abyss\tests\out\04_superficie.png", False),
    "abyss-pecio": (r"D:\Godot\project-abyss\tests\out\09_pecio.png", False),
    "abyss-isla": (r"D:\Godot\project-abyss\tests\out\15_isla_desde_mar.png", False),
    "abyss-doradas": (r"D:\Godot\project-abyss\tests\out\07_doradas.png", False),
    "meigas-cruceiro": (r"D:\Godot\terra-de-meigas\docs\shots\acto3_eume_1_cruceiro.png", False),
    "meigas-acropole": (r"D:\Godot\terra-de-meigas\docs\shots\barona_6_acropole.png", False),
    "meigas-guerreiro": (r"D:\Godot\terra-de-meigas\docs\shots\equipo_0.png", False),
}


def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    r = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def phone(im: Image.Image) -> Image.Image:
    bg = cover(im, W, H).filter(ImageFilter.GaussianBlur(28))
    bg = Image.blend(bg, Image.new("RGB", (W, H), (12, 14, 22)), 0.55)
    sh = H - 60
    sw = round(im.width * sh / im.height)
    screen = im.resize((sw, sh), Image.LANCZOS)
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw - 1, sh - 1), radius=28, fill=255)
    bg.paste(screen, ((W - sw) // 2, 30), mask)
    return bg


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for name, (src, mobile) in SOURCES.items():
        if not os.path.exists(src):
            print("falta", src)
            continue
        im = Image.open(src).convert("RGB")
        out = phone(im) if mobile else cover(im, W, H)
        out.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=82, method=6)
        print("hecho", name)


if __name__ == "__main__":
    main()
