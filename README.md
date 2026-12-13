# bosch-flow

Netz- & Anlagenrechner für Wohnungsstationen (Flow 8000 / Flow 7000): Gleichzeitigkeit nach DIN 4708 bzw.
TU Dresden, Rohrdimensionierung je Strang, Wärmezentrale (Kessel-/FW-Leistung, Pufferspeicher nach
Bosch-HIU-Methodik) und DLE-Auslegungshilfe (Flow 7000 HPS).

**Stand V56 (Rechenkern wie `index.html` V56):**
- **PWT-Grädigkeit 5 K:** Der DLE muss primär auf Zapftemperatur + 5 K heben, damit sekundär die Zapftemperatur
  ankommt. Betrifft nur die DLE-Logik, die DLE-Auslegungshilfe (neu: gelb = Leistung ok, Zapftemperatur knapp
  verfehlt) und die Texte; die Netztemperatur bleibt = Versorgungs-VL.
- **Expertenmodus Puffer** (unter Auslegung): tatsächliche Nachladeleistung des Erzeugers statt der rechnerischen
  Grundlast → kleineres Trinkwasser-/Bereitschaftsvolumen. Ohne eigene Eingabe folgt der Wert der berechneten
  Erzeugerleistung; wirksam nur über der Grundlast, gedeckelt auf die WW-Spitzenleistung.
- **Pufferspeicher berechnet:** keine automatische Produktauswahl mehr – „Speicherwahl durch den Planer“. Bilder
  zeigen eine mögliche Bosch-Kombination nur zur Orientierung.

![Streamlit-Version](docs/streamlit.png)

Es gibt zwei Versionen mit identischem Rechenweg:

| | `index.html` (V56) | Python / Streamlit |
|---|---|---|
| Start | Datei im Browser öffnen, läuft offline | `streamlit run app.py` |
| Oberfläche | Original mit Canvas-Schemata | gleicher Aufbau: Eingabekarten ①②③ links, Ergebniskarten rechts |
| Sicherung | automatisch im Browser | automatisch im Browser + „Zwischenspeichern“, Wiederherstellen beim Öffnen |
| Hell/Dunkel | Schalter ☾/☀ | Schalter ☾/☀ in der Kopfzeile |
| Export | PDF (Druck), Projekt-JSON | PDF-Auslegungsbericht, Projekt-JSON, Excel |
| Projektdateien | `.json` | dasselbe `.json`-Format, in beide Richtungen austauschbar |

## Offline-Version mit 3D-Modell (eine HTML-Datei)

```bash
python tools/build_offline.py               # → dist/Bosch_Flow_Rechner_57.html (~5 MB)
python tools/build_offline.py --christmas   # → dist/Bosch_Flow_Rechner_57_Xmas.html
```

Die Datei enthält den kompletten Rechner aus `index.html` (Rechenweg unverändert) plus das interaktive
3D-Modell des Rohrnetzes (Farbe nach Geschwindigkeit oder Nennweite, Gebäudehülle, alle Stränge / aktiver Strang),
die Bosch-Piktogramme und plotly.js – alles eingebettet. Das 3D-Modell steht ganz oben unter den Kennzahlen;
die Oberfläche folgt dem Bosch-Markendesign (`offline/bosch-design.css`: Supergraphic, Bosch Red/Blue, flach und eckig). Doppelklick genügt, kein Server, kein Internet.
Quelle des 3D-Teils: `offline/modell3d.js` (JavaScript-Fassung von `bosch_flow/modell3d.py`).
Nach einer neuen `index.html` die Datei einfach neu bauen.
Die Xmas Edition hat zusätzlich einen Christbaum im 3D-Modell und Schneefall – Rechner identisch.

**V57 (HTML-Ausgabe, Rechenkern V56 unverändert):** Bosch-Design (ruhig: Farbband nur dünn ganz oben), 3D-Modell ganz oben,
Diagramm von Anfang an in voller Breite (auch in `index.html` behoben), alle Auswahlfelder vollständig lesbar
(breitere Eingabespalte; am Handy steht ein zu langer Eintrag zusätzlich unter dem Feld), keine waagerechte Scrollleiste am Handy.
3D-Modell (HTML und Streamlit): Mausrad scrollt die Seite weiter statt im Modell hängenzubleiben, Zoomen mit Strg/⌘ + Mausrad
oder Trackpad-Pinch; am Handy scrollt Wischen die Seite, gedreht wird nach „Tippen zum Drehen“.

