"""在内存中破坏证据，不改动原始研究卡。"""
import copy
import unittest
from audit import inspect_cards, read, PostLinks


class AuditTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = read('regimes/records.json')

    def reject(self, change):
        work = copy.deepcopy(self.db)
        change(work)
        with self.assertRaises(ValueError):
            inspect_cards(work)

    def test_history_and_alias(self):
        old = read('scale/records.json')['candidates'][0]['source'].upper()
        self.reject(lambda db: db['candidates'][0]['aliases'].append(old))

    def test_branch_instead_of_hash(self):
        self.reject(lambda db: db['candidates'][0].update(version='main'))

    def test_lines_out_of_bounds(self):
        self.reject(lambda db: db['candidates'][0]['files'][0].update(ranges='1-99999999'))

    def test_license_digest(self):
        self.reject(lambda db: db['candidates'][0]['license']['evidence'].update(sha256=''))

    def test_post_link(self):
        self.reject(lambda db: db['xPosts'][0]['redirect'].update(to='https://example.invalid'))

    def test_anchor_instead_of_label(self):
        parser = PostLinks()
        parser.feed('<a href="https://t.co/Example123">pic.twitter.com/OtherLink</a>')
        self.assertEqual(parser.links, {'https://t.co/Example123'})

    def test_integration_claim(self):
        self.reject(lambda db: db['adapters'][0].update(integrated=True))

    def test_unrelated_evidence(self):
        self.reject(lambda db: db['recipes'][0].update(evidence=db['recipes'][1]['evidence']))


if __name__ == '__main__':
    unittest.main()
