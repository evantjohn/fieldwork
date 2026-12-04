"""Links in the README and the published docs point at published files and real headings."""
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from public_source import DOCS, is_public_path  # noqa: E402

LINK = re.compile(r'!?\[[^\]]*\]\(([^)\s]+)\)')


def anchor(heading):
    """GitHub's anchor for a heading: lower case, punctuation dropped, spaces as hyphens."""
    text = re.sub(r'[^\w\- ]', '', heading.strip().lower().replace('’', ''))
    return text.replace(' ', '-')


def anchors(path):
    return {anchor(line.lstrip('#')) for line in path.read_text().splitlines() if line.startswith('#')}


def pages():
    return [ROOT / 'README.md'] + [ROOT / 'docs' / name for name in sorted(DOCS)]


class DocLinks(unittest.TestCase):
    def test_every_relative_link_reaches_a_published_file_and_heading(self):
        for page in pages():
            text = re.sub(r'```.*?```', '', page.read_text(), flags=re.S)
            for target in LINK.findall(text):
                if re.match(r'(https?|mailto):', target):
                    continue
                with self.subTest(page=page.relative_to(ROOT).as_posix(), link=target):
                    file, _, fragment = target.partition('#')
                    dest = (page.parent / file).resolve() if file else page
                    rel = dest.relative_to(ROOT).as_posix()
                    self.assertTrue(dest.is_file(), f'{rel} is missing')
                    self.assertTrue(is_public_path(rel), f'{rel} is not published')
                    if fragment and dest.suffix == '.md':
                        self.assertIn(fragment, anchors(dest), f'{rel} has no heading #{fragment}')

    def test_the_readme_stays_short(self):
        # The front page is a summary; the detail lives in docs/. Code blocks, image text and
        # link targets aren't counted.
        text = (ROOT / 'README.md').read_text()
        text = re.sub(r'```.*?```', '', text, flags=re.S)
        text = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', text)
        text = re.sub(r'\]\([^)]*\)', ']', text)
        self.assertLessEqual(len(text.split()), 650)


if __name__ == '__main__':
    unittest.main()
