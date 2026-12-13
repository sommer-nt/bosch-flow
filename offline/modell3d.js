/* Bosch Flow – interaktives 3D-Modell des Rohrnetzes (Offline-Version).
   JavaScript-Portierung von bosch_flow/modell3d.py; nutzt ausschließlich die Ergebnisse des Rechenkerns
   (compute / seg / pufferProdukt aus index.html) – der Rechenweg wird hier nicht verändert. */
(function(){
'use strict';
const ETAGE=3.0, STATION=2.6, GANG=2.2, LUECKE=4.0, TIEFE=4.5, UEBERHOEHUNG=1.6;
const STUFEN=[[0.6,'#2b9348','≤ 60 % v_max'],[0.85,'#80b918','60–85 %'],[1.0,'#e9c46a','85–100 %'],
              [1.2,'#f4a261','grenzwertig ≤ 120 %'],[99,'#e63946','zu schnell > 120 %']];
const DN_FARBEN=['#4cc9f0','#4895ef','#4361ee','#3f37c9','#3a0ca3','#480ca8','#560bad','#7209b7','#b5179e',
                 '#f72585','#ff4d6d','#ff8fa3','#ffb3c1','#ffccd5'];
const LICHT={ambient:0.7,diffuse:0.6,specular:0.3,roughness:0.5,fresnel:0.1};
const PUFFER_MASS={500:[0.33,1.65],750:[0.40,1.8],1000:[0.45,1.95],1500:[0.55,2.1]};
const QUELLEN={kessel:'Brennwertkessel',fernwaerme:'Fernwärme-Übergabestation',wp:'Wärmepumpe'};

const dnIndex=dn=>{const i=DN_SERIES.findIndex(s=>s[0]===dn);return i<0?0:i;};
function farbe(r,vmax,modus){
  if(modus==='dn') return [DN_FARBEN[dnIndex(r.dim)%DN_FARBEN.length], r.dim];
  const q=vmax? r.v/vmax : 0;
  for(const [g,f,n] of STUFEN) if(q<=g) return [f,n];
  return [STUFEN[4][1],STUFEN[4][2]];
}
const breiteDN=dn=>3+dnIndex(dn)*1.15;
function info(titel,r,vmax){
  const status=r.v<=vmax?'OK':(r.v<=vmax*1.2?'grenzwertig':'zu schnell');
  return `<b>${titel}</b><br>${r.weCum} WE · GZ ${fmt(r.gz,1)}<br>V̇ = ${fmt(r.Vtot,2)} m³/h<br>`+
         `<b>${r.dim}</b> (${r.raw}) · v = ${fmt(r.v,2)} m/s<br>Δp = ${fmt(r.dp)} Pa/m · ${status}`;
}
function quader(x0,x1,y0,y1,z0,z1,c){
  return {type:'mesh3d',x:[x0,x1,x1,x0,x0,x1,x1,x0],y:[y0,y0,y1,y1,y0,y0,y1,y1],z:[z0,z0,z0,z0,z1,z1,z1,z1],
    i:[0,0,4,4,0,0,1,1,2,2,3,3],j:[1,2,5,6,1,5,2,6,3,7,0,4],k:[2,3,6,7,5,4,6,5,7,6,4,7],
    color:c,opacity:1,flatshading:true,hoverinfo:'skip',showscale:false,lighting:LICHT};
}
function zylinder(cx,cm,a0,a1,r,c,achse,n){
  achse=achse||'z'; n=n||32;
  const X=[],Y=[],Z=[];
  const push=(p)=>{X.push(p[0]);Y.push(p[1]);Z.push(p[2]);};
  for(const t of [a0,a1]) for(let q=0;q<n;q++){
    const w=2*Math.PI*q/n, u=r*Math.cos(w), v=r*Math.sin(w);
    push(achse==='z'?[cx+u,cm+v,t]:[cx+u,t,cm+v]);
  }
  const c0=X.length;
  if(achse==='z'){push([cx,cm,a0]);push([cx,cm,a1]);} else {push([cx,a0,cm]);push([cx,a1,cm]);}
  const I=[],J=[],K=[];
  for(let q=0;q<n;q++){const a=q,b=(q+1)%n;
    I.push(a,a,c0,c0+1); J.push(b,b+n,b,a+n); K.push(b+n,a+n,a,b+n);}
  return {type:'mesh3d',x:X,y:Y,z:Z,i:I,j:J,k:K,color:c,opacity:1,flatshading:false,hoverinfo:'skip',showscale:false,lighting:LICHT};
}
function flaeche(ecken,c,deck){
  const n=ecken.length,I=[],J=[],K=[];
  for(let q=0;q<n-2;q++){I.push(0);J.push(q+1);K.push(q+2);}
  return {type:'mesh3d',x:ecken.map(p=>p[0]),y:ecken.map(p=>p[1]),z:ecken.map(p=>p[2]),i:I,j:J,k:K,color:c,
    opacity:deck,flatshading:true,hoverinfo:'skip',showscale:false,lighting:LICHT};
}
function linie(ziel,...pkte){ for(const p of pkte){ziel.x.push(p[0]);ziel.y.push(p[1]);ziel.z.push(p[2]);} ziel.x.push(null);ziel.y.push(null);ziel.z.push(null); }

function haus(x0,x1,y0,y1,zg,zt,fenster,dunkel,kanten,rahmen){
  const wand=dunkel?'#9fb3c8':'#c9b9a0', dach=dunkel?'#c0644d':'#a8452f';
  const first=zt+Math.min(3.2,0.32*(y1-y0)), ue=0.4, ym=(y0+y1)/2;
  const teile=[flaeche([[x0,y1,zg],[x1,y1,zg],[x1,y1,zt],[x0,y1,zt]],wand,0.10),
    flaeche([[x0,y0,zg],[x0,y1,zg],[x0,y1,zt],[x0,ym,first],[x0,y0,zt]],wand,0.10),
    flaeche([[x1,y0,zg],[x1,y1,zg],[x1,y1,zt],[x1,ym,first],[x1,y0,zt]],wand,0.10),
    flaeche([[x0-ue,y0-ue,zt-0.25],[x1+ue,y0-ue,zt-0.25],[x1+ue,ym,first],[x0-ue,ym,first]],dach,0.42),
    flaeche([[x0-ue,y1+ue,zt-0.25],[x1+ue,y1+ue,zt-0.25],[x1+ue,ym,first],[x0-ue,ym,first]],dach,0.42)];
  for(const y of [y0,y1]) linie(kanten,[x0,y,zg],[x1,y,zg],[x1,y,zt],[x0,y,zt],[x0,y,zg]);
  for(const x of [x0,x1]) linie(kanten,[x,y0,zt],[x,ym,first],[x,y1,zt]);
  linie(kanten,[x0-ue,ym,first],[x1+ue,ym,first]);
  for(const [fx,fz] of fenster)
    linie(rahmen,[fx-0.6,y0,fz+0.9],[fx+0.6,y0,fz+0.9],[fx+0.6,y0,fz+2.2],[fx-0.6,y0,fz+2.2],[fx-0.6,y0,fz+0.9]);
  return teile;
}

function waermezentrale(ax,A,quelle,dunkel,pumpeInfo,m){
  const teile=[], hover={x:[],y:[],z:[],t:[]};
  const boden=-2.6, ym=-2.7;
  const pp=pufferProdukt(A.pufferVol);
  const combo=pp.combo.slice().sort((a,b)=>b-a).slice(0,4);
  let x=ax-0.9; const puffer=[];
  for(const liter of combo){const [r,h]=PUFFER_MASS[liter]||[0.5,2.0]; x-=r; puffer.push([x,r,h,liter]); x-=r+0.45;}
  const breite=1.3, tiefe=1.0, hoch=({kessel:1.9,fernwaerme:1.5,wp:1.35})[quelle]||1.9;
  const gx=x-breite/2, x0=gx-breite/2, x1=gx+breite/2, y0=ym-tiefe/2, y1=ym+tiefe/2;
  if(quelle==='wp'){
    teile.push(quader(x0,x1,y0,y1,boden,boden+hoch,dunkel?'#c3ccd4':'#dfe4e9'));
    teile.push(zylinder(gx,boden+hoch*0.52,y0-0.06,y0+0.02,0.42,'#2b3036','y'));
    teile.push(zylinder(gx,boden+hoch*0.52,y0-0.08,y0-0.05,0.12,'#8a96a3','y'));
  }else if(quelle==='fernwaerme'){
    teile.push(quader(x0,x1,y0,y1,boden,boden+hoch,dunkel?'#e6ebf0':'#f4f6f8'));
    teile.push(quader(x0,x1,y0-0.02,y0,boden+hoch-0.28,boden+hoch-0.16,'#005691'));
    teile.push(quader(gx-0.3,gx+0.3,y0-0.03,y0,boden+hoch-0.75,boden+hoch-0.45,'#2b3036'));
  }else{
    teile.push(quader(x0,x1,y0,y1,boden,boden+hoch,dunkel?'#4a525c':'#2f353c'));
    teile.push(quader(gx-0.25,gx+0.25,y0-0.03,y0,boden+hoch-0.7,boden+hoch-0.45,'#cfe3f2'));
  }
  const hv=(px,py,pz,t)=>{hover.x.push(px);hover.y.push(py);hover.z.push(pz);hover.t.push(t);};
  hv(gx,ym,boden+hoch/2,`<b>Wärmeerzeuger</b> · ${QUELLEN[quelle]||'Wärmeerzeuger'}<br>${fmt(A.kesselQ)} kW`);
  for(const [cx,r,h,liter] of puffer){
    teile.push(zylinder(cx,ym,boden,boden+h,r,dunkel?'#aab5c0':'#d9dfe5'));
    teile.push(zylinder(cx,ym,boden+h,boden+h+0.06,r*0.98,dunkel?'#8996a3':'#b9c3cc'));
    hv(cx,ym,boden+h/2,`<b>Pufferspeicher</b> (Darstellung ${liter} l)<br>berechnet ${fmt(A.pufferVol)} l · Speicherwahl durch den Planer`);
  }
  const zvl=-0.3, zunten=boden+0.45, zrl=boden+0.25, yrl=ym+0.8, xv=ax-0.16, xr=ax+0.16;
  const vlF='#e20015', rlF=dunkel?'#4fa3e0':'#005691';
  const vl=[[gx,ym,boden+hoch],[gx,ym,zvl],[xv,ym,zvl],[xv,ym,zunten],[xv,0,zunten],[xv,0,0]];
  const vlAb=puffer.map(([cx,r,h])=>[[cx,ym,zvl],[cx,ym,boden+h+0.06]]);
  const rl=[[xr,0,0],[xr,0,zrl],[xr,yrl,zrl],[gx,yrl,zrl],[gx,y0+tiefe,zrl]];
  const rlAb=puffer.map(([cx,r])=>[[cx,yrl,zrl],[cx,ym+r*0.7,zrl]]);
  const strecke=(zuege,c)=>{const s={x:[],y:[],z:[]}; for(const zug of zuege) linie(s,...zug);
    return {type:'scatter3d',mode:'lines',x:s.x,y:s.y,z:s.z,line:{color:c,width:7},hoverinfo:'skip',showlegend:false};};
  teile.push(strecke([vl,...vlAb],vlF));
  teile.push(strecke([rl,...rlAb],rlF));
  const zp0=-1.3, zp1=-0.4, zp=(zp0+zp1)/2;
  teile.push(quader(ax-0.34,ax+0.34,0.1,0.22,zp0,zp1,dunkel?'#56626e':'#2f353c'));
  teile.push(zylinder(xr,0,zp-0.17,zp+0.17,0.15,'#005691'));
  teile.push(zylinder(xr,zp,-0.4,-0.13,0.13,dunkel?'#9fb0c0':'#d5dbe1','y'));
  for(const [x_,c] of [[xv,vlF],[xr,rlF]]) for(const z_ of [zp0+0.1,zp1-0.1])
    teile.push(zylinder(x_,0,z_-0.045,z_+0.045,0.065,c));
  hv(xr,0,zp,'<b>Netzpumpen-Gruppe</b> · Pumpe im Rücklauf'+(pumpeInfo?'<br>'+pumpeInfo:''));
  const sx=v=>v==null?null:ax+(v-ax)*m, s=v=>v==null?null:v*m;
  for(const t of teile){t.x=t.x.map(sx);t.y=t.y.map(s);t.z=t.z.map(s);}
  hover.x=hover.x.map(sx);hover.y=hover.y.map(s);hover.z=hover.z.map(s);
  return [teile,Object.assign(hover,{links:ax+(x0-ax)*m,boden:boden*m,ym:ym*m})];
}

function topologie(results,pos){
  const n=results.length, P=results[0].P;
  pos=Math.max(0,Math.min(100,pos));
  const left=Math.max(0,Math.min(n,Math.round(n*(pos/100))));
  const ab=[]; let cum=0;
  for(let i=0;i<left;i++){cum+=results[i].totalWE; const s=seg(cum,P); ab.push({strang:i+1,load:cum,v:s.v});}
  cum=0;
  for(let i=n-1;i>=left;i--){cum+=results[i].totalWE; const s=seg(cum,P); ab.push({strang:i+1,load:cum,v:s.v});}
  ab.sort((a,b)=>a.strang-b.strang);
  const vm=Math.max(...ab.map(a=>Math.round(a.v*100)));
  ab.forEach(a=>a.kritisch=n>1&&Math.round(a.v*100)===vm);
  const gtot=results.reduce((a,r)=>a+r.totalWE,0);
  const label=pos<=20?'links':pos<40?'linke Mitte':pos<=60?'mittig':pos<80?'rechte Mitte':'rechts';
  return {links:left,abschnitte:ab,gesamtWE:gtot,gesamt:seg(gtot,P),label};
}

function seiten(data){
  const xs=[],ys=[],zs=[];
  for(const t of data){ for(const [w,z] of [[t.x,xs],[t.y,ys],[t.z,zs]]) if(w) for(const v of w) if(v!=null) z.push(v); }
  const mn=a=>a.reduce((p,c)=>Math.min(p,c),Infinity), mx=a=>a.reduce((p,c)=>Math.max(p,c),-Infinity);
  const dx=(mx(xs)-mn(xs))||1, dy=(mx(ys)-mn(ys))||1, dz=((mx(zs)-mn(zs))||1)*UEBERHOEHUNG;
  const lang=dx/Math.max(dy,dz);
  const m=Math.max(dx,dy,dz)/Math.min(1.75,1.3*Math.max(1.0,lang/2.4));
  return {x:dx/m,y:dy/m,z:dz/m};
}

/* results: Liste der compute()-Ergebnisse je Strang. Rückgabe {data, layout} für Plotly. */
function modell(results,o){
  const pos=o.pos??50, modus=o.modus||'v', dunkel=!!o.dunkel, nur=o.nur??null, quelle=o.quelle||'kessel', huelle=!!o.huelle;
  const P=results[0].P, vmax=P.vmax;
  const ink=dunkel?'#e6edf3':'#12181f', soft=dunkel?'#9fb0c0':'#6b7785';
  const platte=dunkel?'rgba(120,140,160,0.10)':'rgba(0,86,145,0.06)';
  const auswahl=nur!=null?[nur]:results.map((_,i)=>i);
  const breite=auswahl.map(i=>{const r=results[i];
    const nl=Math.max(0,...r.cfg.map(c=>c.l)), nr=r.split==='both'?Math.max(0,...r.cfg.map(c=>c.r)):0; return [nl,nr];});
  const xs=[]; let x=0;
  for(const [nl,nr] of breite){ x+=GANG+Math.max(nl-1,0)*STATION; xs.push(x); x+=(nr?GANG+Math.max(nr-1,0)*STATION:0)+LUECKE; }
  const linien=new Map(), infos={x:[],y:[],z:[],t:[]}, stat={x:[],y:[],z:[],t:[]}, flaechen=[], haeuser=[];
  function rohr(p0,p1,r,titel){
    const [f,name]=farbe(r,vmax,modus), key=f+'|'+breiteDN(r.dim)+'|'+name;
    if(!linien.has(key)) linien.set(key,{f,w:breiteDN(r.dim),name,x:[],y:[],z:[]});
    const L=linien.get(key); L.x.push(p0[0],p1[0],null); L.y.push(p0[1],p1[1],null); L.z.push(p0[2],p1[2],null);
    infos.x.push((p0[0]+p1[0])/2); infos.y.push((p0[1]+p1[1])/2); infos.z.push((p0[2]+p1[2])/2); infos.t.push(info(titel,r,vmax));
  }
  auswahl.forEach((i,idx)=>{
    const xr=xs[idx], [nl,nr]=breite[idx], R=results[i], floors=R.floors;
    for(const row of R.vRows){ const f=row.floor, z0=f>1?(f-1)*ETAGE:0;
      rohr([xr,0,z0],[xr,0,f*ETAGE],row,`Strang ${i+1} · Steigstrang unter ${etageLabel(f)}`+(f===1?' · Strangfuß':'')); }
    R.cfg.forEach((c,fi)=>{ const f=fi+1, z=f*ETAGE;
      for(const [seite,ns,sg] of [['l',c.l,-1],['r',R.split==='both'?c.r:0,1]]){
        const rows=R.perFloorRows[f-1][seite];
        for(let k=1;k<=ns;k++){
          const y0=k===1?0:sg*(GANG+(k-2)*STATION), y1=sg*(GANG+(k-1)*STATION);
          rohr([xr+y0,0,z],[xr+y1,0,z],rows[ns-k],`Strang ${i+1} · ${etageLabel(f)} ${sg<0?'links':'rechts'} · zu St. ${k}`);
          stat.x.push(xr+y1); stat.y.push(0); stat.z.push(z);
          stat.t.push(`<b>Wohnungsstation</b><br>Strang ${i+1} · ${etageLabel(f)} · ${sg<0?'links':'rechts'} St. ${k}<br>V̇ = ${fmt(R.singleStationV,2)} m³/h · ${R.perStationDim}`);
        }
      }
    });
    const xMin=xr-(GANG+Math.max(nl-1,0)*STATION)-1.2;
    const xMax=xr+(nr?(GANG+Math.max(nr-1,0)*STATION)+1.2:1.2);
    const fen=[]; stat.x.forEach((sx,q)=>{ if(sx>=xMin&&sx<=xMax) fen.push([sx,stat.z[q]]); });
    haeuser.push([xMin,xMax,floors,fen]);
    for(let f=1;f<=floors;f++){ const z=f*ETAGE-0.25;
      flaechen.push({type:'mesh3d',x:[xMin,xMax,xMax,xMin],y:[-TIEFE,-TIEFE,TIEFE,TIEFE],z:[z,z,z,z],i:[0,0],j:[1,2],k:[2,3],
        color:platte,opacity:1,hoverinfo:'skip',showscale:false,flatshading:true}); }
    if(idx===0){ const fl=[...Array(floors)].map((_,q)=>q+1);
      flaechen.push({type:'scatter3d',x:fl.map(()=>xMin-1.6),y:fl.map(()=>0),z:fl.map(f=>f*ETAGE),mode:'text',
        text:fl.map(f=>etageLabel(f)),textfont:{color:soft,size:11},hoverinfo:'skip',showlegend:false}); }
    flaechen.push({type:'scatter3d',mode:'text',x:[xr],y:[0],z:[huelle?(floors+1)*ETAGE+3.0:floors*ETAGE+1.6],
      text:[`<b>Strang ${i+1}</b> · ${R.totalWE} WE`],textfont:{color:ink,size:13},hoverinfo:'skip',showlegend:false});
  });
  const data=flaechen.slice();
  let zxText;
  if(nur==null && results.length>1){
    const T=topologie(results,pos), left=T.links;
    const zx=left<=0?xs[0]-3:(left>=results.length?xs[xs.length-1]+3:(xs[left-1]+xs[left])/2);
    for(const a of T.abschnitte){ const i=a.strang-1; let p0,p1;
      if(i<left){p0=xs[i];p1=(i+1<left)?xs[i+1]:zx;} else {p0=xs[i];p1=(i-1>=left)?xs[i-1]:zx;}
      rohr([p0,0,0],[p1,0,0],seg(a.load,P),`Hauptstrang · Abschnitt ${a.strang}`+(a.kritisch?' · ◆ maßgeblich':'')); }
    data.push({type:'scatter3d',x:[zx],y:[0],z:[-1.5],mode:'markers',marker:{size:18,symbol:'square',color:'rgba(0,0,0,0)'},
      hovertext:[`<b>Wärmezentrale</b> (${T.label})<br>Σ ${T.gesamtWE} WE · V̇ = ${fmt(T.gesamt.Vtot,2)} m³/h<br>Anschluss <b>${T.gesamt.dim}</b> · v ${fmt(T.gesamt.v,2)} m/s`],
      hoverinfo:'text',showlegend:false});
    zxText=zx;
  }else{
    const rf=results[nur!=null?nur:0].vRows[0];
    rohr([xs[0],0,-0.4],[xs[0],0,0],rf,'Zuleitung Wärmezentrale → Strangfuß');
    zxText=xs[0];
  }
  const A=results[nur!=null?nur:0].anlage;
  const spann=(Math.max(...xs)-Math.min(...xs))+2*(GANG+4*STATION);
  const [teile,zh]=waermezentrale(zxText,A,quelle,dunkel,o.pumpeInfo,Math.max(1.0,Math.min(2.0,spann/34)));
  data.push(...teile);
  data.push({type:'scatter3d',x:zh.x,y:zh.y,z:zh.z,mode:'markers',hovertext:zh.t,hoverinfo:'text',showlegend:false,marker:{size:16,color:'rgba(0,0,0,0)'}});
  // Rohre (Linien) zählen für die Ausdehnung mit
  const alleX=[]; for(const t of data) if(t.x) for(const v of t.x) if(v!=null) alleX.push(v);
  for(const L of linien.values()) for(const v of L.x) if(v!=null) alleX.push(v);
  const k0=Math.min(...alleX)-2, k1=Math.max(...alleX)+2, ky0=Math.min(-TIEFE-1.5,zh.ym*1.6), ky1=TIEFE+1;
  data.push({type:'mesh3d',x:[k0,k1,k1,k0],y:[ky0,ky0,ky1,ky1],z:Array(4).fill(zh.boden-0.02),i:[0,0],j:[1,2],k:[2,3],
    color:dunkel?'rgba(120,140,160,0.18)':'rgba(16,24,40,0.07)',opacity:1,hoverinfo:'skip',showscale:false,flatshading:true});
  if(huelle){
    const zg=ETAGE-0.25, kanten={x:[],y:[],z:[]}, rahmen={x:[],y:[],z:[]};
    for(const [xMin,xMax,floors,fen] of haeuser)
      data.push(...haus(xMin-0.3,xMax+0.3,-TIEFE,TIEFE,zg,(floors+1)*ETAGE-0.25,fen.map(([fx,fz])=>[fx,fz-0.25]),dunkel,kanten,rahmen));
    const keller=dunkel?'#7d8fa3':'#8c99a6', b=zh.boden;
    for(const e of [[[k0,ky1,b],[k1,ky1,b],[k1,ky1,zg],[k0,ky1,zg]],[[k0,ky0,b],[k0,ky1,b],[k0,ky1,zg],[k0,ky0,zg]],[[k1,ky0,b],[k1,ky1,b],[k1,ky1,zg],[k1,ky0,zg]]])
      data.push(flaeche(e,keller,0.07));
    for(const y of [ky0,ky1]) linie(kanten,[k0,y,zg],[k1,y,zg]);
    linie(kanten,[k0,ky0,zg],[k0,ky0,b],[k1,ky0,b],[k1,ky0,zg]);
    data.push({type:'scatter3d',mode:'lines',hoverinfo:'skip',showlegend:false,x:kanten.x,y:kanten.y,z:kanten.z,
      line:{color:dunkel?'rgba(200,215,230,0.30)':'rgba(90,70,50,0.40)',width:2}});
    data.push({type:'scatter3d',mode:'lines',hoverinfo:'skip',showlegend:false,x:rahmen.x,y:rahmen.y,z:rahmen.z,
      line:{color:dunkel?'rgba(200,215,230,0.22)':'rgba(90,70,50,0.25)',width:1.5}});
  }
  data.push({type:'scatter3d',x:[zh.links-0.4],y:[zh.ym],z:[zh.boden/2],mode:'text',text:['<b>Wärmezentrale</b>'],
    textposition:'middle left',textfont:{color:ink,size:12},hoverinfo:'skip',showlegend:false});
  const reihe=modus==='v'?STUFEN.map(s=>s[2]):DN_SERIES.map(d=>d[0]);
  const rang=n=>{const q=reihe.indexOf(n);return q<0?99:q;};
  const gezeigt=new Set();
  [...linien.values()].sort((a,b)=>rang(a.name)-rang(b.name)||a.w-b.w).forEach(L=>{
    data.push({type:'scatter3d',x:L.x,y:L.y,z:L.z,mode:'lines',line:{color:L.f,width:L.w},hoverinfo:'skip',
      name:L.name,legendgroup:L.name,showlegend:!gezeigt.has(L.name)}); gezeigt.add(L.name); });
  data.push({type:'scatter3d',x:stat.x,y:stat.y,z:stat.z,mode:'markers',hovertext:stat.t,hoverinfo:'text',name:'Wohnungsstation',
    marker:{size:5,symbol:'square',color:dunkel?'#151d25':'#ffffff',line:{color:dunkel?'#4fa3e0':'#005691',width:2}}});
  data.push({type:'scatter3d',x:infos.x,y:infos.y,z:infos.z,mode:'markers',hovertext:infos.t,hoverinfo:'text',showlegend:false,
    marker:{size:7,color:'rgba(0,0,0,0)'}});
  // Erweiterungspunkt für Sonder-Editionen (z. B. Weihnachten): zusätzliche Spuren neben dem Gebäude
  if(typeof window.BoschFlow3DExtras==='function')
    window.BoschFlow3DExtras(data,{k0,k1,ky0,ky1,zg:ETAGE-0.25,boden:zh.boden,dunkel,huelle,
      hoch:Math.max(...auswahl.map(i=>results[i].floors+1))*ETAGE});
  const sei=seiten(data);
  const zoom=huelle?1+0.32*Math.min(1,Math.max(0,(sei.z/sei.x-0.45)/0.55)):1;
  const achse={visible:false,showbackground:false,showgrid:false,zeroline:false,showspikes:false};
  const layout={height:o.hoehe||640,margin:{l:0,r:0,t:10,b:0},paper_bgcolor:'rgba(0,0,0,0)',
    font:{color:ink,family:'Segoe UI, Roboto, Helvetica, Arial, sans-serif'},
    legend:{orientation:'h',yanchor:'bottom',y:0,x:0,font:{color:soft,size:11},
      title:{text:modus==='v'?'Ausnutzung v / v_max: ':'Nennweite: ',font:{color:soft,size:11}},itemclick:'toggleothers',bgcolor:'rgba(0,0,0,0)'},
    hoverlabel:{bgcolor:'#ffffff',bordercolor:'#005691',font:{color:'#12181f',size:12}},
    scene:{xaxis:achse,yaxis:achse,zaxis:achse,aspectmode:'manual',aspectratio:sei,bgcolor:'rgba(0,0,0,0)',dragmode:'turntable',
      camera:{eye:{x:0.3*zoom,y:-1.35*zoom,z:0.4*zoom},center:{x:0,y:0,z:huelle?0:-0.1},up:{x:0,y:0,z:1}}},
    uirevision:o.uirevision||'m3d'};
  return {data,layout};
}

/* ---------- Einbindung in die Oberfläche ---------- */
const M3D={modus:'v',huelle:true,umfang:'alle'};
try{ Object.assign(M3D, JSON.parse(localStorage.getItem('boschFlow.m3d')||'{}')); }catch(e){}
function zeichne(){
  const el=document.getElementById('m3dPlot'); if(!el||typeof Plotly==='undefined') return;
  let results;
  try{ ensureStraenge(); results=STRAENGE.map(s=>compute(s)); }catch(e){ return; }
  const nur = (M3D.umfang==='aktiv' || results.length<2) ? (results.length<2?null:ACTIVE_STRANG) : null;
  const R0=results[nur!=null?nur:0], dunkel=document.documentElement.getAttribute('data-theme')==='dark';
  const foot=R0.vRows[0];
  const gemeinsam=R0.anlage.zentralMode==='gemeinsam' && results.length>1 && nur==null;
  const gs=gemeinsam?seg(results.reduce((a,r)=>a+r.totalWE,0),R0.P):foot;
  const pumpeInfo=`Volumenstrom ${fmt(gs.Vtot,2)} m³/h · Anschluss ${gs.dim}`;
  const fig=modell(results,{pos:TOPO_POS,modus:M3D.modus,dunkel,nur,quelle:val('waermequelle')||'kessel',
    huelle:M3D.huelle,pumpeInfo,hoehe:window.innerWidth<700?460:640});
  Plotly.react(el,fig.data,fig.layout,{displaylogo:false,responsive:true,locale:'de',scrollZoom:false,
    modeBarButtonsToRemove:['resetCameraLastSave3d'],toImageButtonOptions:{filename:'Bosch_Flow_3D',scale:2}});
  const note=document.getElementById('m3dNote');
  if(note) note.innerHTML=`${results.length>1&&nur==null?'Alle <b>'+results.length+'</b> Stränge':'Strang <b>'+((nur??0)+1)+'</b>'} · Rohrdicke nach Nennweite, Farbe nach `+
    (M3D.modus==='v'?'Ausnutzung v / v<sub>max</sub> ('+fmt(R0.P.vmax,1)+' m/s)':'Nennweite')+
    '. Ziehen = drehen, Strg + Mausrad (oder Zwei-Finger-Zoom) = zoomen, Rohr/Station überfahren = Werte. Darstellung schematisch, nicht maßstäblich.';
  const sAkt=document.getElementById('m3dUmfang'); if(sAkt) sAkt.style.display=results.length>1?'':'none';
}
let raf=0;
function planen(){ if(raf) return; raf=requestAnimationFrame(()=>{raf=0; zeichne();}); }
function seg3(id,werte,key){
  const box=document.getElementById(id); if(!box) return;
  box.querySelectorAll('button').forEach((b,q)=>{ b.classList.toggle('active',M3D[key]===werte[q]);
    b.onclick=()=>{ M3D[key]=werte[q]; try{localStorage.setItem('boschFlow.m3d',JSON.stringify(M3D));}catch(e){} seg3(id,werte,key); zeichne(); }; });
}
/* Mausrad: normales Scrollen bewegt immer die Seite weiter (kein Hängenbleiben im 3D-Bild).
   Zoomen nur mit Strg/⌘ + Mausrad bzw. Trackpad-Pinch (der Browser meldet das als Strg + Rad). */
function radSteuerung(){
  const el=document.getElementById('m3dPlot'); if(!el||el._radAn) return; el._radAn=true;
  el.style.position='relative';
  const hinweis=document.createElement('div');
  hinweis.className='m3d-hinweis';
  hinweis.textContent=(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Strg')+' + Mausrad zum Zoomen';
  el.appendChild(hinweis);
  let timer=0;
  el.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey){
      e.preventDefault(); e.stopPropagation();
      const sc=el._fullLayout&&el._fullLayout.scene; if(!sc||!sc._scene) return;
      const cam=sc._scene.getCamera(), f=Math.exp(Math.max(-60,Math.min(60,e.deltaY))*0.0025);
      const eye=cam.eye; Plotly.relayout(el,{'scene.camera':{...cam,eye:{x:eye.x*f,y:eye.y*f,z:eye.z*f}}});
    }else{
      e.stopPropagation();   // erreicht Plotly nicht → kein preventDefault, die Seite scrollt normal weiter
      hinweis.classList.add('an'); clearTimeout(timer); timer=setTimeout(()=>hinweis.classList.remove('an'),1100);
    }
  },{capture:true,passive:false});
  // Touch (Handy/Tablet): Wischen scrollt die Seite; erst nach Antippen lässt sich das Modell drehen.
  if(window.matchMedia&&matchMedia('(pointer: coarse)').matches){
    el.classList.add('ruhend');
    const knopf=document.createElement('button'); knopf.type='button'; knopf.className='m3d-aktiv';
    knopf.textContent='Tippen zum Drehen'; el.appendChild(knopf);
    const fertig=()=>{ el.classList.add('ruhend'); knopf.textContent='Tippen zum Drehen'; };
    knopf.addEventListener('click',e=>{ e.stopPropagation();
      if(el.classList.contains('ruhend')){ el.classList.remove('ruhend'); knopf.textContent='Fertig'; } else fertig(); });
    document.addEventListener('touchstart',e=>{ if(!el.contains(e.target)) fertig(); },{passive:true});
  }
}
function start(){
  radSteuerung();
  seg3('m3dModus',['v','dn'],'modus'); seg3('m3dHuelle',[true,false],'huelle'); seg3('m3dUmfang',['alle','aktiv'],'umfang');
  const kp=document.getElementById('kpis');
  if(kp) new MutationObserver(planen).observe(kp,{childList:true,subtree:true,characterData:true});
  new MutationObserver(planen).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('input',e=>{ if(e.target&&(e.target.id==='topoPos'||e.target.id==='topoPosFs')) planen(); });
  zeichne();
}
window.BoschFlow3D={modell,zeichne};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else setTimeout(start,0);
})();
