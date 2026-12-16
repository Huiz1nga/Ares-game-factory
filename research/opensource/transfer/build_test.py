"""在内存中破坏副本，验证不合格卡片不会进入模块。"""
import copy
import json
import unittest
from build import local, prepare


class RejectBadCards(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base=json.loads(local('catalog.json'))

    def reject(self, edit):
        data=copy.deepcopy(self.base)
        edit(data)
        with self.assertRaises(ValueError):
            prepare(data)

    def test_history_duplicate(self):
        self.reject(lambda c:c['newEvidence'][0].update(source='GODOTENGINE/GODOT'))

    def test_missing_license(self):
        self.reject(lambda c:c['newEvidence'][0]['license']['evidence'].update(sha256=''))

    def test_moving_ref(self):
        self.reject(lambda c:c['newEvidence'][0].update(version='main'))

    def test_external_anchor(self):
        self.reject(lambda c:c['newEvidence'][0].update(url='https://invalid.example'))

    def test_cross_project_anchor(self):
        self.reject(lambda c:c['newEvidence'][0].update(url=c['newEvidence'][1]['url']))

    def test_invalid_lines(self):
        self.reject(lambda c:c['newEvidence'][0]['files'][0].update(ranges='1-99999999'))

    def test_missing_pattern(self):
        self.reject(lambda c:c['cards'].pop(0))

    def test_missing_numeric_tuning(self):
        self.reject(lambda c:c['cards'][0].update(action='改善玩法体验'))

    def test_duplicate_issue(self):
        self.reject(lambda c:c['cards'][-1]['issues'].append(c['cards'][-2]['issues'][0]))

    def test_invalid_markup(self):
        self.reject(lambda c:c['cards'][0].update(limit='<a href="#">X</a>'))

    def test_missing_limit(self):
        self.reject(lambda c:c['cards'][0].update(limit=' '))


if __name__=='__main__':
    unittest.main()
