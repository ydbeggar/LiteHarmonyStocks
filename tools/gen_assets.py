from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json

ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = Path(r"C:/Users/Administrator/Documents/轻鸿蒙开发")
FONT_PATH = WORKSPACE / "apple-watchos-design/assets/fonts/SourceHanSansSC/SourceHanSansSC-Regular.otf"
BLUE = "#0091FF"
WHITE = "#FFFFFF"
RED = "#FF4245"
GREEN = "#30D158"
GREY = "#8C8C8C"
CARD = "#141416"
BORDER = "#2C2C2E"


def font(size):
    return ImageFont.truetype(str(FONT_PATH), size)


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
    draw.line((int(side * .18), int(side * .83), int(side * .82), int(side * .83)), fill=(255, 255, 255, 90), width=max(2, int(side * .015)))
    return image.resize((size, size), Image.Resampling.LANCZOS)


def save_icon(name, size):
    image = app_icon(size)
    image.save(ROOT / "AppScope/res/media" / name)
    if name == "app_icon.png":
        image.save(ROOT / "entry/src/main/resources/base/media/icon.png")
    if size == 92:
        image.save(ROOT / "entry/src/main/resources/base/media/icon_small.png")


save_icon("app_icon.png", 92)
save_icon("app_icon_80.png", 80)
save_icon("icon_small.png", 92)


def line_icon(name, kind):
    image = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    if kind == "back":
        draw.line([(49, 20), (31, 40), (49, 60)], fill=WHITE, width=6, joint="curve")
    elif kind == "plus":
        draw.line((19, 40, 61, 40), fill=WHITE, width=7)
        draw.line((40, 19, 40, 61), fill=WHITE, width=7)
    else:
        for y, knob in [(22, 30), (40, 52), (58, 27)]:
            draw.line((14, y, 66, y), fill=WHITE, width=5)
            draw.ellipse((knob - 8, y - 8, knob + 8, y + 8), fill=WHITE)
    image.save(ROOT / "entry/src/main/js/MainAbility/common" / name)


line_icon("ic_back.png", "back")
line_icon("ic_plus.png", "plus")
line_icon("ic_settings.png", "settings")


def text(draw, xy, value, size, fill=WHITE, anchor="la", width=None):
    draw.text(xy, value, font=font(size), fill=fill, anchor=anchor)


def disc(draw, cx, cy):
    draw.ellipse((cx - 35, cy - 35, cx + 35, cy + 35), fill=CARD, outline=BORDER, width=1)


def nav(draw, title):
    disc(draw, 63, 63)
    draw.line([(73, 48), (53, 63), (73, 78)], fill=WHITE, width=5, joint="curve")
    text(draw, (204, 31), title, 38, anchor="ma")


def header(draw, title):
    text(draw, (28, 28), title, 38)
    disc(draw, 345, 63)
    draw.line((328, 63, 362, 63), fill=WHITE, width=5)
    draw.line((345, 46, 345, 80), fill=WHITE, width=5)


def card(draw, y, symbol, name, price, change, color):
    draw.rounded_rectangle((16, y, 392, y + 104), radius=24, fill=CARD, outline=BORDER, width=1)
    text(draw, (36, y + 12), symbol, 32)
    text(draw, (36, y + 59), name, 23, GREY)
    text(draw, (352, y + 12), price, 32, anchor="ra")
    text(draw, (352, y + 57), change, 26, color, anchor="ra")


def quote_fields(raw):
    return raw.decode("gbk", errors="replace").split("~")


nvda = quote_fields((WORKSPACE / "_nvda_tencent_quote.txt").read_bytes())
batch = (WORKSPACE / "_watchlist_tencent_quote.txt").read_bytes()
records = {}
for line in batch.splitlines():
    line = line.decode("gbk", errors="replace")
    marker = line.split('="', 1)[0].replace("v_us", "")
    payload = line.split('="', 1)[1].rsplit('";', 1)[0]
    records[marker] = payload.split("~")

frames = []


def home_frame():
    image = Image.new("RGB", (408, 480), "black")
    draw = ImageDraw.Draw(image)
    header(draw, "轻鸿股票")
    for y, symbol in [(104, "NVDA"), (216, "AAPL")]:
        q = records[symbol]
        card(draw, y, symbol, {"NVDA": "英伟达", "AAPL": "苹果"}[symbol], q[3], "+" + q[32] + "%", RED)
    q = records["TSLA"]
    card(draw, 328, "TSLA", "特斯拉", q[3], "+" + q[32] + "%", RED)
    draw.rectangle((0, 372, 408, 480), fill="black")
    text(draw, (147, 397), "21:35:00 已更新", 23, GREY, anchor="ma")
    disc(draw, 345, 417)
    mask = Image.open(ROOT / "entry/src/main/js/MainAbility/common/ic_settings.png").resize((40, 40), Image.Resampling.LANCZOS)
    image.paste(mask, (325, 397), mask)
    return image


