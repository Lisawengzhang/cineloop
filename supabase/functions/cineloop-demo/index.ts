Deno.serve(async (req) => {
 if(req.method !== 'GET') return new Response('Method not allowed',{status:405});
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 const read=async (table, columns)=> {
 const response=await fetch(url+'/rest/v1/'+table+'?select='+columns,{headers:{apikey:key,Authorization:'Bearer '+key}});
 if(!response.ok) throw new Error(table); return response.json();
 };
 try {
 const [contacts,links,events,club,bookings,votes,review]=await Promise.all([
 read('contact','contact_id,name,email_norm,signup_channel,merged_into,consent_email'),
 read('contact_source_link','source_name,source_row_id,contact_id,match_method'),
 read('interaction','source_name,source_row_id,occurred_at'),
 read('source_club','member_id,signup_channel,consent_status,consent_date,signed_up_on'),
 read('source_bookings','booking_id,tickets,amount_eur,status,booked_at'),
 read('source_votes','vote_id,movie,preferred_cinema,voted_at'),
 read('review_queue','reason,review_id')
 ]);
 const dates=new Map(events.map(e=>[e.source_name+':'+e.source_row_id,e.occurred_at]));
 return Response.json({asOf:'2026-12-08',duplicates:12,
 contacts:contacts.map(c=>({id:c.contact_id,name:c.name,email:c.email_norm?.endsWith('@example.test')?c.email_norm:null,channel:c.signup_channel,mergedInto:c.merged_into,consent:c.consent_email})),
 rows:links.map(l=>({source:l.source_name,id:l.source_row_id,contactId:l.contact_id,date:dates.get(l.source_name+':'+l.source_row_id),method:l.match_method})),
 sources:{club,bookings,votes},review:review.map(r=>({reason:r.reason,key:'Review '+r.review_id}))});
 }catch{return Response.json({error:'Database unavailable'},{status:502})}
});