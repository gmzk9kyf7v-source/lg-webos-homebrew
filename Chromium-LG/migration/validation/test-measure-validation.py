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
    def test_v2_invalid_and_missing(self):
        h="EPIC_METRICS\t2\tlab\t10\n"
        for row in [
            "S\t1\t1\t100\t20\t100\t200\t100\t0\t0\t0",
            "S\t1\t1\t100\t20\t100\t0\t100\t-1\t0\t0",
            "S\t1\t1\t100\t20\t100\t0",
            "S\t1\t1\t100\t20\t100\t0\t100\t0\t0\tbroken",
        ]:
            with self.subTest(row=row),self.assertRaises(ValueError):
                module.summarize(iter((h+row+"\nE\t1\n").splitlines()))
        row="S\t1\t1\t100\t20\t100\t0\tNA\tNA\tNA\tNA\nE\t1\n"
        result=module.summarize(iter((h+row).splitlines()))
        for key in ["system_swap_used_MiB_not_app_consumption","system_swap_in_pages_per_second","system_swap_out_pages_per_second","system_memory_full_stall_percent"]:
            self.assertEqual(result[key]["valid"],0)
    def test_wire_format(self):
        valid="EPIC_METRICS\t3\tlab\t10\nS\t1\t10.0\t4000\t20\t40\t0\t0\t0\t0\t0\nE\t1\t0\n"
        for field in ['+4000','40_00','４０００','18446744073709551616','4000 ']:
            with self.subTest(field=field),self.assertRaises(ValueError):
                module.summarize(valid.replace('4000',field).splitlines())
        for field in ['1e1','1_0.0','+10.0','0x10','-0.0','1.2.3']:
            with self.subTest(field=field),self.assertRaises(ValueError):
                module.summarize(valid.replace('10.0',field).splitlines())
        for row in [valid.replace('E\t1\t0','E\t1\t0\t'),valid.replace('S\t1','S\tNA')]:
            with self.assertRaises(ValueError):module.summarize(row.splitlines())
        self.assertEqual(module.summarize(valid.replace('\n','\r\n').splitlines(True))['completed_samples'],1)

    def test_valid(self):
        result = module.summarize(iter("EPIC_METRICS\t1\tlab\t10\nS\t1\t1\t100\t20\t100\t0\nE\t1\n".splitlines()))
        self.assertEqual(result["completed_samples"], 1)
        self.assertEqual(result["browser_present_samples"], 0)

if __name__ == "__main__":
    unittest.main()
