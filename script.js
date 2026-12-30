// aura gradient lab by SWC
const el = sel => document.querySelector(sel);
const els = sel => Array.from(document.querySelectorAll(sel));

const state = {
  type: 'linear',
  angle: 135,
  stops: [
    { color: '#7b6cff', pos: 0 },
    { color: '#38bdf8', pos: 100 }
  ],
  glow: 45,
  radius: 35,
  presets: {}
};

function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }

function renderStopsUI(){
  const wrap = el('#stops');
  wrap.innerHTML = '';
  state.stops.forEach((s, i) => {
    const row = document.createElement('div');
    row.className = 'stop-row';
    row.innerHTML = `
      <input type="color" value="${s.color}" data-idx="${i}" data-field="color"/>
      <input type="range" min="0" max="100" value="${s.pos}" data-idx="${i}" data-field="pos"/>
      <input type="number" min="0" max="100" value="${s.pos}" data-idx="${i}" data-field="pos-num"/>
      <button class="remove" data-idx="${i}" title="Remove">×</button>
    `;
    wrap.appendChild(row);
  });
}

function buildGradient(){
  const sorted = [...state.stops].sort((a,b) => a.pos - b.pos);
  const stopsStr = sorted.map(s => `${s.color} ${s.pos}%`).join(', ');
  if(state.type === 'linear'){
    return `linear-gradient(${state.angle}deg, ${stopsStr})`;
  } else {
    return `radial-gradient(circle at 50% 50%, ${stopsStr})`;
  }
}

function makeGlowShadow(intensity, radius){
  const i = intensity / 100;
  const r = clamp(radius, 5, 120);
  const base = Math.round(10 + i * 20);
  const blur = Math.round(r + i * 30);
  const spread = Math.round(2 + i * 8);
  const colorA = 'rgba(137,180,255,0.35)';
  const colorB = 'rgba(56,189,248,0.28)';
  return `0 0 ${blur}px ${spread}px ${colorA}, 0 0 ${Math.round(blur*1.4)}px ${Math.round(spread*0.5)}px ${colorB}`;
}

function updatePreview(){
  const grad = buildGradient();
  el('#canvas').style.background = grad;

  const shadow = makeGlowShadow(state.glow, state.radius);
  els('.demo-card, .cta, .chip').forEach(n => n.style.boxShadow = shadow);
  els('.glow-text').forEach(n => n.style.textShadow = '0 0 10px rgba(255,255,255,0.2), 0 0 20px rgba(137,180,255,0.25), 0 0 40px rgba(137,180,255,0.15)');

  const css = `/* Background gradient */\nbackground: ${grad};\n\n/* Glow shadow example */\nbox-shadow: ${shadow};`;
  el('#css-output').textContent = css;
}

function syncLabels(){
  el('#angle-value').textContent = `${state.angle}°`;
  el('#glow-value').textContent = `${state.glow}`;
  el('#radius-value').textContent = `${state.radius}`;
  el('#angle-row').style.display = state.type === 'linear' ? 'grid' : 'none';
}

function attachHandlers(){
  el('#grad-type').addEventListener('change', e => { state.type = e.target.value; syncLabels(); updatePreview(); });

  el('#angle').addEventListener('input', e => { state.angle = Number(e.target.value); syncLabels(); updatePreview(); });

  el('#add-stop').addEventListener('click', () => {
    if(state.stops.length >= 5) { alert('Max five stops'); return; }
    const last = state.stops[state.stops.length - 1];
    const nextPos = clamp(last.pos - 10, 0, 100);
    state.stops.splice(state.stops.length - 1, 0, { color: '#ffffff', pos: nextPos });
    renderStopsUI();
    bindDynamicStopHandlers();
    updatePreview();
  });

  el('#copy-css').addEventListener('click', async () => {
    const text = el('#css-output').textContent;
    try{
      await navigator.clipboard.writeText(text);
      flash('CSS copied');
    }catch{
      prompt('Copy the CSS', text);
    }
  });

  el('#randomise').addEventListener('click', () => {
    randomise();
    renderStopsUI();
    bindDynamicStopHandlers();
    syncLabels();
    updatePreview();
  });

  el('#save-preset').addEventListener('click', () => {
    const name = el('#preset-name').value.trim();
    if(!name){ flash('Name needed'); return; }
    const data = JSON.stringify(state);
    localStorage.setItem(`preset:${name}`, data);
    flash('Saved');
    loadPresetList();
  });
}

