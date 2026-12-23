// Carte che volano sopra il tavolo della TV, per i giochi che usano le carte napoletane.
import { ACCEL } from './dati.js';
export const MANI = [-190, 690]; // le mani del mazziere, viste dal campo
export function creaVoli({ w, h, dorso, faccia }) {
  const posa = (x, y, s = 1, rz = 0, ry = 0) => `translate(${x - w / 2}px,${y - h / 2}px) scale(${s}) rotate(${rz}deg) rotateY(${ry}deg)`;
  const carta = (box, c) => {
    const d = document.createElement('div');
    d.className = 'mm-vola';
    d.style.width = w + 'px'; d.style.height = h + 'px';
    d.innerHTML = `<img class="retro" src="${dorso}" alt=""><img class="fronte" src="${c ? faccia(c) : dorso}" alt="">`;
    box.appendChild(d);
    return d;
  };
  // centro e scala di un elemento, in unità del campo
  const dove = (e, box) => {
    let x = e.offsetWidth / 2, y = e.offsetHeight / 2;
    for (let n = e; n && n !== box; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, k: e.offsetWidth / w };
  };
  const anima = (d, pose, dur, S, easing, fine) => {
    const kr = (S.cfg.ritmo || 1) * ACCEL;
    let fatto = false;
    const chiudi = () => { if (!fatto) { fatto = true; d.remove(); fine?.(); } };
    d.style.transform = pose[pose.length - 1].transform;
    d.animate(pose, { duration: dur / kr, easing, fill: 'forwards' }).onfinish = chiudi;
    setTimeout(chiudi, dur / kr + 200);
  };
  return { posa, carta, dove, anima };
}
