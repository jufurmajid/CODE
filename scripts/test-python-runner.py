import json
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "python"))
from code_runner import run_code_json


class PythonRunnerTests(unittest.TestCase):
    def run_code(self, code):
        return json.loads(run_code_json(code, 5000))

    def test_basic_python(self):
        result = self.run_code('print("Hello World")')
        self.assertTrue(result["ok"])
        self.assertEqual(result["output"], "Hello World")

    def test_standard_library(self):
        code = 'import math\\nfrom collections import Counter\\nimport json\\nprint(math.sqrt(81))\\nprint(Counter("banana")["a"])\\nprint(json.dumps({"ok": True}))'
        result = self.run_code(code)
        self.assertTrue(result["ok"])
        self.assertEqual(result["output"], '9.0\\n3\\n{"ok": true}')

    def test_alternative_solution(self):
        result = self.run_code('x = sum([7, 8])\\nprint(x)')
        self.assertTrue(result["ok"])
        self.assertEqual(result["output"], "15")

    def test_syntax_error_is_returned(self):
        result = self.run_code('if True print("bad")')
        self.assertFalse(result["ok"])
        self.assertIn("SyntaxError", result["error"])

    def test_runtime_error_is_returned(self):
        result = self.run_code('print(1 / 0)')
        self.assertFalse(result["ok"])
        self.assertIn("ZeroDivisionError", result["error"])

    def test_infinite_loop_is_stopped(self):
        result = self.run_code('while True:\\n    pass')
        self.assertFalse(result["ok"])
        self.assertTrue(result["timedOut"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
