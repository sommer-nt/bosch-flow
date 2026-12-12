"""Offline-Version: eine HTML-Datei aus index.html + 3D-Modell + plotly.js, Rechenkern unverändert."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import build_offline  # noqa: E402


def test_offline_build(tmp_path):
    ziel = build_offline.bauen(tmp_path / "offline.html")
    html = ziel.read_text(encoding="utf-8")
    orig = (ROOT / "index.html").read_text(encoding="utf-8")
    # Rechenkern Wort für Wort aus index.html übernommen
    kern = re.search(r"function compute\(strangOverride\)\{.*?\n\}\n", orig, re.S).group(0)
    assert kern in html
    assert 'id="m3dCard"' in html and 'id="m3dPlot"' in html
    assert "BoschFlow3D" in html and "Plotly" in html
    # keine externen Dateien mehr nötig (Icons eingebettet, keine Skript-Quellen)
    assert "'icons/" not in html
    assert not re.search(r"<script[^>]+src=", html)
