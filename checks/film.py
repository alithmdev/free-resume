# Puts the pictures of film.mjs into one moving picture. python checks/film.py
import json, os
from PIL import Image
L = json.load(open('shots/film/times.json')); keep = []; last = 0
for f, t in L:
    if not keep or t - last >= .062: keep.append((f, t)); last = t
ims = [Image.open(f).convert('RGB').resize((960, 600), Image.LANCZOS) for f, _ in keep]; ms = [round((b[1] - a[1]) * 1000) for a, b in zip(keep, keep[1:])] + [1600]
ims[0].save('docs/app.webp', save_all=True, append_images=ims[1:], duration=ms, loop=0, quality=62, method=4); print(len(ims), 'pictures', os.path.getsize('docs/app.webp') // 1024, 'KB', sum(ms) / 1000, 's')
W = Image.new('RGB', (960 * 2 + 10, 600 * 3 + 20))
for k, i in enumerate([8, len(ims) // 6, len(ims) // 4, len(ims) // 2, len(ims) * 3 // 4, len(ims) - 1]): W.paste(ims[i], ((k % 2) * 970, (k // 2) * 610))
W.save('shots/film.jpg', quality=85)
