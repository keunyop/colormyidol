"""Optional visual QA: python -m pip install --target .tools/pdf pymupdf==2.0"""
import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path('.tools/pdf').resolve()))
import pymupdf
from PIL import Image, ImageDraw

catalog = json.loads(Path('.data/studio/catalog.json').read_text(encoding='utf-8'))
examples = [next(p for p in catalog['pages'] if p['difficulty'] == 'Easy'),
            next(p for p in catalog['pages'] if p['difficulty'] == 'Medium'),
            next(p for p in catalog['pages'] if p['difficulty'] == 'Detailed')]
out = Path('test-results/pdf-review')
out.mkdir(parents=True, exist_ok=True)
sheet = Image.new('RGB', (1230, 1170), '#e9e5df')
draw = ImageDraw.Draw(sheet)
for col, artwork in enumerate(examples):
    for row, size in enumerate(('letter', 'a4')):
        pdf = Path('.data/studio') / artwork['id'] / artwork['asset_version'] / f'free-{size}.pdf'
        doc = pymupdf.open(pdf)
        pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(1, 1), alpha=False)
        destination = out / f'{artwork["slug"]}-{size}.png'
        pix.save(destination)
        img = Image.open(destination).convert('RGB')
        img.thumbnail((380, 525))
        x = col * 410 + (410 - img.width) // 2
        y = row * 585 + 38
        sheet.paste(img, (x, y))
        draw.text((col * 410 + 14, row * 585 + 12), f'{artwork["difficulty"]} / {artwork["style"]} / {size}', fill='#29262f')
        print(f'{pdf.name}: {doc[0].rect.width:.2f} x {doc[0].rect.height:.2f} points; {destination}')
sheet.save(out / 'contact-sheet.png')
