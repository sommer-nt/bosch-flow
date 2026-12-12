"""Baut die Offline-Version als eine einzige HTML-Datei: index.html (Rechenkern + Oberfläche, unverändert)
plus interaktives 3D-Modell (offline/modell3d.js) und eingebettetes plotly.js – ohne Server, ohne Internet.

    python tools/build_offline.py            # schreibt dist/Bosch_Flow_Offline.html
"""
from __future__ import annotations

import base64
import re
import sys
from pathlib import Path

import plotly

ROOT = Path(__file__).resolve().parent.parent
QUELLE = ROOT / "index.html"
MODUL = ROOT / "offline" / "modell3d.js"
ZIEL = ROOT / "dist" / "Bosch_Flow_Offline.html"
ICONS = ROOT / "bosch_flow" / "daten" / "icons"
# optionale Icon-Dateien der index.html → Bosch-Piktogramme der App, eingebettet
ICON_DATEIEN = {"icons/station.svg": "station.svg", "icons/pump.svg": "pumpe.svg",
                "icons/tap-water.svg": "trinkwasser.svg"}
PLOTLY = Path(plotly.__file__).parent / "package_data" / "plotly.min.js"

KARTE = """
      <div class="card" id="m3dCard"><h2>3D-Modell Rohrnetz<span style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">
        <span class="seg" id="m3dModus"><button>Geschwindigkeit</button><button>Nennweite</button></span>
        <span class="seg" id="m3dHuelle"><button>Gebäudehülle</button><button>nur Rohre</button></span>
        <span class="seg" id="m3dUmfang" style="display:none"><button>Alle Stränge</button><button>Aktiver Strang</button></span>
        </span></h2>
        <div class="body"><div id="m3dPlot" style="width:100%;min-height:460px"></div><div class="note" id="m3dNote"></div></div></div>
"""
STIL = """<style>
  #m3dCard h2{flex-wrap:wrap;row-gap:6px}
  #m3dCard .seg button{padding:5px 10px}
  @media print{#m3dCard{break-inside:avoid}}
</style>
"""


def bauen(ziel: Path = ZIEL) -> Path:
    html = QUELLE.read_text(encoding="utf-8")
    anker = '<div class="card" id="tableCard">'
    if anker not in html:
        sys.exit("Ankerpunkt (Auslegungs-Tabelle) in index.html nicht gefunden")
    html = html.replace(anker, KARTE.strip() + "\n      " + anker, 1)
    for alt, datei in ICON_DATEIEN.items():
        daten = base64.b64encode((ICONS / datei).read_bytes()).decode()
        html = html.replace(f"'{alt}'", f"'data:image/svg+xml;base64,{daten}'", 1)
    html = html.replace("</head>", STIL + "</head>", 1)
    html = re.sub(r"<title>(.*?)</title>", r"<title>\1 (Offline mit 3D)</title>", html, count=1)
    plotly_js = PLOTLY.read_text(encoding="utf-8").replace("</script", "<\\/script")
    modul = MODUL.read_text(encoding="utf-8")
    skripte = f"<script>{plotly_js}</script>\n<script>\n{modul}\n</script>\n"
    pos = html.rfind("</body>")
    html = html[:pos] + skripte + html[pos:]
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_text(html, encoding="utf-8")
    return ziel


if __name__ == "__main__":
    p = bauen(Path(sys.argv[1]) if len(sys.argv) > 1 else ZIEL)
    print(f"{p} ({p.stat().st_size / 1e6:.1f} MB)")
