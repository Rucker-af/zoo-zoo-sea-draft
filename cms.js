// 管理画面（microCMS）で入れた内容を content.json から読んで表示する。
// content.json が無いときは、index.html に書いた仮の表示のまま。
(async () => {
  const res = await fetch('content.json', { cache: 'no-cache' }).catch(() => null);
  if (!res?.ok) return;
  const { lives, photo } = await res.json();

  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  // 日本の日付で "2027-03-05" の形にする
  const day = value => new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
  const today = day(Date.now());

  const list = document.querySelector('.lives');
  const items = lives
    .filter(live => !live.date || day(live.date) >= today)   // 終わったライブは出さない
    .map(live => {
      const [year, month, date] = live.date ? day(live.date).split('-') : [];
      const time = el('time');
      time.append(
        el('b', year ? `${month}.${date}` : '未定'),
        el('small', year ? `${year}（${'日月火水木金土'[new Date(`${year}-${month}-${date}T00:00Z`).getUTCDay()]}）` : ''),
      );
      const times = [live.open && `OPEN ${live.open}`, live.start && `START ${live.start}`].filter(Boolean).join('　');
      const body = el('div');
      body.append(el('strong', live.title), el('small', [live.venue, times].filter(Boolean).join('／ ')));

      // http(s) のURLだけリンクにする
      const url = /^https?:\/\//.test(live.ticket || '') ? live.ticket : '';
      const button = el(url ? 'a' : 'span', url ? 'TICKET' : 'TICKET（準備中）', url ? 'button' : 'button off');
      if (url) Object.assign(button, { href: url, target: '_blank', rel: 'noopener' });

      const item = el('li');
      item.append(time, body, button);
      return item;
    });
  list.replaceChildren(...items);
  if (!items.length) list.append(el('p', '現在、予定されているライブはありません。', 'note'));

  if (photo) {
    const image = el('img');
    image.src = photo;
    image.alt = 'zoo zoo sea の写真';
    document.querySelector('.photo').replaceChildren(image);
  }
})();
