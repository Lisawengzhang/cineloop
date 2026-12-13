const Dashboard=(()=>{
 const {section,table,chart,metric,pct,eur}=Analytics;
 const sum=(rows,fn)=>rows.reduce((n,r)=>n+fn(r),0);
 const distinct=(rows,fn)=>[...new Set(rows.map(fn))];
 const grid=(...cards)=>'<div class="grid kpi-grid">'+cards.join('')+'</div>';
 function customers(people,demo){
  const orders=p=>demo?p.bookings:p.purchases;
  const buyers=people.filter(p=>orders(p).length), all=buyers.flatMap(orders);
  const lost=buyers.filter(p=>orders(p).every(b=>Date.parse('2026-12-08')-Date.parse(b.date)>270*86400000));
  const revenue=sum(all,b=>demo?b.price:b.gross-b.refunded);
  const tickets=sum(all,b=>demo?b.seats:b.tickets);
  return section('Customers · '+(demo?'Demo':'Academic'),grid(
   '<div class="risk">'+metric('Churn rate',pct(lost.length,buyers.length),lost.length+' buyers inactive for over 270 days / '+buyers.length+' buyers at 8 Dec 2026')+'</div>',
   metric('Average ticket size',all.length?eur(revenue/all.length):'—',eur(revenue)+' net revenue / '+all.length+' valid orders'),
   metric('Tickets per order',all.length?(tickets/all.length).toFixed(2):'—',tickets+' admissions / '+all.length+' valid orders'),
   demo?metric('Purchase frequency',buyers.length?(all.length/buyers.length).toFixed(2):'—',all.length+' orders / '+buyers.length+' buyers over the simulation'):''));
 }
 function academic(ps){
  const reachable=ps.filter(p=>p.reachable).length;
  return customers(ps,false)+section('Data Quality · Academic',
   '<div class="positive">'+metric('Reachable audience',pct(reachable,ps.length),reachable+' with usable email and permission / '+ps.length+' active contacts. '+(ps.length-reachable)+' unreachable. Email is the only permission channel.')+'</div>'+
   '<h4>Consent rate by channel</h4><p>Contacts with permission / active contacts in each acquisition channel, including missing attribution.</p>'+
   table(['Channel','With consent','Contacts','Consent rate'],distinct(ps,p=>p.channel).sort().map(c=>{
    const a=ps.filter(p=>p.channel===c),n=a.filter(p=>p.consent).length;
    return [c,n,a.length,pct(n,a.length)];
   })));
 }
 function campaigns(ps){
  const sends=ps.flatMap(p=>p.campaign_sends.map(s=>({...s,key:[p.id,s.campaign,s.date].join('|')})));
  const email=sends.filter(s=>s.channel==='Email');
  const revenue=a=>sum(a,s=>s.attributed_revenue);
  const rows=distinct(sends,s=>s.campaign).map(c=>{
   const a=sends.filter(s=>s.campaign===c),cost=sum(a,s=>s.cost);
   const rate=fn=>pct(a.filter(fn).length,a.length);
   return [c,a[0].channel,a.length,rate(s=>s.opened),rate(s=>s.clicked),rate(s=>s.purchased),eur(revenue(a)/a.length),
    rate(s=>demoEvents.unsubscribe.includes(s.key)),rate(s=>demoEvents.bounce.includes(s.key)),eur(cost),cost?(revenue(a)/cost).toFixed(2)+'×':'—'];
  });
  return section('Campaigns · Demo',grid(
   metric('Revenue per email sent',email.length?eur(revenue(email)/email.length):'—',eur(revenue(email))+' attributed to email / '+email.length+' emails sent'),
   metric('Revenue per send',sends.length?eur(revenue(sends)/sends.length):'—',eur(revenue(sends))+' attributed / '+sends.length+' sends including in-app'))+
   '<p>Each rate = events / campaign sends. Revenue per send uses attributed revenue / sends in that channel. ROAS = attributed revenue / send cost. Simulated opt-outs apply to one campaign. In-app bounces represent delivery failures.</p>'+
   table(['Campaign','Channel','Sent','Open','Click','Purchase','Revenue / send','Unsubscribe','Bounce','Cost','ROAS'],rows));
 }
 function loyalty(ps){
  const redeemed=ps.filter(p=>demoEvents.redeemed.includes(p.id)||p.rewards).length;
  const used=sum(ps,p=>400*(Number(demoEvents.redeemed.includes(p.id))+(p.rewards||0)));
  const balance=sum(ps,p=>p.points);
  const tiers=['Member','Silver','Premiere'].map(t=>{
   const n=ps.filter(p=>tier(p)===t).length;
   return [t+' · '+pct(n,ps.length),n];
  });
  return section('Loyalty · Demo',grid(
   metric('Redemption rate',pct(redeemed,ps.length),redeemed+' profiles with a voucher / '+ps.length+' profiles'),
   metric('Points redeemed',pct(used,used+balance),used+' redeemed / '+(used+balance)+' issued · 400 points per voucher'),
   metric('Points liability',balance.toLocaleString('en-GB'),'Issued − redeemed = sum of outstanding balances'))+
   '<h4>Tier distribution</h4><p>Profiles in each tier / all profiles. Member 0–199 · Silver 200–399 · Premiere 400+.</p>'+chart('Profiles by loyalty tier',tiers,'Profiles'));
 }
 function demand(ps,films,ss,pairs,after){
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i)=>{
   const sessions=ss.filter(s=>(new Date(s.date).getUTCDay()+6)%7===i);
   const sold=sum(sessions,s=>s.sold), capacity=sum(sessions,s=>s.capacity);
   return {day,sold,capacity,count:sessions.length,rate:capacity?(100*sold/capacity).toFixed(2):null};
  });
  const bookings=ps.flatMap(p=>p.bookings);
  function ranking(key){
   return distinct(pairs,key).map(k=>{
    const n=pairs.filter(v=>key(v)===k).length,converted=after.filter(v=>key(v)===k).length;
    return [k,n,bookings.filter(b=>key(b)===k).length,converted,pct(converted,n)];
   }).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  }
  const cols=['Votes','All bookings','Converted votes','Conversion'];
  return section('Demand · Demo','<h4>Occupancy by day of week</h4><p>Total tickets / total capacity of the same recorded sessions × 100. Each screening counts once. Days without capacity are unreported.</p>'+
   chart('Seat occupancy by weekday (%)',days.filter(d=>d.rate!==null).map(d=>[d.day,Number(d.rate)]),'Occupancy %')+
   table(['Day','Sessions','Tickets','Capacity','Occupancy'],days.map(d=>[d.day,d.count,d.sold,d.capacity,d.rate===null?'—':d.rate+'%']))+
   '<h4>Top films by demand</h4><p>Converted profile–film votes / votes. A matching booking on or after the vote counts once. All bookings include non-voters.</p>'+
   table(['Film',...cols],ranking(v=>films[v.film][0]).slice(0,5))+
   '<h4>Genre conversion</h4><p>Converted votes / votes by film genre, using the same film and date rule.</p>'+
   table(['Genre',...cols],ranking(v=>films[v.film][1])));
 }
 return {academic,customers,campaigns,loyalty,demand};
})();
