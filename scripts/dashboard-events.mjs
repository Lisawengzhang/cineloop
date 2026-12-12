import fs from 'node:fs';
const profiles=JSON.parse(fs.readFileSync(new URL('../data/engagement.json',import.meta.url)));
let seed=12122026;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const rates={'Re-release reminder':[.03,.016],'Second visit offer':[.065,.048],'Weekend picks':[.015,.01]};
const events={redeemed:[],bounce:[],unsubscribe:[]};
for(const p of profiles){
 // Existing points are outstanding. Reconstruct one past voucher only within the 480 ceiling.
 if(p.points<=80 && p.bookings.length>=4 && random()<.7)events.redeemed.push(p.id);
 for(const s of p.campaign_sends){
  const [bounce,optOut]=rates[s.campaign],key=[p.id,s.campaign,s.date].join('|');
  if(!s.opened && random()<bounce)events.bounce.push(key);
  if(s.opened && random()<optOut)events.unsubscribe.push(key);
 }
}
fs.writeFileSync(new URL('../public/dashboard-events.js',import.meta.url),'const demoEvents = '+JSON.stringify(events,null,2)+';\n');
