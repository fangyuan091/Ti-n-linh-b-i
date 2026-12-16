const http=require('http'),fs=require('fs'),path=require('path');
const rooms=new Map(),locks=new Map();
const files={'/':['index.html','text/html'],'/db.js':['db.js','text/javascript']};
function handle({op,path:p='',data,uid}){
  if(typeof uid!=='string'||!uid)throw 400;
  const [col,id]=String(p).split('/');
  if(op==='list')return [...rooms.values()].map(x=>x.doc).filter(d=>d.pub&&!d.closed);
  if(!/^[A-Z0-9]{1,6}$/.test(id))throw 400;
  if(col==='locks'&&op==='acquire'){const l=locks.get(id);if(l&&l.uid!==uid&&l.end>Date.now())return{acquired:false};locks.set(id,{uid,end:Date.now()+5000});return{acquired:true}}
  const room=rooms.get(id);
  if(op==='get'){return room?room.doc:null}
  if(op==='set'){if(room||data?.host?.id!==uid)throw 403;rooms.set(id,{doc:data,at:Date.now()});return{}}
  if(op==='update'&&room){const d=room.doc,member=d.host.id===uid||d.guest?.id===uid,joining=!d.guest&&!d.game&&data?.guest?.id===uid;if(!member&&!joining)throw 403;Object.assign(d,data);room.at=Date.now();return{}}
  throw 400;
}
setInterval(()=>{for(const[k,r]of rooms)if(Date.now()-r.at>36e5){rooms.delete(k);locks.delete(k)}},6e5);
http.createServer((req,res)=>{
  if(req.method==='POST'&&req.url==='/api'){let body='';req.on('data',c=>{body+=c;if(body.length>5e4)req.destroy()});req.on('end',()=>{try{const out=JSON.stringify(handle(JSON.parse(body)));res.writeHead(200,{'content-type':'application/json'});res.end(out)}catch(e){res.writeHead(typeof e==='number'?e:400);res.end()}});return}
  const f=files[req.url.split('?')[0]];if(!f){res.writeHead(404);return res.end()}
  res.writeHead(200,{'content-type':f[1]+'; charset=utf-8'});fs.createReadStream(path.join(__dirname,fs.existsSync(path.join(__dirname,'public',f[0]))?'public':'',f[0])).pipe(res);
}).listen(process.env.PORT||3000);
