import fs from 'node:fs';
const {sources}=JSON.parse(fs.readFileSync(new URL('../data/resolved.json',import.meta.url)));
const rows={};
for(const [source,list] of Object.entries(sources)){
 const key={club:'member_id',votes:'vote_id',bookings:'booking_id'}[source];
 for(const row of list)rows[source+':'+row[key]]=row;
}
fs.writeFileSync(new URL('../public/source-view.js',import.meta.url),'window.fixtureRows='+JSON.stringify(rows)+';\n');
