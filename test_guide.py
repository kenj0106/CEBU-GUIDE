import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class GuideTests(unittest.TestCase):
    def test_starter_destinations(self):
        places = json.loads((ROOT / "destinations.json").read_text(encoding="utf-8"))
        self.assertEqual(len(places), 9)
        self.assertEqual(len({place["id"] for place in places}), 9)
        for place in places:
            with self.subTest(place=place["id"]):
                self.assertRegex(place["image"], r"^images/[a-z0-9-]+\.jpg$")
                self.assertTrue((ROOT / place["image"]).is_file())

    def test_github_pages_paths(self):
        for filename in ("index.html", "admin.html"):
            with self.subTest(page=filename):
                page = (ROOT / filename).read_text(encoding="utf-8")
                self.assertNotRegex(page, r"""(?:href|src)=["']/""")
                self.assertIn('type="module"', page)

    def test_controls_hidden_before_initialisation(self):
        page = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="reviews" hidden', page)
        self.assertNotIn("admin.html", page)
        self.assertNotIn("admin-link", (ROOT / "index.js").read_text(encoding="utf-8"))
