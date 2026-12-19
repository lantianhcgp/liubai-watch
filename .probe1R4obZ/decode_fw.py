import re, sys, codecs

src = open(sys.argv[1], encoding='utf-8').read()
# Extract C string literals after the buffer declaration
start = src.find('g_frameworkJSBuffer')
rest = src[start:]
lits = re.findall(r'"([^"\\]*(?:\\.[^"\\]*)*)"', rest)
out = []
for lit in lits:
    out.append(codecs.decode(lit, 'unicode_escape'))
body = ''.join(out)
open(sys.argv[2], 'w', encoding='utf-8').write(body)
print(len(body))
for kw in ['requireNative', 'ViewModel', '$app', '$root', 'appName', 'manifest', 'onInit', 'data']:
    print(kw, body.count(kw))