## Python-Version starten

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run app.py
```

Die App öffnet sich unter <http://localhost:8501>.

## Bedienung (Kurzüberblick)

- **Kachel-Dashboard:** Oben vier Kennzahlen (Volumenstrom, Anschluss, Erzeuger, Puffer, mit Trend zur letzten
  Änderung), darunter 3D-Gebäude, Prüfungen (Ampel), Variantenempfehlung, Strom-Gleichzeitigkeit nach DIN 18015-1,
  Rohrnetz, Netzpumpe (Betriebspunkt), Rohrmengen, Wohnungsstation und Stückliste. Die Position der Wärmezentrale
  lässt sich im Reiter „Gebäude“ und direkt unter dem 3D-Modell verschieben. Die Gebäudekachel schaltet zwischen
  3D, 2D Strang (Netzschema wie in der HTML) und 2D Hauptstrang um.
  Ein Klick auf eine Kachel öffnet die Details (Schemata, Tabellen, Herleitungen, Diagramme).
- **Eingaben:** Panel links mit den Reitern Gebäude · System · Auslegung · Projekt, ein-/ausblendbar über
  „Eingaben“. Speichern, Laden und PDF direkt in der Kopfleiste, Zwischenspeichern/Excel/Zurücksetzen im Menü „···“.
- **Druckverlust, Pumpe & Rohrmengen (Erweiterung über V56):** „Experteneinstellungen“ (unter Auslegung) mit Geschosshöhe, Stations- und
  Strangabständen, Zuschlag Einzelwiderstände und Ansatz Wärmezentrale. Daraus: Druckverlust je Abschnitt im gewählten
  Rohr (Darcy-Weisbach, λ wie im HIU-Kern), ungünstigster Fließweg, Förderhöhe inkl. Primär-Δp der Station laut
  Katalog als Betriebspunkt der (bauseits auszulegenden) Netzpumpe und Rohrmengen je Nennweite mit Wasserinhalt. Auch in PDF (eigene Seite), Excel (Blatt „Hydraulik“) und Stückliste.
- **Sicherung:** Jede Eingabe wird automatisch im Browser gesichert und beim nächsten Öffnen wiederhergestellt
  (auch nach dem Hell/Dunkel-Umschalten). „Zwischenspeichern“ sichert sofort; „Speichern“ lädt eine Projektdatei
  (.json) herunter, die auch die HTML-Version öffnet. Die Browser-Sicherung bleibt im jeweiligen Browser.
- **Netzschema:** Mit der Maus über Stationen und DN-Marken fahren – zeigt WE, Gleichzeitigkeit, Volumenstrom, Rohr,
  Geschwindigkeit, Druckverlust und Status. DN-Farbe: grün = OK, orange = grenzwertig, rot = über v_max.
  „📌 Anheften“ hält das Schema beim Scrollen sichtbar.
- **Alle Stränge:** Netztopologie mit Regler für die Position der Wärmezentrale (wird mitgespeichert), „⤢ Vollbild“,
  Hauptstrang je Abschnitt mit maßgeblichem Abschnitt, Gesamt-Kennzahlen und Diagramme.
- **3D-Gebäudemodell:** Das ganze Rohrnetz als drehbares Raummodell – Keller mit Hauptstrang und Wärmezentrale,
  Steigrohre, Etagenleitungen und Stationen. Rohrdicke = Nennweite, Farbe = Ausnutzung von v_max oder Nennweite;
  jedes Rohrstück zeigt beim Überfahren seine Werte. Ganzes Projekt oder nur der aktuelle Strang, auch im Vollbild.
  Schalter „Gebäudehülle“: durchscheinende Hauswände mit Fenstern je Station, Satteldach und Keller um die Stränge.
  Im Keller steht die Wärmezentrale als Modell: Erzeuger je nach Wärmequelle (Brennwertkessel, Wärmepumpe mit
  Ventilator, Fernwärme-Übergabestation), Pufferspeicher (Darstellung einer möglichen Kombination), Netzpumpe und
  Verrohrung bis zum Hauptstrang – beim Überfahren mit Leistung, Litern und Pumpen-Betriebspunkt.
- **Variantenvergleich:** Rechnet dieselbe Planung mit anderem Rohrmaterial, Vorlauf, Station, Zentrale,
  Gleichzeitigkeit und Leitersystem durch, bewertet (Rohrnetz, Erzeuger, Puffer, v_max) und empfiehlt die beste
  Auslegungsvariante – mit einem Klick übernehmen und rückgängig machen. Auch im PDF-Bericht.
- **Gerät & Stückliste (Katalog März 2026):** Unter ② wählt man Montage (Auf-/Unterputz, Thermentausch RS) und
  Heizkreis (ungemischt/gemischt). Die App zeigt die passende Station mit Produktbild, Bestell-Nr., UVP und den
  Katalogdaten am gewählten Vorlauf (Primär-Volumenstrom, Primär-Druckverlust, Mindest-/Höchstvorlauf) samt
  Katalog-Hinweisen. Die Stückliste (App, PDF, Excel) enthält Stationen, Montage- und Regelungszubehör,
  thermischen Bypass, Netzpumpe als Betriebspunkt (bauseits) und Inbetriebnahme. Der Rechenkern V56 bleibt unverändert.
  Preise sind intern: In der App immer sichtbar, in PDF und Excel nur mit dem Schalter „Preise im Export (intern)“
  im Menü „···“ (Standard: aus; Dateiname dann mit „_intern“).
- **PDF:** „Planung als PDF exportieren“ erzeugt den Auslegungsbericht (A4 quer) mit allen Schemata und Tabellen.

## Eigener Server: flow.sommer-nt.de

`Dockerfile` + `deploy/docker-compose.yml` (Container auf 127.0.0.1:8504) hinter nginx mit
certbot. Schritt für Schritt: **[deploy/ANLEITUNG.md](deploy/ANLEITUNG.md)** – Kurzform auf dem Server:

```bash
git clone git@github-flow:sommer-nt/bosch-flow.git   # Deploy Key, s. Anleitung
cd bosch-flow/deploy && cp .env.beispiel .env && nano .env    # APP_PASSWORT setzen
docker compose -p flow up -d --build
sudo cp nginx-flow.sommer-nt.de.conf /etc/nginx/sites-available/flow.sommer-nt.de
sudo ln -s /etc/nginx/sites-available/flow.sommer-nt.de /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx && sudo certbot --nginx -d flow.sommer-nt.de
```

## Aufbau

```
app.py                  Streamlit-Oberfläche (Aufbau wie index.html)
browser.py              Auto-Sicherung im Browser (localStorage) und Hell/Dunkel-Schalter
bosch_flow/
  data.py               Datenbasis (Rohrreihen, Stationen, DIN 4708, Puffergrößen …)
  calc.py               Rechenkern – 1:1 aus index.html übertragen
  report.py             Tabellen, Herleitungstexte, Excel-Export
  schemata.py           Netzschema, Netztopologie, Anlagenschema (wie die Canvas-Zeichnungen der HTML)
  zeichnung.py          Zeichenschicht: dieselbe Grafik für Bildschirm (Plotly) und PDF
  bericht.py            PDF-Auslegungsbericht (A4 quer, wie „Planung als PDF exportieren“)
  plots.py              Diagramme (Plotly)
  modell3d.py           3D-Gebäudemodell des Rohrnetzes (Plotly)
  varianten.py          Variantenvergleich mit Bewertung und Empfehlung
  hydraulik.py          Druckverlust, Förderhöhe, Pumpenprüfung, Rohrmengen (Erweiterung)
  katalog.py            Gerätedaten, Bestell-Nr., Netzpumpen, Stückliste (Bosch Katalog 03/2026)
  daten/produkte/       Produktbilder (freigestellt) und Systemprinzip aus dem Katalog
  daten/icons/          Piktogramme: Erzeuger, Puffer, Heizkreis (aus der HTML) + Pumpe, Trinkwasser, Station
  project.py            Projektdateien laden/speichern (kompatibel mit index.html)
