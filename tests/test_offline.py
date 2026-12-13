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
    # 3D-Modell ganz oben unter den Kennzahlen, Bosch-Design eingebunden
    assert html.index('id="kpis"') < html.index('id="m3dCard"') < html.index('id="schemaCard"')
    assert "--supergraphic" in html and "V57 · läuft offline" in html
    assert html.count("var(--supergraphic)") == 1          # Farbband nur einmal (Kopfzeile)
    assert "BoschFlow3D" in html and "Plotly" in html
    # keine externen Dateien mehr nötig (Icons eingebettet, keine Skript-Quellen)
    assert "'icons/" not in html
    assert not re.search(r"<script[^>]+src=", html)


def test_christmas_edition(tmp_path):
    html = build_offline.bauen(tmp_path / "xmas.html", christmas=True).read_text(encoding="utf-8")
    assert "BoschFlow3DExtras" in html and "Christmas Edition · V57" in html
    normal = build_offline.bauen(tmp_path / "normal.html").read_text(encoding="utf-8")
    assert "BoschFlow3DExtras=function" not in normal and "xmasSnow" not in normal
