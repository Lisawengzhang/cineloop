import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync(new URL('../data/resolved.json',import.meta.url)));
const sql = ['begin;'];
const quote = v => v == null ? 'null' : typeof v === 'number' ? String(v) : "'" + String(v).replaceAll("'","''") + "'";
function insert(table, rows, key) {
  if (!rows.length) return;
  const fields = Object.keys(rows[0]);
  sql.push('insert into '+table+' ('+fields.join(',')+') values\n'+rows.map(row=>
    '('+fields.map(f=>quote(row[f])).join(',')+')').join(',\n')+'\non conflict ('+key+') do nothing;');
}
const keys = {club:'member_id',bookings:'booking_id',votes:'vote_id'};
const raw = {};
for (const [source, rows] of Object.entries(data.sources)) {
  insert('source_'+source,rows,keys[source]);
  raw[source] = new Map(rows.map(row=>[row[keys[source]],row]));
}
insert('contact',data.contacts.map(c=>({contact_id:c.id,email_norm:c.email,phone_norm:c.mobile,
  name:c.name,city:c.city,signup_channel:c.channel,merged_into:c.mergedInto})),'contact_id');
const links = data.rows.map(r=>({contact_id:r.contactId,via_contact_id:r.viaId,source_name:r.source,source_row_id:r.id,match_method:r.method,match_score:r.score}));
insert('contact_source_link',links,'source_name,source_row_id');
insert('interaction',data.rows.filter(r=>r.date).map(r=>{
  const row=raw[r.source].get(r.id);
  return {contact_id:r.contactId,source_name:r.source,source_row_id:r.id,occurred_at:r.date,
    type:{club:'club_signup',bookings:'booking',votes:'vote'}[r.source],status:row.status,
    tickets:row.tickets == null ? null : Number(row.tickets),amount_eur:row.amount_eur,
    channel:row.signup_channel,cinema:row.cinema||row.preferred_cinema,movie:row.movie};
}),'source_name,source_row_id');
insert('consent_event',data.rows.filter(r=>r.consentDate && ['granted','withdrawn'].includes(r.consent)).map(r=>({
  contact_id:r.contactId,source_name:r.source,source_row_id:r.id,status:r.consent,event_date:r.consentDate
})),'source_name,source_row_id');
insert('review_queue',data.review.map(r=>({reason:r.reason,item_key:r.key,contact_ids:'{'+r.contacts.join(',')+'}',source_rows:'{'+r.rows.join(',')+'}'})),'reason,item_key');
sql.push("select setval(pg_get_serial_sequence('contact','contact_id'), greatest((select max(contact_id) from contact), 1));",
  'select refresh_consent();',"select refresh_lifecycle('"+data.asOf+"');",'commit;');
fs.writeFileSync(new URL('../supabase/seed.sql',import.meta.url),sql.join('\n')+'\n');

// Public fallback excludes raw phone numbers and retains only the fields required by the UI.
const publicData=structuredClone(data);
for(const c of publicData.contacts)delete c.mobile;
for(const rows of Object.values(publicData.sources))for(const r of rows)delete r.mobile;
for(const [i,r] of publicData.review.entries())if(r.reason==='shared_phone_incompatible_names')r.key='Mobile review '+(i+1);
const engagement=JSON.parse(fs.readFileSync(new URL('../data/engagement.json',import.meta.url)));
publicData.engagement=engagement;
// Generate the database seed from the same canonical engagement JSON.
const demoSQL=fs.readFileSync(new URL('../supabase/demo_expansion.sql',import.meta.url),'utf8');
const marker='insert into public.demo_engagement_profile(profile_id,profile)';
const prefix=demoSQL.slice(0,demoSQL.indexOf(marker)),suffix=demoSQL.slice(demoSQL.indexOf('-- Isolate saved segment'));
fs.writeFileSync(new URL('../supabase/demo_expansion.sql',import.meta.url),prefix+marker+' values\n'+engagement.map(c=>'('+c.id+','+quote(JSON.stringify(c))+'::jsonb)').join(',\n')+'\non conflict(profile_id) do update set profile=excluded.profile;\n'+suffix);

fs.writeFileSync(new URL('../public/crm-data.json',import.meta.url),JSON.stringify(publicData));
const updates=['begin;',...data.contacts.map(c=>'update contact set name='+quote(c.name)+',signup_channel='+quote(c.channel)+' where contact_id='+c.id+';'),...data.review.map(r=>'update review_queue set contact_ids='+quote('{'+r.contacts.join(',')+'}')+',source_rows='+quote('{'+r.rows.join(',')+'}')+' where reason='+quote(r.reason)+' and item_key='+quote(r.key)+';'),"update contact_source_link set match_score=case match_method when 'p1_email' then 1 when 'p2_phone' then .9 when 'p3_phone_diff_email' then .7 else null end;",'commit;'];
fs.writeFileSync(new URL('../supabase/repair_derived.sql',import.meta.url),updates.join('\n')+'\n');
