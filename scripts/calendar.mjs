import fs from 'node:fs';
const file=new URL('../data/engagement.json',import.meta.url);
const ps=JSON.parse(fs.readFileSync(file));
let seed=20261218;
function rng(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const date=days=>new Date(Date.UTC(2026,11,8)-86400000*days).toISOString().slice(0,10);
const week=[.08,.18,.31,.45,.63,.85,1];
const slots=new Map();
for(const p of ps){
 const dormant=rng()<.2,returned=!dormant&&p.bookings.length>1&&rng()<.17;
 for(const [i,b] of p.bookings.entries()){
  const vote=p.vote_events.find(v=>v.film===b.film);
  const converted=vote&&vote.date<=b.date;
  const old=dormant||(returned&&i===0);
  const r=rng(),day=week.findIndex(limit=>r<limit);
  // Repeat showings of a title share a date within a session and weekday.
  const key=[b.session_id,day,old].join('/');
  if(!slots.has(key))slots.set(key,old?46+Math.floor(rng()*6):Math.floor(rng()*35));
  let weeks=slots.get(key);
  if(returned&&i===1)weeks=Math.min(weeks,5);
  let age=7*weeks+(8-day)%7;
  if(vote&&!converted)age=Math.max(age,7*19+(8-day)%7);
  if(vote&&!converted)while(date(age)>=vote.date)age+=7;
  b.date=date(age);
  if(converted&&vote.date>b.date)vote.date=date(age+3);
 }
}
fs.writeFileSync(file,JSON.stringify(ps));
