// Room store client: same small API the game already uses, over HTTP polling
(()=>{let uid,ver=0,busy=0;try{uid=JSON.parse(localStorage.id)}catch{}
const api=async(op,path,data)=>{if(!uid)try{uid=JSON.parse(localStorage.id)}catch{}const r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,path,data,uid})});if(!r.ok)throw Error(r.status);return r.json()};
const snap=d=>({data:()=>d??undefined});
const write=async(...a)=>{busy++;ver++;try{return await api(...a)}finally{busy--}};
const poll=(op,path,wrap,next,err)=>{let on=true,last,fail=0;(async function loop(){const v=ver;try{const d=await api(op,path),s=JSON.stringify(d);fail=0;if(on&&v===ver&&!busy&&s!==last){last=s;next(wrap(d))}}catch(e){if(++fail===5)err?.(e)}if(on)setTimeout(loop,1000)})();return()=>on=false};
const db={doc:p=>({get:async()=>snap(await api('get',p)),set:d=>write('set',p,d),update:d=>write('update',p,d),acquire:()=>api('acquire',p),onSnapshot:(n,e)=>poll('get',p,snap,n,e)}),
collection:p=>({onSnapshot:(n,e)=>poll('list',p,a=>({docs:a.map(snap)}),n,e)})};
window.claude={use:async()=>db}})();
