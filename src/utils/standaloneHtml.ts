import { LESSON_CONFIG } from '../config/lessonConfig';

/**
 * Menghasilkan satu file HTML mandiri (HTML + CSS + JS inline)
 * agar guru dapat mengunduh & membagikan ke siswa secara luring/WA/Classroom.
 */
export function downloadStandaloneHtml(): void {
  const cfgJson = JSON.stringify(LESSON_CONFIG);
  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Bengkel Fisika SMPN 10 Jember — Usaha, Energi &amp; Pesawat Sederhana</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" defer><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js" defer><\/script>
  <style>
    :root { --bg:#F4F7FB; --surface:#FFFFFF; --border:#DCE4F0; --text:#0F172A; --muted:#475569; --primary:#0284C7; --amber:#EA580C; --emerald:#059669; --danger:#DC2626; --scale:1; }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--text); font-family:system-ui,-apple-system,sans-serif; font-size:calc(16px * var(--scale)); line-height:1.6; }
    .mono { font-family:ui-monospace,Menlo,monospace; font-variant-numeric:tabular-nums; }
    .topbar { position:sticky; top:0; z-index:40; background:#fff; border-bottom:1px solid var(--border); padding:10px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; }
    .container { max-width:1120px; margin:0 auto; padding:18px 16px 48px; }
    .panel { background:#fff; border:1px solid var(--border); border-radius:16px; padding:18px; margin-bottom:18px; box-shadow:0 4px 0 #E2E8F0; }
    .stepper { display:grid; grid-template-columns:repeat(9,minmax(84px,1fr)); gap:8px; overflow-x:auto; margin-top:10px; }
    .step-btn { min-height:44px; padding:8px; border-radius:10px; border:1px solid var(--border); background:#F8FAFC; cursor:pointer; text-align:left; font-size:0.8rem; font-weight:700; }
    .step-btn.active { background:#E0F2FE; border-color:var(--primary); }
    .step-btn.done { background:#ECFDF5; border-color:var(--emerald); }
    .step-btn:disabled { opacity:0.45; cursor:not-allowed; }
    .btn { min-height:44px; padding:10px 18px; border-radius:12px; border:none; font-weight:700; cursor:pointer; }
    .btn-primary { background:#0284C7; color:#fff; box-shadow:0 3px 0 #075985; }
    .btn-amber { background:#EA580C; color:#fff; box-shadow:0 3px 0 #9A3412; }
    .btn-emerald { background:#059669; color:#fff; box-shadow:0 3px 0 #065F46; }
    .btn-sec { background:#F1F5F9; border:1px solid #CBD5E1; }
    .btn:disabled { opacity:0.45; cursor:not-allowed; }
    .grid-2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }
    @media (max-width:820px){ .grid-2 { grid-template-columns:1fr; } }
    input, select, textarea { width:100%; min-height:44px; padding:10px 12px; border-radius:10px; border:1.5px solid #CBD5E1; font:inherit; }
    textarea { min-height:84px; }
    table { width:100%; border-collapse:collapse; font-size:0.86rem; }
    th, td { padding:8px 10px; border-bottom:1px solid var(--border); text-align:left; }
    th { background:#F1F5F9; }
    canvas { width:100%; height:auto; display:block; border-radius:12px; border:1px solid #CBD5E1; }
  </style>
</head>
<body>
  <header class="topbar">
    <strong>Bengkel Fisika — ${LESSON_CONFIG.school}</strong>
    <div style="display:flex; gap:8px; flex-wrap:wrap;">
      <button type="button" class="btn btn-sec" id="fDown">A-</button>
      <button type="button" class="btn btn-sec" id="fUp">A+</button>
      <button type="button" class="btn btn-sec" id="sToggle">Suara: Aktif</button>
      <button type="button" class="btn btn-amber" id="rBtn">Mulai Ulang</button>
    </div>
  </header>
  <main class="container">
    <section class="panel">
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
        <span>${LESSON_CONFIG.gradePhase} · ${LESSON_CONFIG.topic}</span>
        <span class="mono" id="gStat"></span>
      </div>
      <div class="stepper" id="stepper"></div>
    </section>
    <section class="panel" style="background:#F0F9FF; border-color:#BAE6FD;">
      <strong style="color:#0369A1;">Umoy Soesy — Ahli Mekanik</strong>
      <p id="mText" style="margin:6px 0 8px;"></p>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn btn-sec" id="h1Btn">Petunjuk 1</button>
        <button type="button" class="btn btn-sec" id="h2Btn">Petunjuk 2</button>
      </div>
      <p id="hBox" style="display:none; background:#FFFBEB; padding:10px; border-radius:8px; margin-top:8px;"></p>
    </section>
    <section class="panel" id="stage"></section>
  </main>
  <script>
    const CONFIG = ${cfgJson};
    let state = (() => {
      try {
        const s = localStorage.getItem(CONFIG.storageKey);
        if (s) return JSON.parse(s);
      } catch(e){}
      return {
        currentStage:0, maxReached:0, fontScale:1, muted:false, activeConceptTab:"usaha",
        identity:{ nama:"", kelas:"8A", absen:"", tanggal:new Date().toLocaleDateString("id-ID") },
        misi1:{ pertanyaan:"", hipotesis:"" },
        misi2:{ miniAnswers:{}, miniChecked:false },
        misi3:{ params:{ v0:4, m:40, h0:4, F:120, s:5 }, varBebas:"", varTerikat:"", varKontrol:"", catatanLab:"", records:[] },
        misi4:{ interpretasi:"" },
        misi5:{ alat:"Bidang Miring", paramVal:4.5, energiTerbarukan:"PLTMH (Mikrohidro Aliran Sungai)", alasan:"", prediksi:"" },
        misi6:{ kesimpulan:"", contohHarian:"", refleksi:"" },
        misi7:{ answers:{}, checked:false, score:0 }
      };
    })();
    function save(){ try{ localStorage.setItem(CONFIG.storageKey, JSON.stringify(state)); }catch(e){} }
    function calc(p){
      const Ep0=p.m*10*p.h0, Ek0=0.5*p.m*p.v0*p.v0, Em=Ep0+Ek0;
      const vBase=Math.sqrt(p.v0*p.v0+20*p.h0), a=p.F/p.m;
      const tFlat=(-vBase+Math.sqrt(vBase*vBase+2*a*p.s))/a;
      const W=p.F*p.s, P=W/tFlat;
      return { Ep0, Ek0, Em, vBase, tFlat, W, P };
    }
    function valid(i){
      if(i===0) return state.identity.nama.trim().length>=2 && Number(state.identity.absen)>=1;
      if(i===1) return state.misi1.pertanyaan.trim().length>=8 && state.misi1.hipotesis.trim().length>=8;
      if(i===2) return Object.keys(state.misi2.miniAnswers).length===CONFIG.miniQuiz.length && state.misi2.miniChecked;
      if(i===3) return state.misi3.records.length>=3 && state.misi3.varBebas.trim().length>=3 && state.misi3.varTerikat.trim().length>=3 && state.misi3.varKontrol.trim().length>=3 && state.misi3.catatanLab.trim().length>=6;
      if(i===4) return state.misi4.interpretasi.trim().length>=10;
      if(i===5) return state.misi5.alasan.trim().length>=8 && state.misi5.prediksi.trim().length>=5;
      if(i===6) return state.misi6.kesimpulan.trim().length>=10 && state.misi6.contohHarian.trim().length>=6 && state.misi6.refleksi.trim().length>=6;
      if(i===7) return Object.keys(state.misi7.answers).length===CONFIG.evaluation.length && state.misi7.checked;
      return true;
    }
    function esc(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function drawChart(){
      const c=document.getElementById("chartC"); if(!c) return;
      const ctx=c.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,c.width,c.height);
      const recs=state.misi3.records; if(!recs.length) return;
      const maxV=Math.max(500,...recs.map(r=>Math.max(r.Em,r.W,r.P)));
      const gw=(c.width-80)/recs.length;
      recs.forEach((r,i)=>{
        [{k:"Ep0",c:"#0284C7"},{k:"Ek0",c:"#EA580C"},{k:"W",c:"#059669"},{k:"P",c:"#6366F1"}].forEach((s,si)=>{
          const h=(r[s.k]/maxV)*(c.height-70);
          ctx.fillStyle=s.c;
          ctx.fillRect(50+i*gw+si*22, c.height-35-h, 18, h);
        });
        ctx.fillStyle="#0F172A"; ctx.fillText("Uji "+(i+1), 60+i*gw, c.height-14);
      });
    }
    function render(){
      document.documentElement.style.setProperty("--scale", String(state.fontScale));
      let doneCount=0; for(let i=0;i<=7;i++) if(valid(i)) doneCount++;
      document.getElementById("gStat").textContent = "Progres: "+Math.round(doneCount/8*100)+"% · Skor: "+state.misi7.score;
      const st=CONFIG.stages[state.currentStage];
      document.getElementById("mText").textContent=st.mascot;
      document.getElementById("hBox").style.display="none";
      const sp=document.getElementById("stepper"); sp.innerHTML="";
      CONFIG.stages.forEach((s,i)=>{
        const b=document.createElement("button"); b.type="button";
        b.className="step-btn"+(i===state.currentStage?" active":valid(i)&&i<8?" done":"");
        b.disabled=i>state.maxReached; b.textContent=s.short;
        b.onclick=()=>{ state.currentStage=i; save(); render(); };
        sp.appendChild(b);
      });
      const root=document.getElementById("stage");
      const i=state.currentStage;
      if(i===0){
        root.innerHTML='<h2>Identitas Peserta Didik</h2><div class="grid-2"><div><label>Nama *</label><input id="nm" value="'+esc(state.identity.nama)+'"/><label>Kelas</label><select id="kl">'+CONFIG.classOptions.map(o=>'<option '+(state.identity.kelas===o?'selected':'')+'>'+o+'</option>').join("")+'</select><label>Absen *</label><input id="ab" type="number" value="'+esc(state.identity.absen)+'"/></div><div><h3>Tujuan Pembelajaran</h3><ol>'+CONFIG.objectives.map(o=>'<li>'+o+'</li>').join("")+'</ol></div></div>';
        root.querySelector("#nm").oninput=e=>{ state.identity.nama=e.target.value; save(); updNav(); };
        root.querySelector("#kl").onchange=e=>{ state.identity.kelas=e.target.value; save(); };
        root.querySelector("#ab").oninput=e=>{ state.identity.absen=e.target.value; save(); updNav(); };
      } else if(i===1){
        root.innerHTML='<h2>Misi 1 — Temukan Masalah</h2><p>Mengapa mendorong karung lewat papan miring lebih ringan dan mengapa gerobak meluncur lebih cepat saat turun?</p><label>Pertanyaan Ilmiah *</label><textarea id="p1">'+esc(state.misi1.pertanyaan)+'</textarea><label>Hipotesis Awal *</label><textarea id="p2">'+esc(state.misi1.hipotesis)+'</textarea>';
        root.querySelector("#p1").oninput=e=>{ state.misi1.pertanyaan=e.target.value; save(); updNav(); };
        root.querySelector("#p2").oninput=e=>{ state.misi1.hipotesis=e.target.value; save(); updNav(); };
      } else if(i===2){
        root.innerHTML='<h2>Misi 2 — Konsep &amp; Mini-Kuis</h2><p>W = F × s (J) · P = W / t (W) · Ep = m·g·h · Ek = ½·m·v² · KM = w / Fk</p>'+CONFIG.miniQuiz.map((q,qi)=>'<p><b>'+(qi+1)+'. '+q.prompt+'</b></p>'+q.options.map((op,oi)=>'<button type="button" class="btn btn-sec" style="display:block;width:100%;text-align:left;margin:6px 0;'+(state.misi2.miniAnswers[q.id]===oi?'border:2px solid #0284C7;':'')+'" data-q="'+q.id+'" data-o="'+oi+'">'+op+'</button>').join("")+(state.misi2.miniChecked?'<p style="color:#059669;">'+q.explain+'</p>':'')).join("")+'<button type="button" class="btn btn-emerald" id="chkM">Periksa Mini-Kuis</button>';
        root.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{ state.misi2.miniAnswers[b.dataset.q]=Number(b.dataset.o); state.misi2.miniChecked=false; save(); render(); });
        root.querySelector("#chkM").onclick=()=>{ if(Object.keys(state.misi2.miniAnswers).length===CONFIG.miniQuiz.length){ state.misi2.miniChecked=true; save(); render(); } };
      } else if(i===3){
        const ph=calc(state.misi3.params);
        root.innerHTML='<h2>Misi 3 — Lab Maya Perubahan Energi ('+state.misi3.records.length+'/3 Data)</h2><div class="grid-2"><div><label>Slider Aktivitas v0 ('+state.misi3.params.v0+' m/s)</label><input type="range" min="0" max="10" step="1" id="sv0" value="'+state.misi3.params.v0+'"/><label>Massa m ('+state.misi3.params.m+' kg)</label><input type="range" min="10" max="100" step="5" id="sm" value="'+state.misi3.params.m+'"/><label>Tinggi h0 ('+state.misi3.params.h0+' m)</label><input type="range" min="1" max="8" step="0.5" id="sh0" value="'+state.misi3.params.h0+'"/><label>Gaya F ('+state.misi3.params.F+' N)</label><input type="range" min="50" max="300" step="10" id="sF" value="'+state.misi3.params.F+'"/><label>Jarak s ('+state.misi3.params.s+' m)</label><input type="range" min="2" max="10" step="1" id="ss" value="'+state.misi3.params.s+'"/></div><div class="mono"><p>Ep0 = '+Math.round(ph.Ep0)+' J | Ek0 = '+Math.round(ph.Ek0)+' J</p><p>W = '+Math.round(ph.W)+' J | P = '+Math.round(ph.P)+' W</p><p><small>Asumsi: g = 10 m/s², gesekan diabaikan.</small></p><button type="button" class="btn btn-amber" id="recBtn">Rekam Data Simulasi</button></div></div><div style="overflow:auto;margin:12px 0;"><table><tr><th>No</th><th>Label</th><th>v0</th><th>m</th><th>h0</th><th>F</th><th>s</th><th>Ep0</th><th>Ek0</th><th>W</th><th>P</th></tr>'+state.misi3.records.map((r,idx)=>'<tr><td>'+(idx+1)+'</td><td>Data Simulasi</td><td>'+r.v0+'</td><td>'+r.m+'</td><td>'+r.h0+'</td><td>'+r.F+'</td><td>'+r.s+'</td><td>'+Math.round(r.Ep0)+'</td><td>'+Math.round(r.Ek0)+'</td><td>'+Math.round(r.W)+'</td><td>'+Math.round(r.P)+'</td></tr>').join("")+'</table></div><div class="grid-2"><input id="vb" placeholder="Variabel Bebas *" value="'+esc(state.misi3.varBebas)+'"/><input id="vt" placeholder="Variabel Terikat *" value="'+esc(state.misi3.varTerikat)+'"/><input id="vk" placeholder="Variabel Kontrol *" value="'+esc(state.misi3.varKontrol)+'"/><input id="cl" placeholder="Catatan Lab *" value="'+esc(state.misi3.catatanLab)+'"/></div>';
        ["v0","m","h0","F","s"].forEach(k=>root.querySelector("#s"+k).oninput=e=>{ state.misi3.params[k]=Number(e.target.value); save(); render(); });
        root.querySelector("#recBtn").onclick=()=>{ const r=calc(state.misi3.params); state.misi3.records.push({...state.misi3.params,...r}); save(); render(); };
        [["vb","varBebas"],["vt","varTerikat"],["vk","varKontrol"],["cl","catatanLab"]].forEach(([id,k])=>root.querySelector("#"+id).oninput=e=>{ state.misi3[k]=e.target.value; save(); updNav(); });
      } else if(i===4){
        root.innerHTML='<h2>Misi 4 — Olah Data &amp; Grafik</h2><canvas id="chartC" width="720" height="280"></canvas><label>Interpretasi Pola Grafik *</label><textarea id="intp">'+esc(state.misi4.interpretasi)+'</textarea>';
        drawChart();
        root.querySelector("#intp").oninput=e=>{ state.misi4.interpretasi=e.target.value; save(); updNav(); };
      } else if(i===5){
        const km=state.misi5.alat==="Bidang Miring"?state.misi5.paramVal/1.5:state.misi5.alat==="Tuas"?state.misi5.paramVal/0.5:Math.round(state.misi5.paramVal);
        root.innerHTML='<h2>Misi 5 — Rancang Solusi (Beban 600 N)</h2><select id="al"><option '+(state.misi5.alat==="Bidang Miring"?"selected":"")+'>Bidang Miring</option><option '+(state.misi5.alat==="Tuas"?"selected":"")+'>Tuas</option><option '+(state.misi5.alat==="Katrol"?"selected":"")+'>Katrol</option></select><p class="mono">KM = '+km.toFixed(1)+'× · Fk = '+Math.round(600/km)+' N</p><select id="en"><option>PLTMH (Mikrohidro Aliran Sungai)</option><option>Panel Surya Atap Gudang</option><option>Biogas Limbah Pertanian</option></select><textarea id="alasan" placeholder="Alasan Ilmiah *">'+esc(state.misi5.alasan)+'</textarea><textarea id="pred" placeholder="Prediksi Hasil *">'+esc(state.misi5.prediksi)+'</textarea>';
        root.querySelector("#al").onchange=e=>{ state.misi5.alat=e.target.value; save(); render(); };
        root.querySelector("#en").onchange=e=>{ state.misi5.energiTerbarukan=e.target.value; save(); };
        root.querySelector("#alasan").oninput=e=>{ state.misi5.alasan=e.target.value; save(); updNav(); };
        root.querySelector("#pred").oninput=e=>{ state.misi5.prediksi=e.target.value; save(); updNav(); };
      } else if(i===6){
        root.innerHTML='<h2>Misi 6 — Simpulkan &amp; Refleksi</h2><textarea id="ks" placeholder="Kesimpulan terhadap hipotesis *">'+esc(state.misi6.kesimpulan)+'</textarea><textarea id="ch" placeholder="Contoh sehari-hari *">'+esc(state.misi6.contohHarian)+'</textarea><textarea id="rf" placeholder="Refleksi diri *">'+esc(state.misi6.refleksi)+'</textarea>';
        [["ks","kesimpulan"],["ch","contohHarian"],["rf","refleksi"]].forEach(([id,k])=>root.querySelector("#"+id).oninput=e=>{ state.misi6[k]=e.target.value; save(); updNav(); });
      } else if(i===7){
        root.innerHTML='<h2>Misi 7 — Evaluasi (5 Soal)</h2>'+CONFIG.evaluation.map(q=>'<p><b>'+q.question+'</b></p>'+q.options.map((op,oi)=>'<button type="button" class="btn btn-sec" style="display:block;width:100%;text-align:left;margin:6px 0;'+(state.misi7.answers[q.id]===oi?'border:2px solid #0284C7;':'')+'" data-eq="'+q.id+'" data-eo="'+oi+'">'+op+'</button>').join("")+(state.misi7.checked?'<p style="color:#0369A1;">'+q.explain+'</p>':'')).join("")+'<button type="button" class="btn btn-emerald" id="chkE">Periksa Skor ('+state.misi7.score+'/100)</button>';
        root.querySelectorAll("[data-eq]").forEach(b=>b.onclick=()=>{ state.misi7.answers[b.dataset.eq]=Number(b.dataset.eo); state.misi7.checked=false; save(); render(); });
        root.querySelector("#chkE").onclick=()=>{ if(Object.keys(state.misi7.answers).length===CONFIG.evaluation.length){ let c=0; CONFIG.evaluation.forEach(q=>{ if(state.misi7.answers[q.id]===q.answer) c++; }); state.misi7.score=Math.round(c/CONFIG.evaluation.length*100); state.misi7.checked=true; save(); render(); } };
      } else {
        root.innerHTML='<h2>Misi 8 — Rekap &amp; Unduh PDF</h2><p>Skor Evaluasi: <b>'+state.misi7.score+'/100</b></p><canvas id="chartC" width="720" height="280" style="display:none;"></canvas><button type="button" class="btn btn-primary" id="pdfB">Unduh PDF LKPD</button>';
        drawChart();
        root.querySelector("#pdfB").onclick=()=>{
          if(!window.jspdf) return;
          const { jsPDF } = window.jspdf; const doc=new jsPDF();
          doc.text("LKPD IPA "+CONFIG.school+" - "+state.identity.nama, 14, 16);
          doc.autoTable({ startY:22, head:[["Tahap","Isian"]], body:[["Hipotesis",state.misi1.hipotesis],["Interpretasi",state.misi4.interpretasi],["Kesimpulan",state.misi6.kesimpulan],["Skor",String(state.misi7.score)]] });
          doc.autoTable({ startY:doc.lastAutoTable.finalY+6, head:[["No","Ket","v0","m","h0","F","s","W","P"]], body:state.misi3.records.map((r,idx)=>[idx+1,"Data Simulasi",r.v0,r.m,r.h0,r.F,r.s,Math.round(r.W),Math.round(r.P)]) });
          const c=document.getElementById("chartC"); doc.addImage(c.toDataURL("image/png"),"PNG",14,doc.lastAutoTable.finalY+8,170,66);
          doc.save("LKPD_Usaha_Energi_Pesawat_Sederhana_"+(state.identity.nama||"Siswa").replace(/\\W+/g,"_")+".pdf");
        };
      }
      const nav=document.createElement("div");
      nav.style.cssText="display:flex;justify-content:space-between;margin-top:20px;";
      nav.innerHTML=(i>0?'<button type="button" class="btn btn-sec" id="prevB">Kembali</button>':'<span></span>')+(i<8?'<button type="button" class="btn btn-primary" id="nextB" '+(valid(i)?'':'disabled')+'>Lanjut</button>':'');
      root.appendChild(nav);
      if(i>0) root.querySelector("#prevB").onclick=()=>{ state.currentStage--; save(); render(); };
      if(i<8) root.querySelector("#nextB").onclick=()=>{ if(valid(i)){ state.currentStage++; if(state.currentStage>state.maxReached) state.maxReached=state.currentStage; save(); render(); } };
    }
    function updNav(){ const b=document.getElementById("nextB"); if(b) b.disabled=!valid(state.currentStage); }
    document.getElementById("fUp").onclick=()=>{ state.fontScale=Math.min(1.24,state.fontScale+0.08); save(); render(); };
    document.getElementById("fDown").onclick=()=>{ state.fontScale=Math.max(0.88,state.fontScale-0.08); save(); render(); };
    document.getElementById("sToggle").onclick=()=>{ state.muted=!state.muted; save(); document.getElementById("sToggle").textContent=state.muted?"Suara: Bisu":"Suara: Aktif"; };
    document.getElementById("h1Btn").onclick=()=>{ const h=document.getElementById("hBox"); h.style.display="block"; h.textContent="Petunjuk 1: "+CONFIG.stages[state.currentStage].hint1; };
    document.getElementById("h2Btn").onclick=()=>{ const h=document.getElementById("hBox"); h.style.display="block"; h.textContent="Petunjuk 2: "+CONFIG.stages[state.currentStage].hint2; };
    document.getElementById("rBtn").onclick=()=>{ try{localStorage.removeItem(CONFIG.storageKey);}catch(e){} location.reload(); };
    render();
  <\/script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lkpd-usaha-energi-smp10jember.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
