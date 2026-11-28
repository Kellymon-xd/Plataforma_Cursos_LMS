export async function api(path, options={}) {
  const headers = {...(options.headers||{})};
  if(options.body && !headers['Content-Type']) headers['Content-Type']='application/json';
  let response;
  try { response=await fetch(`/api${path}`,{credentials:'include',...options,headers}); }
  catch { throw new Error('No se pudo conectar con el servidor. Comprueba que Docker esté funcionando.'); }
  const contentType=response.headers.get('content-type')||'';
  const data=contentType.includes('application/json') ? await response.json() : {};
  if(!response.ok) { const error=new Error(data.error||'Ocurrió un error.'); error.status=response.status; throw error; }
  return data;
}
export const post=(path,payload)=>api(path,{method:'POST',body:JSON.stringify(payload||{})});
export const initials=name=>String(name||'AN').split(' ').filter(Boolean).slice(0,2).map(t=>t[0]).join('').toUpperCase();
export const formatGrade=(score,max)=>Math.round(100*Number(score)/Math.max(1,Number(max)));
