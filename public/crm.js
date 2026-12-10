const CRM = (() => {
  const dataset = window.cineloopDataset;
  const asOf = dataset.asOf;
  const sources = dataset.sources;
  const keys = {club:'member_id',bookings:'booking_id',votes:'vote_id'};
  const raw = Object.fromEntries(Object.entries(sources).map(([source,rows])=>[
    source,new Map(rows.map(row=>[row[keys[source]],row]))
  ]));
  const channels = [...new Set(dataset.contacts.map(c=>c.channel||'Unknown'))].sort();
  const contacts = dataset.contacts.filter(c=>!c.mergedInto).map(c=>({
    ...c,name:c.name||'Unnamed prospect',email:c.email||'',channel:c.channel||'Unknown',
    events:[],consent:c.consent??false
  }));
  const byId = new Map(contacts.map(c=>[c.id,c]));
  const audit = {duplicates:dataset.duplicates, review:dataset.review, counts:{}};
  for (const link of dataset.rows) {
    const row = raw[link.source].get(link.id);
    const person = byId.get(link.contactId);
    audit.counts[link.method] = (audit.counts[link.method]||0)+1;
    const source = {club:'Club',bookings:'Bookings',votes:'Votes'}[link.source];
    const gross = Number(row.amount_eur)||0;
    person.events.push({source,method:link.method,row:{id:link.id,date:link.date||'',film:row.movie,
      tickets:Number(row.tickets)||0,gross,refunded:row.status==='confirmed'?0:gross,channel:row.signup_channel}});
    if(source==='Club' && link.date && (!person.signupDate || link.date<person.signupDate)) person.signupDate=link.date;
    if(source==='Club' && link.consentDate && ['granted','withdrawn'].includes(link.consent) &&
      (!person.consentDate || link.consentDate>person.consentDate || (link.consentDate===person.consentDate && link.consent==='withdrawn'))) {
      person.consentDate=link.consentDate;
      person.consent=link.consent==='granted';
    }
  }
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
  let criteria = {...rules['Interested Prospects']}, queryText = '', offset = 0, selectedId = anaId;
  let saved = JSON.parse(localStorage.getItem('cineloop-rules') || '{}');
  const orders = contacts.flatMap(p => p.purchases);
  const tickets = orders.reduce((sum,p) => sum + p.tickets,0);
  const money = n => new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(n);
  const label = id => 'CL-' + String(id).padStart(4,'0');
  const table = (heads,rows) => '<div class="card tablewrap"><table><thead><tr>' +
    heads.map(h=>'<th>'+esc(h)+'</th>').join('') + '</tr></thead><tbody>' +
    rows.map(row=>'<tr>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const people = () => contacts.filter(p => p.reachable && (!criteria.channel || p.channel === criteria.channel) &&
    (criteria.type === 'prospect' ? p.stage === 'Prospect' && p.votes.length :
      p.purchases.length === 1 && p.recency >= 30 && p.recency <= 36));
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
    return '<h2>Customer 360</h2><p>'+label(p.id)+' · '+esc(p.name)+' · '+p.stage+' · '+esc(p.channel)+'</p>'+
      '<div class="grid">'+card('Recency',p.recency == null ? 'No purchases' : p.recency+' days')+
      card('Orders',p.purchases.length)+card('Tickets',p.purchases.reduce((n,r)=>n+r.tickets,0))+
      card('Net ticket revenue',money(p.value))+card('Re-release votes',p.votes.length)+
      card('Email permission',p.reachable?'Reachable':'Unavailable')+'</div><h3 class="space">Unified timeline and source links</h3>'+
      table(['Date','Source','Original ID','Match reason','Activity'],[...p.events].sort((a,b)=>b.row.date.localeCompare(a.row.date)).map(e=>[
        e.row.date,e.source,esc(e.row.id),e.method,esc(e.row.film || (e.row.tickets?e.row.tickets+' tickets':e.row.channel))]));
  }
  function qualityPage() {
    const rows = Object.values(sources).flat().length;
    const measures = [
      ['Usable email',contacts.filter(p=>p.email.endsWith('.test')).length,contacts.length],
      ['Email consent',contacts.filter(p=>p.consent).length,contacts.length],
      ['Contacts merged',dataset.contacts.length-contacts.length,dataset.contacts.length],
      ['Unresolved source rows',dataset.rows.filter(r=>r.method.startsWith('q_')||r.method==='p5_unique').length,rows],
      ['No activity in 24 months',contacts.filter(p=>p.events.every(e=>e.row.date<'2024-12-08')).length,contacts.length],
      ['Reachable on no channel',contacts.filter(p=>!p.reachable).length,contacts.length]
    ];
    return '<h2>Data Quality</h2><p>Snapshot as of '+asOf+'. Original source records stay intact.</p><div class="grid">'+
      measures.map(([title,n,d])=>card(title,'<div class="metric">'+n+' / '+d+'</div><p>'+(100*n/d).toFixed(1)+'%</p>')).join('')+
      '</div><h3>Identity resolution</h3><p>Club enrolments establish email and mobile links before bookings and votes. Exact normalized identifiers link only when compatible. Conflicts go to review. Unknown identifiers create a new contact.</p>'+
      table(['Result','Rows'],Object.entries(audit.counts))+'<h3>Review queue</h3>'+
      table(['Source','Original ID','Reason'],audit.review.map(e=>[esc(e.reason),esc(e.key), 'Open']));
  }
  function segmentPage() {
    return '<h2>Segments</h2><div class="row">'+Object.keys(rules).map((name,i)=>btn(name,'CRM.preset('+i+')','alt')).join('')+'</div>'+
      '<div class="grid space">'+card('Audience rules','<label>Lifecycle rule<select onchange="CRM.rule(\'type\',this.value)">'+
      options([['prospect','Prospect who voted'],['second','Only purchase 30–36 days ago']],criteria.type)+
      '</select></label><label>Acquisition channel<select onchange="CRM.rule(\'channel\',this.value)">'+
      options([['','All channels'],...channels.map(c=>[c,c])],criteria.channel)+
      '</select></label><p>Every email audience requires a usable address and current permission.</p>')+
      card('Eligible audience','<div class="metric">'+people().length+'</div><p>Contactable customers on '+asOf+'</p>'+
      btn('Download audience CSV','CRM.exportAudience()')+'<form class="space" onsubmit="CRM.saveRule(event)"><label>Save as<input name="name" required maxlength="70"></label><button>Save rule</button></form>'+
      (Object.keys(saved).length?'<label>Reopen saved rule<select onchange="CRM.restore(this.value)">'+
      options([['','Select a rule'],...Object.keys(saved).map(n=>[n,n])],'')+'</select></label>':''))+'</div>'+
      card('Second Visit journey','<p>Trigger at day 30 after the first valid order. Exclude customers who already returned or lack email reachability. Assign a stable 20% holdout using the contact ID. Compare second purchase rates over the next 30 days.</p>'+
      (criteria.type==='second'?table(['Contact','Assignment'],people().map(p=>[label(p.id),p.id%5===0?'Control':'Treatment'])):''));
  }
  function salesPage() {
    const cohorts = channels.map(channel => {
      const members = contacts.filter(p=>p.channel===channel && p.signupDate && elapsed(p.signupDate)>=30 &&
        !p.purchases.some(order=>order.date<p.signupDate));
      const converted = members.filter(p=>p.purchases.some(order=>elapsed(p.signupDate)-elapsed(order.date)<=30)).length;
      return [channel,members.length,converted,members.length?(100*converted/members.length).toFixed(1)+'%':'—'];
    });
    const first = orders.map(p=>p.date).sort()[0];
    return '<h2>Sales &amp; Acquisition</h2><p>Valid orders exclude fully refunded purchases. Demo sales period '+first+' to '+asOf+'.</p><div class="grid">'+
      card('Tickets sold',tickets)+card('Valid orders',orders.length)+card('Average tickets per order',(tickets/orders.length).toFixed(2))+
      card('Average daily tickets',(tickets/(elapsed(first)+1)).toFixed(2))+
      card('Net ticket revenue',money(orders.reduce((sum,p)=>sum+p.gross-p.refunded,0)))+'</div>'+
      '<h3>First purchase within 30 days of club enrolment</h3><p>Includes mature cohorts without prior purchases. Acquisition channel is recorded at enrolment.</p>'+
      table(['Acquisition channel','Eligible enrolments','First buyers','Conversion'],cohorts);
  }
  return {
    routes:['Customer Database','Customer 360','Segments','Data Quality','Sales & Acquisition'],
    open(page) {
      return ({'Customer Database':contactsPage,'Customer 360':detailPage,Segments:segmentPage,
        'Data Quality':qualityPage,'Sales & Acquisition':salesPage})[page]();
    },
    select(id) { selectedId=id; go('business','Customer 360'); },
    search(event) {event.preventDefault(); queryText=String(new FormData(event.target).get('query')).trim(); offset=0; render();},
    paginate(delta) {offset+=delta; render();},
    rule(key,value) {criteria[key]=value; render();},
    preset(index) {criteria={...Object.values(rules)[index]}; render();},
    saveRule(event) {
      event.preventDefault();
      const name=String(new FormData(event.target).get('name')).trim();
      if (!name) return;
      saved={...saved,[name]:{...criteria}};
      localStorage.setItem('cineloop-rules',JSON.stringify(saved));
      render();
    },
    restore(name) {if (Object.hasOwn(saved,name)) {criteria={...saved[name]}; render();}},
    exportAudience() {
      const csv=['contact_id,email',...people().map(p=>label(p.id)+','+p.email)].join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
      const link=document.createElement('a'); link.href=url; link.download='cineloop-audience.csv';
      link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
    },
    verify() {return {contacts, audit, sources, cohorts:Object.values(rules).map(rule=>{
      criteria={...rule}; const size=people().length; criteria={...rules['Interested Prospects']}; return size;
    })};}
  };
})();
