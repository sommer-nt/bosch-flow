"""Erzeugt tests/golden.json: Referenzwerte aus der ORIGINAL-HTML-Version (index.html).

Lädt index.html im Headless-Chromium, setzt je Szenario aus tests/scenarios.json die Eingaben,
ruft die JavaScript-Rechnung auf und speichert die Ergebnisse. Die Python-Tests vergleichen
den Rechenkern dagegen. Nur nötig, wenn sich index.html oder die Szenarien ändern:

    python tools/make_golden.py
"""
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
CHROMIUM = "/opt/pw-browsers/chromium"

JS = """
(sc) => {
  const set=(id,v)=>{const el=document.getElementById(id); if(!el) return;
    if((el.type||'').toLowerCase()==='checkbox') el.checked=(v==='1'); else el.value=v;};
  STRAENGE = JSON.parse(JSON.stringify(sc.straenge)); ACTIVE_STRANG = 0;
  set('floors', String(STRAENGE[0].floors)); set('split', STRAENGE[0].split);
  for(const [k,v] of Object.entries(sc.fields)) set(k,v);
  fillStationDropdowns();
  if('wwstage' in sc.fields) set('wwstage', sc.fields.wwstage);
  // V56-Expertenmodus wie in der Oberfläche: ohne eigene kW-Eingabe folgt das Feld der Erzeugerleistung
  if(typeof syncExpertKW==='function' && document.getElementById('expertMode') && document.getElementById('expertMode').checked){
    expertUserEdited = !!sc.fields.expertKW; syncExpertKW();
  }
  const results = STRAENGE.map(s=>compute(s));
  const head = projectHeadline(results[0]);
  render();
  const rowsOf = sel => Array.from(document.querySelectorAll(sel+' tr'))
      .map(tr=>Array.from(tr.children).map(td=>td.textContent.trim()));
  const strip = R => ({P:R.P, anlage:R.anlage, hRows:R.hRows, vRows:R.vRows, totalWE:R.totalWE, allWE:R.allWE,
                       govN:R.govN, singleStationV:R.singleStationV, perStationDim:R.perStationDim,
                       kpiPuffer:pufferProdukt(R.anlage.pufferVol)});
  const all = computeAllStraenge(); const topo = {};
  for (const pos of [0, 20, 30, 50, 62, 80, 100]) {
    const cv = document.createElement('canvas'); document.body.appendChild(cv);
    drawTopoT(all.results, cv, pos, 'fit'); topo[pos] = cv.__segInfo; cv.remove();
  }
  return {name:sc.name, results:results.map(strip), headline:head, topo,
          anlageTable:rowsOf('#anlageBody'), dleTable:rowsOf('#dleHelpTbl tbody'),
          gesamtPuffer:(() => { if(STRAENGE.length<2) return null; renderAllStraenge(); const k=[...document.querySelectorAll('.gesamtcard div')]
              .find(d => /^Pufferspeicher \(/.test(d.textContent.trim()) && d.children.length===0);
              return k && k.nextElementSibling ? k.nextElementSibling.textContent.trim() : null; })()};
}
"""


def main():
    scenarios = json.loads((ROOT / "tests" / "scenarios.json").read_text(encoding="utf-8"))
    with sync_playwright() as p:
        kw = {"executable_path": CHROMIUM} if os.path.exists(CHROMIUM) else {}
        browser = p.chromium.launch(**kw)
        out = []
        for sc in scenarios:
            ctx = browser.new_context()          # frischer Kontext: kein Autosave/localStorage
            page = ctx.new_page()
            page.goto((ROOT / "index.html").as_uri())
            page.wait_for_timeout(500)
            out.append(page.evaluate(JS, sc))
            ctx.close()
        browser.close()
    (ROOT / "tests" / "golden.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(out)} Szenarien -> tests/golden.json")


if __name__ == "__main__":
    main()
