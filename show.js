// 開演の演出：レコードに針が落ちて、ラベルが大きな丸になりバンド名が出る。
// 画面の絵はすべて「開始から t 秒」で決まる。色はページ（style.css）とそろえる。
const T = { end: 8 };
const BG = '#14100f', TEXT = '#eadbbd', DARK = '#080605', LINE = '#6d5a4a';
const ORANGE = '#c9591f', TEAL = '#2a5e59';
const FUTURA = '"Futura", "Avenir Next", "Arial Black", sans-serif';

const overlay = document.getElementById('show');
const canvas = document.getElementById('stage');
const g = canvas.getContext('2d');
const skipButton = document.getElementById('skip');
const pageParts = document.querySelectorAll('body > :not(#show):not(script)');

let W = 0, H = 0, raf = 0, startedAt = 0, closing = 0;

const clamp = v => Math.min(1, Math.max(0, v));
const ease = v => 1 - Math.pow(1 - clamp(v), 3);
const smooth = v => { const x = clamp(v); return x * x * (3 - 2 * x); };

// 紙のざらつき
const grain = document.createElement('canvas');
grain.width = grain.height = 160;
{
  const x = grain.getContext('2d');
  const img = x.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.random() * 255;
    img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
}

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  W = overlay.clientWidth;
  H = overlay.clientHeight;
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function circle(x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
}

// オレンジから、暗い月の色へ
function labelColor(p) {
  const a = [217, 102, 44], b = [62, 32, 21];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * p)).join(',')})`;
}

// 下の波の帯
function drawWaves(t) {
  ['#8d6a22', '#8c3c1a', '#1d4441', DARK].forEach((color, i) => {
    const base = H * (.7 + i * .075) + (1 - ease((t - i * .1) / .9)) * H * .4;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, base + Math.sin(x / W * 12 + t * (1.2 + i * .2) + i * 2) * 8);
    g.lineTo(W, H);
    g.fill();
  });
}

function drawRecord(t) {
  const R = Math.min(W * .42, H * .27);
  const grow = smooth((t - 4.2) / 1.3);               // ラベルが大きな月になる
  const cx = W / 2, cy = H * .44;
  const y = cy - (1 - ease((t - .3) / 1)) * H * .8;   // 上から降りてくる
  const spin = Math.max(0, t - 1.6) * 3.4;

  // 盤
  g.globalAlpha = 1 - grow;
  g.fillStyle = DARK;
  circle(cx, y, R);
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = LINE;                               // 暗い背景でも盤の形が分かる縁
  g.stroke();
  g.strokeStyle = 'rgba(255, 240, 215, .09)';
  for (let k = R * .45; k < R * .97; k += 4) {
    circle(cx, y, k);
    g.stroke();
  }
  g.fillStyle = 'rgba(255, 240, 215, .1)';            // 動かない照り返し
  [-.9, 2.25].forEach(a => {
    g.beginPath();
    g.moveTo(cx, y);
    g.arc(cx, y, R * .97, a, a + .45);
    g.fill();
  });
  g.globalAlpha = 1;

  // 中央のラベル
  g.save();
  g.translate(cx, y);
  g.fillStyle = labelColor(grow);
  circle(0, 0, R * (.4 + grow * .72));
  g.fill();
  g.rotate(spin * (1 - grow));
  g.globalAlpha = 1 - grow;
  g.fillStyle = TEXT;
  g.font = `700 ${R * .1}px ${FUTURA}`;
  g.fillText('zoo zoo sea', 0, -R * .18);
  g.fillText('SIDE A ・ 45 RPM', 0, R * .2);
  g.fillStyle = DARK;
  circle(0, 0, R * .045);
  g.fill();
  g.restore();
  g.globalAlpha = 1;

  // 針
  if (grow < 1) {
    g.save();
    g.globalAlpha = 1 - grow;
    g.translate(cx + R * 1.05, cy - R * .95);
    g.rotate(-.25 + smooth((t - 1.2) / .6) * .62);
    g.strokeStyle = '#8d7a68';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, R * .95);
    g.lineTo(-R * .12, R * 1.2);
    g.stroke();
    g.fillStyle = LINE;
    circle(0, 0, 11);
    g.fill();
    g.fillRect(-R * .17, R * 1.17, R * .1, R * .13);
    g.restore();
  }
}

function drawTitle(t) {
  const s = t - 5.2;
  if (s <= 0) return;
  g.font = `900 100px ${FUTURA}`;
  const size = Math.min(W * .86 / g.measureText('zoo zoo sea').width * 100, H * .13);
  g.font = `900 ${size}px ${FUTURA}`;
  const y = H * .44 - (1 - ease(s / .8)) * 30;
  g.globalAlpha = smooth(s / .5);
  [[7, TEAL], [4, ORANGE], [0, TEXT]].forEach(([d, color]) => {   // 版ずれ風の重ね
    g.fillStyle = color;
    g.fillText('zoo zoo sea', W / 2 + d * ease(s), y + d * ease(s));
  });
  g.fillStyle = TEXT;
  g.font = `700 ${Math.max(14, size * .3)}px "Hiragino Mincho ProN", serif`;
  g.fillText('福岡・久留米', W / 2, y + size);
  g.globalAlpha = 1;
}

function render(t) {
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = BG;
  g.fillRect(0, 0, W, H);
  drawWaves(t);
  drawRecord(t);
  drawTitle(t);
  g.globalCompositeOperation = 'screen';
  g.globalAlpha = .05;
  g.fillStyle = g.createPattern(grain, 'repeat');
  g.fillRect(0, 0, W, H);
  g.restore();
}

// ---- 進行 ----
function close() {
  if (closing) return;
  cancelAnimationFrame(raf);
  overlay.classList.add('out');
  pageParts.forEach(el => { el.inert = false; });
  document.documentElement.classList.remove('showing');
  closing = setTimeout(() => { overlay.hidden = true; }, 700);
}

function frame() {
  const t = Math.max(0, (performance.now() - startedAt) / 1000);
  if (t >= T.end) return close();
  render(t);
  raf = requestAnimationFrame(frame);
}

function open() {
  scrollTo({ top: 0, behavior: 'instant' });
  overlay.hidden = false;
  document.documentElement.classList.add('showing');
  pageParts.forEach(el => { el.inert = true; });
  resize();
  startedAt = performance.now();
  frame();
}

skipButton.addEventListener('click', close);
addEventListener('resize', () => { if (!overlay.hidden) resize(); });

// 開いたらすぐ始める。
// 「視差効果を減らす」設定の人と、ページ内リンクで来た人には出さない。
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && ['', '#top'].includes(location.hash)) {
  // 裏のタブで開かれたときは、表に出てから始める
  if (document.hidden) {
    document.addEventListener('visibilitychange', open, { once: true });
  } else {
    open();
  }
}
