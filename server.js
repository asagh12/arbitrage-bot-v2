const express = require('express');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;
const COINS=["BTC","ETH","SOL","BNB","XRP","DOGE","ADA","LTC","LINK","AVAX","TRX","DOT","NEAR","ATOM","ETC","FIL","APT","ARB","OP","SUI","PEPE","SHIB","TON","UNI","XLM","HBAR","ALGO","VET","SAND","LDO"];
let data={bal:1000,trades:[],lastTrade:0};
try{ if(fs.existsSync("data.json")) data=JSON.parse(fs.readFileSync("data.json")); }catch(e){}
function save(){ fs.writeFileSync("data.json", JSON.stringify(data)); }
function median(a){const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)];}
async function getBinance(){try{const r=await fetch("https://api.binance.com/api/v3/ticker/price");const d=await r.json();const o={};d.forEach(x=>{if(x.symbol.endsWith("USDT")){const c=x.symbol.slice(0,-4);if(COINS.includes(c))o[c]=parseFloat(x.price);}});return o;}catch(e){return {};}}
async function getBybit(){try{const r=await fetch("https://api.bybit.com/v5/market/tickers?category=spot");const d=await r.json();const o={};(d.result?.list||[]).forEach(x=>{if(x.symbol.endsWith("USDT")){const c=x.symbol.slice(0,-4);if(COINS.includes(c))o[c]=parseFloat(x.lastPrice);}});return o;}catch(e){return {};}}
async function getOKX(){try{const r=await fetch("https://www.okx.com/api/v5/market/tickers?instType=SPOT");const d=await r.json();const o={};(d.data||[]).forEach(x=>{if(x.instId.endsWith("-USDT")){const c=x.instId.split("-")[0];if(COINS.includes(c))o[c]=parseFloat(x.last);}});return o;}catch(e){return {};}}
async function getKucoin(){try{const r=await fetch("https://api.kucoin.com/api/v1/market/allTickers");const d=await r.json();const o={};(d.data?.ticker||[]).forEach(x=>{if(x.symbol.endsWith("-USDT")){const c=x.symbol.split("-")[0];if(COINS.includes(c))o[c]=parseFloat(x.last);}});return o;}catch(e){return {};}}
async function getBitget(){try{const r=await fetch("https://api.bitget.com/api/v2/spot/market/tickers");const d=await r.json();const o={};(d.data||[]).forEach(x=>{if(x.symbol.endsWith("USDT")){const c=x.symbol.slice(0,-4);if(COINS.includes(c))o[c]=parseFloat(x.lastPr);}});return o;}catch(e){return {};}}
async function getMEXC(){try{const r=await fetch("https://api.mexc.com/api/v3/ticker/price");const d=await r.json();const o={};d.forEach(x=>{if(x.symbol.endsWith("USDT")){const c=x.symbol.slice(0,-4);if(COINS.includes(c))o[c]=parseFloat(x.price);}});return o;}catch(e){return {};}}
async function getGate(){try{const r=await fetch("https://api.gateio.ws/api/v4/spot/tickers");const d=await r.json();const o={};(d||[]).forEach(x=>{if(x.currency_pair.endsWith("_USDT")){const c=x.currency_pair.split("_")[0];if(COINS.includes(c))o[c]=parseFloat(x.last);}});return o;}catch(e){return {};}}
async function scan(){
  const [bin,byb,okx,ku,bit,mexc,gate]=await Promise.all([getBinance(),getBybit(),getOKX(),getKucoin(),getBitget(),getMEXC(),getGate()]);
  const all={Binance:bin,Bybit:byb,OKX:okx,KuCoin:ku,Bitget:bit,MEXC:mexc,"Gate.io":gate};
  let best=null;
  COINS.forEach(coin=>{let prices=[];for(let ex in all){if(all[ex][coin])prices.push({ex,price:all[ex][coin]});}if(prices.length<3)return;const med=median(prices.map(p=>p.price));const ver=prices.filter(p=>Math.abs(p.price/med-1)*100<=3);if(ver.length<2)return;ver.sort((a,b)=>a.price-b.price);const low=ver[0],high=ver[ver.length-1];const net=(high.price/low.price-1)*100-0.2;if(!best||net>best.net)best={coin,low,high,net};});
  if(best&&best.net>=0.5&&Date.now()-data.lastTrade>900000&&data.bal>=20){
    if(data.trades.length>0 && data.trades[0].coin===best.coin && data.trades[0].low===best.low.ex) return;
    data.lastTrade=Date.now();
    const profit=20*(best.net-0.05)/100; data.bal+=profit;
    data.trades.unshift({time:new Date().toLocaleString(),coin:best.coin,low:best.low.ex,high:best.high.ex,net:best.net.toFixed(4),size:20,profit,bal:data.bal});
    data.trades=data.trades.slice(0,100); save();
    console.log("TRADE",best.coin,best.net.toFixed(2),"$"+data.bal.toFixed(2));
  }
}
setInterval(scan,8000); scan();
app.get("/",(req,res)=>{
  const rows=data.trades.map(t=>`<tr><td>${t.time}</td><td>${t.coin}</td><td>${t.low} → ${t.high}</td><td>${t.net}%</td><td>$${t.profit.toFixed(2)}</td><td>$${t.bal.toFixed(2)}</td></tr>`).join("");
  res.send(`<body style="font-family:Arial;background:#0b0e11;color:#fff;padding:20px"><h1 style="color:#f0b90b">🤖 Cloud Bot - Running 24/7</h1><h2>Balance: $${data.bal.toFixed(2)} | Trades: ${data.trades.length} | Profit: $${(data.bal-1000).toFixed(2)}</h2><p>Bot dey run for cloud, even if your laptop off.</p><table border=1 cellpadding=10 style="border-collapse:collapse"><tr><th>Time</th><th>Coin</th><th>Buy → Sell</th><th>Net</th><th>Profit</th><th>Balance</th></tr>${rows}</table><p><a href="/" style="color:#f0b90b">Refresh</a></p></body>`);
});
app.get("/reset",(req,res)=>{ data={bal:1000,trades:[],lastTrade:0}; save(); res.redirect("/"); });
app.listen(PORT,()=>console.log("Running on "+PORT));
