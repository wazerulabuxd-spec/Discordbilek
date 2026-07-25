const express = require('express');
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const { joinVoiceChannel, getVoiceConnection } = require('@discordjs/voice');
const multer = require('multer');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(express.json({limit: '50mb'}));
app.use(cors());
const upload = multer({ dest: 'uploads/' });

// KALICI DB
if(!fs.existsSync('data')) fs.mkdirSync('data');
const DB_PATH = 'data/db.json';
let db = { accounts: [], totalSent: 0 };
if(fs.existsSync(DB_PATH)) db = JSON.parse(fs.readFileSync(DB_PATH));
const saveDB = () => fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

let clients = {}; // {id: {client, type, username, job, voice}}

const HTML = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>WAZER USERBOT v7.0</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
:root{--bg:#0a0a0f;--card:#111119;--card2:#181820;--border:#2a2a3a;--text:#f1f1ff;--muted:#8a8aa8;--purple:#8b5cf6;--pink:#ec4899;--orange:#f97316;--green:#22c55e;--red:#ef4444}
*{box-sizing:border-box;font-family:'Inter',sans-serif}
body{background:radial-gradient(circle at 20% 20%, #1a1a2e 0%, var(--bg) 50%);color:var(--text);margin:0;padding:20px}
.container{max-width:1050px;margin:auto}
.badge{background:linear-gradient(90deg,var(--purple),var(--pink));padding:6px 14px;border-radius:20px;font-size:12px;font-weight:600;display:inline-block;margin-bottom:12px}
h1{background:linear-gradient(90deg,var(--purple),var(--pink));-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:36px;margin:0;font-weight:700;text-align:center}
.sub{text-align:center;color:var(--muted);margin-bottom:20px;font-size:13px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:15px}
.stat{background:rgba(24,24,32,0.6);backdrop-filter:blur(10px);border:1px solid var(--border);text-align:center;padding:16px;border-radius:16px}
.stat.num{font-size:26px;font-weight:700;background:linear-gradient(90deg,var(--orange),var(--pink));-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.stat.label{font-size:11px;color:var(--muted);margin-top:4px}
.total{font-size:32px;text-align:center;font-weight:700;background:linear-gradient(90deg,var(--purple),var(--orange));-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin:5px 0}
.total-label{text-align:center;color:var(--muted);font-size:12px;margin-bottom:20px}
.tabs{display:flex;gap:10px;justify-content:center;margin-bottom:20px;flex-wrap:wrap}
.tab{padding:10px 20px;background:var(--card2);border:1px solid var(--border);border-radius:12px;cursor:pointer;font-size:14px;font-weight:600;transition:0.2s}
.tab.active{background:linear-gradient(90deg,var(--purple),var(--pink));border:none;color:#fff}
.card{background:rgba(24,24,32,0.6);backdrop-filter:blur(10px);border:1px solid var(--border);border-radius:16px;padding:20px;margin-bottom:15px}
h2{font-size:13px;color:var(--muted);margin:0 0 15px;font-weight:600;text-transform:uppercase}
label{font-size:12px;color:var(--muted);display:block;margin:12px 0 6px;font-weight:600}
input,textarea,select{width:100%;background:#0f0f15;border:1px solid var(--border);color:var(--text);padding:11px;border-radius:8px;outline:none;font-size:14px}
textarea{resize:vertical;min-height:120px}
.btn{width:100%;padding:13px;border:none;border-radius:10px;font-weight:700;cursor:pointer;margin-top:12px;background:linear-gradient(90deg,var(--purple),var(--pink));color:#fff;font-size:15px}
.btn-red{background:linear-gradient(90deg,var(--red),#dc2626)}
.btn-green{background:linear-gradient(90deg,var(--green),#16a34a)}
.log{height:350px;overflow-y:auto;background:#0a0a10;padding:12px;border-radius:10px;font-size:12px;font-family:'Consolas',monospace;border:1px solid var(--border)}
.log-line{color:var(--green);margin-bottom:3px}
.account-item{background:#0f0f15;padding:10px;border-radius:8px;margin-top:8px;display:flex;justify-content:space-between;align-items:center;border:1px solid var(--border)}
.badge-type{font-size:10px;padding:3px 8px;border-radius:5px}
.badge-type.bot{background:var(--purple)}.badge-type.user{background:#f59e0b}
.warning{color:#f59e0b;font-size:11px}
.hidden{display:none}
.file-info{font-size:11px;color:var(--green);margin-top:5px}
</style>
</head>
<body>
<div class="container">
<div class="badge">🤖 WAZER USERBOT v7.0</div>
<h1>Wazer Userbot Manager</h1>
<div class="sub">Bot Token + User Token • Otomatik Çekme • Ses • Kalıcı Oturum</div>

<div class="stats">
<div class="stat"><div class="num" id="sHesap">0</div><div class="label">HESAP</div></div>
<div class="stat"><div class="num" id="sBot">0</div><div class="label">BOT TOKEN</div></div>
<div class="stat"><div class="num" id="sToplam">0</div><div class="label">TOPLAM</div></div>
<div class="stat"><div class="num" id="sAktif">0</div><div class="label">AKTİF</div></div>
</div>
<div class="total" id="sGonderi">0</div>
<div class="total-label">TOPLAM GÖNDERİ</div>

<div class="tabs">
<div class="tab active" onclick="showTab('hesap',this)">👤 Hesaplar</div>
<div class="tab" onclick="showTab('bottoken',this)">🔑 Bot Token</div>
<div class="tab" onclick="showTab('botlar',this)">🤖 Gönderim</div>
<div class="tab" onclick="showTab('ses',this)">🎙️ Ses</div>
<div class="tab" onclick="showTab('log',this)">📋 Loglar</div>
</div>

<div id="tab-hesap" class="card">
<h2>+ YENİ HESAP EKLE - USER TOKEN</h2>
<label>Token</label>
<input id="token" placeholder="User Token'ı buraya yapıştır">
<button class="btn" onclick="addAccount('user')">+ Hesap Ekle</button>
<h2 style="margin-top:20px">BAĞLI HESAPLAR</h2>
<div id="accountList">Hesap yok</div>
</div>

<div id="tab-bottoken" class="card hidden">
<h2>+ YENİ BOT TOKEN EKLE</h2>
<label>Bot Token</label>
<input id="botToken" placeholder="BotFather'dan aldığın token">
<button class="btn" onclick="addAccount('bot')">+ Bot Ekle</button>
</div>

<div id="tab-botlar" class="card hidden">
<h2>+ YENİ GÖNDERİM BAŞLAT</h2>
<label>🏷️ Hesap Seç</label>
<select id="selAccount" onchange="loadGuilds()"><option>Önce hesap ekle</option></select>
<label>🎯 Sunucu Seç</label>
<select id="selGuild" onchange="loadChannels()"><option>Önce hesap seç</option></select>
<label>📢 Kanal Seç</label>
<select id="selChannel"></select>
<label>⏱️ Gecikme ms</label>
<input id="delay" type="number" value="1000">
<label>📝 Mesajlar - Her satır 1 mesaj</label>
<textarea id="messages"></textarea>
<label>📁.txt Dosya Yükle</label>
<input type="file" id="file" accept=".txt" onchange="uploadFile()">
<div class="file-info" id="fileInfo"></div>
<button class="btn" onclick="startJob()">▶ Başlat</button>
<button class="btn btn-red" onclick="stopJob()">⏹ Durdur</button>
</div>

<div id="tab-ses" class="card hidden">
<h2>🎙️ SES KANALINA GİR</h2>
<label>Hesap Seç</label>
<select id="selAccountVoice" onchange="loadGuildsVoice()"><option>Önce hesap ekle</option></select>
<label>Sunucu Seç</label>
<select id="selGuildVoice" onchange="loadChannelsVoice()"><option>Önce hesap seç</option></select>
<label>Ses Kanalı Seç</label>
<select id="selChannelVoice"></select>
<button class="btn btn-green" onclick="joinVoice()">▶ Sese Gir</button>
<button class="btn btn-red" onclick="leaveVoice()">⏹ Sesten Çık</button>
</div>

<div id="tab-log" class="card hidden">
<h2>📋 CANLI LOGLAR</h2>
<div class="log" id="logBox"></div>
</div>

</div>
<script>
function showTab(t,el){
  document.querySelectorAll('.card').forEach(c=>c.classList.add('hidden'));
  document.getElementById('tab-'+t).classList.remove('hidden');
  document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
  el.classList.add('active')
}
function log(t){logBox.innerHTML = \`<div class="log-line">[\${new Date().toLocaleTimeString()}] \${t}</div>\` + logBox.innerHTML}
async function addAccount(type){
  let tk = type=='bot'? botToken.value : token.value;
  let res=await fetch('/api/add',{method:'POST',body:JSON.stringify({token:tk,type}),headers:{'Content-Type':'application/json'}});
  let d=await res.json();log(d.msg);load()
}
async function load(){
  let r=await fetch('/api/stats');let d=await r.json();
  sHesap.innerText=d.users; sBot.innerText=d.bots; sToplam.innerText=d.total; sAktif.innerText=d.active; sGonderi.innerText=d.totalSent;
  let opts = d.accountsList.map(a=>\`<option value='\${a.id}'>\${a.username}</option>\`);
  selAccount.innerHTML = opts; selAccountVoice.innerHTML = opts;
  accountList.innerHTML = d.accountsList.map(a=>\`<div class="account-item"><span>\${a.username}</span><span class="badge-type \${a.type}">\${a.type}</span></div>\`).join('');
}
async function loadGuilds(){
  let res = await fetch('/api/guilds?id='+selAccount.value);let d=await res.json();
  selGuild.innerHTML = d.guilds.map(g=>\`<option value='\${g.id}'>\${g.name}</option>\`); loadChannels();
}
async function loadChannels(){
  let res = await fetch('/api/channels?id='+selAccount.value+'&guild='+selGuild.value);let d=await res.json();
  selChannel.innerHTML = d.channels.map(c=>\`<option value='\${c.id}'># \${c.name}</option>\`);
}
async function loadGuildsVoice(){
  let res = await fetch('/api/guilds?id='+selAccountVoice.value);let d=await res.json();
  selGuildVoice.innerHTML = d.guilds.map(g=>\`<option value='\${g.id}'>\${g.name}</option>\`); loadChannelsVoice();
}
async function loadChannelsVoice(){
  let res = await fetch('/api/voicechannels?id='+selAccountVoice.value+'&guild='+selGuildVoice.value);let d=await res.json();
  selChannelVoice.innerHTML = d.channels.map(c=>\`<option value='\${c.id}'>🔊 \${c.name}</option>\`);
}
async function uploadFile(){
  let fd=new FormData();fd.append('file',file.files[0]);
  let r=await fetch('/api/upload',{method:'POST',body:fd});let d=await r.json();
  messages.value=d.text; fileInfo.innerText=\`✅ \${d.lines} mesaj yüklendi\`; log('Dosya yüklendi: '+d.lines+' mesaj')
}
async function startJob(){
  let body={id:selAccount.value,channel:selChannel.value,messages:messages.value.split('\\n').filter(m=>m.trim()),delay:delay.value};
  await fetch('/api/start',{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}});
  log('Gönderim başlatıldı')
}
async function stopJob(){await fetch('/api/stop',{method:'POST',body:JSON.stringify({id:selAccount.value}),headers:{'Content-Type':'application/json'}});log('Gönderim durduruldu')}
async function joinVoice(){
  let body={id:selAccountVoice.value,channel:selChannelVoice.value};
  let res = await fetch('/api/joinvoice',{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}});
  let d=await res.json(); log(d.msg)
}
async function leaveVoice(){
  let body={id:selAccountVoice.value};
  let res = await fetch('/api/leavevoice',{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}});
  let d=await res.json(); log(d.msg)
}
setInterval(load,3000); load();
</script>
</body>
</html>`;

// ROUTES
app.get('/',(req,res)=>res.send(HTML));

async function loadSessions(){
  for(let acc of db.accounts){
    try{
      const client = new Client({intents:[GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildVoiceStates], partials:[Partials.Channel]});
      await client.login(acc.token);
      clients[acc.id] = {client, type:acc.type, username:client.user.tag, job:{running:false}};
    }catch(e){}
  }
}
loadSessions();

app.post('/api/add', async (req,res)=>{
  const {token, type} = req.body;
  try{
    const client = new Client({intents:[GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildVoiceStates], partials:[Partials.Channel]});
    await client.login(token);
    const id = Date.now().toString();
    db.accounts.push({id, token, type});
    clients[id] = {client, type, username:client.user.tag, job:{running:false}};
    saveDB();
    res.json({msg:`✅ Eklendi: ${client.user.tag}`});
  }catch(e){ res.json({msg:`❌ Hata: ${e.message}`}) }
});

app.get('/api/stats',(req,res)=>{
  res.json({
    users: db.accounts.filter(a=>a.type=='user').length,
    bots: db.accounts.filter(a=>a.type=='bot').length,
    total: db.accounts.length,
    active: Object.keys(clients).length,
    totalSent: db.totalSent,
    accountsList: db.accounts.map(a=>({id:a.id,username:clients[a.id]?.username||'Yükleniyor',type:a.type}))
  })
});

app.get('/api/guilds',(req,res)=>{
  const c = clients[req.query.id];
  res.json({guilds: c? c.client.guilds.cache.map(g=>({id:g.id,name:g.name})) : []});
});

app.get('/api/channels',(req,res)=>{
  const c = clients[req.query.id];
  const guild = c.client.guilds.cache.get(req.query.guild);
  res.json({channels: guild.channels.cache.filter(ch=>ch.isTextBased()).map(ch=>({id:ch.id,name:ch.name}))});
});

app.get('/api/voicechannels',(req,res)=>{
  const c = clients[req.query.id];
  const guild = c.client.guilds.cache.get(req.query.guild);
  res.json({channels: guild.channels.cache.filter(ch=>ch.type==2).map(ch=>({id:ch.id,name:ch.name}))});
});

app.post('/api/upload', upload.single('file'), (req,res)=>{
  const text = fs.readFileSync(req.file.path,'utf8');
  const lines = text.split('\n').map(l=>l.trim()).filter(l=>l);
  res.json({text: lines.join('\n'), lines: lines.length});
});

app.post('/api/start',(req,res)=>{
  const {id,channel,messages,delay} = req.body;
  const c = clients[id];
  if(!c) return res.json({error:'Hesap bulunamadı'});
  c.job.running = true; let i=0;
  const loop = async ()=>{
    if(!c.job.running || i>=messages.length) {log('Gönderim bitti'); return;}
    try{
      const ch = await c.client.channels.fetch(channel);
      await ch.sendTyping();
      await ch.send(messages[i]);
      db.totalSent++; saveDB();
      log(`[${i+1}/${messages.length}] Gönderildi`);
      i++;
      setTimeout(loop, parseInt(delay));
    }catch(e){log('Hata: '+e.message); setTimeout(loop,10000)}
  }
  loop();
  res.json({ok:true});
});

app.post('/api/stop',(req,res)=>{
  if(clients[req.body.id]) clients[req.body.id].job.running = false;
  res.json({ok:true});
});

app.post('/api/joinvoice', async (req,res)=>{
  const {id,channel} = req.body;
  const c = clients[id];
  try{
    const ch = await c.client.channels.fetch(channel);
    c.voice = joinVoiceChannel({
      channelId: ch.id,
      guildId: ch.guild.id,
      adapterCreator: ch.guild.voiceAdapterCreator,
      selfDeaf: false,
      selfMute: false
    });
    res.json({msg:'✅ Sese girildi. Durdurana kadar kalır'});
  }catch(e){res.json({msg:'❌ Hata: '+e.message})}
});

app.post('/api/leavevoice', async (req,res)=>{
  const c = clients[req.body.id];
  if(c.voice){ c.voice.destroy(); c.voice=null; res.json({msg:'Sesten çıkıldı'}) }
  else res.json({msg:'Seste değil'})
});

app.listen(process.env.PORT || 3000, ()=>console.log('Wazer Calisiyor'));