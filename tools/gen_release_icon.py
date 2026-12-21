"""生成发布用应用图标 应用图标.png（1024x1024，透明四角圆形蓝底，与 launcher 图标同一设计）。"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BLUE = "#0091FF"
WHITE = "#FFFFFF"


def app_icon(size):
    scale = 4
    side = size * scale
    image = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.ellipse((2 * scale, 2 * scale, side - 2 * scale - 1, side - 2 * scale - 1), fill=BLUE)
    points = [(0.22, 0.70), (0.39, 0.50), (0.53, 0.60), (0.78, 0.30)]
    points = [(int(x * side), int(y * side)) for x, y in points]
    draw.line(points, fill=WHITE, width=max(4, int(side * 0.065)), joint="curve")
    r = int(side * 0.065)
    x, y = points[-1]
    draw.ellipse((x - r, y - r, x + r, y + r), fill=WHITE)
    draw.line((int(side * .18), int(side * .83), int(side * .82), int(side * .83)),
              fill=(255, 255, 255, 90), width=max(2, int(side * .015)))
    return image.resize((size, size), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist" / "应用图标.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    app_icon(1024).save(out)
    print(out)