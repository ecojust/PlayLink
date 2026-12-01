"""Restore game branding when staging the web editions of older signed packages."""
from html import escape, unescape
import json
import re


# Names introduced by the bundled Chinese ports. These phrases are game brands,
# not ordinary UI terms (e.g. Night Racer's 霓虹街区 is a track, not the title).
PORT_NAMES = {
    'ponpoko-kart': ('狸猫卡丁车',),
    'claude-of-tanks': ('克劳德坦克',),
    'wildbrush': ('荒野之笔',),
    'openaero-dfw': ('达拉斯<span class="text-sky-300">飞行模拟</span>', '达拉斯飞行模拟'),
    'marti': ('马尔蒂 · 博斯普鲁斯海鸥',),
    'lumenrift': ('光隙守望',),
    'starfall': ('星落舰队',),
    'super-mario': ('超级马里奥', 'SUPER MARIO TV'),
    'jackal': ('赤色要塞', 'JACKAL TV'),
    'tank': ('坦克大战', 'TANK TV'),
    'tetris': ('俄罗斯方块 TV', 'TETRIS TV'),
    'jewel': ('钻石方块 TV', 'MAGIC JEWELRY TV'),
}

# Also restore names in the local presentation assets that set them after load.
TITLE_ASSETS = {
    'ponpoko-kart': ('game.js',),
    'claude-of-tanks': ('zh.js', 'web-layout.js'),
    'wildbrush': ('assets/ui-*.js',),
    'openaero-dfw': ('manifest.webmanifest', 'credits.html', 'guide/index.html'),
    'lumenrift': ('lumenrift.js',),
    'starfall': ('starfall.js',),
    'tank': ('nes-renderer.js',),
    'tetris': ('renderer.js',),
    'jewel': ('renderer.js',),
}


# Localized game names can appear in a port's translation table alongside the
# controls. Rewrite only JSON string values whose original English refers to
# the brand, preserving JavaScript quoting and unrelated labels.
DICTIONARY_ITEM = re.compile(r'^( *("(?:\\.|[^"\\])*"):\s*)("(?:\\.|[^"\\])*")', re.M)


def restore_translations(html, slug, title):
    start = html.find('PlayLinkChinese.install({')
    if start == -1:
        start = html.find('PureTVChinese.install({')
    end = html.find('</script>', start)
    if start == -1 or end == -1:
        return html
    block = html[start:end]
    names = [title]
    if slug == 'glup':
        names.append('GLUP')
    elif slug == 'clawd-pop':
        names.append('Clawd Pop')
    elif slug == 'operation-ironhold':
        names.append('IRONHOLD')
    aliases = {}
    for match in DICTIONARY_ITEM.finditer(block):
        key, label = json.loads(match[2]), json.loads(match[3])
        if key in names or key.isupper() and key.lower() in (name.lower() for name in names):
            if key.casefold() != label.casefold():
                aliases.setdefault(label, key)

    def restore(match):
        key, label = json.loads(match[2]), json.loads(match[3])
        original = label
        for alias, name in aliases.items():
            if name.lower() in key.lower():
                label = label.replace(alias, name)
        return match[1] + json.dumps(label, ensure_ascii=False) if label != original else match[0]

    return html[:start] + DICTIONARY_ITEM.sub(restore, block) + html[end:]


