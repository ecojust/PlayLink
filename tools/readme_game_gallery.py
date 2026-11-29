"""Render README card tables and the bilingual web game catalog."""
from html import escape
import re


WEB_GAME_BASE = 'https://apps.b14f.com/game-library/web/'


def card_link(page, cover, title, alt):
    image = f'<img src="{escape(cover)}" width="180" alt="{escape(alt)}">' if cover else '—'
    return f'<a href="{escape(page)}">{image}<br>{escape(title)}</a>'


def card_table(cards):
    """Give GitHub's shrink-to-fit tables the same width even with one card."""
    lines = ['<table>']
    for start in range(0, len(cards), 4):
        row = cards[start:start + 4]
        lines.append('  <tr>')
        # 180px cover plus GitHub's cell padding and border.
        for content in row + [''] * (4 - len(row)):
            lines.append(f'    <td align="center" valign="top" width="207">{content}</td>')
        lines.append('  </tr>')
    lines.append('</table>')
    return '\n'.join(lines)


def game_index(catalog, locale):
    """Keep the groups and titles in the same order as the client's web catalog."""
    groups = catalog['groups']
    cards = {}
    for group in groups:
        category = group['id']
        if not re.fullmatch(r'[a-z0-9-]+', category) or category in cards:
            raise ValueError(f'Invalid or duplicate web game category: {category}')
        cards[category] = []

    seen = set()
    language = '?lang=en' if locale == 'en' else ''
    for game in catalog['games']:
        slug = game['id']
        if not re.fullmatch(r'[a-z0-9-]+', slug) or slug in seen:
            raise ValueError(f'Invalid or duplicate web game ID: {slug}')
        category = game['category']
        if category not in cards:
            raise ValueError(f'{slug}: unknown web game category {category}')
        seen.add(slug)
        page = game.get('playUrl', f'{WEB_GAME_BASE}{slug}/tv.html') + language
        cover = f'game-library/web/{slug}/thumb.png'
        cards[category].append(card_link(page, cover, game[locale], ''))

    summary = f'**{len(seen)} 款游戏**' if locale == 'zh' else f'**{len(seen)} games**'
    headings = []
    sections = []
    for group in groups:
        category = group['id']
        count = len(cards[category])
        suffix = f'（{count}）' if locale == 'zh' else f' ({count})'
        heading = group[locale] + suffix
        anchor = 'controller-' + category
        headings.append(f'[{heading}](#{anchor})')
        sections.extend([f'<a id="{anchor}"></a>', '', '### ' + heading, ''])
        if count:
            sections.extend([card_table(cards[category]), ''])
    return '\n'.join([summary, '', ' · '.join(headings), '', *sections]).rstrip()
