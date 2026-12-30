"""Публичные материалы студии. Сборка выполняется без сети."""
import json
import re
from html import escape
from pathlib import Path

site = Path(__file__).resolve().parents[1] / 'b'
catalogue = json.loads((site / 'library/content.json').read_text())
works = catalogue['works']
articles = {name: entry for name, entry in catalogue['pages'].items() if entry['title']}
unique = ['zamena_linz_v_tuareg', 'valeo_intellect', 'nissan_muranoz51_mbl', 'chevroletexpress4biled']
archive = {item['url']: f"work-{item['uid']}.html" for item in works if '/tproduct/' in item['url']}
archive.update({'https://ledtechbeams.ru/' + slug: 'read-' + slug.split('.')[0] + '.html' for slug in articles})
archive['https://ledtechbeams.ru/unique_projects'] = 'unique_projects.html'
archive['https://ledtechbeams.ru/articles'] = 'articles.html'
archive['https://ledtechbeams.ru/raboti'] = 'works.html'
archive['https://ledtechbeams.ru/matrix_2022'] = 'matrix.html'
source_sections = {
    'regions': ('page148978876.html', 'Порядок отправки и возврата фар'),
    'studio': ('about_us', 'Команда и разработки студии'),
    'matrix': ('matrix_2022', 'История разработки MATRIX BI-LED'),
}
featured = {562093254953, 840832011673}
review = '<a class="text-link map-feedback" href="https://yandex.ru/maps/org/ledtechbeams/65308078556/reviews/" target="_blank" rel="noopener">Читать отзывы на Яндекс Картах ↗</a>'


def local_links(html):
    html = html.replace('https://ledtechbeams.ru/matrix_2022/', 'matrix.html')
    for original, local in archive.items():
        html = html.replace(f'href="{original}"', f'href="{local}"')
    return html


def material_link(match):
    url = match[0].rstrip('.,')
    target = archive.get(url.rstrip('/'), url)
    return f'<a href="{target}">Открыть материал ↗</a>' + match[0][len(url):]


def paragraphs(text):
    parts = []
    for line in text.splitlines():
        if not line.strip():
            continue
        line = escape(line.strip())
        line = re.sub(r'https://[a-zA-Z0-9_./?=%&+-]+', material_link, line)
        parts.append('<p>' + line + '</p>')
    return '\n'.join(parts)


def photos(files, title, pair=False, offset=0):
    if not files:
        return ''
    items = []
    for i, file in enumerate(files, offset + 1):
        if not (site / file).is_file():
            raise FileNotFoundError(file)
        items.append(f'<a href="{file}"><img loading="lazy" decoding="async" src="{file}" alt="{escape(title)} · снимок {i}"></a>')
    kind = 'comparison-pair' if pair else 'photo-strip'
    return f'<div class="{kind}">' + ''.join(items) + '</div>'


def story(name):
    article = catalogue['pages'][name]
    label = article['title'] or 'LEDTECHBEAMS'
    blocks = []
    for block in article['blocks']:
        text = block['text'].removesuffix('Оставить заявку').removesuffix('Рассчитать стоимость работ').removesuffix('Подробнее Я готов')
        if text:
            if 6 < len(text) < 92 and not text.endswith(('.', ',', '!', '…', ';')) and name in articles and not block['images']:
                blocks.append(f'<h2>{escape(text)}</h2>')
            else:
                blocks.append(paragraphs(text))
        images = photos(block['images'], label, block['pair'])
        if block['pair']:
            captions = block.get('labels', ['Первый снимок', 'Второй снимок'])
            images = '<div class="photo-names">' + ''.join(f'<span>{escape(text)}</span>' for text in captions) + '</div>' + images
        if images:
            blocks.append(images)
        for url in block['video']:
            channel = 'YouTube' if 'youtu' in url else 'VK'
            blocks.append(f'<p><a href="{escape(url)}">Видео студии на {channel} ↗</a></p>')
    refs = article.get('references', {})
    if refs:
        items = ''.join(f'<li><a href="{escape(url)}">{escape(title)} ↗</a></li>' for url, title in refs.items())
        blocks.append(f'<h2>Материалы по теме</h2><ul>{items}</ul>')
    if name in articles:
        headings = []
        for i, part in enumerate(blocks):
            if part.startswith('<h2>'):
                anchor = f'section-{i}'
                heading = part[4:-5]
                headings.append(f'<li><a href="#{anchor}">{heading}</a></li>')
                blocks[i] = f'<h2 id="{anchor}">{heading}</h2>'
        if len(headings) >= 4:
            blocks.insert(0, '<details class="toc"><summary>Содержание</summary><ul>' + ''.join(headings) + '</ul></details>')
    return '\n'.join(blocks)


def article_cover(name):
    return next(pic for block in articles[name]['blocks'] for pic in block['images'])


