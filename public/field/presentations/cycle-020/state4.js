// State 4 (reading 101, 2026-12-01): the doubt in public. The interim reports of the NRC's 2026 log on a time line, the
// maker's first word on the same clock, the two readers' agreement and every ruling. Draws from data101.js
// (window.R101), written by build101.py. No library.
(function(){
const R=window.R101; if(!R) return;
const NS='http://www.w3.org/2000/svg';
function el(n,a,p){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
function txt(n,a,s,p){const e=el(n,a,p);e.textContent=s;return e;}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const day=s=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5;};
const fmt=s=>{const [y,m,d]=s.split('-').map(Number);return d+' '+MON[m-1]+(y!==2026?' '+y:'');};
const iso=s=>s.length===8?s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8):s;
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const M=R.model, I=R.interim, E=R.edge||[];
const NAMES={form:'open evaluation or notification',reporter:'who reports',rule:'section cited',completion:'end named (open evaluations)',
  outcome_in_log:'result in the log (open evaluations)',discovered:'date of discovery',pooled_categorical:'pooled: form, reporter, section'};

// ---- the figure
const svg=document.getElementById('doubt4');
const X0=310,X1=1005,D0=day('2026-04-01'),D1=day('2026-11-30');
const x=s=>X0+(day(s)-D0)/(D1-D0)*(X1-X0);
const AXIS=372, TOP=28;
const det=document.getElementById('d4detail');
function select(id){
  svg.querySelectorAll('.row').forEach(g=>g.classList.toggle('sel',g.dataset.n===id));
  det.innerHTML=detail(id);
}
function rowGroup(id,y,label){
  const g=el('g',{class:'row','data-n':id,tabindex:'0',role:'button','aria-label':label},svg);
  el('rect',{class:'hit',x:2,y:y-22,width:1014,height:44,rx:4},g);
  g.addEventListener('click',()=>select(id));
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(id);}});
  return g;
}
if(svg){
  // months
  for(let m=3;m<=10;m++){
    const s='2026-'+String(m+1).padStart(2,'0')+'-01', xx=x(s);
    el('line',{class:'grid',x1:xx,y1:TOP,x2:xx,y2:AXIS},svg);
    txt('text',{x:xx+3,y:AXIS+16},MON[m].slice(0,3),svg);
  }
  el('line',{class:'axis',x1:X0,y1:AXIS,x2:X1,y2:AXIS},svg);
  // the harm and the end of the log read
  const xh=x(M.harm);
  el('line',{class:'harm',x1:xh,y1:TOP-8,x2:xh,y2:AXIS},svg);
  txt('text',{class:'harm',x:xh+4,y:TOP-12},'the agents reach the internet, '+fmt(M.harm),svg);
  const xe=x('2026-11-25');
  el('line',{class:'end',x1:xe,y1:TOP+60,x2:xe,y2:AXIS},svg);
  txt('text',{x:xe-4,y:AXIS+30,'text-anchor':'end'},'the log read to 25 November',svg);
  // the maker's first word
  txt('text',{class:'gh',x:8,y:20},'THE MAKER’S FIRST WORD',svg);
  let y=48;
  let g=rowGroup('maker',y,"The maker's first word on the interim clock");
  txt('text',{class:'id',x:8,y:y-3},'Had the 60-day clock run on it',g);
  txt('text',{class:'lab',x:8,y:y+12},'word '+fmt(M.word)+', due '+fmt(M.interim_due)+', in the log '+fmt(M.public_from),g);
  el('line',{class:'owe',x1:x(M.word),y1:y,x2:x(M.interim_due)-5,y2:y},g);
  el('circle',{class:'word',cx:x(M.word),cy:y,r:4.5},g);
  el('circle',{class:'late',cx:x(M.interim_due),cy:y,r:5},g);
  const xp=x(M.public_from);
  el('path',{class:'pub',d:`M${xp} ${y-7} L${xp+7} ${y} L${xp} ${y+7} L${xp-7} ${y} Z`},g);
  txt('text',{x:xp+11,y:y+4},(day(M.public_from)-day(M.harm))+' days after the harm',g);
  // the open evaluations
  txt('text',{class:'gh',x:8,y:94},'THE OPEN EVALUATIONS OF THE 2026 LOG',svg);
  y=120;
  for(const p of I){
    g=rowGroup(String(p.n),y,'EN '+p.n+', '+p.rep_org);
    g.dataset.posted=p.first_posted; g.dataset.named=p.completion_date||''; g.dataset.result=p.outcome_posted||'';
    g.dataset.closed=p.closed_posted||''; g.dataset.open=p.open_in_public==null?'':String(p.open_in_public);
    txt('text',{class:'id',x:8,y:y-3},'EN '+p.n+(p.labelled_interim?'':' (filed as a notification)'),g);
    txt('text',{class:'lab',x:8,y:y+12},p.rep_org.length>44?p.rep_org.slice(0,42)+'…':p.rep_org,g);
    const end=p.outcome_posted||p.closed_posted||'2026-11-25';
    el('rect',{class:'open4',x:x(p.first_posted),y:y-5,width:Math.max(2,x(end)-x(p.first_posted)),height:10},g);
    el('line',{class:'made',x1:x(p.notified),y1:y-9,x2:x(p.notified),y2:y+9},g);
    const xf=x(p.first_posted);
    el('path',{class:'pub',d:`M${xf} ${y-7} L${xf+7} ${y} L${xf} ${y+7} L${xf-7} ${y} Z`},g);
    if(p.completion_date) el('line',{class:'named',x1:x(p.completion_date),y1:y-12,x2:x(p.completion_date),y2:y+12},g);
    if(p.outcome_posted){
      const xr=x(p.outcome_posted), near=xr>X1-70;
      el('circle',{class:'result',cx:xr,cy:y,r:5},g);
      txt('text',near?{x:xr-14,y:y-10,'text-anchor':'end'}:{x:xr+9,y:y+4},p.open_in_public+' days',g);
    } else if(p.closed_posted){
      el('circle',{class:'closed',cx:x(p.closed_posted),cy:y,r:5},g);
      txt('text',{x:x(p.closed_posted)+9,y:y+4},'closed, no result',g);
    }
    y+=50;
  }
  // the edge: read as open by the second reader only
  if(E.length){
    txt('text',{class:'gh',x:8,y:y-4},'READ AS OPEN BY THE SECOND READER ONLY',svg);
    y+=22;
    for(const e of E){
      g=rowGroup(String(e.n),y,'EN '+e.n+', '+e.rep_org);
      g.dataset.shown=e.days_2026.length;
      txt('text',{class:'id',x:8,y:y-3},'EN '+e.n+', made '+fmt(e.notified),g);
      txt('text',{class:'lab',x:8,y:y+12},e.rep_org,g);
      el('rect',{class:'open4 edge',x:X0,y:y-5,width:x('2026-11-25')-X0,height:10},g);
      for(const d of e.days_2026){const xx=x(iso(d));el('line',{class:'shown',x1:xx,y1:y-10,x2:xx,y2:y+10},g);}
      txt('text',{x:X0+4,y:y-12},'still testing: no date and no result by 25 November',g);
      y+=50;
    }
  }
}
function detail(id){
  if(id==='maker'){
    return '<h3>The maker’s first word, '+esc(fmt(M.word))+'</h3><p class="sub">The model of state 3, with the day of the word standing for the day of discovery.</p><dl>'
      +'<dt>The rule</dt><dd>An interim report within '+60+' days of discovery where the evaluation cannot be completed, which “should also state when the evaluation will be completed” (10 CFR 21.21(a)(2); 50.55(e)(3)(ii) repeats it).</dd>'
      +'<dt>Due</dt><dd>'+esc(fmt(M.interim_due))+', '+M.days_due_after_harm+' days after the agents reached the internet on '+esc(fmt(M.harm))+'.</dd>'
      +'<dt>In the log</dt><dd>'+esc(fmt(M.public_from))+': the due day plus the median '+R.posting_lag_interim.median+' days the log took to show the four open evaluations of 2026.</dd>'
      +'<dt>What the public would read</dt><dd>That the evaluation was open, who asked it and, if the reporter named it, by when it would end. Not who settles it: in every one of the four, the reporter did.</dd></dl>';
  }
  const p=I.find(q=>String(q.n)===id);
  if(p){
    let h='<h3>EN '+p.n+' · '+esc(p.rep_org)+'</h3><p class="sub">'+esc(p.title)+'</p><dl>'
      +'<dt>Made to the regulator</dt><dd>'+esc(fmt(p.notified))+'</dd>'
      +'<dt>First in the log</dt><dd>'+esc(fmt(p.first_posted))+', '+plural(p.posting_lag,'day')+' later</dd>'
      +'<dt>The doubt</dt><dd><q>'+esc(p.form_q)+'</q>'+(p.labelled_interim?'':' Filed as a notification under 21.21(d), not labelled interim.')+'</dd>'
      +'<dt>The end named</dt><dd>'+(p.completion==='yes'?'<q>'+esc(p.completion_q)+'</q>':'None named.')+'</dd>';
    if(p.outcome==='yes') h+='<dt>The result</dt><dd><q>'+esc(p.outcome_q)+'</q> Update of '+esc(fmt(p.outcome_update))+', in the log from '+esc(fmt(p.outcome_posted))
      +': '+p.open_in_public+' days after the doubt was first shown'+(p.late_against_named!=null?(p.late_against_named===0?', on the day named':(p.late_against_named<0?', '+plural(-p.late_against_named,'day')+' before the day named':', '+plural(p.late_against_named,'day')+' after the day named')):'')+'.</dd>';
    else h+='<dt>The result</dt><dd>Not in the log by 25 November.'+(p.closed_q?' Update of '+esc(fmt(p.closed_update))+', in the log from '+esc(fmt(p.closed_posted))+': <q>'+esc(p.closed_q)+'</q> No update says whether the condition is a defect or reportable.':'')+'</dd>';
    h+='<dt>Who settles it</dt><dd>The reporter, a '+esc(p.reporter)+' of the part.</dd></dl>';
    return h;
  }
  const e=E.find(q=>String(q.n)===id);
  if(e){
    const r=(R.differ||[]).find(d=>String(d.n)===id&&d.var==='form');
    return '<h3>EN '+e.n+' · '+esc(e.rep_org)+'</h3><p class="sub">'+esc(e.title)+'</p><dl>'
      +'<dt>Made to the regulator</dt><dd>'+esc(fmt(e.notified))+', continuing an earlier event</dd>'
      +'<dt>Shown in the 2026 log</dt><dd>'+e.days_2026.map(d=>esc(fmt(iso(d)))).join(', ')+'</dd>'
      +'<dt>The first reader: '+esc(e.conductor)+'</dt><dd><q>'+esc(e.form_q_conductor)+'</q></dd>'
      +'<dt>The second reader: '+esc(e.blind)+'</dt><dd><q>'+esc(e.form_q_blind)+'</q></dd>'
      +'<dt>Ruled: '+esc(e.final_form)+'</dt><dd>'+esc(r?r.ruling.why:'')+'</dd></dl>';
  }
  return '<p class="note">Select a row to read the passages behind its marks.</p>';
}

