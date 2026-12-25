// Рисует котика. Цвет зависит от id игрока.
const FUR=['#ff9f43','#8395a7','#f7f1e3','#576574','#ff9ff3','#54a0ff','#1dd1a1','#feca57'];
function drawCat(c,x,y,s,id,t,v){
  let h=0;for(const ch of id)h=(h*31+ch.charCodeAt(0))>>>0;
  const fur=FUR[h%FUR.length],jump=v>0.05?Math.abs(Math.sin(t/80))*v*14:0;
  c.save();c.translate(x,y-jump*s);c.scale(s,s);
  c.strokeStyle=c.fillStyle=fur;c.lineCap='round';c.lineWidth=7;
  c.beginPath();c.moveTo(-22,0);c.quadraticCurveTo(-42,-4,-36,-26+Math.sin(t/150)*5);c.stroke();
  const step=v>0.05?Math.sin(t/60)*7:0;
  [-16,-6,8,18].forEach((lx,i)=>{c.beginPath();c.moveTo(lx,6);c.lineTo(lx+(i%2?step:-step),22);c.stroke();});
  c.beginPath();c.ellipse(0,0,26,15,0,0,7);c.fill();
  c.beginPath();c.arc(22,-14,16,0,7);c.fill();
  [[9,-22,12,-40,21,-28],[25,-29,35,-40,36,-21]].forEach(p=>{c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[2],p[3]);c.lineTo(p[4],p[5]);c.fill();});
  c.fillStyle='#222f3e';
  [17,29].forEach(ex=>{c.beginPath();c.arc(ex,-16,2.8,0,7);c.fill();});
  c.beginPath();c.ellipse(23,-8,3+v*3,1.5+v*6,0,0,7);c.fill(); // рот открывается от крика
  c.restore();
}
