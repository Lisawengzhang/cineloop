const CRM = (() => {
  const dataset = window.cineloopDataset;
  const isLiveSource=()=>window.cineloopSource==='Supabase';
  const asOf = dataset.asOf;
  const sources = dataset.sources;
  const keys = {club:'member_id',bookings:'booking_id',votes:'vote_id'};
  const raw = Object.fromEntries(Object.entries(sources).map(([source,rows])=>[
    source,new Map(rows.map(row=>[row[keys[source]],row]))
  ]));
  const displayName = name => !name||/^\s*[+()0-9 -]{7,}\s*$/.test(name)?'Name unavailable':name.trim().toLocaleLowerCase('es').replace(/(^|[\s-])\p{L}/gu,m=>m.toLocaleUpperCase('es'));
  const contacts = dataset.contacts.filter(c=>!c.mergedInto).map(c=>({
    ...c,name:displayName(c.name),email:c.email||'',channel:c.channel||'Unknown',
    events:[],consent:c.consent??false
  }));
  const byId = new Map(contacts.map(c=>[c.id,c]));
  const browserScope=localStorage.getItem('cineloop-browser-scope')||crypto.randomUUID();localStorage.setItem('cineloop-browser-scope',browserScope);
  const audit = {duplicates:dataset.duplicates, review:dataset.review, counts:{}};
  for (const link of dataset.rows) {
    const row = raw[link.source].get(link.id);
    const person = byId.get(link.contactId);
    audit.counts[link.method] = (audit.counts[link.method]||0)+1;
    const source = {club:'Club',bookings:'Bookings',votes:'Votes'}[link.source];
    const gross = Number(row.amount_eur)||0;
    person.events.push({source,method:link.method,score:link.score,row:{id:link.id,date:link.date||'',film:row.movie,
      tickets:Number(row.tickets)||0,gross,refunded:row.status==='confirmed'?0:gross,channel:row.signup_channel}});
    if(source==='Club' && link.date && (!person.signupDate || link.date<person.signupDate)){person.signupDate=link.date; }
    if(source==='Club' && link.consentDate && ['granted','withdrawn'].includes(link.consent) &&
      (!person.consentDate || link.consentDate>person.consentDate || (link.consentDate===person.consentDate && link.consent==='withdrawn'))) {
      person.consentDate=link.consentDate;
      person.consent=link.consent==='granted';
    }
  }
  const channels=[...new Set(contacts.map(c=>c.channel))].sort();
  const anaId = contacts.find(c=>c.email==='ana.garcia@example.test')?.id || contacts[0]?.id;
  const elapsed = value => (Date.parse(asOf) - Date.parse(value)) / 86400000;
  for (const person of contacts) {
    person.purchases = person.events.filter(e => e.source === 'Bookings' && e.row.gross > e.row.refunded).map(e => e.row);
    person.votes = person.events.filter(e => e.source === 'Votes').map(e => e.row);
    person.last = person.purchases.map(p => p.date).sort().at(-1);
    person.recency = person.last ? elapsed(person.last) : null;
    person.value = person.purchases.reduce((sum,p) => sum + p.gross - p.refunded,0);
    person.stage = !person.purchases.length ? 'Prospect' : person.recency > 270 ? 'Lapsed' :
      person.purchases.length === 1 ? 'Customer' : 'Repeat';
    person.reachable = person.consent && /^[^\s@]+@[^\s@]+\.test$/.test(person.email);
  }
  const rules = { 'Interested Prospects': {type:'prospect',channel:''}, 'Second Visit Opportunity': {type:'second',channel:''} };
  let criteria = {...rules['Interested Prospects'],minOrders:0,minSpend:0}, queryText = '', offset = 0, selectedId = anaId;
  let salesChannel='',salesPeriod='all';
  let saved = {}, serverAudience = null, quality = null, qualityHistory = [], requestId = 0, segmentMessage = '';
  const isLive = window.cineloopSource==='Supabase';
  let operatorToken='';
  async function api(action, params={}, body) {
    const query=new URLSearchParams({action,...params});
    const response=await fetch('/api/crm?'+query,{cache:'no-store',headers:{'x-demo-scope':browserScope,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
    if(!response.ok)throw new Error('Server request failed'); return response.json();
  }
  async function refreshAudience(){
    const id=++requestId; serverAudience=null; segmentMessage='Checking consent and audience…'; render();
    try{const result=await api('audience',criteria); if(id!==requestId)return; serverAudience=result; segmentMessage='Verified by Supabase';}
    catch{if(id!==requestId)return; segmentMessage='Server verification unavailable. Export disabled.';}
    render();
  }
  async function initialize(){
    if(!isLive)return; try {const [r,q]=await Promise.all([api('rules'),api('quality')]); saved=Object.fromEntries(r.map(x=>[x.segment_id,{name:x.name,criteria:x.criteria}])); quality=q; render(); try{qualityHistory=await api('quality_history');render();}catch{}}catch{}
  }
  const orders = contacts.flatMap(p => p.purchases);
  const tickets = orders.reduce((sum,p) => sum + p.tickets,0);
  const money = n => new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(n);
  const label = id => 'CL-' + String(id).padStart(4,'0');
  const table = (heads,rows) => '<div class="card tablewrap"><table aria-label="CRM data table"><thead><tr>' +
    heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join('') + '</tr></thead><tbody>' +
    rows.map(row=>'<tr>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const people = () => contacts.filter(p => p.reachable && p.purchases.length>=Number(criteria.minOrders||0) && p.value>=Number(criteria.minSpend||0) && (!criteria.channel || p.channel === criteria.channel) &&
    (criteria.type === 'prospect' ? p.stage === 'Prospect' && p.votes.length :
      criteria.type==='all' || p.purchases.length === 1 && p.recency >= 30 && p.recency <= 36));
  const options = (values,current) => values.map(([key,title]) =>
    '<option value="'+esc(key)+'" '+(key===current?'selected':'')+'>'+esc(title)+'</option>').join('');
  function contactsPage() {
    const matching = contacts.filter(p => [p.name,p.email,label(p.id)].some(v=>v.toLowerCase().includes(queryText.toLowerCase())));
    const records = matching.slice(offset,offset+20);
    return '<h2>Customer Database</h2><p>'+matching.length+' matching contacts · '+contacts.length+' unified records · '+window.cineloopSource+'</p>'+
      '<form class="row" onsubmit="CRM.search(event)"><label>Search contacts<input name="query" value="'+esc(queryText)+'"></label><button>Search</button></form>'+
      btn('Open Ana’s example','CRM.select('+anaId+')','alt')+
      table(['ID','Name','Source records','Lifecycle','Email permission','Profile'],records.map(p=>[
        label(p.id),esc(p.name),p.events.length,p.stage,p.reachable?'Reachable':p.consent?'Email unavailable':'No permission',
        btn('View 360','CRM.select('+p.id+')','small')]))+
      '<div class="space row">'+(offset?btn('Previous 20','CRM.paginate(-20)','alt'):'')+
      (offset+20<matching.length?btn('Next 20','CRM.paginate(20)','alt'):'')+'</div>';
  }
  function detailPage() {
    const p = byId.get(selectedId);
    return '<h2>Customer 360 · Academic records</h2><p>'+label(p.id)+' · '+esc(p.name)+' · '+p.stage+' · '+esc(p.channel)+'</p>'+
      '<div class="grid">'+card('Recency',p.recency == null ? 'No purchases' : p.recency+' days')+
      card('Orders',p.purchases.length)+card('Tickets',p.purchases.reduce((n,r)=>n+r.tickets,0))+
      card('Net ticket revenue',money(p.value))+card('Re-release votes',p.votes.length)+
      card('Email permission',(p.reachable?'Reachable':'Unavailable')+' · Email · '+(p.consentDate||'No dated permission'))+'</div><h3 class="space">Unified timeline and source links</h3><p class="muted">Match scores are fixed rule weights, not calibrated probabilities.</p>'+
      table(['Date','Source','Original ID','Match reason','Rule weight','Activity'],[...p.events].sort((a,b)=>b.row.date.localeCompare(a.row.date)).map(e=>[
        e.row.date,e.source,esc(e.row.id),e.method,e.score==null?'Review / unscored':Number(e.score).toFixed(2),esc(e.row.film || (e.row.tickets?e.row.tickets+' tickets':e.row.channel))]));
  }
  function qualityPage() {
    const rows = Object.values(sources).flat().length;
    const measures = quality ? [['Usable email',quality.usable_email,quality.active],['Email consent',quality.consent,quality.active],['Contacts merged',quality.merged,quality.created],['Unresolved source rows',quality.unresolved,quality.linked_rows],['No activity in 24 months',quality.stale,quality.active],['Reachable on no channel',quality.unreachable,quality.active]] : [
      ['Usable email',contacts.filter(p=>p.email.endsWith('.test')).length,contacts.length],
      ['Email consent',contacts.filter(p=>p.consent).length,contacts.length],
      ['Contacts merged',dataset.contacts.length-contacts.length,dataset.contacts.length],
      ['Unresolved source rows',dataset.rows.filter(r=>r.method.startsWith('q_')||r.method==='p5_unique').length,rows],
      ['No activity in 24 months',contacts.filter(p=>p.events.every(e=>e.row.date<'2024-12-08')).length,contacts.length],
      ['Reachable on no channel',contacts.filter(p=>!p.reachable).length,contacts.length]
    ];
    return '<h2>Data Quality</h2><p>Snapshot as of '+asOf+'. '+(quality?'Verified SQL results from Supabase.':'Computed from loaded records.')+' Original source records stay intact.</p><div class="grid">'+
      measures.map(([title,n,d])=>card(title,'<div class="metric">'+n+' / '+d+'</div><p>'+(100*n/d).toFixed(1)+'%</p>')).join('')+
      '</div>'+Analytics.quality(contacts,measures,asOf,!!quality,qualityHistory)+'<h3>Identity resolution</h3><p>Exact normalized email is resolved first, followed by mobile. Shared identifiers with conflicting names are reviewed; compatible aliases can merge. Name and city alone never trigger a merge.</p>'+
      table(['Result','Rows'],Object.entries(audit.counts))+'<h3>Review queue</h3>'+
      table(['Reason','Reference','Details'],audit.review.map((e,i)=>[esc(e.reason),esc(e.key),btn('Inspect','CRM.review('+i+')','small alt')]));
  }
  function segmentPage() {
    const count=serverAudience===null?'—':serverAudience.length;
    return '<div class="crm-heading"><h2>Audience builder</h2><p class="muted">Create reusable rules and activate only customers with valid email consent.</p></div><div class="row">'+Object.keys(rules).map((name,i)=>btn(name,'CRM.preset('+i+')','alt')).join('')+'</div>'+
      '<div class="grid space">'+card('Audience rules','<label>Lifecycle rule<select onchange="CRM.rule(\'type\',this.value)">'+
      options([['prospect','Prospect who voted'],['second','Only purchase 30–36 days ago'],['all','All contactable customers']],criteria.type)+
      '</select></label><label>Acquisition channel<select onchange="CRM.rule(\'channel\',this.value)">'+
      options([['','All channels'],...channels.map(c=>[c,c])],criteria.channel)+
      '</select></label><label>Minimum purchases<input type="number" min="0" max="1000" value="'+Number(criteria.minOrders||0)+'" onchange="CRM.rule(\'minOrders\',this.value)"></label><label>Minimum net spend (€)<input type="number" min="0" max="100000" value="'+Number(criteria.minSpend||0)+'" onchange="CRM.rule(\'minSpend\',this.value)"></label><p class="muted">Consent and usable email are mandatory server-side filters.</p>')+
      card('Eligible audience','<div class="metric">'+count+'</div><p class="muted">'+esc(segmentMessage||'Checking server…')+'</p>'+
      (serverAudience!==null?btn('Download verified audience CSV','CRM.exportAudience()'):'<button disabled>Download audience CSV</button>')+'<form class="space" onsubmit="CRM.saveRule(event)"><label>Save rule in Supabase<input name="name" required maxlength="70" placeholder="e.g. December prospects"></label><button>Save rule</button></form>'+
      (Object.keys(saved).length?'<label>Reopen saved rule<select onchange="CRM.restore(this.value)">'+
      options([['','Select a rule'],...Object.entries(saved).map(([id,r])=>[id,r.name])],'')+'</select></label><div class="row">'+Object.entries(saved).map(([id,r])=>btn('Delete '+esc(r.name),'CRM.deleteRule('+Number(id)+')','alt small')).join('')+'</div>':'<p class="muted">No saved rules yet.</p>'))+'</div>'+
      card('Second Visit journey','<p>Trigger at day 30 after the first valid order. Exclude customers who already returned or lack email reachability. A deterministic ID-based holdout targets 20% in larger samples; this small fixture has 2/7 controls (28.6%) for Second Visit and 3/8 (37.5%) for Prospects; compare second purchase rates over the next 30 days. This demo uses a 30–36 day monitoring window.</p>'+
      (criteria.type==='second'&&serverAudience?table(['Contact','Assignment'],serverAudience.map(p=>[label(p.contact_id),esc(p.assignment)])):''))+
      (serverAudience?'<h3 class="space">Audience preview</h3>'+table(['Contact','Name','Email'],serverAudience.map(p=>[label(p.contact_id),esc(p.name),esc(p.email)])):'');
  }
  function identityPage(){
    const steps=[['1 · Exact email','Normalize case and spaces; compatible unique email links the row. Shared email with contradictory names enters review.'],['2 · Exact mobile','Match rows without usable email to a unique normalized mobile. Ambiguous matches enter review.'],['3 · Compatible aliases','Same mobile with compatible name and different emails can merge; the losing CRM ID remains linked to the survivor.'],['4 · Name and city','Review-only signal. No automatic merge.'],['5 · No match','Create a distinct contact; keep the raw source ID and resolution method.']];
    const merges=dataset.contacts.filter(c=>c.mergedInto);
    return '<h2>Identity Resolution</h2><p>One person, one permanent CRM ID. Source records and match reasons remain traceable.</p><div class="grid">'+steps.map(([a,b])=>card(a,b)).join('')+'</div><h3 class="space">Resolution results</h3>'+table(['Method','Linked source rows'],Object.entries(audit.counts))+'<h3 class="space">Merge history</h3>'+table(['Retired ID','Surviving ID'],merges.map(c=>[label(c.id),label(c.mergedInto)]))+'<h3 class="space">Review queue</h3><p>'+audit.review.filter(r=>(r.status||'open')==='open').length+' open cases</p>'+table(['Reason','Reference','Status','Details'],audit.review.map((e,i)=>[esc(e.reason),esc(e.key),esc(e.status||'Open'),btn('Inspect','CRM.review('+i+')','small alt')]))+btn('Open Ana’s example','CRM.select('+anaId+')');
  }
  function demandPage(){
    const groups=new Map();
    for(const p of contacts)for(const vote of p.votes){const title=vote.film||'Unknown';if(!groups.has(title))groups.set(title,new Set());groups.get(title).add(p.id);}
    const rows=[...groups.entries()].map(([title,ids])=>[title,ids.size,[...ids].filter(id=>byId.get(id).reachable).length]).sort((a,b)=>b[1]-a[1]);
    return '<h2>Film Demand Intelligence</h2><p>Unique voters by title in the academic Supabase dataset. Reachable counts use the current loaded email permission.</p>'+table(['Film','Unique voters','Contactable voters'],rows.map(r=>['<div class="film-table-title">'+(typeof posterImage==='function'?posterImage(r[0],'poster-thumb'):'')+'<span>'+esc(r[0])+'</span></div>',r[1],r[2]]))+'<p class="muted">For the larger illustrative audience, use Poll Management or Audience Builder (Demo local).</p>';
  }
  function overviewPage(){
    const lifecycle=['Prospect','Customer','Repeat','Lapsed'].map(stage=>[stage,contacts.filter(p=>p.stage===stage).length]);
    return '<div class="crm-heading"><div class="eyebrow">CINELOOP · BUSINESS INTELLIGENCE</div><h2>Executive overview</h2><p>Academic dataset · '+asOf+' · '+esc(window.cineloopSource)+'</p></div><div class="grid kpi-grid">'+card('Unique contacts','<div class="metric">'+contacts.length+'</div>')+card('Source interactions','<div class="metric">'+dataset.rows.length+'</div>')+card('Tickets sold','<div class="metric">'+tickets+'</div>')+card('Net ticket revenue','<div class="metric">'+money(contacts.reduce((n,p)=>n+p.value,0))+'</div>')+'</div>'+Dashboard.academic(contacts)+'<div class="grid space">'+card('Customer lifecycle',bars(lifecycle,contacts.length))+card('Acquisition channels',bars(channels.map(c=>[c,contacts.filter(p=>p.channel===c).length]),contacts.length)+'<p class="muted">Unknown: '+contacts.filter(p=>p.channel==='Unknown').length+' / '+contacts.length+' contacts. Only club enrolment records identify acquisition; missing attribution is not redistributed.</p>')+'</div><div class="grid">'+card('Identity and data quality',btn('Review identity',"go(\'business\',\'Identity Resolution\')"))+card('Activate audiences',btn('Build an audience',"go(\'business\',\'Segments\')"))+card('Commercial performance',btn('Sales & acquisition',"go(\'business\',\'Sales & Acquisition\')"))+'</div><p class="muted">Customer View and guided demo use a separate interactive simulation.</p>';
  }
  function oldBars(items,total){return items.map(([name,n])=>'<div class="chart-row"><div class="row"><span>'+esc(name)+'</span><strong>'+n+'</strong></div><div class="bar"><i style="width:'+Math.min(100,total?100*n/total:0)+'%"></i></div></div>').join('');}
  function bars(items,total){return Analytics.chart('Distribution',items,'Contacts');}
  function timeChart(monthly){
    const keys=Object.keys(monthly).sort(); if(!keys.length)return '<p>No confirmed sales in this period.</p>';
    const start=new Date(keys[0]+'-01T00:00:00Z'),end=keys.at(-1),months=[];
    for(let d=start;d.toISOString().slice(0,7)<=end;d.setUTCMonth(d.getUTCMonth()+1))months.push(d.toISOString().slice(0,7));
    const max=Math.max(5,Math.ceil(Math.max(...Object.values(monthly))/5)*5), x=i=>48+i*650/Math.max(1,months.length-1), y=n=>200-n*165/max;
    return '<svg class="sales-chart" viewBox="0 0 740 240" role="img" aria-label="Monthly confirmed ticket sales">'+[0,1,2,3,4,5].map(i=>'<line x1="48" x2="698" y1="'+y(max*i/5)+'" y2="'+y(max*i/5)+'" stroke="#41404a"/><text x="42" y="'+(y(max*i/5)+4)+'" text-anchor="end">'+max*i/5+'</text>').join('')+'<polyline fill="none" stroke="#f23d4f" stroke-width="3" points="'+months.map((m,i)=>x(i)+','+y(monthly[m]||0)).join(' ')+'"/>'+months.map((m,i)=>'<circle cx="'+x(i)+'" cy="'+y(monthly[m]||0)+'" r="4" fill="#f23d4f" tabindex="0"><title>'+m+': '+(monthly[m]||0)+' tickets</title></circle>'+((i%Math.max(1,Math.ceil(months.length/7))===0||i===months.length-1)?'<text x="'+x(i)+'" y="222" text-anchor="middle">'+m+'</text>':'')).join('')+'</svg><details><summary>View monthly values</summary>'+table(['Month','Tickets'],months.map(m=>[m,monthly[m]||0]))+'</details>';
  }
  function salesPage() {
    const selected=contacts.filter(p=>!salesChannel||p.channel===salesChannel);
    const periodStart=salesPeriod==='all'?'':new Date(Date.parse(asOf)-Number(salesPeriod)*86400000+86400000).toISOString().slice(0,10);
    const filtered=selected.flatMap(p=>p.purchases).filter(o=>!periodStart||o.date>=periodStart);
    const sold=filtered.reduce((n,o)=>n+o.tickets,0);
    const monthly={}; filtered.forEach(o=>monthly[o.date.slice(0,7)]=(monthly[o.date.slice(0,7)]||0)+o.tickets);
    const cohorts = channels.filter(c=>!salesChannel||c===salesChannel).map(channel => {
      const members = contacts.filter(p=>p.channel===channel && p.signupDate && elapsed(p.signupDate)>=30 &&
        !p.purchases.some(order=>order.date<p.signupDate));
      const converted = members.filter(p=>p.purchases.some(order=>order.date>=p.signupDate && elapsed(p.signupDate)-elapsed(order.date)<=30)).length;
      return [channel,members.length,converted,members.length?(100*converted/members.length).toFixed(1)+'%':'—'];
    });
    const first = periodStart||filtered.map(p=>p.date).sort()[0]||asOf;
    return '<h2>Sales &amp; Acquisition</h2><p>Confirmed orders only. Sales period '+first+' to '+asOf+'.</p><div class="row filter-row"><label>Acquisition channel<select onchange="CRM.salesFilter(\'channel\',this.value)">'+options([['','All channels'],...channels.map(c=>[c,c])],salesChannel)+'</select></label><label>Sales period<select onchange="CRM.salesFilter(\'period\',this.value)">'+options([['all','All history'],['365','Last 365 days'],['90','Last 90 days'],['30','Last 30 days']],salesPeriod)+'</select></label></div><div class="grid kpi-grid">'+
      card('Tickets sold','<div class="metric">'+sold+'</div>')+card('Valid orders','<div class="metric">'+filtered.length+'</div>')+card('Average tickets per order',filtered.length?(sold/filtered.length).toFixed(2):'—')+
      card('Average daily tickets',(sold/(elapsed(first)+1)).toFixed(2))+
      card('Net ticket revenue',money(filtered.reduce((sum,p)=>sum+p.gross-p.refunded,0)))+'</div>'+
      '<div class="card space"><h3>Tickets sold by month</h3>'+timeChart(monthly)+'</div><h3>First purchase within 30 days of club enrolment</h3><p>Includes mature cohorts without prior purchases. Acquisition channel is recorded at enrolment.</p>'+
      table(['Acquisition channel','Eligible enrolments','First buyers','Conversion'],cohorts)+'<p class="insight">A zero conversion rate means no qualifying first purchase in the 30-day window, not that the channel is ineffective. Small synthetic cohorts are not representative; compare volume and attribution coverage before investing.</p>'+card('Acquisition funnel',bars([['Eligible enrolments',cohorts.reduce((n,c)=>n+c[1],0)],['First buyers ≤30 days',cohorts.reduce((n,c)=>n+c[2],0)]],cohorts.reduce((n,c)=>n+c[1],0)))+Analytics.academic(selected,asOf);
  }
  return {
    routes:['Overview','Film Demand Intelligence','Identity Resolution','Customer Database','Customer 360','Segments','Data Quality','Sales & Acquisition'],
    open(page) {
      if(page==='Segments'&&serverAudience===null&&!segmentMessage) queueMicrotask(refreshAudience);
      return ({'Overview':overviewPage,'Film Demand Intelligence':demandPage,'Identity Resolution':identityPage,'Customer Database':contactsPage,'Customer 360':detailPage,Segments:segmentPage,
        'Data Quality':qualityPage,'Sales & Acquisition':salesPage})[page]();
    },
    select(id) { selectedId=id; if(typeof datasetMode!=='undefined')datasetMode='academic'; go('business','Customer 360'); },
    search(event) {event.preventDefault(); queryText=String(new FormData(event.target).get('query')).trim(); offset=0; render();},
    paginate(delta) {offset+=delta; render();},
    rule(key,value) {criteria[key]=value; refreshAudience();},
    salesFilter(key,value){if(key==='channel')salesChannel=value;else salesPeriod=value;render();},
    preset(index) {criteria={...Object.values(rules)[index],minOrders:0,minSpend:0}; refreshAudience();},
    async saveRule(event) {
      event.preventDefault();
      const name=String(new FormData(event.target).get('name')).trim();
      if(!name)return;
      try {await api('rules',{}, {name,criteria}); const list=await api('rules'); saved=Object.fromEntries(list.map(x=>[x.segment_id,{name:x.name,criteria:x.criteria}])); toast('Rule saved in Supabase'); render();}
      catch {toast('Unable to save rule. Try again.');}
    },
    async deleteRule(id){if(!Object.hasOwn(saved,id)||!confirm('Delete this saved rule?'))return;try{const r=await api('rules',{}, {operation:'delete',segment_id:Number(id)});if(r.deleted!==1)throw Error('Not deleted');delete saved[id];render();toast('Rule deleted');}catch{toast('Unable to delete rule.');}},
    restore(id) {if(Object.hasOwn(saved,id)){criteria={...saved[id].criteria};refreshAudience();}},
    async exportAudience() {
      try{
        const current=await api('audience',criteria);
        serverAudience=current; render();
        const csv=['contact_id,email',...current.map(p=>label(p.contact_id)+','+p.email)].join('\r\n');
        const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
        const link=document.createElement('a'); link.href=url; link.download='cineloop-audience.csv'; link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      }catch{toast('Export blocked: could not verify consent.');}
    },
    review(i){const item=audit.review[i];const caseId=Number(/^Review (\d+)$/.exec(item.key)?.[1]);const liveCase=isLive&&Number.isSafeInteger(caseId)&&item.status==='open';
      const evidence=(item.rows||[]).map(key=>{const [src,id]=key.split(':');const link=dataset.rows.find(r=>r.source===src&&r.id===id);return [esc(src),esc(id),link?label(link.contactId):'—',esc(link?.method||'—')]});
      open('<h2>'+esc(item.key)+'</h2><p>Reason: '+esc(item.reason)+'</p><p>Status: <strong>'+esc(item.status||'Open')+'</strong></p>'+table(['Source','Record','Linked CRM ID','Rule'],evidence)+'<p>Candidate contact IDs: '+esc((item.contacts||[]).join(', '))+'</p>'+(liveCase?(operatorToken?'<p>Authorized operator session. Decisions are recorded in Supabase; the reference identity assignments remain frozen.</p>'+btn('Record merge proposal','CRM.operatorReview('+i+',true)')+' '+btn('Dismiss case','CRM.operatorReview('+i+',false)','alt'):'<details><summary>Operator sign-in</summary><form onsubmit="CRM.operatorLogin(event,'+i+')"><label>Operator email<input name="email" type="email" autocomplete="username" required></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label><button>Sign in</button></form></details><p class="muted">Only an authorized operator can record a decision.</p>'):'<p class="muted">This case is resolved or the server is unavailable.</p>'));},
    async operatorLogin(event,i){event.preventDefault();const f=new FormData(event.target);try{const r=await fetch('/api/operator',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:'login',email:f.get('email'),password:f.get('password')})});const v=await r.json();if(!r.ok)throw Error(v.error);operatorToken=v.access_token;modal.close();this.review(i);}catch(e){toast(e.message||'Sign-in failed');}},
    async operatorReview(i,merge){const item=audit.review[i],id=Number(/^Review (\d+)$/.exec(item.key)?.[1]);if(!operatorToken||!Number.isSafeInteger(id)||item.status!=='open')return;try{const r=await fetch('/api/operator',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+operatorToken},body:JSON.stringify({operation:'review',id,status:merge?'merge_proposed':'dismissed'})});const v=await r.json();if(!r.ok)throw Error(v.error);item.status=v.status;modal.close();render();toast('Review decision recorded in Supabase');}catch(e){toast(e.message||'Review not saved');}},
    initialize,
    verify() {return {contacts, audit, sources, cohorts:Object.values(rules).map(rule=>{
      criteria={...rule}; const size=people().length; criteria={...rules['Interested Prospects']}; return size;
    })};}
  };
})();