def restore_page(html, title):
    html = re.sub(r'(<title\b[^>]*>).*?(</title>)',
                  lambda m: m[1] + escape(title, quote=False) + m[2], html,
                  count=1, flags=re.I | re.S)
    # Older ports translate canvas labels and text nodes, including game logos
    # split over several spans. Keep the original brand in these labels while
    # preserving Chinese controls, instructions and other headings.
    if 'globalThis.PlayLinkChinese = ' in html or 'globalThis.PureTVChinese = ' in html:
        old = '    function lookup(text) {'
        if 'const originalGameTitle = ' not in html:
            html = html.replace(old, '''    const originalGameTitle = document.title.toLowerCase();
    const joinedTitle = originalGameTitle.replace(/[^\\p{L}\\p{N}]/gu, '');
    function lookup(text) {
      if (text === document.title) return text;''', 1)
            old = '      if (!parent || parent.closest(ignored)) return;'
            html = html.replace(old, old + '''
      const brand = parent.closest('h1,h2,[role="heading"],.logo,[class*="wordmark"]');
      if (brand && originalGameTitle.includes(node.data.trim().toLowerCase()) &&
          brand.textContent.toLowerCase().replace(/[^\\p{L}\\p{N}]/gu, '').includes(joinedTitle)) return;''', 1)
    return html


def restore_player_branding(folder):
    """Update display text extracted from signed packages that predate PlayLink."""
    label = re.compile(rb'(?<![a-zA-Z0-9_./-])(?:pureTV|PureTV|PURETV)(?=[ <]|' + '：'.encode() + rb')')
    for asset in folder.rglob('*'):
        if asset.suffix.lower() not in ('.html', '.js', '.css', '.svg', '.webmanifest'):
            continue
        data = asset.read_bytes()
        updated = label.sub(b'PlayLink', data)
        if updated != data:
            asset.write_bytes(updated)


def restore_web_titles(folder, game):
    slug, title = game['id'], game['zh']
    # These original bilingual pages use both official titles in their tab.
    bilingual = 'en' in game and game['en'] != title
    paths = [folder / name for name in ('tv.html', 'android-entry.html')]
    if slug in PORT_NAMES:
        paths += [folder / n for n in ('controller.html', 'controller.js', 'game.js')]
    for pattern in TITLE_ASSETS.get(slug, ()):
        paths.extend(folder.glob(pattern))
    for path in dict.fromkeys(paths):
        if not path.is_file():
            continue
        data = path.read_bytes()
        text = data.decode('utf-8')
        if path.name in ('tv.html', 'android-entry.html'):
            old = re.search(r'<title\b[^>]*>(.*?)</title>', text, re.I | re.S)
            current = unescape(old[1]) if old else ''
            if not (bilingual and title in current and game['en'].lower() in current.lower()):
                text = restore_page(text, title)
        for alias in PORT_NAMES.get(slug, ()):
            text = text.replace(alias, title)
            if path.suffix == '.js' and not alias.isascii():
                encoded = ''.join(f'\\u{ord(c):04X}' if not c.isascii() else c for c in alias)
                text = re.sub(re.escape(encoded), lambda _: title, text, flags=re.I)
        if path.name == 'tv.html' or path.name == 'android-entry.html':
            # Do not translate the game's name inside the port's other labels.
            text = restore_translations(text, slug, title)
        if slug == 'tank' and path.name == 'nes-renderer.js':
            text = re.sub(r'if \(this.english\) (this.sprite\("battle_city", [^;]+;)\s*else this.chinese\("[^"]+", [^;]+;', r'\1', text)
        if path.name == 'renderer.js' and slug in ('jewel', 'tetris'):
            for alias, name in (('钻石', 'MAGIC'), ('方块', 'JEWELRY'), ('俄罗斯方块', 'TETRIS')):
                text = text.replace(f'this.chinese ? "{alias}" : "{name}"', f'"{name}"')
        updated = text.encode('utf-8')
        if updated != data:
            path.write_bytes(updated)

    manifest = folder / 'game-config.json'
    if manifest.is_file():
        text = manifest.read_text(encoding='utf-8')
        fields = {'name': title, 'nameZh': title, 'nameEn': game['en']}
        for key, value in fields.items():
            text = re.sub(r'("' + key + r'"\s*:\s*)"(?:[^"\\]|\\.)*"',
                          lambda m: m[1] + json.dumps(value, ensure_ascii=False), text, count=1)
        manifest.write_text(text, encoding='utf-8')