frames.append(home_frame())


def detail_frame():
    image = Image.new("RGB", (408, 480), "black")
    draw = ImageDraw.Draw(image)
    nav(draw, "NVDA")
    text(draw, (28, 116), nvda[3], 66)
    text(draw, (380, 152), "USD", 23, GREY, anchor="ra")
    text(draw, (28, 198), "+" + nvda[31] + " (+" + nvda[32] + "%)", 32, RED)
    data = json.loads((WORKSPACE / "_nvda_tencent_usminute.json").read_text(encoding="utf-8"))
    lines = data["data"]["usNVDA"]["data"]["data"]
    prices = [float(line.split()[1]) for line in lines]
    samples = [prices[round(i * (len(prices) - 1) / 31)] for i in range(32)]
    lo, hi = min(prices), max(prices)
    points = []
    for i, value in enumerate(samples):
        x = 28 + i * 352 / 31
        y = 384 - (value - lo) / (hi - lo) * 126
        points.append((x, y))
    for index, y in [(prices.index(lo), 384), (prices.index(hi), 258)]:
        point = round(index * 31 / (len(prices) - 1))
        points[point] = (28 + point * 352 / 31, y)
    draw.line(points, fill=RED, width=4, joint="curve")
    x, y = points[-1]
    draw.ellipse((x - 7, y - 7, x + 7, y + 7), fill=WHITE, outline=RED, width=2)
    text(draw, (204, 398), "延迟行情 · 12-18 16:00 ET", 23, GREY, anchor="ma")
    for i in range(3):
        x = 178 if i == 0 else 204 + (i - 1) * 26
        w = 18 if i == 0 else 8
        draw.rounded_rectangle((x, 440, x + w, 448), radius=4, fill=WHITE if i == 0 else GREY)
    return image


frames.append(detail_frame())


def settings_frame():
    image = Image.new("RGB", (408, 480), "black")
    draw = ImageDraw.Draw(image)
    nav(draw, "配色设置")
    for y, title, mark, border, bg, up, down in [
        (128, "红涨绿跌", "已选", BLUE, "#1C1C1E", RED, GREEN),
        (248, "绿涨红跌", "", BORDER, CARD, GREEN, RED),
    ]:
        draw.rounded_rectangle((28, y, 380, y + 104), radius=24, fill=bg, outline=border, width=2)
        text(draw, (52, y + 10), title, 32)
        text(draw, (328, y + 16), mark, 23, BLUE, anchor="ra")
        text(draw, (52, y + 59), "＋ 上涨", 26, up)
        text(draw, (216, y + 59), "－ 下跌", 26, down)
    text(draw, (204, 374), "每 15 秒前台自动刷新", 23, GREY, anchor="ma")
    text(draw, (204, 403), "退出后停止 · 设置本地保存", 23, GREY, anchor="ma")
    return image


frames.append(settings_frame())
board = Image.new("RGB", (1320, 570), "#0B0B0D")
draw = ImageDraw.Draw(board)
for i, (label, frame) in enumerate(zip(["01  自选股", "02  分时详情", "03  配色设置"], frames)):
    x = 24 + i * 444
    text(draw, (x + 28, 16), label, 26, WHITE)
    board.paste(frame, (x, 60))
text(draw, (660, 540), "真实接口样本 · 报价时间 2026-12-18 16:00 ET · 行情可能延迟", 22, GREY, anchor="ma")
board.save(ROOT / "frames" / "preview.png")
icon_board = Image.new("RGB", (360, 170), "#000000")
icon_draw = ImageDraw.Draw(icon_board)
text(icon_draw, (24, 16), "圆形预裁切应用图标", 26)
icon_board.paste(app_icon(92), (24, 58), app_icon(92))
icon_board.paste(app_icon(80), (174, 73), app_icon(80))
icon_board.paste(app_icon(52), (284, 87), app_icon(52))
icon_board.save(ROOT / "frames" / "app-icon-preview.png")
print("Generated icons and frames/preview.png")
