"""Сборка статичных внутренних страниц из общей шапки и материалов главной."""
import re
from zlib import crc32
import library
from pathlib import Path

root = Path(__file__).resolve().parents[1]
site = root / "b"
home = (site / "index.html").read_text()
# Внутри template снимки загружаются только при открытии корзины.
updated = re.sub(r'(<template id="cart-products">).*?</template>',
                 lambda match: match[1] + library.cart_products() + '</template>', home, flags=re.S)
if updated != home:
    (site / "index.html").write_text(updated)
    home = updated
head, body = home.split("<main>", 1)
head = re.sub(r"^  <link [^>]+ data-home>\n", "", head, flags=re.M)
footer = body.split("</main>", 1)[1]
sections = {key: html for html, key in re.findall(r'(<section[^>]*? id="([^"]+)".*?</section>)', body, re.S)}
nav = head.split('<nav id="menu"', 1)[1].split('</nav>', 1)[0]
destinations = re.findall(r'href="([^"]+)"', nav)
assert len(destinations) == len(set(destinations)) == 10
assert all(re.fullmatch(r'[a-z_-]+\.html', url) for url in destinations)
arrow = '<svg aria-hidden="true"><use href="#ne"/></svg>'
services = {}
for panel in re.findall(r'<article [^>]+class="service-panel".*?</article>', body, re.S):
    path = re.search(r'href="([^"]+.html)"', panel)[1]
    name = re.search(r'<h4>(.*?)</h4>', panel)[1]
    image = re.search(r'<img [^>]*>', panel)[0].replace('loading="lazy" ', '')
    services[path] = name, image

assert len(services) == 8
options = ''
for path, (name, _) in services.items():
    attribute = ' data-replacement' if path == 'zamena-linz.html' else ''
    options += f'<option{attribute}>{name}</option>'


designs = {file.name: file for file in (site / 'design').glob('*.html')}
designs["studio.html"] = site / "design/emblem/studio.html"
approved = {"zapotevanie.html", "contacts.html", "articles.html", "shop.html", "regions.html", "studio.html", "matrix.html"}
# Прежние адреса ведут к выбранной исходной странице и временной заглушке.
preview_aliases = {"polirovka.html", "training.html", "remont.html"}


