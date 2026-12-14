'use strict';
// A single-player neighbourhood. Everything runs on the save's clock: neither
// landlords nor rival channels advance when the browser is closed.
const City=(()=>{
 const day=1440,term=day*3,rent=12;
 const homes={
  rent:{name:'Съёмная квартира',price:0,boost:0},
  flat:{name:'Квартира у парка',price:120,boost:5},
  loft:{name:'Лофт на крыше',price:360,boost:12}
 };
 const start=minutes=>({id:'rent',next:minutes+term,debt:0});
 // v3 saves predate housing. Render a first full term but don't stamp it
 // into the file on load; only advancing the game starts the new contract.
 const home=s=>s.home??start(s.needs.minutes);
 const valid=h=>h&&Object.hasOwn(homes,h.id)&&typeof h.id==='string'&&
  (h.id==='rent'?Number.isSafeInteger(h.next)&&h.next>0&&Number.isSafeInteger(h.debt)&&
   h.debt>=0&&h.debt<=Number.MAX_SAFE_INTEGER/60&&h.debt%rent===0:h.next===null&&h.debt===0);
 const boost=s=>homes[home(s).id].boost;
 const ledger=(s,id,price,at)=>{
  s.cash-=price;
  s.spending.push({id,price,at,gameDay:Math.floor(s.needs.minutes/day)+1});
 };
 function advance(s,previousMinute,at){
  const minute=s.needs.minutes;
  if(s.needs.over||minute<=previousMinute)return;
  // No retroactive rent on a migration. Bill *after* awarding the shift,
  // once per due term, with O(1) handling for long multi-day actions.
  const h=s.home??=start(previousMinute);
  if(h.id!=='rent'||minute<h.next)return;
  const count=1+Math.floor((minute-h.next)/term);
  const due=count*rent,paid=Math.min(due,Math.floor(s.cash/rent)*rent);
  if(paid)ledger(s,'rent',paid,at);
  h.next+=count*term;
  h.debt+=due-paid;
  // Prior arrears never consume a later paycheck automatically.
  return {paid,deferred:due-paid};
 }
 function quote(s,id){
  const h=home(s);
  if(!Object.hasOwn(homes,id)||typeof id!=='string')return null;
  const credit=homes[h.id].price;
  const price=homes[id].price-credit;
  if(price<=0)return null;
  return {id,price,credit,debt:h.debt,total:price+h.debt};
 }
 // Explicitly settling debt or buying is one user-confirmed transaction.
 // The quoted cost must still match. Any credit is applied to the price
 // rather than being minted into the wallet as sale income.
 function purchase(s,id,expected,at){
  if(s.needs.over)return false;
  const q=quote(s,id);
  if(!q||q.total!==expected||s.cash<q.total)return false;
  if(q.debt)ledger(s,'rent',q.debt,at);
  ledger(s,id,q.price,at);
  s.home={id,next:null,debt:0};
  return true;
 }
 function settleDebt(s,expected,at){
  const h=home(s);
  if(s.needs.over||!h.debt||expected!==h.debt||s.cash<expected)return false;
  ledger(s,'rent',expected,at);
  h.debt=0;
  return true;
 }
 // Original fictional names and motifs; no scraped/live creator data. Scores
 // grow a little each in-game day for the first 20 days and stay reachable.
 const rivals=[
  ['Мистер Квест','Челленджи','cash',5000],
  ['Картон А5','Эксперименты','draft',3200],
  ['ПиуПиу Пай','Летсплеи','headset',2100],
  ['Разборочный цех','Гаджеты','gpu',1450],
  ['Доктор Шортс','Фокусы','clip',980],
  ['Две капли кода','Разработка','cpu',770],
  ['Колёсный суп','Автошоу','care-soup',580],
  ['Лама в наушниках','Музыка','music',435],
  ['Синий чемодан','Путешествия','cover',330],
  ['Марафон багов','Спидраны','game-disc',250],
  ['Барон Раздач','Розыгрыши','cash',185],
  ['Кот на проводе','Стримы','broadcast-mic',140],
  ['Мастер сотки','Финансы','revenue',100],
  ['Дед на ультрах','Железо','tower',80],
  ['Ночная утка','Хорроры','lamp',64],
  ['Режиссёр чая','Короткометражки','care-tea',50],
  ['Лимонад TV','Реакции','care-lemon',39],
  ['Клавиша Ё','Обзоры игр','keyboard',29],
  ['Бутер FM','Кулинария','care-burger',21],
  ['Ровно в полночь','Подкасты','clock',15],
  ['Дворовый квест','Влоги','camera',10],
  ['Мышь без ковра','Прохождения','mouse',6],
  ['Стартовый пакет','Первые эфиры','chat',3]
 ];
 const count=rivals.length+1;
 function board(s){
  const days=Math.min(20,Math.floor(s.needs.minutes/day));
  const rows=rivals.map(([name,genre,icon,score],index)=>({
   name,genre,icon,index,subs:score+Math.floor(score*days/100)
  }));
  // The incumbent keeps a tied spot. The chip and the leaderboard both
  // count the *one more* subscriber needed to get ahead.
  const rank=1+rows.filter(r=>r.subs>=s.subs).length;
  rows.splice(rank-1,0,{player:true,subs:s.subs});
  const ahead=rows[rank-2],gap=ahead?ahead.subs-s.subs+1:0;
  return {rank,rows,gap,ahead};
 }
 return {day,term,rent,homes,start,home,valid,boost,advance,quote,purchase,settleDebt,count,board};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=City;
