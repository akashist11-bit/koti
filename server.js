const express=require('express'),http=require('http'),QR=require('qrcode'),{WebSocketServer}=require('ws');
const KEY=process.env.HOST_KEY||'party';      // пароль ведущего
const DURATION=+process.env.RACE_SECONDS||45; // максимальная длина гонки, сек
const app=express();
app.use(express.static('public'));
app.get('/qr',async(req,res)=>{
  const url=`${req.headers['x-forwarded-proto']||req.protocol}://${req.get('host')}/`;
  res.json({url,img:await QR.toDataURL(url,{width:600,margin:1})});
});
const server=http.createServer(app),wss=new WebSocketServer({server,maxPayload:1024});
const players=new Map();
let phase='lobby',left=0,place=0,timer;
const list=()=>[...players.values()];
const send=(ws,m)=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
function broadcast(){
  const sorted=list().sort((a,b)=>(a.place||999)-(b.place||999)||b.x-a.x);
  wss.clients.forEach(ws=>{
    if(ws.host) send(ws,{phase,left:Math.ceil(left),players:sorted.map(p=>({id:p.id,name:p.name,x:p.x,v:p.level,pts:p.pts}))});
    else{const p=players.get(ws.pid); if(p) send(ws,{phase,left:Math.ceil(left),x:p.x,rank:sorted.indexOf(p)+1,total:sorted.length,id:p.id,pts:p.pts});}
  });
}
function start(){
  if(phase!=='lobby'||!players.size)return;
  phase='countdown';left=3;place=0;
  clearInterval(timer);
  timer=setInterval(()=>{
    left-=0.1;
    if(phase==='countdown'&&left<=0){phase='race';left=DURATION;}
    else if(phase==='race'){
      for(const p of players.values()){
        if(p.place||Date.now()-p.seen>500)continue;
        p.x=Math.min(100,p.x+Math.sqrt(p.level)*0.35); // на максимуме крика финиш примерно за 29 сек
        if(p.x>=100){p.place=++place;if(place===3)left=Math.min(left,7);} // после тройки ещё 7 секунд
      }
      if(left<=0||list().every(p=>p.place)){phase='finish';left=0;clearInterval(timer);
        list().filter(p=>p.x>0).sort((a,b)=>(a.place||999)-(b.place||999)||b.x-a.x).slice(0,10).forEach((p,i)=>p.pts+=10-i); // очки за топ-10
      }
    }
    broadcast();
  },100);
}
function reset(){
  clearInterval(timer);phase='lobby';left=0;
  for(const [id,p] of players){ if(p.ws.readyState!==1)players.delete(id); else{p.x=0;p.place=0;} }
  broadcast();
}
wss.on('connection',ws=>{
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw)}catch{return}
    if(!m)return;
    if(m.t==='host'){ if(m.key!==KEY)return send(ws,{error:'Неверный пароль'}); ws.host=true; return broadcast(); }
    if(ws.host){ if(m.t==='start')start(); if(m.t==='reset')reset(); return; }
    if(m.t==='join'){
      const id=String(m.id||'').slice(0,40),name=String(m.name||'').trim().slice(0,16);
      if(!id||!name)return;
      let p=players.get(id);
      if(!p){
        if(players.size>=150)return send(ws,{error:'Все 150 мест заняты'});
        p={id,pts:0,x:0,level:0,place:0,seen:0};players.set(id,p);
      }
      p.name=name;p.ws=ws;ws.pid=id;return broadcast();
    }
    const p=players.get(ws.pid);
    if(p&&m.t==='v'){p.level=Math.max(0,Math.min(1,+m.v||0));p.seen=Date.now();}
  });
  ws.on('close',()=>{const p=players.get(ws.pid); if(p&&p.ws===ws&&phase==='lobby'){players.delete(ws.pid);broadcast();}});
});
server.listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)+'/host.html'));
