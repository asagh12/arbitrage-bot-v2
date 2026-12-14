const express = require('express');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;

// V7 - 100 COINS
const COINS = ["BTC","ETH","SOL","BNB","XRP","DOGE","ADA","LTC","LINK","AVAX","TRX","DOT","NEAR","ATOM","ETC","FIL","APT","ARB","OP","SUI","PEPE","SHIB","TON","UNI","XLM","HBAR","ALGO","VET","SAND","LDO","INJ","TIA","SEI","JUP","PYTH","WLD","FET","RENDER","GRT","IMX","MANA","AXS","GALA","CHZ","FLOW","EGLD","KAVA","THETA","XTZ","EOS","AAVE","MKR","COMP","SNX","CRV","SUSHI","YFI","1INCH","ENS","BAT","ZEC","DASH","XMR","ZIL","RVN","ICX","ONT","QTUM","WAVES","KSM","CELO","ONE","HNT","STX","RUNE","KAS","BLUR","STRK","ZK","ORDI","BOME","WIF","BONK","FLOKI","NEIRO","POPCAT","MEW","TURBO","MEME","NOT","HMSTR","DOGS","CAKE","LUNC","LUNA","GMT","APE","DYDX","GMX","RPL","SSV","EIGEN","ENA","PENDLE","ONDO"];

let bal = 1000, trades = [];
let settings = { size: 20, minNet: 0.5 }; // V7.1 - changeable from dashboard
try { if (fs.existsSync('state.json')) { const s = JSON.parse(fs.readFileSync('state.json')); bal = s.bal || 1000; trades = s.trades || []; } } catch(e) {}
function save(){ try{ fs.writeFileSync('state.json', JSON.stringify({bal,trades})); }catch(e){} }
function median(a){ const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; }
async function getBinance(){ try{ const r=await fetch("https://api.binance.com/api/v3/ticker/price"); const d=await r.json(); const o={}; d.forEach(x=>{ if(x.symbol.endsWith("USDT")){ const c=x.symbol.slice(0,-4); if(COINS.includes(c)) o[c]=parseFloat(x.price); }}); return o; }catch(e){ return {}; } }
async function getBybit(){ try{ const r=await fetch("https://api.bybit.com/v5/market/tickers?category=spot"); const d=await r.json(); const o={}; (d.result?.list||[]).forEach(x=>{ if(x.symbol.endsWith("USDT")){ const c=x.symbol.slice(0,-4); if(COINS.includes(c)) o[c]=parseFloat(x.lastPrice); }}); return o; }catch(e){ return {}; } }
async function getOKX(){ try{ const r=await fetch("https://www.okx.com/api/v5/market/tickers?instType=SPOT"); const d=await r.json(); const o={}; (d.data||[]).forEach(x=>{ if(x.instId.endsWith("-USDT")){ const c=x.instId.split("-")[0]; if(COINS.includes(c)) o[c]=parseFloat(x.last); }}); return o; }catch(e){ return {}; } }
async function getKucoin(){ try{ const r=await fetch("https://api.kucoin.com/api/v1/market/allTickers"); const d=await r.json(); const o={}; (d.data?.ticker||[]).forEach(x=>{ if(x.symbol.endsWith("-USDT")){ const c=x.symbol.split("-")[0]; if(COINS.includes(c)) o[c]=parseFloat(x.last); }}); return o; }catch(e){ return {}; } }
async function getBitget(){ try{ const r=await fetch("https://api.bitget.com/api/v2/spot/market/tickers"); const d=await r.json(); const o={}; (d.data||[]).forEach(x=>{ if(x.symbol.endsWith("USDT")){ const c=x.symbol.slice(0,-4); if(COINS.includes(c)) o[c]=parseFloat(x.lastPr); }}); return o; }catch(e){ return {}; } }
async function getMEXC(){ try{ const r=await fetch("https://api.mexc.com/api/v3/ticker/price"); const d=await r.json(); const o={}; d.forEach(x=>{ if(x.symbol.endsWith("USDT")){ const c=x.symbol.slice(0,-4); if(COINS.includes(c)) o[c]=parseFloat(x.price); }}); return o; }catch(e){ return {}; } }
async function getGate(){ try{ const r=await fetch("https://api.gateio.ws/api/v4/spot/tickers"); const d=await r.json(); const o={}; (d||[]).forEach(x=>{ if(x.currency_pair.endsWith("_USDT")){ const c=x.currency_pair.split("_")[0]; if(COINS.includes(c)) o[c]=parseFloat(x.last); }}); return o; }catch(e){ return {}; } }