# Кадр и рубрика для фотожурнала. В других подборках остаётся исходная обложка.
journal_covers = {
    'sravnenie_biled_2023': (-1, 'Тесты модулей'),
    'sravnenie_matrix': (4, 'Тесты модулей'),
    'zamena_linz_v_tuareg': (0, 'Адаптивный свет'),
    'valeo_intellect': (0, 'Адаптивный свет'),
    'vw_passat_b6': (-3, 'Адаптивный свет'),
    'skoda_octavia_a7': (0, 'Адаптивный свет'),
    'nissan_muranoz51_mbl': (3, 'Проекты студии'),
    'chevroletexpress4biled': (-2, 'Проекты студии'),
}


def article_links(names, *, photos=False):
    rows = []
    for name in names:
        url = archive['https://ledtechbeams.ru/' + name]
        image = article_cover(name)
        title = escape(articles[name]['title'])
        tags = '3D 3д сканирование печать' if name in unique[:2] else ''
        group = ''
        if photos:
            index, topic = journal_covers.get(name, (0, 'Проекты студии'))
            image = [pic for block in articles[name]['blocks'] for pic in block['images']][index]
            group = f' data-topic="{topic}"'
            title = f'<img loading="lazy" src="{image}" alt=""><span>{title}</span>'
        rows.append(f'<li data-cover="{image}" data-tags="{tags}"{group}><a href="{url}">{title} <svg aria-hidden="true"><use href="#ne"/></svg></a></li>')
    return '<ul class="reading-list">' + '\n'.join(rows) + '</ul>'


def shop_products():
    labels = {
        '178287128821': ('5500 К', 'Белый свет · 42 Вт', 0),
        '333977168771': ('4000 К', 'Тёплый свет · 49 Вт', 1),
        '622440954512': ('ПРЛ-1 · 5500 К', 'Прямоугольная линза', 0),
        '567076582012': ('Плата ДХО', 'Исп. 2.1/0.2.3', 0),
    }
    for number, item in enumerate(catalogue['shop'], 1):
        product_id = item['url'].split('/')[-1].split('-')[1]
        name, light, photo = labels[product_id]
        price = f"{item['price']:,}".replace(',', '\u00a0')
        yield {'name': name, 'light': light, 'title': escape(item['title']), 'price': price,
               'url': escape(item['url']), 'photo': item['gallery'][photo], 'amount': str(item['price']),
               'sku': product_id, 'anchor': f'kit-{number}'}


def shop_cards():
    template = (site / 'design/shop-item.html.partial').read_text()
    return ''.join(re.sub(r'@(\w+)', lambda match: item[match[1]], template) for item in shop_products())


def cart_products():
    return ''.join(f'<img data-sku="{item["sku"]}" data-amount="{item["amount"]}" '
                   f'src="{item["photo"]}" alt="{item["name"]}">' for item in shop_products())


def examples(item):
    kinds = [name for name, uid in catalogue['categories'].items() if int(uid) in item['partuids']]
    if item['title'] == 'Hyundai Santa Fe':
        # В тексте проекта Santa Fe подтверждена замена ксенона, хотя тег каталога отсутствует.
        kinds.insert(0, 'zamena-linz')
    return kinds


def work_url(item):
    return f'work-{item["uid"]}.html'


def work_links(item, services):
    return ''.join(f'<a href="{name}.html" data-service="{name}">{services[name+".html"][0]}</a>' for name in examples(item))


def cards(services):
    result = []
    for item in works:
        if item['uid'] in featured:
            continue
        title = escape(item['title'])
        url = work_url(item)
        description = escape(item['descr'] or item['text'].splitlines()[0])
        if description:
            description = description[0].upper() + description[1:]
        keywords = '3D 3д моделирование' if '3D' in item['text'] else ''
        result.append(f'''<article class="archive-work" data-aliases="{keywords}">
          <a href="{url}"><img loading="lazy" src="{item['gallery'][0]}" alt="{title}"></a>
          <div><h3><a href="{url}">{title}</a></h3>
          <p>{description}</p>
          <div class="work-services">{work_links(item, services)}</div>
          <a class="text-link" href="{url}">Все фото · {len(item['gallery'])} ↗</a></div>
        </article>''')
    return '<div class="case-grid">' + '\n'.join(result) + '</div>'


def detail_pages(page, services):
    for name, entry in articles.items():
        title = escape(entry['title'])
        url = archive['https://ledtechbeams.ru/' + name]
        page(url, title, f'''<article class="wrap journal">
          <a href="articles.html">← Статьи и тесты</a>
          <h1>{title}</h1>
          {story(name)}
          <a class="text-link" href="articles.html">Все статьи и тесты ↗</a>
        </article>''', 'articles.html')
    for item in works:
        title = escape(item['title'])
        slug = work_url(item)
        kinds = examples(item)
        quote = escape(services[kinds[0] + '.html'][0]) if len(kinds) == 1 else 'Нужна консультация'
        project = ''
        if re.search(r'цена|стоимость|₽|руб[.ляе]', item['text'], re.I):
            project += '<p class="archive-cost">Цены в описании относятся к этому заказу. Стоимость для вашего автомобиля уточнит мастер.</p>'
        if item['url'].endswith('/chevroletexpress4biled'):
            project += '<a href="read-chevroletexpress4biled.html">Подробная статья о проекте ↗</a>'
        page(slug, title, f'''<article class="wrap journal case-story">
          <a href="works.html">← Все работы</a>
          <h1>{title}</h1>
          <p class="intro">{escape(item['descr'])}</p>
          {photos(item['gallery'][:1], title)}
          {paragraphs(item['text'])}
          {project}
          {photos(item['gallery'][1:], title, offset=1)}
          <div class="work-services">{work_links(item,services)}</div>
          <button class="cta" data-quote="{quote}" data-car-example>Обсудить этот проект ↗</button>
          <a class="text-link back-works" href="works.html#archive">К другим проектам ↗</a>
        </article>''', 'works.html')