tests/
  scenarios.json        22 Prüffälle (2-/4-Leiter, DLE inkl. PWT, manuell, Mehrstrang, Hochhaus, Expertenmodus …)
  golden.json           Referenzwerte, direkt aus index.html berechnet
  test_calc.py          vergleicht Python mit den Referenzwerten
tools/make_golden.py    erzeugt golden.json neu aus index.html (Headless-Chromium)
tools/build_offline.py  baut dist/Bosch_Flow_Rechner_57.html (index.html + Design + 3D-Modell + plotly.js)
offline/modell3d.js     3D-Modell für die Offline-Version
```

Den Rechenkern kann man auch ohne Oberfläche nutzen:

```python
from bosch_flow import Inputs, Strang, compute

R = compute(Inputs(glz="tud", mat="kupfer"), Strang.new(floors=4, split="both", seed=5))
print(R["vRows"][0]["dim"], R["anlage"]["kesselQ"], "kW")
```

## Tests

```bash
pip install -r requirements-dev.txt
pytest
```

Die Tests prüfen alle Zwischen- und Endwerte (Volumenströme, Dimensionen, Geschwindigkeiten, Druckverluste, Hauptstrang je Position der Wärmezentrale,
Kessel, Puffer, DLE-Tabelle, Herleitungstexte) gegen die HTML-Version. Wenn `index.html` geändert wird,
die Referenzwerte mit `python tools/make_golden.py` neu erzeugen und die Abweichungen prüfen.

---

Werkzeug zur Vorplanung – ersetzt keine verbindliche Rohrnetzberechnung. Prüfung obliegt Planer, Installateur
oder Bauherr. Entwickelt von Daniel Sommer · HC/SDE3-PSD.