function bindDynamicStopHandlers(){
  els('#stops input').forEach(input => {
    input.addEventListener('input', e => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      if(field === 'color'){
        state.stops[idx].color = e.target.value;
      } else if(field === 'pos'){
        const v = clamp(Number(e.target.value), 0, 100);
        state.stops[idx].pos = v;
        // sync number input in same row
        e.target.parentElement.querySelector('input[type="number"]').value = v;
      } else if(field === 'pos-num'){
        const v = clamp(Number(e.target.value), 0, 100);
        state.stops[idx].pos = v;
        // sync range
        e.target.parentElement.querySelector('input[type="range"]').value = v;
      }
      updatePreview();
    });
  });

  els('#stops .remove').forEach(btn => {
    btn.addEventListener('click', e => {
      const idx = Number(e.target.dataset.idx);
      if(state.stops.length <= 2){ flash('Keep at least two'); return; }
      state.stops.splice(idx, 1);
      renderStopsUI();
      bindDynamicStopHandlers();
      updatePreview();
    });
  });
}

function loadPresetList(){
  const ul = el('#presets');
  ul.innerHTML = '';
  Object.keys(localStorage).filter(k => k.startsWith('preset:')).sort().forEach(key => {
    const name = key.replace('preset:', '');
    const li = document.createElement('li');
    const buttons = document.createElement('div');
    const loadBtn = document.createElement('button');
    const delBtn = document.createElement('button');
    loadBtn.className = 'btn small';
    delBtn.className = 'btn small';
    loadBtn.textContent = 'Load';
    delBtn.textContent = 'Delete';
    li.innerHTML = `<span>${name}</span>`;
    buttons.appendChild(loadBtn);
    buttons.appendChild(delBtn);
    li.appendChild(buttons);
    ul.appendChild(li);

    loadBtn.addEventListener('click', () => {
      try{
        const data = JSON.parse(localStorage.getItem(`preset:${name}`));
        if(data){
          state.type = data.type;
          state.angle = data.angle;
          state.stops = data.stops;
          state.glow = data.glow;
          state.radius = data.radius;
          renderStopsUI();
          bindDynamicStopHandlers();
          el('#grad-type').value = state.type;
          el('#angle').value = state.angle;
          el('#glow-intensity').value = state.glow;
          el('#glow-radius').value = state.radius;
          syncLabels();
          updatePreview();
        }
      }catch{}
    });

    delBtn.addEventListener('click', () => {
      localStorage.removeItem(`preset:${name}`);
      loadPresetList();
    });
  });
}

function flash(msg){
  const span = document.createElement('span');
  span.textContent = msg;
  span.style.position = 'fixed';
  span.style.left = '50%';
  span.style.top = '20px';
  span.style.transform = 'translateX(-50%)';
  span.style.padding = '8px 12px';
  span.style.borderRadius = '10px';
  span.style.background = 'rgba(0,0,0,0.6)';
  span.style.border = '1px solid rgba(255,255,255,0.3)';
  span.style.color = '#fff';
  span.style.zIndex = '9999';
  document.body.appendChild(span);
  setTimeout(()=> span.remove(), 1200);
}

function randomColour(){
  const h = Math.floor(Math.random() * 360);
  const s = Math.floor(60 + Math.random() * 20);
  const l = Math.floor(55 + Math.random() * 15);
  return `hsl(${h} ${s}% ${l}%)`;
}

function randomise(){
  state.type = Math.random() > 0.5 ? 'linear' : 'radial';
  state.angle = Math.floor(Math.random() * 360);
  const count = Math.floor(2 + Math.random() * 3); // 2..4
  state.stops = Array.from({length: count}, (_, i) => ({
    color: randomColour(),
    pos: Math.round((i/(count-1))*100)
  }));
  state.glow = Math.floor(25 + Math.random() * 60);
  state.radius = Math.floor(15 + Math.random() * 50);

  el('#grad-type').value = state.type;
  el('#angle').value = state.angle;
  el('#glow-intensity').value = state.glow;
  el('#glow-radius').value = state.radius;
}

function init(){
  // set up fixed controls
  el('#grad-type').value = state.type;
  el('#angle').value = state.angle;
  el('#glow-intensity').value = state.glow;
  el('#glow-radius').value = state.radius;

  el('#glow-intensity').addEventListener('input', e => { state.glow = Number(e.target.value); syncLabels(); updatePreview(); });
  el('#glow-radius').addEventListener('input', e => { state.radius = Number(e.target.value); syncLabels(); updatePreview(); });

  renderStopsUI();
  bindDynamicStopHandlers();
  attachHandlers();
  loadPresetList();
  syncLabels();
  updatePreview();
}

document.addEventListener('DOMContentLoaded', init);

// Reverse angle
;(() => {
  const field = id => document.getElementById(id);
  const control = field('toolExtra');
  control.addEventListener('click', () => {
    const angle = field('angle');
    angle.value = (+angle.value + 180) % 360;
    angle.dispatchEvent(new Event('input', {bubbles:true}));
  });
})();
