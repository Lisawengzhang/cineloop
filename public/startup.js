async function load(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  const data = await response.json();
  if (!data.contacts?.length) throw new Error('Empty CRM dataset');
  return data;
}
async function script(url) {
  await new Promise((resolve,reject)=>{
    const node=document.createElement('script');
    node.src=url; node.onload=resolve; node.onerror=reject;
    document.head.append(node);
  });
}
try {
  try {
    window.cineloopDataset=await load('/api/crm');
    window.cineloopSource='Supabase';
  } catch {
    window.cineloopDataset=await load('./crm-data.json');
    window.cineloopSource='Bundled preview';
  }
  await script('./analytics.js');
  await script('./dashboard-events.js');
  await script('./dashboard.js');
  await script('./demo-model.js');
  await script('./source-view.js');
  await script('./crm.js');
  await script('./app.js');
  CRM.initialize();
} catch {
  document.querySelector('#app').textContent='CineLoop could not load its demo dataset.';
}
