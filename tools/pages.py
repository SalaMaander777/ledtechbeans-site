"""Сборка статичных внутренних страниц из общей шапки и материалов главной."""
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
site = root / "b"
home = (site / "index.html").read_text()
head, body = home.split("<main>", 1)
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
    description = re.search(r'<p>.*?</p>\s*<p .*?</p>', panel, re.S)[0]
    services[path] = name, image, description

assert len(services) == 8
options = ''
for path, (name, _, _) in services.items():
    attribute = ' data-replacement' if path == 'zamena-linz.html' else ''
    options += f'<option{attribute}>{name}</option>'


def page(path, title, content, parent=None):
    active = parent or path
    current = 'location' if parent else 'page'
    start = head.replace(f'href="{active}"', f'href="{active}" aria-current="{current}"')
    start = re.sub(r'<title>.*?</title>', f'<title>{title} | LEDTECHBEAMS</title>', start)
    start = re.sub(r'  <(?:meta name="description"|link rel="preload" href="audi).*?\n', '', start)
    start = start.replace('<body>', '<body class="inner">').replace('<header>', '<header class="solid">')
    feature = site / 'features' / path
    if feature.exists() and content == '@page':
        content = feature.read_text().strip()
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
        if path in services:
            name, photo, _ = services[path]
            button = f'<button class="cta" data-quote="{name}">Запросить расчёт {arrow}</button>'
            content = content.replace('@quote', button).replace('@service', name).replace('@photo', photo)
        start = start.replace('</head>', """  <link rel="stylesheet" href="features/features.css">
  <link rel="stylesheet" href="features/pages.css">
  <script defer src="features/features.js"></script>
</head>""")
    elif feature.exists():
        start = start.replace('</head>', '''  <link rel="stylesheet" href="features/features.css">
  <script defer src="features/features.js"></script>
</head>''')
        first, rest = content.split('</section>', 1)
        block = feature.read_text().replace('class="wrap feature ', 'id="feature" class="wrap feature ', 1)
        if path == 'contacts.html':
            coordinates = re.search(r'rtext=~([\d.]+)%2C([\d.]+)', first)
            block = block.replace('@coordinates', ', '.join(coordinates.groups()))
        if path == 'articles.html':
            reading = re.search(r'<ul class="reading-list">.*?</ul>', first, re.S)[0]
            first = first.replace(reading, block.replace('@articles', reading))
            block = ''
        content = first + '</section>\n' + block + rest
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
    end = footer.replace('href="#top"', 'href="#page-start"').replace('</select>', options + '</select>')
    if 'class="project"' not in content:
        end = re.sub(r'<dialog id="viewer".*?</dialog>', '', end, flags=re.S)
    start = start.replace('<!doctype html>', '<!doctype html>\n<!-- Generated by tools/pages.py from b/index.html -->')
    (site / path).write_text(start + '<main id="page-start">\n' + content + '\n</main>' + end)


def intro(title, text, photo, actions):
    return f'''<section class="wrap split page-intro">
  <div class="copy">
    <h1>{title}</h1>
    {text}
    <div class="page-actions">{actions}</div>
  </div>
  <div class="frame">{photo}</div>
</section>'''


def link(path, label):
    return f'<a class="text-link" href="{path}">{label} {arrow}</a>'


def primary(key, title):
    section = sections[key]
    section = re.sub('<h2[^>]*>.*?</h2>', f'<h1>{title}</h1>', section, count=1)
    return re.sub(' aria-labelledby="[^"]+"', '', section, count=1)


for path, (name, photo, description) in services.items():
    if path == 'zamena-linz.html':
        template = (site / 'zamena-linz/service.html').read_text()
        page(path, name, template.replace('@service', name).rstrip(), 'services.html')
        continue
    page(path, name, '@page', 'services.html')

catalog = (site / 'services/scene.html').read_text()
for i, (path, (name, _, _)) in enumerate(services.items()):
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
    link('works.html', 'Все работы'), link('https://ledtechbeams.ru/raboti', 'Архив работ студии')
)
portfolio = re.sub(r'<a class="project-photo frame".*?</a>', comparison, portfolio, flags=re.S)
portfolio = re.sub(r'<article class="project">\s*(<a .*?</a>)\s*(<h3>.*?)\s*</article>', project_card, portfolio, flags=re.S)
portfolio = portfolio.replace('<div class="projects">', controls + '\n  <div class="portfolio">')
page('works.html', 'Наши работы', portfolio)
page('studio.html', 'О студии', primary('about', 'О студии') + sections['custom-optics'] + sections['regions'])
page('contacts.html', 'Контакты', '@page')
page('articles.html', 'Статьи и тесты', primary('articles', 'Статьи и тесты').replace(
    'href="articles.html"', 'href="https://ledtechbeams.ru/articles"'
) + sections['smart-optics'] + sections['custom-optics'])
page('regions.html', 'Работа с регионами', primary('regions', 'Работа с регионами').replace(
    'href="regions.html"', 'href="https://ledtechbeams.ru/page148978876.html"'
) + sections['contacts'])

road = (site / 'zamena-linz/comparison.html').read_text().replace('src="../', 'src="')
page('matrix.html', 'MATRIX BI-LED', intro('MATRIX BI-LED',
    '<p>Собственный модуль студии для ближнего и дальнего света. Линза формирует пучок света, а шторка переключает режимы. Для адаптивной оптики подбираем крепление под штатный механизм.</p>',
    '<img src="matrix-open.webp" alt="Схема модуля в разобранном виде">',
    link('shop.html', 'Выбрать комплект') + link('works.html', 'Примеры установки')
) + road + sections['smart-optics'] + sections['works'])

page('shop.html', 'Магазин', intro('Магазин',
    '<p>Комплекты MATRIX BI-LED для самостоятельной установки или установки в студии. Перед заказом уточните у мастера совместимость с вашими фарами и наличие модулей.</p>',
    '<img src="../assets/modules.webp" alt="Светодиодные модули студии">',
    link('https://ledtechbeams.ru/shop', 'Каталог студии') + link('matrix.html', 'Устройство MATRIX BI-LED')
) + sections['contacts'])

page('training.html', 'Обучение', intro('Обучение',
    '<p>Напишите мастеру, с какой оптикой вы работаете и чему хотите научиться. В студии можно уточнить программу, условия и даты занятий.</p>',
    '<img src="../assets/assembly.webp" alt="Сборка фары в мастерской">',
    link('https://ledtechbeams.ru/obuchenie', 'Заявка на обучение') + link('contacts.html', 'Связаться со студией')
) + sections['about'])

assert all((site / url).is_file() for url in destinations)
