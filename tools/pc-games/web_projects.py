"""Read and stage games authored directly in the repository's web library."""
import json
from pathlib import Path
import shutil


WEB = Path(__file__).resolve().parents[2] / 'game-library' / 'web'


def web_projects(web=WEB):
    projects = []
    for manifest in sorted(web.glob('*/game-config.json')):
        config = json.loads(manifest.read_text(encoding='utf-8-sig'))
        if 'category' not in config:
            continue
        if config['id'] != manifest.parent.name:
            raise ValueError(f'Game ID must match the project directory: {manifest}')
        project = {'id': config['id'], 'zh': config['name'], 'en': config['nameEn'],
                   'category': config['category'],
                   'playUrl': f"https://ecojust.github.io/pureTV/games/{config['id']}/tv.html"}
        if 'versionCode' in config:
            project['versionCode'] = config['versionCode']
        if config.get('upstream'):
            project['upstream'] = config['upstream']
        projects.append(project)
    return projects


def stage_web_projects(output, projects):
    for game in projects:
        shutil.copytree(WEB / game['id'], output / game['id'])
