"""Signing must reject the wrong client and TV builds without a usable launcher."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sign_android_client import validate_badging


class AndroidSigningIdentityTests(unittest.TestCase):
    def badging(self, package='com.ecojust.playlink.tv', code=12000, version='0.12.0'):
        return (f"package: name='{package}' versionCode='{code}' versionName='{version}'\n"
                "leanback-launchable-activity: name='com.ecojust.playlink.mobile.MainActivity'\n"
                "uses-feature-not-required: name='android.hardware.touchscreen'\n")

    def test_accepts_distinct_phone_and_tv_identity(self):
        self.assertEqual(validate_badging(self.badging(), 'android-tv', '0.12.0'), 'com.ecojust.playlink.tv')
        self.assertEqual(validate_badging(self.badging('com.ecojust.playlink.mobile'), 'android', '0.12.0'),
                         'com.ecojust.playlink.mobile')

    def test_rejects_substituted_client_wrong_version_or_code(self):
        for value in (self.badging('com.ecojust.playlink.mobile'), self.badging(code=11000),
                      self.badging(version='0.11.0'), ''):
            with self.subTest(value=value), self.assertRaises(ValueError):
                validate_badging(value, 'android-tv', '0.12.0')

    def test_tv_requires_leanback_and_no_required_touchscreen(self):
        for value in (self.badging().replace('leanback-launchable-activity:', 'launchable-activity:'),
                      self.badging().replace('uses-feature-not-required:', 'uses-feature:')):
            with self.subTest(value=value), self.assertRaises(ValueError):
                validate_badging(value, 'android-tv', '0.12.0')


if __name__ == '__main__':
    unittest.main()
