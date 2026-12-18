#!/bin/sh
# تجهيز نسخة جديدة: ياخد رقم النسخة، يعمل مجلد b/vNNN بملفات الكود، ويظبط index.html و sw.js و version.json
set -e
V="$1"
[ -n "$V" ] || { echo "usage: ./build.sh v248"; exit 1; }
mkdir -p "b/$V"
for f in core.js views.js hisxlsx.js backup.js styles.css; do cp "$f" "b/$V/$f"; done
# الخطوط بتتقرا من المسار الأصلي مش من مجلد النسخة
sed -i "s#url(fonts/#url(../fonts/#g" "b/$V/styles.css"
python3 - "$V" <<'PY'
import sys, re
V = sys.argv[1]
h = open('index.html', encoding='utf-8').read()
h = re.sub(r'<meta name="build" content="[^"]*">', f'<meta name="build" content="{V}">', h)
h = re.sub(r'(<span id="verBuild">)[^<]*(</span>)', r'\g<1>' + V + r'\g<2>', h)
h = re.sub(r'(<link rel="stylesheet" href=")[^"]*(")', r'\g<1>b/' + V + r'/styles.css\g<2>', h, count=1)
for f in ('core.js', 'hisxlsx.js', 'backup.js', 'views.js'):
    h = re.sub(r'<script src="[^"]*' + re.escape(f) + r'"></script>',
               f'<script src="b/{V}/{f}"></script>', h, count=1)
open('index.html', 'w', encoding='utf-8').write(h)
s = open('sw.js', encoding='utf-8').read()
s = re.sub(r"const CACHE = '[^']*';", f"const CACHE = 'masarifi-{V}';", s)
s = re.sub(r"const CORE = \[[^\]]*\];",
           "const CORE = ['./', 'index.html', 'b/{v}/styles.css', 'b/{v}/core.js', 'b/{v}/views.js', 'b/{v}/backup.js', 'b/{v}/hisxlsx.js', 'template.xlsx', 'manifest.webmanifest',\n"
           "  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/splash-mark.png',\n"
           "  'fonts/cairo-400-ar.woff2', 'fonts/cairo-400-lat.woff2', 'fonts/cairo-600-ar.woff2', 'fonts/cairo-600-lat.woff2',\n"
           "  'fonts/cairo-700-ar.woff2', 'fonts/cairo-700-lat.woff2', 'fonts/cairo-800-ar.woff2', 'fonts/cairo-800-lat.woff2',\n"
           "  'fonts/alex-400-ar.woff2', 'fonts/alex-400-lat.woff2', 'fonts/alex-600-ar.woff2', 'fonts/alex-600-lat.woff2',\n"
           "  'fonts/alex-700-ar.woff2', 'fonts/alex-700-lat.woff2', 'fonts/alex-800-ar.woff2', 'fonts/alex-800-lat.woff2',\n"
           "  'fonts/alex-900-ar.woff2', 'fonts/alex-900-lat.woff2'];".replace('{v}', V), s, count=1, flags=re.S)
open('sw.js', 'w', encoding='utf-8').write(s)
open('version.json', 'w', encoding='utf-8').write('{"build": "' + V + '"}')
print('built', V)
PY
ls -d b/*/ | grep -v "b/$V/" | xargs -r rm -rf
