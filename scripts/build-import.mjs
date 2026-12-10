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
const links = data.rows.map(r=>({contact_id:r.contactId,via_contact_id:r.viaId,source_name:r.source,source_row_id:r.id,match_method:r.method}));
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
insert('review_queue',data.review.map(r=>({reason:r.reason,item_key:r.key})),'reason,item_key');
sql.push("select setval(pg_get_serial_sequence('contact','contact_id'), greatest((select max(contact_id) from contact), 1));",
  'select refresh_consent();',"select refresh_lifecycle('"+data.asOf+"');",'commit;');
fs.writeFileSync(new URL('../supabase/seed.sql',import.meta.url),sql.join('\n')+'\n');
