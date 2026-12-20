const games=[
  ["🎱","Bingo","Bingo"],["✈️","Aviator Demo","Aviator"],["💎","Mines Demo","Mines"],
  ["🪙","Coin Flip","Coin Flip"],["🎡","Lucky Wheel","Wheel"],["🔺","Plinko","Plinko"],
  ["🎲","Dice","Dice"],["🍉","Fruit Game","Fruit"],["🃏","Memory Cards","Memory"],
  ["🧩","Puzzle Match","Puzzle"],["🐍","Snake","Snake"],["🚀","Space Runner","Runner"],
  ["🏆","Quick Quiz","Quiz"]
];
const words={
am:{welcome:"እንኳን ወደ PEPO GAMES በደህና መጡ",subtitle:"13 አዝናኝ ጨዋታዎች በአንድ ቦታ",play:"ጨዋታ ጀምር",wallet:"Wallet",balance:"የእርስዎ ነጥብ",demo:"Demo Points",bonus:"የመጀመሪያ ቦነስ",once:"Demo points ብቻ",allgames:"ሁሉም ጨዋታዎች",account:"ACCOUNT",walletTitle:"የነጥብ ቦርሳ",walletDesc:"ይህ የሙከራ ቦርሳ ነው። ነጥቦቹ ገንዘብ አይደሉም።",profileDesc:"የእንግዳ መገለጫ",footer:"ለመዝናናት ብቻ • እውነተኛ ገንዘብ የለም",open:"ክፈት",opened:"የሙከራ ጨዋታ ተከፍቷል። በቅርቡ ይመጣል።"},
om:{welcome:"BAGA GARA PEPO GAMES NAGAAN DHUFTAN",subtitle:"Taphoota bashannanaa 13 bakka tokkotti",play:"Tapha jalqabi",wallet:"Wallet",balance:"Qabxii kee",demo:"Demo Points",bonus:"Bonus jalqabaa",once:"Demo points qofa",allgames:"Taphoota hunda",account:"HERREGA",walletTitle:"Wallet qabxii",walletDesc:"Kun wallet yaalii ti. Qabxiileen kun maallaqa dhugaa miti.",profileDesc:"Profile keessummaa",footer:"Bashannanaaf qofa • Maallaqni dhugaa hin jiru",open:"Bani",opened:"Taphaan yaalii banameera. Yeroo dhiyootti guutummaatti ni dhufa."},
en:{welcome:"WELCOME TO PEPO GAMES",subtitle:"13 fun games in one place",play:"Start Playing",wallet:"Wallet",balance:"Your Points",demo:"Demo Points",bonus:"Welcome Bonus",once:"Demo points only",allgames:"All Games",account:"ACCOUNT",walletTitle:"Points Wallet",walletDesc:"This is a demo wallet. Points are not real money.",profileDesc:"Guest profile",footer:"For entertainment only • No real money",open:"Open",opened:"Demo game opened. Full game experience coming soon."}
};
let balance=20;
const grid=document.getElementById("game-grid");
function lang(){return document.getElementById("language").value}
function renderGames(){const t=words[lang()];grid.innerHTML=games.map((g,i)=>`<article class="game-card"><div><div class="game-icon">${g[0]}</div><h3>${i+1}. ${g[1]}</h3><p>PEPO GAMES • Demo</p></div><button data-game="${i}">${t.open}</button></article>`).join("");}
function setLanguage(){const t=words[lang()];document.querySelectorAll("[data-i18n]").forEach(el=>{const k=el.dataset.i18n;if(t[k])el.textContent=t[k]});renderGames();}
document.getElementById("language").addEventListener("change",setLanguage);
grid.addEventListener("click",e=>{const b=e.target.closest("button[data-game]");if(!b)return;const t=words[lang()];const g=games[Number(b.dataset.game)];showToast(`${g[1]} — ${t.opened}`);});
function showToast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>el.classList.remove("show"),2600);}
document.getElementById("balance").textContent=balance;
document.getElementById("wallet-balance").textContent=balance;
setLanguage();