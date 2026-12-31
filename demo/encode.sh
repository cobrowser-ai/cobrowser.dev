#!/bin/bash
# Makes the homepage's files out of the recording: docs/demo.mp4, its still
# docs/demo.jpg, and docs/demo.js with when each step starts.
set -euo pipefail
cd "$(dirname "$0")/.work"
python3 - <<'P'
import json
s = json.load(open('story.json')); f = s['frames']; k = s['scale']; end = s['t0'] + s['steps'][-1]['t']
first = max([i for i, g in enumerate(f) if g['t'] <= s['t0']] or [0]); f = [g for g in f[first:] if g['t'] < end]
with open('list.txt', 'w') as o:
    for i, g in enumerate(f):
        a = s['t0'] if i == 0 else g['t']; b = f[i + 1]['t'] if i + 1 < len(f) else end
        o.write(f"file 'frames/{g['name']}'\nduration {max(b - a, .001):.4f}\n")
    o.write(f"file 'frames/{f[-1]['name']}'\n")
W, H = 1300, 652  # the shot without the screen's edge outside Chrome
b = s['allow']; pc = lambda v, t: round(100 * v / t, 3)
json.dump({'allow': [pc(b['x'], W), pc(b['y'], H), pc(b['width'], W), pc(b['height'], H)], 'steps': {x['name']: x['t'] for x in s['steps']}}, open('demo.json', 'w'))
P
echo "window.DEMO = $(cat demo.json);" > ../../docs/demo.js
CROP=crop=1950:978:0:0
# The frames are JPEG, with other ranges than video has: without this, light grey plays as white.
COLOURS=scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709
TAGS="-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709"
ffmpeg -y -v error -f concat -safe 0 -i list.txt -vf "$CROP,fps=30,$COLOURS,format=yuv420p" $TAGS -c:v libx264 -preset slow -crf 23 -tune animation -movflags +faststart -an ../../docs/demo.mp4
ffmpeg -y -v error -i start.png -vf "$CROP" -q:v 2 ../../docs/demo.jpg
ls -l ../../docs/demo.*
