// FrameCalc v16.7 — modern UI logic
const round05 = v => Math.round(v*2)/2;
const toNum = v => (v===''||isNaN(+v)?0:+v);
const chooseRv10 = fuge => {
  fuge = round05(fuge);
  if (fuge>=15 && fuge<=20) return 0;
  if (fuge>20){
    let rv = Math.ceil((fuge-20)/10)*10;
    if (fuge - rv < 15) rv = Math.max(0, rv-10);
    const after = fuge - rv;
    if (after>=15 && after<=20) return rv;
  }
  return 0;
};

// Regeln (vereinfachte, stabile Variante für Innenanschlag)
const ADD_W = 100; // +100 Breite (70-mm-Profil-Logik); Höhe nimmt Hälfte davon

function calcInnenOhneRollladen(aB,iB,aH,iH,sAI,sIA,AUF, forceX=null){
  const basisH = aH - AUF;
  const maxB = iB - 30; const maxH = iH ? (iH - 30) : Infinity;
  let bestellB = Math.min(aB + ADD_W, maxB);
  let X = (bestellB - aB)/2;
  if (forceX !== null){
    X = Math.max(0, forceX);
    bestellB = Math.min(aB + 2*X, maxB);
    X = (bestellB - aB)/2;
  }
  X = round05(X);
  const addH = round05(ADD_W/2);
  let bestellH = round05(basisH + Math.min(X, addH));
  if (bestellH > maxH) bestellH = round05(maxH);
  // Fugen
  let fugeO=0, rvO=0, warns=[];
  if (sAI){
    const sTopAdj = sAI - AUF;
    fugeO = round05(sTopAdj - bestellH);
    if (fugeO > 20){ rvO = chooseRv10(fugeO); fugeO = round05(fugeO - rvO); }
    else if (fugeO < 15){
      const need = 15 - fugeO;
      const cand = round05(bestellH - need);
      if (cand <= maxH){ bestellH = cand; fugeO = 15; }
      else { warns.push('Oben <15 mm (Innenmaß begrenzt)'); }
    }
  }
  const sym = (iB - bestellB)/2;
  let fugeL = round05(sym), fugeR = round05(sym);
  let rvL = chooseRv10(fugeL), rvR = chooseRv10(fugeR);
  fugeL = round05(fugeL - rvL); fugeR = round05(fugeR - rvR);
  return {bestellB:round05(bestellB), bestellH:round05(bestellH), fugeL,fugeR,fugeO, rvL,rvR,rvO, warns, X};
}

// UI builders
function windowCard(i){
  return `<div class="card" data-window="${i}">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-lg font-semibold">Fenster ${i}</h3>
      <div class="flex gap-2 noprint">
        <button class="btn btn-outline" data-act="clear" data-i="${i}">Leeren</button>
        <button class="btn btn-solid" data-act="calc" data-i="${i}">Berechnen</button>
      </div>
    </div>
    <div class="grid md:grid-cols-2 gap-4">
      <div><label class="lbl">Raum</label><input id="name_${i}" class="inp"></div>
      <div><label class="lbl">Spiegelmaß-Gruppe</label><label class="chip"><input type="checkbox" id="sm_${i}"> In Gruppe aufnehmen</label></div>
      <div><label class="lbl">Außen Breite</label><input id="aB_${i}" type="number" step="0.5" class="inp"></div>
      <div><label class="lbl">Innen Breite</label><input id="iB_${i}" type="number" step="0.5" class="inp"></div>
      <div><label class="lbl">Außen Höhe</label><input id="aH_${i}" type="number" step="0.5" class="inp"></div>
      <div><label class="lbl">Innen Höhe</label><input id="iH_${i}" type="number" step="0.5" class="inp"></div>
      <div><label class="lbl">Stich a→i (oben)</label><input id="sAI_${i}" type="number" step="0.5" class="inp"></div>
      <div><label class="lbl">Stich i→a (unten)</label><input id="sIA_${i}" type="number" step="0.5" class="inp"></div>
      <div><label class="lbl">Aufkantung (mm)</label><input id="aufk_${i}" type="number" step="0.5" value="0" class="inp"></div>
    </div>
    <div id="res_${i}" class="mt-3 text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 hidden"></div>
  </div>`;
}

function buildRows(){
  const n = parseInt(document.getElementById('count').value,10);
  const rows = document.getElementById('rows'); rows.innerHTML='';
  for(let i=1;i<=n;i++){ rows.insertAdjacentHTML('beforeend', windowCard(i)); }
  wireRows();
}

function readInputs(i){
  return {
    name: (document.getElementById(`name_${i}`).value || '').trim(),
    aB: toNum(document.getElementById(`aB_${i}`).value),
    iB: toNum(document.getElementById(`iB_${i}`).value),
    aH: toNum(document.getElementById(`aH_${i}`).value),
    iH: toNum(document.getElementById(`iH_${i}`).value),
    sAI: toNum(document.getElementById(`sAI_${i}`).value),
    sIA: toNum(document.getElementById(`sIA_${i}`).value),
    AUF: toNum(document.getElementById(`aufk_${i}`).value),
  };
}

function calcOne(i){
  const d = readInputs(i);
  return {...calcInnenOhneRollladen(d.aB,d.iB,d.aH,d.iH,d.sAI,d.sIA,d.AUF,null), name:d.name };
}

