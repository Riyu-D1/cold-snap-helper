from PIL import Image, ImageDraw, ImageFont, ImageOps

W, H = 1280, 720
BG = "#0A0A0A"
SURFACE = "#111111"
INK = "#FAFAFA"
SECONDARY = "#A1A1AA"
MUTED = "#71717A"
AMBER = "#F59E0B"
HAIRLINE = (255, 255, 255, 20)

ROOT = "docs/screenshots"
source = Image.open(f"{ROOT}/rebuild-after/01-landing-1440px.png").convert("RGB")
street = source.crop((120, 540, 1320, 840))
street = ImageOps.fit(street, (1168, 292), method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img, "RGBA")

mono = lambda size: ImageFont.truetype("static/fonts/geist-mono-latin-500-normal.woff2", size)
sans = lambda size: ImageFont.truetype("static/fonts/geist-sans-latin-600-normal.woff2", size)
doto = lambda size: ImageFont.truetype("static/fonts/doto-latin-700-normal.woff2", size)

x = 56
y = 34
d.text((x, y), "SAMPLE  ·  HACKSTEAD WINTERFEST — WINTER CHECK-IN STRESS TEST", font=mono(15), fill=SECONDARY)

headline = sans(54)
d.text((x, 78), "The ice melts on Tuesday. She still", font=headline, fill=INK)
d.text((x, 136), "needs someone to knock on Friday.", font=headline, fill=INK)

d.text((x, 226), "1,000", font=doto(48), fill=INK)
d.text((x, 286), "SEEDED FREEZES", font=mono(13), fill=MUTED)
d.text((x + 205, 226), "DAY 5", font=doto(48), fill=INK)
d.text((x + 205, 286), "LAGGED CHECK AGAIN DAY", font=mono(13), fill=MUTED)

pill_x, pill_y, pill_w, pill_h = x, 332, 326, 52
d.rounded_rectangle((pill_x, pill_y, pill_x + pill_w, pill_y + pill_h), radius=26, fill=AMBER)
label = "BUILD THE CHECK-IN PLAN"
font = mono(15)
bbox = d.textbbox((0, 0), label, font=font)
d.text((pill_x + (pill_w - (bbox[2]-bbox[0]))/2, pill_y + 15), label, font=font, fill=BG)

sx, sy = 56, 400
mask = Image.new("L", street.size, 0)
md = ImageDraw.Draw(mask)
md.rounded_rectangle((0, 0, street.size[0], street.size[1]), radius=18, fill=255)
img.paste(street, (sx, sy), mask)
d.rounded_rectangle((sx, sy, sx + street.size[0], sy + street.size[1]), radius=18, outline=(255,255,255,28), width=1)
d.text((sx, 690), "PLANNING STRESS TEST · NOT A PREDICTION ABOUT ANY PERSON OR STREET", font=mono(11), fill=MUTED)

img.save(f"{ROOT}/12-devpost-thumbnail.jpg", quality=92)
print(f"{ROOT}/12-devpost-thumbnail.jpg")
