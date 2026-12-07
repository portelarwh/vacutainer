#!/usr/bin/env python3
# Gera os ícones do app Linha no celular a partir de CELULAR/icones/logo-original.jpg (logo enviada pelo responsável, 07/12/2026).
# Uso: python3 scripts/celular-icones.py   (precisa de Pillow; só se a logo mudar, as imagens geradas ficam no Git)
# Saídas em CELULAR/icones/: icone-192.png e icone-512.png (cantos transparentes), icone-maskable-512.png (Android, tela cheia com folga),
# icone-apple-180.png (iPhone, sem transparência) e logo-128.png (cabeçalho do app e favicon, embutido no linha.html como data URI).
from pathlib import Path
from collections import deque
from PIL import Image, ImageFilter

pasta = Path(__file__).resolve().parent.parent / 'CELULAR' / 'icones'
img = Image.open(pasta / 'logo-original.jpg').convert('RGB')
W = img.width

# cantos brancos do JPEG viram transparentes: preenche a partir dos 4 cantos o que é quase branco e liga por vizinhança
def branco(p): return p[0] > 225 and p[1] > 225 and p[2] > 225
px = img.load(); mascara = Image.new('L', img.size, 255); m = mascara.load(); vis = bytearray(W * W)
fila = deque()
for x, y in [(0, 0), (W - 1, 0), (0, W - 1), (W - 1, W - 1)]: fila.append((x, y)); vis[y * W + x] = 1
while fila:
    x, y = fila.popleft()
    if not branco(px[x, y]): continue
    m[x, y] = 0
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        a, b = x + dx, y + dy
        if 0 <= a < W and 0 <= b < W and not vis[b * W + a]: vis[b * W + a] = 1; fila.append((a, b))
# a borda do recorte engole o halo claro do JPEG: encolhe 3 px e suaviza
mascara = mascara.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.2))
com_alfa = img.copy(); com_alfa.putalpha(mascara)

def tam(im, n): return im.resize((n, n), Image.LANCZOS)
for n in (192, 512): tam(com_alfa, n).save(pasta / f'icone-{n}.png', optimize=True)

# versão tela cheia: corta 6% de cada lado (sai o canto branco) para o iPhone e o Android aplicarem a própria máscara
c = int(W * 0.06); cheia = img.crop((c, c, W - c, W - c))
tam(cheia, 180).save(pasta / 'icone-apple-180.png', optimize=True)
# maskable: fundo degradê tirado das laterais da própria imagem (sem o brilho da tampa) e o logo a 76% no centro (zona segura de 80%)
lado = tam(cheia, 512); l = lado.crop((2, 0, 8, 512)).resize((1, 512), Image.BOX); r = lado.crop((504, 0, 510, 512)).resize((1, 512), Image.BOX)
col = Image.blend(l, r, 0.5).filter(ImageFilter.GaussianBlur(6)); fundo = col.resize((512, 512), Image.NEAREST)
frente = tam(cheia, int(512 * 0.76))
fundo.paste(frente, ((512 - frente.width) // 2, (512 - frente.height) // 2)); fundo.save(pasta / 'icone-maskable-512.png', optimize=True)

# logo pequena do cabeçalho: 128 px, paleta reduzida para ficar leve dentro do HTML
pq = tam(com_alfa, 128).quantize(colors=128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
pq.save(pasta / 'logo-128.png', optimize=True)
for f in sorted(pasta.glob('*.png')): print(f.name, f.stat().st_size, 'bytes')
