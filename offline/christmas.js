/* Bosch Flow – Christmas Edition: Christbaum im 3D-Modell + Schneefall. Rechenweg unverändert. */
(function(){
'use strict';
function kegel(cx,cy,z0,z1,r,farbe,n){
  n=n||28; const X=[],Y=[],Z=[],I=[],J=[],K=[];
  for(let q=0;q<n;q++){const w=2*Math.PI*q/n; X.push(cx+r*Math.cos(w)); Y.push(cy+r*Math.sin(w)); Z.push(z0);}
  X.push(cx,cx); Y.push(cy,cy); Z.push(z1,z0);
  for(let q=0;q<n;q++){const a=q,b=(q+1)%n; I.push(a,a); J.push(b,b); K.push(n,n+1);}
  return {type:'mesh3d',x:X,y:Y,z:Z,i:I,j:J,k:K,color:farbe,opacity:1,flatshading:true,hoverinfo:'skip',showscale:false,
    lighting:{ambient:0.6,diffuse:0.8,specular:0.25,roughness:0.6}};
}
function zylinder(cx,cy,z0,z1,r,farbe){
  const n=18,X=[],Y=[],Z=[],I=[],J=[],K=[];
  for(const z of [z0,z1]) for(let q=0;q<n;q++){const w=2*Math.PI*q/n; X.push(cx+r*Math.cos(w)); Y.push(cy+r*Math.sin(w)); Z.push(z);}
  for(let q=0;q<n;q++){const a=q,b=(q+1)%n; I.push(a,b); J.push(b,b+n); K.push(a+n,a+n);}
  return {type:'mesh3d',x:X,y:Y,z:Z,i:I,j:J,k:K,color:farbe,opacity:1,flatshading:true,hoverinfo:'skip',showscale:false};
}
// fester Zufall, damit Kugeln und Flocken beim Neuzeichnen nicht springen
function rng(seed){ return ()=>{ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }; }

window.BoschFlow3DExtras=function(data,o){
  const H=Math.min(13,Math.max(8,o.hoch*0.7));          // Baumhöhe
  const cx=o.k0-0.6-H*0.32, cy=o.ky0+H*0.3, zg=o.zg;         // vorne links neben dem Gebäude
  const R=H*0.34, stamm=H*0.12, gruen=o.dunkel?'#1f7a3a':'#17692f', gruen2=o.dunkel?'#2a8f47':'#1e7d3a';
  // Schneeteller unter dem Baum
  const n=32, sx=[cx],sy=[cy],sz=[zg+0.02],I=[],J=[],K=[];
  for(let q=0;q<n;q++){const w=2*Math.PI*q/n; sx.push(cx+R*1.6*Math.cos(w)); sy.push(cy+R*1.6*Math.sin(w)); sz.push(zg+0.02);
    I.push(0); J.push(q+1); K.push((q+1)%n+1);}
  data.push({type:'mesh3d',x:sx,y:sy,z:sz,i:I,j:J,k:K,color:'#f4f8fb',opacity:0.95,flatshading:true,hoverinfo:'skip',showscale:false});
  data.push(zylinder(cx,cy,zg,zg+stamm+0.3,H*0.05,'#6b4226'));
  // drei Etagen Tannenzweige
  const etagen=[[0.00,0.55,1.00],[0.28,0.80,0.74],[0.52,1.00,0.48]];
  etagen.forEach(([a,b,rr],q)=>data.push(kegel(cx,cy,zg+stamm+a*(H-stamm),zg+stamm+b*(H-stamm),R*rr,q%2?gruen2:gruen)));
  // Kugeln
  const r=rng(1225), kx=[],ky=[],kz=[],kc=[], farben=['#e20015','#f2c14e','#e20015','#ffffff','#4fa3e0','#f2c14e'];
  etagen.forEach(([a,b,rr])=>{
    const z0=zg+stamm+a*(H-stamm), z1=zg+stamm+b*(H-stamm);
    for(let q=0;q<9;q++){const t=0.1+r()*0.7, z=z0+t*(z1-z0), rad=R*rr*(1-t)*1.02, w=-Math.PI*(0.15+r()*0.7);
      kx.push(cx+rad*Math.cos(w)); ky.push(cy+rad*Math.sin(w)); kz.push(z); kc.push(farben[(q+kx.length)%farben.length]);}
  });
  data.push({type:'scatter3d',mode:'markers',x:kx,y:ky,z:kz,marker:{size:6,color:kc,line:{color:'rgba(0,0,0,0.25)',width:1}},
    hoverinfo:'skip',showlegend:false});
  // Lichterkette als Spirale
  const lx=[],ly=[],lz=[], z0=zg+stamm, z1=zg+H*0.97;
  for(let q=0;q<=90;q++){const t=q/90, z=z0+t*(z1-z0), rad=R*(1-t)*1.0+0.05, w=t*Math.PI*9;
    lx.push(cx+rad*Math.cos(w)); ly.push(cy+rad*Math.sin(w)); lz.push(z);}
  data.push({type:'scatter3d',mode:'lines+markers',x:lx,y:ly,z:lz,line:{color:'rgba(255,214,102,0.55)',width:2},
    marker:{size:2.5,color:'#ffe08a'},hoverinfo:'skip',showlegend:false});
  // Stern + Gruß
  data.push({type:'scatter3d',mode:'markers+text',x:[cx],y:[cy],z:[zg+H+0.35],text:['★'],textposition:'middle center',
    textfont:{size:30,color:'#ffd23f'},marker:{size:10,color:'rgba(255,210,63,0.35)'},
    hovertext:['<b>Frohe Weihnachten!</b> 🎄<br>und ein gut dimensioniertes neues Jahr'],hoverinfo:'text',showlegend:false});
  // Schneeflocken rund ums Gebäude
  const fr=rng(2412), fx=[],fy=[],fz=[], x0=cx-R*1.8, x1=o.k1+1, ytop=o.ky1+1;
  for(let q=0;q<260;q++){fx.push(x0+fr()*(x1-x0)); fy.push(o.ky0-2+fr()*(ytop-o.ky0+2)); fz.push(zg+fr()*(o.hoch+5));}
  data.push({type:'scatter3d',mode:'markers',x:fx,y:fy,z:fz,marker:{size:2.2,color:o.dunkel?'rgba(255,255,255,0.85)':'rgba(170,195,220,0.9)'},
    hoverinfo:'skip',showlegend:false});
};

// Schneefall über der Seite (nicht im Druck, nicht bei „weniger Bewegung“)
function schnee(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv=document.createElement('canvas'); cv.id='xmasSnow'; document.body.appendChild(cv);
  const ctx=cv.getContext('2d'); let W=0,H=0; const flocken=[];
  const groesse=()=>{W=cv.width=innerWidth; H=cv.height=innerHeight;};
  groesse(); addEventListener('resize',groesse);
  for(let q=0;q<90;q++) flocken.push({x:Math.random()*W,y:Math.random()*H,r:1+Math.random()*2.6,v:0.3+Math.random()*0.9,p:Math.random()*6});
  (function schritt(){
    ctx.clearRect(0,0,W,H); ctx.fillStyle='rgba(255,255,255,0.9)'; ctx.shadowColor='rgba(0,60,110,0.45)'; ctx.shadowBlur=3;
    for(const f of flocken){ f.y+=f.v; f.p+=0.01; f.x+=Math.sin(f.p)*0.4;
      if(f.y>H+5){f.y=-5; f.x=Math.random()*W;}
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r,0,7); ctx.fill(); }
    requestAnimationFrame(schritt);
  })();
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',schnee); else schnee();
})();
