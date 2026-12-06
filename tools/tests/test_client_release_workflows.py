"""Keep unified client releases gated by verified builds and isolated artifacts.

Run with ``python -m unittest discover -s tools/tests -p test_client_release_workflows.py``.
PyYAML is required; BaseLoader deliberately preserves GitHub's ``on`` key and
boolean-looking workflow expressions instead of YAML 1.1 coercion.
"""
import ast
from pathlib import Path, PurePosixPath
import re
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[2]
WORKFLOWS = ROOT / '.github' / 'workflows'
DESKTOP_ARTIFACTS = {
    'playlink-windows-x64', 'playlink-macos-arm64',
    'playlink-macos-x64', 'playlink-linux-x64',
}
SIGNED_ANDROID = 'playlink-android-signed'
SIGNED_TV = 'playlink-android-tv-signed'


def workflow(name):
    return yaml.load((WORKFLOWS / name).read_text(encoding='utf-8'), Loader=yaml.BaseLoader)


def action_steps(job, action):
    return [step for step in job.get('steps', [])
            if step.get('uses', '').split('@', 1)[0] == action]


def dependencies(job):
    value = job.get('needs', [])
    return {value} if isinstance(value, str) else set(value)


def condition(expression, *, ref='refs/tags/desktop-v0.10.9',
              event='push', repository='ecojust/PlayLink', sign=True):
    """Evaluate the small, explicit boolean guards used by the release workflows.

    This interprets a whitelisted AST, never evals workflow text or shell code.
    Unknown syntax fails the test so a changed guard must receive review.
    """
    source = str(expression).strip()
    if source.startswith('${{') and source.endswith('}}'):
        source = source[3:-2].strip()
    source = re.sub(r'!(?!=)', ' not ', source.replace('&&', ' and ').replace('||', ' or ')).strip()
    values = {'github': {'ref': ref, 'event_name': event, 'repository': repository},
              'inputs': {'sign_release': sign}, 'true': True, 'false': False}

    def visit(node):
        if isinstance(node, ast.Expression):
            return visit(node.body)
        if isinstance(node, ast.Constant) and isinstance(node.value, (bool, str)):
            return node.value
        if isinstance(node, ast.Name) and node.id in values:
            return values[node.id]
        if isinstance(node, ast.Attribute):
            return visit(node.value)[node.attr]
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Not):
            return not visit(node.operand)
        if isinstance(node, ast.BoolOp) and isinstance(node.op, (ast.And, ast.Or)):
            parts = [bool(visit(value)) for value in node.values]
            return all(parts) if isinstance(node.op, ast.And) else any(parts)
        if isinstance(node, ast.Compare) and len(node.ops) == 1:
            left, right = visit(node.left), visit(node.comparators[0])
            if isinstance(node.ops[0], ast.Eq):
                return left == right
            if isinstance(node.ops[0], ast.NotEq):
                return left != right
        if (isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
                and node.func.id == 'startsWith' and len(node.args) == 2 and not node.keywords):
            return visit(node.args[0]).startswith(visit(node.args[1]))
        raise AssertionError(f'Unsupported release guard syntax: {ast.dump(node)}')

    return bool(visit(ast.parse(source, mode='eval')))


class ClientReleaseWorkflowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.desktop = workflow('desktop.yml')
        cls.android = workflow('android-phone.yml')

    def test_desktop_release_waits_for_both_clients_and_offline_verification(self):
        jobs = self.desktop['jobs']
        android = jobs['android-phone']
        self.assertEqual(android['uses'], './.github/workflows/android-phone.yml')
        self.assertEqual(android['secrets'], 'inherit')
        self.assertTrue(condition(android['with']['sign_release']))
        for ref in ('refs/heads/master', 'refs/pull/1/merge', 'refs/tags/android-phone-v0.1.0'):
            with self.subTest(ref=ref):
                self.assertFalse(condition(android['with']['sign_release'], ref=ref))
        self.assertTrue({'build', 'offline-tv', 'android-phone'} <= dependencies(jobs['publish']))
        self.assertNotEqual(jobs['publish'].get('continue-on-error'), 'true')

    def test_publisher_downloads_only_named_release_artifacts_into_separate_directories(self):
        downloads = action_steps(self.desktop['jobs']['publish'], 'actions/download-artifact')
        self.assertEqual(len(downloads), 6)
        self.assertEqual({step['with'].get('name') for step in downloads},
                         DESKTOP_ARTIFACTS | {SIGNED_ANDROID, SIGNED_TV})
        paths = {}
        for step in downloads:
            options = step['with']
            self.assertNotIn('pattern', options, 'Broad artifact patterns can include debug or unsigned APKs')
            self.assertNotEqual(options.get('merge-multiple'), 'true')
            paths[options['name']] = PurePosixPath(options['path'])
        android = paths[SIGNED_ANDROID]
        for artifact in DESKTOP_ARTIFACTS:
            desktop = paths[artifact]
            self.assertNotEqual(android, desktop)
            self.assertNotIn(android, desktop.parents)
            self.assertNotIn(desktop, android.parents)

    def test_release_validation_and_download_verification_precede_publication(self):
        publish = self.desktop['jobs']['publish']
        steps = publish['steps']
        scripts = [(index, step) for index, step in enumerate(steps)
                   if 'tools/client_release.py' in step.get('run', '')]
        self.assertEqual(len(scripts), 1)
        index, step = scripts[0]
        self.assertEqual(step['env']['SOURCE_SHA'], '${{ github.sha }}')
        self.assertEqual(step['env']['RELEASE_TAG'], '${{ github.ref_name }}')
        self.assertNotEqual(step.get('continue-on-error'), 'true')
        for download in action_steps(publish, 'actions/download-artifact'):
            self.assertLess(steps.index(download), index)
        source = step['run']
        # Parse the embedded Python so flag/check assertions survive formatting changes.
        blocks = list(re.finditer(r"python(?:3)?\s+-\s+<<['\"]?(\w+)['\"]?\n(.*?)\n\1(?:\n|$)",
                                  source, re.DOTALL))
        modules = [(block, ast.parse(block.group(2))) for block in blocks]
        calls = [(block, node) for block, module in modules for node in ast.walk(module)
                 if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute)
                 and isinstance(node.func.value, ast.Name) and node.func.value.id == 'subprocess'
                 and node.func.attr == 'run' and node.args and isinstance(node.args[0], ast.List)]

        def string_args(call):
            return [arg.value for arg in call.args[0].elts if isinstance(arg, ast.Constant)]

        validators = [(block, call) for block, call in calls
                      if 'tools/client_release.py' in string_args(call)]
        self.assertEqual(len(validators), 1)
        validator_block, validator = validators[0]
        args = string_args(validator)
        for flag in ('--desktop-dir', '--android-dir', '--android-tv-dir', '--output', '--version', '--source-sha',
                     '--build-tools', '--certificate-file'):
            self.assertIn(flag, args)
        self.assertTrue(any(option.arg == 'check' and isinstance(option.value, ast.Constant)
                            and option.value.value is True for option in validator.keywords))
        downloads = [(block, call) for block, call in calls
                     if string_args(call)[:3] == ['gh', 'release', 'download']]
        self.assertEqual(len(downloads), 1)
        roundtrip_block, download = downloads[0]
        self.assertTrue(any(option.arg == 'check' and isinstance(option.value, ast.Constant)
                            and option.value.value is True for option in download.keywords))
        roundtrip = ast.parse(roundtrip_block.group(2))
        assertions = [node.test for node in ast.walk(roundtrip) if isinstance(node, ast.Assert)]
        self.assertTrue(any(isinstance(node, ast.Compare) and len(node.ops) == 1
                            and isinstance(node.ops[0], ast.Eq)
                            and isinstance(node.left, ast.Call)
                            and isinstance(node.left.func, ast.Name) and node.left.func.id == 'sha'
                            and isinstance(node.comparators[0], ast.Call)
                            and isinstance(node.comparators[0].func, ast.Name)
                            and node.comparators[0].func.id == 'sha' for node in assertions),
                        'Every downloaded asset must be compared with the verified local file')
        self.assertTrue(any(isinstance(node, ast.Subscript) and isinstance(node.slice, ast.Constant)
                            and node.slice.value == 'isDraft' for node in assertions),
                        'Remote asset verification must still run against a draft')
        self.assertTrue(any(isinstance(node, ast.Constant) and node.value == 'sha256'
                            for node in ast.walk(roundtrip)))
        self.assertTrue(any(isinstance(node, ast.Assert)
                            and any(isinstance(child, ast.SetComp) for child in ast.walk(node))
                            and any(isinstance(child, ast.Constant) and child.value == 'assets'
                                    for child in ast.walk(node)) for node in ast.walk(roundtrip)),
                        'Unexpected remote assets must block publication')
        upload = re.search(r'(?m)^\s*gh\s+release\s+upload\b', source)
        public = list(re.finditer(r'--draft=false\b', source))
        self.assertIsNotNone(upload)
        self.assertEqual(len(public), 1)
        self.assertLess(validator_block.start(), upload.start())
        self.assertLess(upload.start(), roundtrip_block.start())
        self.assertLess(roundtrip_block.end(), public[0].start())

    def test_reusable_android_build_requires_explicit_signing_opt_in(self):
        call = self.android['on']['workflow_call']
        sign = call['inputs']['sign_release']
        self.assertEqual(sign['type'], 'boolean')
        self.assertEqual(sign.get('default'), 'false')
        self.assertEqual(sign.get('required', 'false'), 'false')
        self.assertEqual(set(call['secrets']), {
            'PLAYLINK_KEYSTORE_BASE64', 'PLAYLINK_KEYSTORE_PASSWORD',
            'PURETV_KEYSTORE_BASE64', 'PURETV_KEYSTORE_PASSWORD',
        })
        for secret in call['secrets'].values():
            self.assertEqual(secret.get('required', 'false'), 'false')
        self.assertEqual(call['outputs']['signed_artifact_name']['value'],
                         '${{ jobs.sign.outputs.artifact_name }}')
        self.assertEqual(call['outputs']['signed_artifact_id']['value'],
                         '${{ jobs.sign.outputs.artifact_id }}')

    def test_android_signing_guard_rejects_prs_branches_forks_and_missing_opt_in(self):
        job = self.android['jobs']['sign']
        self.assertTrue({'build', 'tv-device'} <= dependencies(job))
        self.assertTrue(condition(job['if']))
        for changed in ({'sign': False}, {'event': 'pull_request'},
                        {'repository': 'someone/PlayLink'}, {'ref': 'refs/heads/master'},
                        {'ref': 'refs/tags/android-phone-v0.1.0'}):
            with self.subTest(**changed):
                self.assertFalse(condition(job['if'], **changed))
        self.assertNotEqual(job.get('continue-on-error'), 'true')

    def test_signed_apk_is_separate_from_debug_reports_and_unsigned_inputs(self):
        build = self.android['jobs']['build']
        uploads = action_steps(build, 'actions/upload-artifact')
        self.assertNotIn(SIGNED_ANDROID, {step['with']['name'] for step in uploads})
        debug = next(step['with'] for step in uploads if step['with']['name'] == 'playlink-android-debug')
        self.assertIn('/apk/debug/', debug['path'])
        self.assertNotIn('/apk/release/', debug['path'])
        self.assertNotIn('signed/', debug['path'])
        signing = self.android['jobs']['sign']
        download = action_steps(signing, 'actions/download-artifact')
        self.assertEqual([step['with']['name'] for step in download], ['playlink-android-unsigned', 'playlink-android-tv-unsigned'])
        signed = action_steps(signing, 'actions/upload-artifact')
        self.assertEqual([step['with']['name'] for step in signed], [SIGNED_ANDROID, SIGNED_TV])
        self.assertEqual(signed[0]['with']['path'].rstrip('/'), 'signed/phone')
        self.assertEqual(signed[1]['with']['path'].rstrip('/'), 'signed/tv')
        self.assertEqual(signed[0]['with']['if-no-files-found'], 'error')

    def test_tv_device_install_and_navigation_are_required_before_signing(self):
        job = self.android['jobs']['tv-device']
        self.assertIn('build', dependencies(job))
        self.assertNotEqual(job.get('continue-on-error'), 'true')
        emulator = action_steps(job, 'reactivecircus/android-emulator-runner')
        self.assertEqual(len(emulator), 1)
        self.assertEqual(emulator[0]['with']['target'], 'android-tv')
        self.assertEqual(emulator[0]['with']['api-level'], '36')
        self.assertEqual(emulator[0]['with']['arch'], 'x86_64')
        self.assertEqual(emulator[0]['with']['script'], 'bash android/tests/run-tv-device-checks.sh')
        device_script = (ROOT / 'android/tests/run-tv-device-checks.sh').read_text()
        self.assertIn(':tv:connectedDebugAndroidTest', device_script)
        self.assertIn('trap collect_failure EXIT', device_script)
        self.assertIn('tv-device', dependencies(self.android['jobs']['sign']))

    def test_tv_artifacts_remain_isolated(self):
        downloads = action_steps(self.desktop['jobs']['publish'], 'actions/download-artifact')
        paths = {step['with']['name']: PurePosixPath(step['with']['path']) for step in downloads}
        tv_path = paths[SIGNED_TV]
        for name, path in paths.items():
            if name != SIGNED_TV:
                self.assertNotEqual(tv_path, path)
                self.assertNotIn(tv_path, path.parents)
                self.assertNotIn(path, tv_path.parents)
        sign_script = next(step['run'] for step in self.android['jobs']['sign']['steps']
                           if 'tools/sign_android_client.py' in step.get('run', ''))
        self.assertIn('--variant android-tv', sign_script)
        self.assertIn('--variant android ', sign_script)
        self.assertIn('--certificate-file tools/playlink-release-certificate-v2.sha256', sign_script)

    def test_tag_builds_are_not_cancelled_by_branch_or_reusable_workflow_activity(self):
        for name, data in (('desktop', self.desktop), ('android', self.android)):
            with self.subTest(workflow=name):
                concurrency = data['concurrency']
                self.assertIn('github.ref', concurrency['group'])
                self.assertIn('github.workflow', concurrency['group'])
                self.assertFalse(condition(concurrency['cancel-in-progress']))
                self.assertTrue(condition(concurrency['cancel-in-progress'], ref='refs/heads/master'))
        self.assertNotEqual(self.desktop['concurrency']['group'], self.android['concurrency']['group'])

    def test_standalone_phone_publisher_is_removed(self):
        self.assertFalse((WORKFLOWS / 'publish-android-phone.yml').exists(),
                         'The Android client must be published by the unified client release')


if __name__ == '__main__':
    unittest.main()
