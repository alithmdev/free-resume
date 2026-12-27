# Puts the pictures of film.mjs into one moving picture: python checks/film.py readme (docs/app.webp), or wide / upright with the path of ffmpeg (shots/film-wide.mp4).
import json, os, subprocess, sys
from PIL import Image
kind = sys.argv[1] if len(sys.argv) > 1 else 'readme'; L = json.load(open(f'shots/film-{kind}/times.json'))
if kind == 'readme':
    keep = []; last = 0
    for f, t in L:
        if not keep or t - last >= .078: keep.append((f, t)); last = t
    ims = [Image.open(f).convert('RGB').resize((880, 550), Image.LANCZOS) for f, _ in keep]; ms = [round((b[1] - a[1]) * 1000) for a, b in zip(keep, keep[1:])] + [1600]
    ims[0].save('docs/app.webp', save_all=True, append_images=ims[1:], duration=ms, loop=0, quality=58, method=4); print(len(ims), 'pictures', os.path.getsize('docs/app.webp') // 1024, 'KB', sum(ms) / 1000, 's')
else:
    w, h = {'wide': (1920, 1080), 'upright': (1080, 1920)}[kind]; out = f'shots/film-{kind}.mp4'; i = 0
    # Sixty pictures a second, each the newest one at that moment, so the time in the film is the real time.
    p = subprocess.Popen([sys.argv[2], '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-vf', f'scale={w}:{h}:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    for k in range(int((L[-1][1] - L[0][1] + 1.6) * 60)):
        while i + 1 < len(L) and L[i + 1][1] <= L[0][1] + k / 60: i += 1
        p.stdin.write(open(L[i][0], 'rb').read())
    p.stdin.close(); assert p.wait() == 0; print(out, os.path.getsize(out) // 1024, 'KB')