def page(path, title, content, parent=None, preview=False):
    if not preview and path in designs and path not in approved and path not in preview_aliases:
        page(path, title, content, parent, preview=True)
    active = parent or path
    current = 'location' if parent else 'page'
    start = head.replace(f'href="{active}"', f'href="{active}" aria-current="{current}"')
    start = re.sub(r'<title>.*?</title>', f'<title>{title} | LEDTECHBEAMS</title>', start)
    start = re.sub(r'  <(?:meta name="description"|link rel="preload" href="audi).*?\n', '', start)
    start = start.replace('<body>', '<body class="inner">').replace('<header>', '<header class="solid">')
    use_design = preview or path in approved
    feature = designs[path] if use_design else site / 'features' / path
    if content == '@page':
        content = feature.read_text().strip()
        if '@phone' in content:
            content = content.replace('@phone', re.search(r'href="(tel:[^"]+)"', head)[1])
        if path == 'bronirovanie.html':
            for block in ('hero', 'preparation', 'estimate'):
                content = content.replace('@film-' + block, (site / f'film/{block}.html').read_text().rstrip())
        if path == 'shop.html':
            content = content.replace('@products', library.shop_cards())
        if path == 'contacts.html':
            contacts = sections['contacts']
            route = re.search(r'<a [^>]*rtext=.*?</a>', contacts, re.S)[0]
            coordinates = re.search(r'rtext=~([\d.]+)%2C([\d.]+)', route)
            content = (content.replace('@route', route)
                       .replace('@coordinates', ', '.join(coordinates.groups()))
                       .replace('@channels', re.search(r'<a href="tel:.*?</a>\s*<a href="mailto:.*?</a>', contacts, re.S)[0])
                       .replace('@address', re.search(r'<address>.*?</address>', contacts)[0])
                       .replace('@hours', re.search(r'<p>.*?</p>', contacts)[0])
                       .replace('@map', re.search(r'<details.*?</details>', contacts, re.S)[0]))
        if path == 'matrix.html':
            road = (site / 'zamena-linz/comparison.html').read_text().replace('src="../', 'src="')
            content = content.replace('@road', road)
        if path == 'studio.html':
            content = content.replace('@reviews', library.review)
        if path == 'articles.html':
            reading = library.article_links(reversed(library.articles), photos=True)
            content = content.replace('@articles', reading)
        if path == 'ystanovka-linz.html':
            for block in ('shutter', 'mounting', 'estimate'):
                content = content.replace('@' + block, (site / f'installation/{block}.html').read_text().rstrip())
        if path == 'pokraska.html':
            for block in ('hero', 'process', 'estimate'):
                content = content.replace('@paint-' + block, (site / f'paint/{block}.html').read_text().rstrip())
        if path in services:
            name, photo = services[path]
            label = 'Узнать стоимость и срок' if use_design and path in ('zapotevanie.html', 'led.html') else 'Запросить расчёт'
            button = f'<button class="cta" data-quote="{name}">{label} {arrow}</button>'
            content = content.replace('@quote', button).replace('@service', name).replace('@photo', photo)
        start = start.replace('</head>', """  <link rel="stylesheet" href="features/features.css">
  <link rel="stylesheet" href="features/pages.css">
  <script defer src="features/features.js"></script>
</head>""")
    if path == 'pokraska.html':
        start = start.replace('</head>', '  <link rel="stylesheet" href="paint/hero.css">\n  <link rel="stylesheet" href="paint/process.css">\n  <script defer src="paint/process.js"></script>\n  <link rel="stylesheet" href="installation/estimate.css">\n</head>')
    if path == 'bronirovanie.html':
        start = start.replace('</head>', '''  <link rel="stylesheet" href="film/hero.css">
  <link rel="stylesheet" href="film/preparation.css">
  <link rel="stylesheet" href="installation/estimate.css">
  <script defer src="film/preparation.js"></script>
</head>''')
    if path == 'ystanovka-linz.html':
        start = start.replace('</head>', '''  <link rel="stylesheet" href="installation/fit.css">
  <link rel="stylesheet" href="installation/shutter.css">
  <link rel="stylesheet" href="installation/mounting.css">
  <script defer src="installation/fit.js"></script>
  <link rel="stylesheet" href="installation/estimate.css">
</head>''')
    if path == 'remont.html':
        start = start.replace('</head>', '  <link rel="preload" href="services/lamp.webp" as="image">\n  <link rel="stylesheet" href="features/repair.css">\n</head>')
    if path == 'works.html':
        start = start.replace('</head>', '''  <meta name="description" content="Работы студии LEDTECHBEAMS в Звенигороде. Сравните фары и свет до и после замены линз и восстановления стёкол.">
  <link rel="stylesheet" href="works/gallery.css">
  <script defer src="works/filters.js"></script>
</head>''')
    if path == 'matrix.html':
        start = start.replace('</head>', '''  <link rel="stylesheet" href="zamena-linz/comparison.css">
  <script defer src="zamena-linz/comparison.js"></script>
</head>''')
    if path == 'services.html':
        start = start.replace('</head>', '<link rel="stylesheet" href="services/catalog.css">\n  <script defer src="services/catalog.js"></script>\n</head>')
    if path == 'unique_projects.html':
        start = start.replace('</head>', '''  <meta name="description" content="Как LEDTECHBEAMS сохраняет адаптивный дальний свет на Volkswagen Touareg NF и Volvo XC60 и проектирует оптику Mitsubishi Delica D5.">
  <link rel="stylesheet" href="unique/adaptive.css">
  <script defer src="unique/adaptive.js"></script>
</head>''')
    if path == 'zamena-linz.html':
        start = start.replace('</head>', '<link rel="stylesheet" href="zamena-linz/lens.css">\n  <script defer src="zamena-linz/lens.js"></script>\n</head>')
    content = library.local_links(content + library.supplements(path, services, preview=use_design))
    start = start.replace('</head>', '  <link rel="stylesheet" href="library/library.css">\n  <script defer src="library/photos.js"></script>\n</head>')
    end = footer.replace('href="#top"', 'href="#page-start"').replace('</select>', options + '</select>')
    if 'class="project"' not in content:
        end = re.sub(r'<dialog id="viewer".*?</dialog>', '', end, flags=re.S)
    start = start.replace('<!doctype html>', '<!doctype html>\n<!-- Generated by tools/pages.py from b/index.html -->')
    document = start + '<main id="page-start">\n' + content + '\n</main>' + end
    ids = re.findall(r'\sid="([^"]+)"', document)
    assert len(ids) == len(set(ids)), f'Повтор идентификатора на {path}'
    assert document.count('<h1') == 1, path
    assert 'noindex,nofollow' in document, path
    if use_design:
        slug = feature.stem
        assets = []
        if 'class="wrap installation-cost"' in content:
            assets.append('<link rel="stylesheet" href="installation/estimate.css">')
        for suffix in ('.css', '.js'):
            asset = feature.with_suffix(suffix)
            if not asset.exists():
                continue
            url = str(asset.relative_to(site))
            if slug in ('matrix', 'studio', 'zapotevanie', 'led'):
                url += f'?v={crc32(asset.read_bytes()):08x}'
            if suffix == '.css':
                assets.append(f'<link rel="stylesheet" href="{url}">')
            else:
                assets.append(f'<script defer src="{url}"></script>')
        document = document.replace('</head>', '  ' + '\n  '.join(assets) + '\n</head>')
    if preview:
        for name, source in designs.items():
            # Отклонённый вариант ремонта с Pajero снят с просмотра.
            if name in approved or name == 'remont.html':
                continue
            document = document.replace(f'href="{name}', f'href="{source.stem}-preview.html')
        path = f'{slug}-preview.html'
    document = re.sub(r'[ \t]+$', '', document, flags=re.M)
    (site / path).write_text(document)
    if path in approved or path in preview_aliases:
        # Сохраняем ссылки из согласования, включая якоря и параметры поиска.
        (site / f"{feature.stem}-preview.html").write_text(document)


