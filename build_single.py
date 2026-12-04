"""Gradi sajt.html - ceo sajt u jednom fajlu (sve stranice, CSS i JS), radi dvoklikom u pregledacu.
Pokretanje: python3 build_single.py"""
import re

css = open('css/style.css', encoding='utf-8').read()
js = {n: open(f'js/{n}.js', encoding='utf-8').read() for n in ['store', 'layout', 'login', 'prijava', 'profil', 'organizatori']}
pages = ['index', 'login', 'prijava', 'profil', 'organizatori']
VIEW = {'index': 'home', 'login': 'login', 'prijava': 'prijava', 'profil': 'profil', 'organizatori': 'organizatori'}

def links(t):
    t = t.replace('index.html', '#home')
    return re.sub(r'(?<![\w/])(login|prijava|profil|organizatori)\.html', r'#\1', t)

templates = []
for pg in pages:
    s = open(pg + '.html', encoding='utf-8').read()
    inner = s.split('<header id="site-header"></header>')[1].split('<footer id="site-footer"></footer>')[0]
    templates.append(f'<template id="tpl-{VIEW[pg]}">{links(inner)}</template>')

def as_init(name, code):
    code = code.replace("location.href = 'profil.html?novo=1';", "window.__novo = true; go('profil');")
    code = re.sub(r'location\.href\s*=\s*([^;]+);', r'go(\1);', code)
    code = code.replace("new URLSearchParams(location.search).get('novo')", "(window.__novo && !(window.__novo = false))")
    code = code.replace('(function () {', f'window.init_{name} = function () {{', 1)
    assert code.rstrip().endswith('})();'), name
    code = code.rstrip()[:-5] + '};'
    return links(code)

layout = re.sub(r'location\.href\s*=\s*([^;]+);', r'go(\1);', js['layout'])
layout = links(layout)

shell = f'''<!DOCTYPE html>
<html lang="sr-Latn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Volonteri Beogradskog maratona</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@600;700&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body data-page="home">
<header id="site-header"></header>
<div id="app"></div>
<footer id="site-footer"></footer>
{chr(10).join(templates)}
<script>window.BM_SPA = true;</script>
<script>
{js['store']}
</script>
<script>
function go(path) {{
  let name = String(path).replace(/^#/, '').replace(/\\.html.*$/, '');
  if (name === 'index') name = 'home';
  if (location.hash === '#' + name) route(); else location.hash = '#' + name;
}}
{layout}
</script>
<script>
{as_init('login', js['login'])}
{as_init('prijava', js['prijava'])}
{as_init('profil', js['profil'])}
{as_init('organizatori', js['organizatori'])}
window.init_home = function () {{
  document.getElementById('locations').innerHTML = BM.LOCATIONS.map(l =>
    `<article class="card loc-card"><h3>${{BM.util.esc(l.name)}}</h3><ul>${{l.tasks.map(t => `<li>${{BM.util.esc(t)}}</li>`).join('')}}</ul></article>`).join('');
}};

const PAGE = {{ organizatori: 'org' }};
let current = null;
function route() {{
  let name = location.hash.slice(1);
  if (!document.getElementById('tpl-' + name)) {{
    const target = name && document.getElementById(name);
    if (current && target) {{ target.scrollIntoView(); return; }}
    if (current) return;
    name = 'home';
  }}
  current = name;
  document.body.dataset.page = PAGE[name] || name;
  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(document.getElementById('tpl-' + name).content.cloneNode(true));
  BM.renderChrome();
  window['init_' + name]();
  if (document.getElementById('app').children.length) window.scrollTo(0, 0);
}}
window.addEventListener('hashchange', route);
route();
</script>
</body>
</html>
'''
open('sajt.html', 'w', encoding='utf-8').write(shell)
print('sajt.html', len(shell) // 1024, 'KB')
