"""The lesson checks catch what they're meant to: later ideas and untrue comments in Read and Try
code, and Check solutions shown on a Read screen or in a worked example."""
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import worked_examples as w  # noqa: E402


def stage(read_code, try_code='print(1)', blocks=('Run it.',)):
    return {'id': 'demo', 'steps': {'read': [{'title': 'A screen', 'blocks': list(blocks), 'code': read_code}],
                                    'try': [{'title': 'A try', 'pip': 'Change it.', 'code': try_code, 'original': '1\n'}]}}


CHECK = {'id': 'x-check-low', 'stage': 'demo', 'type': 'code', 'check': True,
         'starter': 'def warn(level):\n    pass\n',
         'solution': 'def warn(level):\n    if level <= 20:\n        return "low"\n    return "ok"'}


class ReadAndTryScreens(unittest.TestCase):
    def test_a_loop_before_chapter_3_is_flagged(self):
        found = w.screen_problems(stage('for n in [1, 2]:\n    print(n)'), chapter=2)
        self.assertTrue(any('for (Chapter 3)' in p for p in found), found)

    def test_the_same_loop_in_chapter_3_passes(self):
        self.assertEqual(w.screen_problems(stage('for n in [1, 2]:\n    print(n)'), chapter=3), [])

    def test_def_and_return_are_taught_from_chapter_2_on_read_screens(self):
        code = 'def double(n):\n    return n * 2\n\nprint(double(3))'
        self.assertEqual(w.screen_problems(stage(code), chapter=2), [])
        self.assertTrue(w.screen_problems(stage(code), chapter=1))

    def test_an_untrue_prints_comment_is_flagged(self):
        found = w.screen_problems(stage('print(2 + 2)  # prints 5'), chapter=0)
        self.assertTrue(any('says it prints' in p for p in found), found)

    def test_a_true_prints_comment_passes(self):
        self.assertEqual(w.screen_problems(stage('print(2 + 2)  # prints 4'), chapter=0), [])

    def test_try_code_is_checked_too(self):
        found = w.screen_problems(stage('print(1)', try_code='total = 0\ntotal += 1\nprint(total)'), chapter=1)
        self.assertTrue(any('Try' in p for p in found), found)


class CheckSolutionsStayHidden(unittest.TestCase):
    def test_a_check_line_in_read_code_is_flagged(self):
        stages = [stage('level = 5\nif level <= 20:\n    print("low")')]
        found = w.check_solution_problems([CHECK], stages)
        self.assertTrue(any('if level <= 20:' in p and 'x-check-low' in p for p in found), found)

    def test_a_check_line_in_read_text_is_flagged(self):
        stages = [stage('print(1)', blocks=('Write `return "low"` when it is low.',))]
        self.assertTrue(w.check_solution_problems([CHECK], stages))

    def test_a_check_line_in_a_worked_example_is_flagged(self):
        practise = {'id': 'x-near', 'stage': 'demo', 'type': 'code', 'solution': 'x = 1',
                    'workedExample': {'problem': 'A battery.', 'close': 'Done.',
                                      'steps': [{'text': 'Test it.', 'code': 'level = 9\nif level <= 20:\n    print(1)  # prints 1'}]}}
        found = w.check_solution_problems([CHECK, practise], [])
        self.assertTrue(any('x-near worked example' in p for p in found), found)

    def test_starter_lines_and_structure_lines_dont_count(self):
        stages = [stage('def warn(level):\n    return None')]
        self.assertEqual(w.check_solution_problems([CHECK], stages), [])


if __name__ == '__main__':
    unittest.main()