function showResult(i, note=''){
  const r = calcOne(i);
  const el = document.getElementById(`res_${i}`);
  el.innerHTML = `
    <div class="font-semibold">Bestellmaß Fenster: <span class="mono">${r.bestellB.toFixed(1)} × ${r.bestellH.toFixed(1)} mm</span></div>
    <div class="mt-1">Fugen L/R/O: <span class="mono">${r.fugeL.toFixed(1)} / ${r.fugeR.toFixed(1)} / ${r.fugeO.toFixed(1)} mm</span></div>
    <div class="mt-1">RV L/R/O: <span class="mono">${r.rvL} / ${r.rvR} / ${r.rvO} mm</span></div>
    ${note?`<div class="mt-1 text-xs text-slate-500">${note}</div>`:''}
  `;
  el.classList.remove('hidden');
  return r;
}

function calcAll(){
  const n = parseInt(document.getElementById('count').value,10);
  const out = document.getElementById('out'); out.innerHTML='';
  for(let i=1;i<=n;i++){
    const r = showResult(i);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="py-2 pr-4">${i}</td>
      <td class="py-2 pr-4">${r.name || '—'}</td>
      <td class="py-2 pr-4 mono">${r.bestellB.toFixed(1)} × ${r.bestellH.toFixed(1)}</td>
      <td class="py-2 pr-4 mono">${r.fugeL.toFixed(1)} / ${r.fugeR.toFixed(1)} / ${r.fugeO.toFixed(1)}</td>
      <td class="py-2 pr-4 mono">${r.rvL} / ${r.rvR} / ${r.rvO}</td>
      <td class="py-2 pr-4 text-xs">—</td>`;
    out.appendChild(tr);
  }
}

async function equalizeSpiegelmass(){
  const n = parseInt(document.getElementById('count').value,10);
  const ids = [];
  for(let i=1;i<=n;i++){ if(document.getElementById(`sm_${i}`)?.checked) ids.push(i); }
  if (ids.length < 2) return;
  // X pro Fenster
  const Xs = ids.map(i=>{
    const d = readInputs(i);
    const r = calcInnenOhneRollladen(d.aB,d.iB,d.aH,d.iH,d.sAI,d.sIA,d.AUF,null);
    return r.X;
  });
  let targetX = Math.max(...Xs);
  // anwenden
  ids.forEach(i=>{
    const d = readInputs(i);
    const r = calcInnenOhneRollladen(d.aB,d.iB,d.aH,d.iH,d.sAI,d.sIA,d.AUF, targetX);
    showResult(i, 'Spiegelmaß gleichgezogen');
  });
  calcAll();
}

// PDF with visible results
async function exportPDF(){
  const { jsPDF } = window.jspdf;
  calcAll();
  await new Promise(r=>setTimeout(r,50));
  const root = document.getElementById('exportRoot');
  const canvas = await html2canvas(root, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF('p','mm','a4');
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW = pageW;
  const imgH = canvas.height * pageW / canvas.width;
  let position = 0;
  pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
  if (imgH > pageH){
    let heightLeft = imgH - pageH;
    position = -pageH;
    while (heightLeft > 0){
      pdf.addPage();
      position += pageH;
      pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
      heightLeft -= pageH;
    }
  }
  pdf.save('FrameCalc.pdf');
}

// Wiring
function wireRows(){
  document.querySelectorAll('[data-act="calc"]').forEach(btn=>{
    btn.onclick = ()=> showResult(parseInt(btn.getAttribute('data-i'),10));
  });
  document.querySelectorAll('[data-act="clear"]').forEach(btn=>{
    btn.onclick = (e)=>{
      const card = e.target.closest('.card');
      card.querySelectorAll('input[type="number"], input[type="text"]').forEach(el=> el.value='');
      const i = parseInt(btn.getAttribute('data-i'),10);
      const res = document.getElementById('res_'+i); res.innerHTML=''; res.classList.add('hidden');
    };
  });
}

function wireGlobal(){
  // count
  const sel = document.getElementById('count');
  for(let i=1;i<=21;i++){ const o=document.createElement('option'); o.value=i; o.textContent=i; if(i===2) o.selected=true; sel.appendChild(o); }
  document.getElementById('btnBuild').onclick = ()=>{ buildRows(); };
  document.getElementById('btnDemo').onclick = ()=>{
    document.getElementById('count').value = 2; buildRows();
    // Demo-Werte
    document.getElementById('name_1').value='Büro';
    document.getElementById('aB_1').value='1000'; document.getElementById('iB_1').value='1200';
    document.getElementById('aH_1').value='1000'; document.getElementById('iH_1').value='1200';
    document.getElementById('sAI_1').value='1130'; document.getElementById('sIA_1').value='1070'; document.getElementById('aufk_1').value='30';
    document.getElementById('name_2').value='WZ';
    document.getElementById('aB_2').value='2400'; document.getElementById('iB_2').value='2400';
    document.getElementById('aH_2').value='1200'; document.getElementById('iH_2').value='1200';
    document.getElementById('sAI_2').value='1200'; document.getElementById('sIA_2').value='1200'; document.getElementById('aufk_2').value='0';
    calcAll();
  };
  document.getElementById('btnMirror').onclick = equalizeSpiegelmass;
  document.getElementById('btnCalcAll').onclick = calcAll;
  document.getElementById('btnPDF').onclick = exportPDF;
  buildRows();
}

document.addEventListener('DOMContentLoaded', wireGlobal);
