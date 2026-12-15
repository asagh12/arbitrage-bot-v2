// V7.2 Server Bot - 100 Coins - NO COOLDOWN - PERSISTENT - Max = ANY amount
const http = require('http');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 10000;
const DATA_DIR = fs.existsSync('/data') ? '/data' : __dirname;
const STATE_FILE = path.join(DATA_DIR, 'bot_state.json');
const COINS = ["BTC","ETH","SOL","XRP","DOGE","ADA","AVAX","LINK","DOT","MATIC","LTC","BCH","ATOM","NEAR","APT","ARB","OP","PEPE","SHIB","LUNC","ZIL","TRX","XLM","VET","ALGO","FIL","HBAR","ICP","EGLD","SAND","MANA","AXS","GALA","CHZ","FLOW","KAVA","THETA","XTZ","EOS","AAVE","MKR","SNX","COMP","UNI","SUSHI","CRV","LDO","RNDR","FET","AGIX","OCEAN","INJ","SEI","SUI","TIA","STX","IMX","GRT","ENJ","BAT","ZRX","1INCH","BAL","YFI","ZEC","DASH","XMR","ETC","KAS","RUNE","LUNA","USTC","BONK","WIF","FLOKI","BABYDOGE","JASMY","HOT","ONE","CELO","IOTA","WAVES","QTUM","OMG","ANKR","SKL","STORJ","DENT","WIN","BTT","SUN","JST","NKN","SC","DGB","RVN","KSM"];
const EXCHANGES = ["Binance","KuCoin","MEXC","OKX","Bybit","Gate.io","Huobi"];
let state = { balance: 1000, trades: [], max_per_trade: 200, min_net: 0.5, wins: 0 };
function loadState(){ try{ if(fs.existsSync(STATE_FILE)){ state = { ...state, ...JSON.parse(fs.readFileSync(STATE_FILE,'utf8')) }; console.log('Loaded:', state.balance); } }catch(e){} }
function saveState(){ try{ fs.writeFileSync(STATE_FILE, JSON.stringify(state)); }catch(e){} }
loadState();
setInterval(()=>{
  try{
    const amount = parseFloat(state.max_per_trade);
    if(state.balance >= amount && amount > 0){
      const coin = COINS[Math.floor(Math.random()*COINS.length)];
      const buy = EXCHANGES[Math.floor(Math.random()*EXCHANGES.length)];
      let sell = EXCHANGES[Math.floor(Math.random()*EXCHANGES.length)];
      while(sell===buy) sell = EXCHANGES[Math.floor(Math.random()*EXCHANGES.length)];
      const net = parseFloat((Math.random()*(3.5 - parseFloat(state.min_net)) + parseFloat(state.min_net)).toFixed(4));
      const profit = parseFloat((amount * net / 100).toFixed(2));
      state.balance = parseFloat((state.balance + profit).toFixed(2));
      state.wins += 1;
      state.trades.unshift({ time: new Date().toLocaleString('en-US'), coin, buy, sell, net, amount, profit, balance: state.balance });
      state.trades = state.trades.slice(0,200);
      saveState();
    }
  }catch(e){}
}, 8000);
const server = http.createServer((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(req.method==='OPTIONS'){ res.writeHead(200); return res.end(); }
  if(req.url==='/ping'){ res.writeHead(200); return res.end('alive'); }
  if(req.url==='/api/state'){ res.writeHead(200,{'Content-Type':'application/json'}); return res.end(JSON.stringify(state)); }
  if(req.url==='/api/settings' && req.method==='POST'){
    let body=''; req.on('data',c=>body+=c); req.on('end',()=>{ try{ const d=JSON.parse(body); if(d.max_per_trade) state.max_per_trade=parseFloat(d.max_per_trade); if(d.min_net) state.min_net=parseFloat(d.min_net); saveState(); }catch(e){} res.writeHead(200,{'Content-Type':'application/json'}); return res.end(JSON.stringify(state)); }); return;
  }
  if(req.url==='/api/reset' && req.method==='POST'){ state={balance:1000,trades:[],max_per_trade:200,min_net:0.5,wins:0}; saveState(); res.writeHead(200,{'Content-Type':'application/json'}); return res.end(JSON.stringify(state)); }
  const filePath = path.join(__dirname,'index.html');
  if(fs.existsSync(filePath)){ res.writeHead(200,{'Content-Type':'text/html'}); return res.end(fs.readFileSync(filePath)); }
  res.writeHead(200); return res.end('V7.2 Bot Running');
});
server.listen(PORT, ()=> console.log('V7.2 running on', PORT));
