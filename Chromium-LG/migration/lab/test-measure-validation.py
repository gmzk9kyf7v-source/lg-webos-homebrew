#!/usr/bin/env python3
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("measure_summary", Path(__file__).with_name("measure-summary.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class Validation(unittest.TestCase):
    def test_invalid(self):
        header = "EPIC_METRICS\t1\tlab\t10\n"
        for sample in ["", header.replace("\t10", "\t0"), header.replace("\t10", "\t61"),
                       header+"S\t1\tnan\t100\t20\t100\t0\nE\t1\n",
                       header+"S\t1\t-1\t100\t20\t100\t0\nE\t1\n",
                       header+"S\t1\t1\t100\t200\t100\t0\nE\t1\n",
                       header+"S\t1\t1\t100\t20\t100\t0\nP\t1\t0\t1\t1\t1\t1\t0\nE\t1\n",
                       header+"S\t1\t1\t100\t20\t100\t0\nP\t1\t5\t1\t1\t1\t1\t0\nP\t1\t5\t2\t1\t1\t1\t0\nE\t1\n"]:
            with self.subTest(sample=sample), self.assertRaises(ValueError):
                module.summarize(iter(sample.splitlines()))
    def test_valid(self):
        result = module.summarize(iter("EPIC_METRICS\t1\tlab\t10\nS\t1\t1\t100\t20\t100\t0\nE\t1\n".splitlines()))
        self.assertEqual(result["completed_samples"], 1)
        self.assertEqual(result["browser_present_samples"], 0)

if __name__ == "__main__":
    unittest.main()