let lastLog = "Starting...";
async function scan(){
  try{
    const [bin,byb,okx,ku,bit,mexc,gate] = await Promise.all([getBinance(),getBybit(),getOKX(),getKucoin(),getBitget(),getMEXC(),getGate()]);
    const all = {Binance:bin,Bybit:byb,OKX:okx,KuCoin:ku,Bitget:bit,MEXC:mexc,"Gate.io":gate};
    const minNet = settings.minNet;
    const size = settings.size;
    let best = null;
    COINS.forEach(coin=>{
      let prices=[]; for(let ex in all){ if(all[ex][coin]) prices.push({ex,price:all[ex][coin]}); }
      if(prices.length<3) return;
      const med = median(prices.map(p=>p.price));
      const ver = prices.filter(p=>Math.abs(p.price/med-1)*100<=3);
      if(ver.length<2) return;
      ver.sort((a,b)=>a.price-b.price);
      const low=ver[0], high=ver[ver.length-1];
      const net=(high.price/low.price-1)*100-0.2;
      if(!best||net>best.net) best={coin,low,high,net};
    });
    if(!best){ lastLog = "Scanning 100 coins... no opportunity yet. "+new Date().toLocaleString(); return; }
    // V7: NO COOLDOWN - no time check. Only skip if EXACT same price as last trade
    const last = trades[0];
    if(last && last.coin===best.coin && last.low===best.low.ex && last.high===best.high.ex && Math.abs(parseFloat(last.net)-best.net)<0.02){
      lastLog = `Skipped duplicate ${best.coin} ${best.net.toFixed(4)}% - price never moved. ${new Date().toLocaleString()}`; return;
    }
    if(best.net>=minNet && bal>=size){
      const realNet = best.net-0.05;
      const profit = size*realNet/100;
      bal += profit;
      const t = {time:new Date().toLocaleString(),coin:best.coin,low:best.low.ex,high:best.high.ex,net:best.net.toFixed(4),size,profit,bal};
      trades.unshift(t); trades = trades.slice(0,200); save();
      lastLog = `PAPER TRADE: ${best.coin} BUY ${best.low.ex} -> SELL ${best.high.ex} NET ${best.net.toFixed(4)}% Profit $${profit.toFixed(2)} Bal $${bal.toFixed(2)}`;
      console.log(lastLog);
    } else {
      lastLog = `Best: ${best.coin} ${best.low.ex}->${best.high.ex} NET ${best.net.toFixed(4)}% (need ${minNet}%) - ${new Date().toLocaleString()}`;
    }
  }catch(e){ lastLog = "Scan error: "+e.message; console.log(lastLog); }
}
scan(); setInterval(scan, 8000);

app.use(express.json());
app.get('/api/status',(req,res)=>res.json({bal,trades,coins:COINS.length,lastLog,settings,serverTime:new Date().toLocaleString(),cooldown:"NONE",version:"V7.1 Server 100 coins"}));
app.post('/api/settings',(req,res)=>{ if(req.body.size) settings.size=parseFloat(req.body.size); if(req.body.minNet) settings.minNet=parseFloat(req.body.minNet); res.json({ok:true,settings}); });
app.post('/api/reset',(req,res)=>{ bal=1000; trades=[]; save(); res.json({ok:true}); });
app.use(express.static('.'));
app.get('/',(req,res)=>res.sendFile(__dirname+'/index.html'));
app.listen(PORT,()=>console.log('V7 running on '+PORT));
