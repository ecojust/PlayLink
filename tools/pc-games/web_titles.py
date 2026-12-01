"""Update visible PlayLink branding when extracting older signed games."""
import re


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
