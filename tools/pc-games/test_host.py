import ipaddress
import socket
import unittest
from unittest.mock import patch

from host import APK_SDK_TAGS, addresses, GamePage, LoopbackHTTPServer, with_controller_scripts


class NetworkStartupTests(unittest.TestCase):
    def test_loopback_and_lan_setup_do_not_require_dns(self):
        with (
            patch.object(socket, "getfqdn", side_effect=AssertionError("reverse DNS")),
            patch.object(socket, "gethostbyname_ex", side_effect=AssertionError("DNS")),
            LoopbackHTTPServer(("127.0.0.1", 0), GamePage) as server,
        ):
            self.assertEqual(server.server_name, "127.0.0.1")
            self.assertGreater(server.server_port, 0)
            for address in addresses():
                ip = ipaddress.IPv4Address(address)
                self.assertFalse(ip.is_loopback or ip.is_unspecified)


class GameEntryTests(unittest.TestCase):
    def test_signed_apks_with_and_without_the_sdk_share_one_host_script(self):
        scripts = '<script src="../playlink-gamepad.js"></script><script src="../pc-bridge.js"></script>'
        body = '<script>game.start()</script></head>'
        for old_sdk in ('', *APK_SDK_TAGS):
            html = '<head>' + old_sdk + body
            self.assertEqual(with_controller_scripts(html, scripts), '<head>' + scripts + body)
