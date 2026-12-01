// State 3 (check 100, 2026-12-01): the agreement, the rulings, who is inside read again, the model run again.
// Draws from data100.js (window.D100), written by build100.py. No library.
(function(){
const D=window.D100, R=D.res, NS='http://www.w3.org/2000/svg';
function el(n,a,p){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function txt(n,a,s,p){const e=el(n,a,p);e.textContent=s;return e;}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const day=s=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5;};
const fmt=s=>{const [y,m,d]=s.split('-').map(Number);return d+' '+MON[m-1];};
const DOM=['AV-EU','AV-US','MED-EU','MED-US','NUC-US','NUC-FR','FIN-EU','FIN-US'], AI=['EU4','COP3','CA4','CA5'];
const NAME={'AV-EU':'EU aviation','AV-US':'US aviation','MED-EU':'EU medicines','MED-US':'US medicines','NUC-US':'US nuclear','NUC-FR':'French nuclear','FIN-EU':'EU finance','FIN-US':'US banks',
  EU4:'AI Act',COP3:'EU Code',CA4:'SB 53, 15 days',CA5:'SB 53, 24 hours'};
const VARN={trigger:'what sets it off',residual:'judgement left inside the list',list_set_by:'who wrote the list',say_before:'a public body’s say before',doubt_rule:'a rule for the doubt',
  clock_start:'what starts the clock',sanction:'what follows for silence',public:'what the public sees',asked_visible:'a report not owed leaves a trace',scope:'who is inside',doubt_on:'what the doubt is on',hours:'hours'};

// ---- agreement per variable
const ag=document.querySelector('#agree3 tbody');
if(ag){
  const PV=D.agree.per_var;
  for(const v of Object.keys(PV)){
    const k=PV[v], tr=document.createElement('tr');
    tr.innerHTML='<td>'+esc(VARN[v]||v)+'</td><td data-agree="'+v+'">'+k.agree+' of '+k.n+'</td><td>'+(k.kappa==null?'—':k.kappa.toFixed(2))+'</td>';
    ag.appendChild(tr);}
}
// ---- the rulings
const rb=document.querySelector('#rulings tbody');
if(rb){
  for(const d of D.recon.domain_and_ai){
    const tr=document.createElement('tr');
    tr.innerHTML='<td><b>'+esc(d.id)+'</b><br><span class="ref">'+esc(VARN[d.var]||d.var)+'</span></td><td>'+esc(d.first)+'</td><td>'+esc(d.blind==null?'none':d.blind)+'</td><td><b class="'+(d.moved?'moved':'kept')+'">'+esc(d.final)+'</b>'+(d.moved?' <span class="flag">corrected</span>':'')+'<span class="fb">first: '+esc(d.first)+'<br>blind: '+esc(d.blind==null?'none':d.blind)+'</span></td><td>'+esc(d.why)+(d.passage?' <q>'+esc(d.passage.text)+'</q>':'')+(d.doubt?' <span class="doubt">In doubt: '+esc(d.doubt)+'</span>':'')+'</td>';
    rb.appendChild(tr);}
  for(const d of D.recon.evidence){
    const tr=document.createElement('tr');
    tr.innerHTML='<td><b>'+esc(d.id)+'</b><br><span class="ref">does the word bear on it</span></td><td>'+esc(d.conductor)+'</td><td>'+esc(d.reader)+'</td><td><b>'+esc(d.final)+'</b><span class="fb">conductor: '+esc(d.conductor)+'<br>reader: '+esc(d.reader)+'</span></td><td>'+esc(d.why)+(d.passage?' <q>'+esc(d.passage.text)+'</q>':'')+'</td>';
    rb.appendChild(tr);}
}

// ---- who is inside, read again: research stage, research permit, the receiver's file
const C=D.codes, RD=R.research_duties, RC=Object.fromEntries(D.recon.new_cells.research.map(x=>[x.id,x])), FC=Object.fromEntries(D.recon.new_cells.file_before.map(x=>[x.id,x]));
const ins=document.querySelector('#inside3 tbody'), det=document.getElementById('idetail');
function glyphR(v){return v==='yes'?'<span class="g g-yes" title="reaches it">●</span> reaches it':v==='no'?'<span class="g g-no">○</span> does not':'<span class="g g-ns">–</span> not said';}
function glyphF(c){return c.file_before!=='yes'?'<span class="g g-no">□</span> none':c.opened_by==='public act'?'<span class="g g-yes">■</span> a public body’s grant':'<span class="g g-half">◧</span> the reporter’s own notice';}
function permit(id){const r=RD[id];if(AI.includes(id))return '<span class="note">not asked of the AI duties</span>';if(r===null)return '<span class="note">not needed: the duty reaches it</span>';
  if(r.v==='none found')return 'none found';
  const h=r.hours==null?'':(r.hours>=48?Math.round(r.hours/24)+' days':r.hours+' hours');
  const SHORT={'MED-EU':'EU clinical trials, Art. 42 of Regulation 536/2014','MED-US':'US investigational drugs, 21 CFR 312.32','NUC-US':'US construction permits, 10 CFR 50.55(e)'};
  const IN={'public act':'inside by a public act','role':'inside by its role','self-assessed':'inside by its own count'};
  return esc(SHORT[id]||r.name)+'<br><span class="ref">'+esc(IN[r.scope]||r.scope)+'; '+esc(h)+(r.clock_start==='determination'?' from its own determination':' from knowing')+'; '+(r.doubt_rule==='yes'?'doubt on '+esc(r.doubt_on)+' sent on':'no rule for the doubt')+'; public: '+esc(r.public)+'</span>';}
if(ins){
  for(const id of [...DOM,...AI]){
    const c=C[id], tr=document.createElement('tr');
    tr.tabIndex=0; tr.dataset.id=id; tr.className=AI.includes(id)?'ai':'';
    tr.innerHTML='<td><b>'+esc(id)+'</b><br><span class="ref">'+esc(NAME[id])+'</span></td><td data-research="'+esc(c.research)+'">'+glyphR(c.research)+(c.research_doubt?' <span class="qm">?</span>':'')+'</td><td>'+permit(id)+'</td><td data-file="'+esc(c.file_before==='yes'?c.opened_by:'none')+'">'+glyphF(c)+(c.file_before_doubt?' <span class="qm">?</span>':'')+'</td>';
    tr.addEventListener('click',()=>show(id));tr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(id);}});
    ins.appendChild(tr);}
}
function qs(list){return (list||[]).map(q=>'<q>'+esc(q.text)+'</q> <span class="ref">'+esc(q.ref||'')+'</span>'+(q.tr?'<span class="tr">'+esc(q.tr)+'</span>':'')).join('<br>');}
function show(id){
  document.querySelectorAll('#inside3 tbody tr').forEach(t=>t.classList.toggle('sel',t.dataset.id===id));
  const b=D.blind[id], c=b.codes, r=RC[id], f=FC[id], rd=b.research_duty;
  let h='<h3>'+esc(id)+': '+esc(NAME[id])+'</h3><p class="sub">Read blind by '+esc(b.reader)+' on 1 December 2026; the ruling is the conductor’s.</p><dl>';
  h+='<dt>Reaches the research stage</dt><dd><span class="val">'+esc(c.research.v)+'</span>'+qs(c.research.quotes)+(r&&r.why?'<br><span class="ref">Ruling: '+esc(r.why)+'</span>':'')+(r&&r.doubt?'<br><span class="doubt">In doubt: '+esc(r.doubt)+'</span>':'')+'</dd>';
  h+='<dt>The receiver’s file before any event</dt><dd><span class="val">'+esc(c.file_before.v)+(c.file_before.opened_by?', '+esc(c.file_before.opened_by):'')+'</span>'+qs(c.file_before.quotes)+(c.file_before.note?'<br><span class="ref">'+esc(c.file_before.note)+'</span>':'')+(f&&f.doubt?'<br><span class="doubt">In doubt: '+esc(f.doubt)+'</span>':'')+'</dd>';
  if(rd&&rd.v!=='none found'){h+='<dt>The research permit’s duty</dt><dd>'+esc(rd.name)+'<br>'+qs(rd.scope.quotes)+'<br>'+qs(rd.clock.quotes)+'<br>'+qs(rd.doubt_rule.quotes)+(RD[id]&&RD[id].why?'<br><span class="ref">Ruling: '+esc(RD[id].why)+'</span>':'')+'</dd>';}
  else if(rd){h+='<dt>The research permit’s duty</dt><dd>none found. <span class="ref">'+esc(rd.searched||'')+'</span></dd>';}
  h+='</dl><p class="search">Searched: '+esc(b.searched||'')+'</p>';
  det.innerHTML=h;}

