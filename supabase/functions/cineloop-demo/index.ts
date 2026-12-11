function valid(c){return ['prospect','second','all'].includes(c.type) && typeof (c.channel??'')==='string' && (c.channel??'').length<=40 && Number.isInteger(Number(c.minOrders??0)) && Number(c.minOrders??0)>=0 && Number(c.minOrders??0)<=1000 && Number.isFinite(Number(c.minSpend??0)) && Number(c.minSpend??0)>=0 && Number(c.minSpend??0)<=100000;}
function clean(c){return {type:c.type,channel:c.channel||'',minOrders:Number(c.minOrders||0),minSpend:Number(c.minSpend||0)};}
Deno.serve(async (req) => {
 if(!['GET','POST'].includes(req.method)) return new Response('Method not allowed',{status:405});
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 const read=async (table, columns)=> {
 const response=await fetch(url+'/rest/v1/'+table+'?select='+columns,{headers:{apikey:key,Authorization:'Bearer '+key}});
 if(!response.ok) throw new Error(table); return response.json();
 };
 const action=new URL(req.url).searchParams.get('action');
 const request=async(path,options={})=>{
 const r=await fetch(url+'/rest/v1/'+path,{...options,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',...(options.headers||{})}});
 if(!r.ok) throw new Error('Database operation failed'); return r.json();
 };
 try {
 if(action==='rules'){
 const scope=req.headers.get('x-demo-scope'); if(!scope||!/^[a-f0-9-]{36}$/i.test(scope))return Response.json({error:'Missing browser scope'},{status:403});
 const own='&browser_scope=eq.'+encodeURIComponent(scope);
 if(req.method==='GET') return Response.json(await request('segment?select=segment_id,name,criteria&order=created_at.desc&limit=30'+own));
 const body=await req.json(); if(body.operation==='delete'){const id=Number(body.segment_id); if(!Number.isSafeInteger(id)||id<1)return Response.json({error:'Invalid rule ID'},{status:400});const removed=await request('segment?segment_id=eq.'+id+own,{method:'DELETE',headers:{Prefer:'return=representation'}});return Response.json({deleted:removed.length});} const name=String(body.name||'').trim(); const criteria=body.criteria||{};
 if(!name || name.length>70 || !valid(criteria)) return Response.json({error:'Invalid rule'},{status:400});
 const existing=await request('segment?select=segment_id&limit=30'+own);
 if(existing.length>=30) return Response.json({error:'Demo rule limit reached'},{status:409});
 return Response.json(await request('segment',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({name,criteria:clean(criteria),browser_scope:scope})}));
 }
 if(req.method!=='GET') return Response.json({error:'Method not allowed'},{status:405});
 if(action==='quality') return Response.json(await request('rpc/cineloop_quality',{method:'POST',body:'{}'}));
 if(action==='quality_history'){const q=await request('rpc/cineloop_quality',{method:'POST',body:'{}'});const month=new Date().toISOString().slice(0,7)+'-01';await request('quality_monthly_snapshot?on_conflict=month',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify({month,metrics:q})});return Response.json(await request('quality_monthly_snapshot?select=month,observed_at,reference_date,metrics&order=month.asc&limit=120'));}
 if(action==='audience'){
 const p=new URL(req.url).searchParams;
 const criteria={type:p.get('type'),channel:p.get('channel')||'',minOrders:Number(p.get('minOrders')||0),minSpend:Number(p.get('minSpend')||0)};
 if(!valid(criteria)) return Response.json({error:'Invalid criteria'},{status:400});
 const rows=await request('rpc/cineloop_audience',{method:'POST',body:JSON.stringify({p_type:criteria.type,p_channel:criteria.channel,p_min_orders:criteria.minOrders,p_min_spend:criteria.minSpend})});
 return Response.json(rows);
 }
 const [contacts,links,events,club,bookings,votes,review,engagement]=await Promise.all([
 read('contact','contact_id,name,email_norm,signup_channel,merged_into,consent_email'),
 read('contact_source_link','source_name,source_row_id,contact_id,match_method,match_score'),
 read('interaction','source_name,source_row_id,occurred_at'),
 read('source_club','member_id,signup_channel,consent_status,consent_date,signed_up_on'),
 read('source_bookings','booking_id,tickets,amount_eur,status,booked_at'),
 read('source_votes','vote_id,movie,preferred_cinema,voted_at'),
 read('review_queue','reason,review_id,status,source_rows,contact_ids'),read('demo_engagement_profile','profile')
 ]);
 const dates=new Map(events.map(e=>[e.source_name+':'+e.source_row_id,e.occurred_at]));
 return Response.json({asOf:'2026-12-08',duplicates:12,
 contacts:contacts.map(c=>({id:c.contact_id,name:c.name,email:c.email_norm?.endsWith('@example.test')?c.email_norm:null,channel:c.signup_channel,mergedInto:c.merged_into,consent:c.consent_email})),
 rows:links.map(l=>({source:l.source_name,id:l.source_row_id,contactId:l.contact_id,date:dates.get(l.source_name+':'+l.source_row_id),method:l.match_method,score:l.match_score})),
 sources:{club,bookings,votes},engagement:engagement.map(r=>r.profile),review:review.map(r=>({reason:r.reason,key:'Review '+r.review_id,status:r.status,rows:r.source_rows,contacts:r.contact_ids}))});
 }catch{return Response.json({error:'Database unavailable'},{status:502})}
});