def extra(path, *, preview=False):
    slug = path.split('.')[0]
    if slug == 'unique_projects':
        honda = next(x for x in works if x['title'].lower() == 'honda cr-v')
        return f'''<section class="wrap journal" id="development"><h2>Разработки студии</h2>{article_links(unique)}
        <h2>От сканирования до 3D-печати</h2>
        <div class="case-grid">
          <a href="{work_url(honda)}"><img loading="lazy" src="{honda['gallery'][0]}" alt="">Honda CR-V · от 3D-модели до готовой оптики ↗</a>
          <a href="read-valeo_intellect.html"><img loading="lazy" src="works/xc60.jpg" alt="">Volvo XC60 · сканирование и печать переходника ↗</a>
          <a href="read-zamena_linz_v_tuareg.html"><img loading="lazy" src="../assets/vw.webp" alt="">Touareg NF · печатный прототип радиатора ↗</a>
        </div></section>'''
    if slug == 'contacts':
        return f'<section class="wrap journal"><h2>Отзывы клиентов</h2>{review}</section>'
    if slug == 'shop':
        html = '<section class="wrap journal" id="catalog"><h2>Каталог студии</h2><p>Цены из каталога LEDTECHBEAMS. Перед заказом уточните стоимость и срок сборки у студии.</p>'
        html += '<details><summary>Условия предзаказа модулей</summary>' + paragraphs(catalogue['notice']) + '</details>'
        for number, item in enumerate(catalogue['shop'], 1):
            product_id = item['url'].split('/')[-1].split('-')[1]
            anchor = f' id="kit-{number}"' if preview else ''
            title = escape(item['title'])
            price = f"{item['price']:,}".replace(',', ' ')
            specs = ''.join(f'<dt>{escape(a["title"])}</dt><dd>{escape(a["value"])}</dd>' for a in item['details'])
            html += f'''<details{anchor}><summary>{title} · {price} ₽</summary>{photos(item["gallery"], title)}
                <p><strong>{escape(item['short'])}</strong></p>{paragraphs(item["text"])}<dl>{specs}</dl>
                <button type="button" data-add-kit="{product_id}" hidden>В корзину</button></details>'''
        return html + '</section>'
    return ''


def supplements(path, services, *, preview=False):
    slug = path.split('.')[0]
    sources = source_sections.copy()
    if path in services:
        sources[slug] = (slug, 'Подробнее об услуге')
    html = extra(path, preview=preview)
    if path == 'studio.html':
        html = f'<section class="wrap journal notes"><details><summary>В мастерской</summary>{photos(catalogue["photos"], "Студия LEDTECHBEAMS")}</details></section>'
        images = [img for block in catalogue['pages']['about_us']['blocks'] for img in block['images']]
        html += f'<section class="wrap journal notes"><details><summary>Архив разработок студии</summary>{photos(images, "Разработки LEDTECHBEAMS")}</details></section>'
        html += f'<section class="wrap journal notes"><details><summary>Чем занимается студия</summary>{story("home")}<a href="https://www.drive2.ru/users/shtirliznid/"><img class="drive-logo" loading="lazy" src="archive/80ced4f4b640cf.webp" alt=""> Блог на DRIVE2 ↗</a></details></section>'
        sources.pop(slug)  # Блок команды уже стоит перед отзывами.
    if preview and slug == 'regions':
        # В макете инструкция раскрыта сразу в основном содержимом.
        sources.pop(slug)
    if slug in sources:
        source, title = sources[slug]
        anchor = ' id="history"' if slug == 'matrix' else ''
        html += f'<section class="wrap journal notes"><details{anchor}><summary>{title}</summary>{story(source)}</details></section>'

    if path in services:
        projects = [item for item in works if slug in examples(item)]
        if projects:
            html += f'<section class="wrap journal"><h2>Работы студии</h2><div class="case-grid">'
            # Отказ от примера на странице услуги не меняет полный архив работ.
            featured = [item for item in projects if not (slug == 'remont' and 'Pajero' in item['title'])]
            for item in featured[:3]:
                html += f'<a href="{work_url(item)}"><img src="{item["gallery"][0]}" loading="lazy" alt="">{escape(item["title"])} ↗</a>'
            html += f'</div><a class="text-link" href="works.html?service={slug}">Все работы по услуге · {len(projects)} ↗</a></section>'
    return html