// ---- the model run again: a time line
const svg=document.getElementById('take3');
if(svg){
  const X0=228,X1=1004,D0=day('2026-05-20'),D1=day('2026-10-15');
  const x=s=>X0+(day(s)-D0)/(D1-D0)*(X1-X0);
  const LANE={COP3:-7,CA4:7};
  let read='domain';
  const TOP=52,RH=50;
  function draw(){
    while(svg.firstChild)svg.removeChild(svg.firstChild);
    const H=TOP+DOM.length*RH+14; svg.setAttribute('viewBox','0 0 1020 '+H);
    for(const m of ['2026-06-01','2026-07-01','2026-08-01','2026-09-01','2026-10-01']){
      el('line',{x1:x(m),x2:x(m),y1:TOP-12,y2:H-8,class:'month'},svg);txt('text',{x:x(m)+3,y:TOP-16},MON[+m.slice(5,7)-1],svg);}
    el('line',{x1:x(R.harm),x2:x(R.harm),y1:TOP-26,y2:H-8,class:'harm'},svg);
    txt('text',{x:x(R.harm)+4,y:TOP-28,class:'hl'},'8 July: the agents reach the internet',svg);
    for(const w of ['W1','W2','W3']){const s=R.words[w].date;el('line',{x1:x(s),x2:x(s),y1:TOP-8,y2:H-8,class:'wline'},svg);txt('text',{x:x(s)-8,y:TOP-2,class:'wl'},w,svg);}
    DOM.forEach((id,k)=>{
      const y=TOP+14+k*RH, T=R.transfer[id][read];
      const g=el('g',{class:'trow','data-id':id,'data-owed':T.none?'none':T.owed,'data-before':T.none?'none':T.before_harm},svg);
      el('rect',{x:0,y:y-18,width:1020,height:RH-4,class:'hit'},g);
      txt('text',{x:8,y:y-2,class:'id'},id,g);txt('text',{x:8,y:y+12,class:'lab'},NAME[id],g);
      if(T.none){txt('text',{x:X0,y:y+4,class:'v'},read==='research'&&RD[id]===null?'the duty itself reaches the research stage: see the reading of the domain’s own duty':'no research permit with a duty to report was found',g);return;}
      for(const c of T.cells){
        const yy=y+LANE[c.duty], wx=x(R.words[c.word].date);
        if(c.owed&&c.due){el('line',{x1:wx,x2:x(c.due),y1:yy,y2:yy,class:'owe'},g);el('circle',{cx:x(c.due),cy:yy,r:4.2,class:c.before_harm?'due':'late'},g);}
        if(c.owed&&!c.due){el('line',{x1:wx,x2:X1,y1:yy,y2:yy,class:'noclock'},g);}
        el('circle',{cx:wx,cy:yy,r:3.6,class:c.owed?'word owedw':'word'},g);}
      if(T.public_first&&T.public_first.day){const px=x(T.public_first.day);el('path',{d:'M'+px+' '+(y-12)+' l6 6 l-6 6 l-6 -6 z',class:'pub'},g);}
      txt('text',{x:8,y:y+25,class:'lab sum'},T.owed?T.owed+' owed, '+(T.before_harm?T.before_harm+' before the harm':'none before the harm'):'nothing owed',g);
      g.addEventListener('click',()=>tshow(id));
    });
    document.querySelectorAll('[data-read3]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.read3===read)));
  }
  const td=document.getElementById('t3detail');
  function tshow(id){
    const T=R.transfer[id][read];
    if(T.none){td.innerHTML='<h3>'+esc(id)+': '+esc(NAME[id])+'</h3><p class="note">Nothing to read under this reading.</p>';return;}
    let h='<h3>'+esc(id)+': '+esc(NAME[id])+'</h3><p class="sub">'+(T.owed?T.owed+' of 6 cells owed'+(T.first_due?', the first due '+fmt(T.first_due)+(T.days_before_harm>0?', '+T.days_before_harm+' days before the harm':', after the harm'):''):'No cell owed')+'. Public: '+esc(T.public)+(T.public_first&&T.public_first.day?', a single notice readable from '+fmt(T.public_first.day):'')+'.</p><dl>';
    for(const c of T.cells){
      h+='<dt>'+esc(c.word)+' · '+esc(c.duty)+'</dt><dd><span class="val">'+(c.owed?(c.due?'owed, due '+fmt(c.due):'owed, no clock'):'not owed')+'</span>'+
        (c.settled.length?'settled: '+c.settled.map(s=>esc(s[0].split('-').pop())+' ('+esc(s[1])+')').join('; '):'')+
        (c.open.length?'<br>open: '+c.open.map(s=>esc(s[0].split('-').pop())+' ('+esc(s[1])+')').join('; '):'')+
        (c.unmet.length?'<br>not met: '+c.unmet.map(s=>esc(s[0].split('-').pop())+' ('+esc(s[1])+')').join('; '):'')+'</dd>';}
    td.innerHTML=h+'</dl>';}
  document.querySelectorAll('[data-read3]').forEach(b=>b.addEventListener('click',()=>{read=b.dataset.read3;draw();td.innerHTML='<p class="note">Select a row to see why each word is owed or not under that reading.</p>';}));
  draw();
}

// ---- sources of the check
const st=document.querySelector('#sources100 tbody');
if(st){for(const t of D.texts){const tr=document.createElement('tr');const u=t.url.split(' ')[0], more=t.url.slice(u.length);tr.innerHTML='<td>'+esc(t.reader)+' · '+esc(t.key)+'</td><td><a href="'+esc(u)+'">'+esc(u.replace(/^https?:\/\//,'').slice(0,70))+'</a>'+(more?'<span class="ref">'+esc(more)+'</span>':'')+'</td><td>'+(t.how==='extraction'?'extraction copy':'direct')+'</td>';st.appendChild(tr);}}
})();
