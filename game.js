"use strict";
const tg = window.Telegram?.WebApp;
const params = new URLSearchParams(location.search);
const ticket = params.get("round");
const zones = ticket ? params.get("zones") : "210120201012";
const pet = document.querySelector("#pet");
const face = document.querySelector("#face");
const track = document.querySelector("#track");
const hint = document.querySelector("footer");
tg?.ready();
tg?.expand();
tg?.disableVerticalSwipes?.();

let pointer, last, sampled, score = 0, done = false;
const trace = [];
function finish(result) {
  done = true;
  window.flarikSound?.finish(result);
  face.src = result > 0 ? "happy.webp" : "angry.webp";
  hint.textContent = result > 0 ? "Фларик в восторге!" :
    result < 0 ? "Фларик устал от щекотки" : "Фларик решил отдохнуть";
  if (!ticket) {
    hint.textContent += " · Ещё раз ↻";
    hint.onclick = () => location.reload();
    return;
  }
  setTimeout(() => {
    if (!tg || tg.platform === "unknown") {
      hint.textContent = "Открой игру через кнопку в боте";
      return;
    }
    tg.sendData(JSON.stringify([ticket, btoa(String.fromCharCode(...trace))]));
  }, 1100);
}

function sample(event, start) {
  const now = performance.now();
  if (!start && now - sampled < 60) return;
  const rect = pet.getBoundingClientRect();
  const x = Math.round((event.clientX - rect.left) / rect.width * 240);
  const y = Math.round((event.clientY - rect.top) / rect.height * 240);
  if (x < 40 || x >= 200 || y < 30 || y >= 210) {
    last = null;
    hint.textContent = "Погладь ближе к середине";
    return;
  }
  if (last && x === last.x && y === last.y) return;
  sampled = now;
  // Zero before y marks a new stroke. Only movement counts.
  trace.push(x);
  if (!last) trace.push(0);
  trace.push(y);
  const previous = last;
  last = {x,y};
  if (previous) {
    const distance = Math.hypot(x - previous.x, y - previous.y);
    const zone = Number(zones[Math.floor((y-30)/45)*3 + Math.floor((x-40)*3/160)]) - 1;
    if (distance >= 2 && distance <= 46) {
      score += zone;
      window.flarikSound?.stroke(zone, score);
      track.style.setProperty("--level", (60-score)/1.2 + "%");
      track.setAttribute("aria-valuenow", score);
      hint.textContent = zone > 0 ? "Мур-р-р… Ещё здесь!" : zone < 0 ? "Щекотно! Попробуй в другом месте" : "Поищи любимое место";
      if (zone) {
        face.src = zone > 0 ? "happy.webp" : "angry.webp";
        face.classList.toggle("sad", zone < 0);
        if (trace.length % 6 === 0) {
          const mark = document.createElement("em");
          mark.textContent = zone > 0 ? "♥" : "×";
          mark.style.left = event.clientX - 10 + "px";
          mark.style.top = event.clientY - 37 + "px";
          document.body.append(mark);
          mark.onanimationend = () => mark.remove();
        }
      }
    }
  }
  if (Math.abs(score) === 60) finish(score);
  else if (trace.length >= 2800) finish(0);
}
pet.onpointerdown = event => {
  if (done || pointer !== undefined || !event.isPrimary) return;
  window.flarikSound?.unlock();
  pointer = event.pointerId;
  pet.setPointerCapture(pointer);
  last = null;
  sample(event,true);
};
pet.onpointermove = event => {
  if (!done && pointer === event.pointerId) sample(event,false);
};
pet.onlostpointercapture = event => {
  if (event.pointerId === pointer) pointer = undefined;
};
