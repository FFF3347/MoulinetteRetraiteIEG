#!/usr/bin/env python3
"""Validation statique du dépôt : HTML, JSON, SVG, cohérence des versions et des liens locaux."""
import json, re, sys, os
from html.parser import HTMLParser
import xml.dom.minidom

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(root)
VOID = {'meta','link','input','br','hr','img','source'}

class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.stack=[]; self.errs=[]
    def handle_starttag(self,t,a):
        if t not in VOID: self.stack.append(t)
    def handle_endtag(self,t):
        if t in VOID: return
        if self.stack and self.stack[-1]==t: self.stack.pop()
        else: self.errs.append((t,self.getpos()))

html = open('index.html', encoding='utf-8').read()
p = P(); p.feed(html)
assert not p.errs and not p.stack, (p.errs[:3], p.stack[:3])

preview = open('preview/index.html', encoding='utf-8').read()
pp = P(); pp.feed(preview)
assert not pp.errs and not pp.stack, (pp.errs[:3], pp.stack[:3])
preview_version = re.search(r"version:'([^']+)'", preview).group(1)
assert preview_version == '3.6.0-pre1', 'version de préversion inattendue'

for f in ('data/rules.json','data/modele-donnees.json'):
    json.load(open(f, encoding='utf-8'))
for f in ('assets/banner.svg','docs/architecture.svg'):
    xml.dom.minidom.parse(f)

js = html.split('<script>')[1].rsplit('</script>')[0]
open('/tmp/_app_check.js','w',encoding='utf-8').write(js)  # node --check externe
preview_js = preview.split('<script>')[1].rsplit('</script>')[0]
open('/tmp/_preview_check.js','w',encoding='utf-8').write(preview_js)

readme = open('README.md', encoding='utf-8').read()
accueil = open('accueil.html', encoding='utf-8').read()
chlog = open('CHANGELOG.md', encoding='utf-8').read()
mv = re.search(r"version:'([^']+)'", html).group(1)
assert f'badge/version-{mv}' in readme, 'badge README hors synchro'
assert f'badge/version-{mv}' in accueil, 'badge accueil hors synchro'
assert f'Version {mv}' in accueil, 'pied de page accueil hors synchro'
assert f'## {mv}' in chlog, 'CHANGELOG hors synchro'
assert 'id="vfoot"' in html and f"version:'{mv}'" in html, 'version META/vfoot'
assert html.count('class="mnav"') == 1 and html.index('class="mnav"') < html.index('<main>'), 'navigation mobile inaccessible lorsque main est masqué'
assert os.path.exists('docs/audit-2026-12-21.md'), 'audit V3.4 manquant'

for m in re.findall(r'href="(docs/[^"]+)"', html) + re.findall(r'\]\((docs/[^)]+)\)', readme):
    assert os.path.exists(m), f'lien local cassé : {m}'
for u in re.findall(r'href="(https?://[^"]+)"', html):
    assert u.startswith('https://'), u

print('validate.py OK : HTML production/préversion, JSON/SVG valides, versions cohérentes (' + mv + '), liens locaux OK')
