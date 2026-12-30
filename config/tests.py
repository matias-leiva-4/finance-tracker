import os
import subprocess
import sys
from io import StringIO
from pathlib import Path

from django.core.management import call_command
from django.core.management.utils import get_random_secret_key
from django.test import SimpleTestCase

BASE_DIR = Path(__file__).resolve().parent.parent
PRINT_DEBUG = "from django.conf import settings; print(settings.DEBUG)"


class ProductionSettingsTests(SimpleTestCase):
    def run_python(self, *args, debug=None, secret_key=None):
        env = os.environ.copy()
        env.pop("DJANGO_DEBUG", None)
        env.pop("DJANGO_SECRET_KEY", None)
        env["DJANGO_SETTINGS_MODULE"] = "config.settings"
        if debug is not None:
            env["DJANGO_DEBUG"] = debug
        if secret_key is not None:
            env["DJANGO_SECRET_KEY"] = secret_key
        return subprocess.run(
            [sys.executable, *args],
            cwd=BASE_DIR,
            env=env,
            capture_output=True,
            text=True,
        )

    def test_missing_secret_key_fails_when_debug_off(self):
        result = self.run_python("-c", PRINT_DEBUG)

        self.assertNotEqual(result.returncode, 0)
        self.assertIn("DJANGO_SECRET_KEY must be set when DEBUG is off.", result.stderr)

    def test_empty_secret_key_fails_when_debug_off(self):
        result = self.run_python("-c", PRINT_DEBUG, secret_key="")

        self.assertNotEqual(result.returncode, 0)
        self.assertIn("DJANGO_SECRET_KEY must be set when DEBUG is off.", result.stderr)

    def test_debug_is_off_unless_exactly_true(self):
        for value in ["true", "1", "yes", ""]:
            with self.subTest(value=value):
                result = self.run_python(
                    "-c", PRINT_DEBUG, debug=value, secret_key=get_random_secret_key()
                )

                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(result.stdout.strip(), "False")

    def test_debug_is_on_when_set_to_true(self):
        result = self.run_python("-c", PRINT_DEBUG, debug="True")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(), "True")

    def test_production_settings_pass_deploy_check(self):
        result = self.run_python(
            "manage.py",
            "check",
            "--deploy",
            "--fail-level",
            "WARNING",
            secret_key=get_random_secret_key(),
        )

        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_errors_are_logged_to_stderr_when_debug_off(self):
        result = self.run_python(
            "-c",
            "import django; django.setup(); import logging; "
            "logging.getLogger('django.request').error('probe-500-error')",
            secret_key=get_random_secret_key(),
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("probe-500-error", result.stderr)


class OpenAPISchemaTests(SimpleTestCase):
    def test_committed_schema_matches_the_api(self):
        generated = StringIO()
        call_command("spectacular", "--validate", "--fail-on-warn", stdout=generated)

        committed = (BASE_DIR / "schema.yml").read_text()

        self.assertEqual(
            generated.getvalue(),
            committed,
            "schema.yml is out of date: run "
            "python manage.py spectacular --file schema.yml --validate --fail-on-warn",
        )