// ---- the table of open evaluations
const tb=document.querySelector('#interim4 tbody');
if(tb) for(const p of I){
  const tr=document.createElement('tr'); tr.dataset.n=p.n;
  tr.innerHTML='<td><b>EN '+p.n+'</b><br><span class="ref">'+esc(p.rep_org)+'</span></td><td>'+plural(p.posting_lag,'day')+'</td>'
    +'<td data-named="'+esc(p.completion_date||'')+'">'+(p.completion_date?esc(fmt(p.completion_date)):'none')+'</td>'
    +'<td data-result="'+esc(p.outcome_posted||'')+'">'+(p.outcome==='yes'?'yes, from '+esc(fmt(p.outcome_posted)):'no'+(p.closed_posted?': closed '+esc(fmt(p.closed_posted))+' without one':''))+'</td>'
    +'<td data-open="'+(p.open_in_public==null?'':p.open_in_public)+'">'+(p.open_in_public==null?'—':plural(p.open_in_public,'day'))+'</td>';
  tb.appendChild(tr);
}
// ---- agreement
const ag=document.querySelector('#agree4 tbody');
if(ag) for(const v of Object.keys(R.agreement)){
  const k=R.agreement[v], tr=document.createElement('tr');
  tr.innerHTML='<td>'+esc(NAMES[v]||v)+'</td><td data-agree="'+v+'">'+k.agree+' of '+k.n+'</td><td>'+(k.kappa==null?'—':k.kappa.toFixed(2))+'</td>';
  ag.appendChild(tr);
}
// ---- rulings
const rb=document.querySelector('#rulings4 tbody');
if(rb) for(const d of R.differ){
  const moved=d.ruling.ruled==='blind', fin=moved?d.blind:d.conductor, tr=document.createElement('tr');
  tr.innerHTML='<td><b>EN '+esc(d.n)+'</b><br><span class="ref">'+esc(NAMES[d.var]||d.var)+'</span></td><td>'+esc(d.conductor)+'</td><td>'+esc(d.blind)+'</td>'
    +'<td><b class="'+(moved?'moved':'kept')+'">'+esc(fin)+'</b>'+(moved?' <span class="flag">corrected</span>':'')+'<span class="fb">first: '+esc(d.conductor)+'<br>blind: '+esc(d.blind)+'</span></td><td>'+esc(d.ruling.why)+'</td>';
  rb.appendChild(tr);
}
})();
