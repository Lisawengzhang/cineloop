// Optional operator sign-in; no service-role credential and no public identity writes.
const base='https://pytgcazktxztzizxdzzb.supabase.co';
export default async function handler(req,res){
 const reviewWritesEnabled=false; // Public course deployment
 if(!reviewWritesEnabled)return res.status(403).json({error:'Read-only review queue'});
 if(req.method!=='POST')return res.status(405).end();
 const key=process.env.SUPABASE_ANON_KEY;if(!key)return res.status(503).json({error:'Operator service unavailable'});
 res.setHeader('Cache-Control','no-store');
 try{
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body||{};
  let token=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
  if(body.operation==='login'){
   if(typeof body.email!=='string'||typeof body.password!=='string'||body.email.length>254||body.password.length>512)return res.status(400).json({error:'Invalid credentials'});
   const r=await fetch(base+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email:body.email,password:body.password})});
   if(!r.ok)return res.status(401).json({error:'Sign-in failed'});const a=await r.json();token=a.access_token;
  }
  if(!token)return res.status(401).json({error:'Sign in as an authorized operator'});
  const headers={apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'};
  const ur=await fetch(base+'/auth/v1/user',{headers});if(!ur.ok)return res.status(401).json({error:'Sign-in expired'});
  const u=await ur.json();if(u.app_metadata?.role!=='cineloop_operator')return res.status(403).json({error:'Operator role required'});
  if(body.operation==='login')return res.status(200).json({access_token:token});
  if(body.operation!=='review'||!Number.isSafeInteger(body.id)||body.id<1||!['merge_proposed','dismissed'].includes(body.status))return res.status(400).json({error:'Invalid review decision'});
  const r=await fetch(base+'/rest/v1/review_queue?review_id=eq.'+body.id+'&status=eq.open&select=review_id,status',{method:'PATCH',headers:{...headers,Prefer:'return=representation'},body:JSON.stringify({status:body.status,reviewed_by:u.id,reviewed_at:new Date().toISOString()})});
  if(!r.ok)return res.status(403).json({error:'Review update denied'});
  const rows=await r.json();if(rows.length!==1)return res.status(409).json({error:'Case is no longer open'});
  return res.status(200).json(rows[0]);
 }catch{return res.status(502).json({error:'Operator service unavailable'})}
}
