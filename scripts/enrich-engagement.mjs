import fs from 'node:fs';
// Regenerate campaign send records and tiers from the canonical 480 profiles.
const file=new URL('../data/engagement.json',import.meta.url);
const input=JSON.parse(fs.readFileSync(file));
const date=n=>new Date(Date.UTC(2026,11,8)-n*86400000).toISOString().slice(0,10);
const random=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const campaigns=[{name:'Re-release reminder',channel:'Email',open:.49,click:.25,buy:.30,cost:.12},{name:'Second visit offer',channel:'Email',open:.38,click:.18,buy:.23,cost:.15},{name:'Weekend picks',channel:'In-app',open:.69,click:.32,buy:.18,cost:.05}];
const profiles=input.map(p=>{
 if(!p.preferred_cinema)throw Error('Canonical profile missing preferred_cinema');const a=p;const rnd=random(a.id*4187+123);const sends=[];
 if(a.consent)for(const c of campaigns){if(rnd()>.84)continue;const opened=rnd()<c.open,clicked=opened&&rnd()<c.click,purchased=clicked&&rnd()<c.buy;sends.push({campaign:c.name,channel:c.channel,date:date(5+Math.floor(rnd()*60)),opened,clicked,purchased,cost:c.cost,attributed_revenue:purchased?Math.round((7.5+rnd()*18)*100)/100:0});}
 return {...a,tier:a.points>=400?'Premiere':a.points>=200?'Silver':'Member',campaign_sends:sends};
});
fs.writeFileSync(file,JSON.stringify(profiles));
console.log('Canonical profiles',profiles.length);