def link(path, label):
    return f'<a class="text-link" href="{path}">{label} {arrow}</a>'


def primary(key, title):
    section = sections[key]
    section = re.sub('<h2[^>]*>.*?</h2>', f'<h1>{title}</h1>', section, count=1)
    return re.sub(' aria-labelledby="[^"]+"', '', section, count=1)


for path, (name, _) in services.items():
    if path == 'zamena-linz.html':
        template = (site / 'zamena-linz/service.html').read_text()
        page(path, name, template.replace('@service', name).rstrip(), 'services.html')
        continue
    page(path, name, '@page', 'services.html')

catalog = (site / 'services/scene.html').read_text()
for i, (path, (name, _)) in enumerate(services.items()):
    catalog = catalog.replace(f'@url{i}', path).replace(f'@name{i}', name)
page('services.html', 'Услуги студии', catalog)

page('unique_projects.html', 'Уникальные решения', (site / 'unique/projects.html').read_text())

# В каталоге обе фотографии видны сразу. Диалог и расчёт используют
# те же данные проекта, что и подборка на главной.
def comparison(match):
    opening, image = match[0].split('<img', 1)
    before = re.search(r'data-before="([^"]+)"', opening)[1]
    if 'data-after=' not in opening:
        after = re.search(r'src="([^"]+)"', image)[1]
        opening = opening.replace('data-before=', f'data-after="{after}" data-before=')
    else:
        after = re.search(r'data-after="([^"]+)"', opening)[1]
    subject = re.search(r'aria-label="([^"]+)"', opening)[1].split(" — ")[0]
    return opening + (
        f'<figure><img loading="lazy" src="{before}" alt="{subject}"><figcaption>До</figcaption></figure>\n'
        f'        <figure><img loading="lazy" src="{after}" alt="{subject} после работы"><figcaption>После</figcaption></figure></a>'
    )


work_types = {'zamena-linz': 'Замена линз', 'polirovka': 'Восстановление стёкол'}
project_data = {
    'santa-fe': ('хендай хёндай хундай санта фе', ['zamena-linz', 'polirovka']),
    'x5': ('бмв х5 е70', ['zamena-linz']),
    'xc60': ('вольво хс60', ['zamena-linz']),
}


def project_card(match):
    photo, summary = match.groups()
    key = re.search(r'data-detail="works/([^"]+)-detail"', photo)[1]
    aliases, types = project_data[key]
    if key == 'santa-fe':
        types = library.examples(next(item for item in library.works if item['title'] == 'Hyundai Santa Fe'))
    links = ' '.join(
        f'<a href="{kind}.html" data-service="{kind}">{work_types[kind]}</a>'
        for kind in types
    )
    return f'''<article class="project" data-aliases="{aliases}">
      <div class="work-pair">{photo}</div>
      <div class="work-info">
        {summary}
        <div class="work-services">{links}</div>
        <button class="cta" data-example>Хочу так же {arrow}</button>
      </div>
    </article>'''


for name in library.catalogue['categories']:
    work_types.setdefault(name, services[name + '.html'][0])
filters = ''.join(
    f'<option value="{key}" data-name="{services[key + ".html"][0]}">{label}</option>'
    for key, label in work_types.items()
)
controls = f'''<form class="work-filters" role="search" hidden>
    <input type="search" name="car" placeholder="Марка или модель" aria-label="Марка или модель">
    <select name="service" aria-label="Услуга"><option value="">Все услуги</option>{filters}</select>
    <output aria-live="polite"></output>
    <button type="reset">Сбросить</button>
  </form>
  <div class="no-works" hidden>
    <p>По вашему запросу пока нет примеров. Мастер подскажет, что можно сделать с вашими фарами.</p>
    <button class="cta" data-quote>Спросить мастера {arrow}</button>
  </div>'''
portfolio = primary('works', 'Наши работы').replace(
    link('works.html', 'Все работы'), '<a href="#archive" class="text-link">К фотогалерее ↓</a>'
)
portfolio = re.sub(r'<a class="project-photo frame".*?</a>', comparison, portfolio, flags=re.S)
portfolio = re.sub(r'<article class="project">\s*(<a .*?</a>)\s*(<h3>.*?)\s*</article>', project_card, portfolio, flags=re.S)
portfolio = portfolio.replace('<div class="projects">', controls + '\n  <div class="portfolio">')
portfolio = portfolio.replace('</section>', '<h2 id="archive">Проекты студии</h2>' + library.cards(services) + '</section>', 1)
page('works.html', 'Наши работы', portfolio)
library.detail_pages(page, services)
page('studio.html', 'О студии', '@page')
page('contacts.html', 'Контакты', '@page')
page('articles.html', 'Статьи и тесты', '@page')
page('regions.html', 'Работа с регионами', '@page')

page('matrix.html', 'MATRIX BI-LED', '@page')

page('shop.html', 'Магазин', '@page')

page('training.html', 'Обучение', '@page')

assert all((site / url).is_file() for url in destinations)
