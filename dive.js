// 画面に入った区切りをふわっと表示する
document.documentElement.classList.add('js');
const watcher = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('show');
  });
}, { rootMargin: '0px 0px -10% 0px' });
document.querySelectorAll('section[id]').forEach(s => watcher.observe(s));

// ジャケットを押すと、レコードが出てきて回る（あとから足した曲にも効くようにまとめて受ける）
document.addEventListener('click', e => {
  const sleeve = e.target.closest('.sleeve');
  if (!sleeve) return;
  const on = !sleeve.classList.contains('playing');
  document.querySelectorAll('.sleeve.playing').forEach(s => {
    s.classList.remove('playing');
    s.setAttribute('aria-pressed', 'false');
  });
  sleeve.classList.toggle('playing', on);
  sleeve.setAttribute('aria-pressed', String(on));
});
