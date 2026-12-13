"""Baut die Offline-Version als eine einzige HTML-Datei: index.html (Rechenkern + Oberfläche, unverändert)
plus interaktives 3D-Modell (offline/modell3d.js) und eingebettetes plotly.js – ohne Server, ohne Internet.

    python tools/build_offline.py            # schreibt dist/Bosch_Flow_Rechner_57.html
    python tools/build_offline.py --christmas  # Christmas Edition: dist/Bosch_Flow_Rechner_57_Xmas.html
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
XMAS = ROOT / "offline" / "christmas.js"
DESIGN = ROOT / "offline" / "bosch-design.css"
LESBAR = ROOT / "offline" / "lesbar.js"
VERSION = "57"   # Stand der HTML-Ausgabe (Rechenkern V56, unverändert)
ZIEL = ROOT / "dist" / f"Bosch_Flow_Rechner_{VERSION}.html"
ZIEL_XMAS = ROOT / "dist" / f"Bosch_Flow_Rechner_{VERSION}_Xmas.html"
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
  .m3d-hinweis{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.72);color:#fff;
    padding:10px 16px;font-size:14px;pointer-events:none;opacity:0;transition:opacity .25s;z-index:5;white-space:nowrap}
  .m3d-hinweis.an{opacity:1}
  #m3dPlot.ruhend .gl-container,#m3dPlot.ruhend canvas,#m3dPlot.ruhend .svg-container{pointer-events:none!important;touch-action:pan-y!important}
  .m3d-aktiv{position:absolute;right:10px;top:10px;z-index:6;border:0;background:#007bc0;color:#fff;font:inherit;font-size:13px;
    font-weight:700;padding:9px 14px;cursor:pointer}
  @media print{#m3dCard{display:none!important}}
</style>
"""
XMAS_STIL = """<style>
  #xmasSnow{position:fixed;inset:0;pointer-events:none;z-index:9998}
  .tagpill.xmas{background:#ed0007;color:#fff;border:0;font-weight:700}
  @media print{#xmasSnow{display:none}}
</style>
"""


def bauen(ziel: Path = ZIEL, christmas: bool = False) -> Path:
    html = QUELLE.read_text(encoding="utf-8")
    anker = '<div class="kpis" id="kpis"></div>'          # 3D-Modell direkt unter den Kennzahlen, ganz oben
    if anker not in html:
        sys.exit("Ankerpunkt (Kennzahlen) in index.html nicht gefunden")
    html = html.replace(anker, anker + "\n      " + KARTE.strip(), 1)
    for alt, datei in ICON_DATEIEN.items():
        daten = base64.b64encode((ICONS / datei).read_bytes()).decode()
        html = html.replace(f"'{alt}'", f"'data:image/svg+xml;base64,{daten}'", 1)
    design = DESIGN.read_text(encoding="utf-8")
    html = html.replace("</head>", STIL + f"<style>\n{design}</style>\n</head>", 1)
    zusatz = f"V{VERSION} · Christmas Edition 🎄" if christmas else f"V{VERSION}"
    html = re.sub(r"<title>(.*?)</title>", rf"<title>\1 ({zusatz})</title>", html, count=1)
    if christmas:
        html = html.replace("</head>", XMAS_STIL + "</head>", 1)
        html = html.replace('<div class="tagpill">läuft offline im Browser</div>',
                            f'<div class="tagpill xmas">🎄 Christmas Edition · V{VERSION}</div>', 1)
        html = html.replace("3D-Modell Rohrnetz<", "3D-Modell Rohrnetz 🎄<", 1)
    html = html.replace('<div class="tagpill">läuft offline im Browser</div>',
                        f'<div class="tagpill">V{VERSION} · läuft offline im Browser</div>', 1)
    plotly_js = PLOTLY.read_text(encoding="utf-8").replace("</script", "<\\/script")
    modul = MODUL.read_text(encoding="utf-8")
    modul += "\n" + LESBAR.read_text(encoding="utf-8")
    if christmas:
        modul = XMAS.read_text(encoding="utf-8") + "\n" + modul
    skripte = f"<script>{plotly_js}</script>\n<script>\n{modul}\n</script>\n"
    pos = html.rfind("</body>")
    html = html[:pos] + skripte + html[pos:]
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_text(html, encoding="utf-8")
    return ziel


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--christmas"]
    xmas = "--christmas" in sys.argv[1:]
    p = bauen(Path(args[0]) if args else (ZIEL_XMAS if xmas else ZIEL), christmas=xmas)
    print(f"{p} ({p.stat().st_size / 1e6:.1f} MB)")
