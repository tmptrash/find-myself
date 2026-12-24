#
# Encodes the game's compact pictures as AVIF (called by avif.js: npm run
# compact, npm run ready-kit). Needs Python 3 with Pillow 11.3 or newer
# (pip install pillow).
#
# Reads a JSON list of jobs from stdin: `src` a lossless picture, `out` the
# file to write, `quality` its colours' (0..100), `alpha` its alpha channel's
# quantizer (0 lossless .. 63), `full` its colours at their full resolution
# (4:4:4, for hairlines). Prints the written files' sizes as a JSON list.
#
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

SPEED = 3
WORKERS = 6


def encode(job):
    picture = Image.open(job['src']).convert('RGBA')
    alpha = {'a:end-usage': 'q', 'a:cq-level': str(job['alpha'])}
    sampling = '4:4:4' if job['full'] else '4:2:0'
    picture.save(job['out'], 'AVIF', quality=job['quality'], speed=SPEED, subsampling=sampling, advanced=alpha)
    return os.path.getsize(job['out'])


if __name__ == '__main__':
    with ProcessPoolExecutor(WORKERS) as pool:
        json.dump(list(pool.map(encode, json.load(sys.stdin))), sys.stdout)
