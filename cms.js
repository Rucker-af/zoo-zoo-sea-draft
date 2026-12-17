// 管理画面（microCMS）で入れた内容を content.json から読んで表示する。
// content.json が無いときは、index.html に書いた仮の表示のまま。
(async () => {
  const res = await fetch('content.json', { cache: 'no-cache' }).catch(() => null);
  if (!res?.ok) return;
  const { lives, photo, news = [], music = [], members = [], movie } = await res.json();

  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  // 日本の日付で "2027-03-05" の形にする
  const day = value => new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
  const today = day(Date.now());
  const dotted = value => (value ? day(value).replaceAll('-', '.') : '');
  // http(s) のURLだけリンクにする
  const link = value => (/^https?:\/\//.test(value || '') ? value : '');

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

      const url = link(live.ticket);
      const button = el(url ? 'a' : 'span', url ? 'TICKET' : 'TICKET（準備中）', url ? 'button' : 'button off');
      if (url) Object.assign(button, { href: url, target: '_blank', rel: 'noopener' });

      const item = el('li');
      item.append(time, body, button);
      return item;
    });
  list.replaceChildren(...items);
  if (!items.length) list.append(el('p', '現在、予定されているライブはありません。', 'note'));

  // ここから下は、1件も無ければ index.html の仮の表示のまま
  if (news.length) {
    document.querySelector('.news').replaceChildren(...news.map(n => {
      const item = el('li');
      let text = el('span', n.text);
      if (link(n.url)) {            // URLが入っている行だけ、押すとそのサイトに飛ぶ
        text = el('a', n.text, 'news-link');
        Object.assign(text, { href: n.url, target: '_blank', rel: 'noopener' });
      }
      item.append(el('time', dotted(n.date)), el('em', n.category), text);
      return item;
    }));
  }

  if (music.length) {
    document.querySelector('.discs').replaceChildren(...music.map((song, i) => {
      const color = `j${(i % 4) + 1}`;
      const sleeve = el('button', '', 'sleeve');
      sleeve.type = 'button';
      sleeve.setAttribute('aria-pressed', 'false');
      sleeve.setAttribute('aria-label', `${song.title}のレコードを回す`);
      const jacket = el('span', '', `jacket ${color}${song.image ? ' has-image' : ''}`);
      if (song.image) {
        const image = el('img');
        image.src = song.image;
        image.alt = '';
        jacket.append(image);
      } else {
        jacket.append(el('i', song.title));
      }
      sleeve.append(el('span', '', `vinyl ${color}`), jacket);

      const item = el('li');
      item.append(sleeve, el('strong', song.title), el('small', [song.kind, dotted(song.date)].filter(Boolean).join(' ／ ')));
      if (link(song.url)) {
        const listen = el('a', '聴く', 'button listen');
        Object.assign(listen, { href: song.url, target: '_blank', rel: 'noopener' });
        item.append(listen);
      }
      return item;
    }));
    document.querySelector('#music .note').textContent = 'ジャケットを押すとレコードが回ります（音は出ません）。';
    const latest = document.querySelector('.latest');
    latest.replaceChildren(el('b', 'NEW SINGLE'), music[0].title || '');
  }

  if (members.length) {
    document.querySelector('.members').replaceChildren(...members.map(m => {
      const item = el('li');
      if (m.image) {
        const image = el('img');
        image.src = m.image;
        image.alt = m.name || '';
        item.append(image);
      }
      item.append(el('small', m.part), el('b', m.name));
      return item;
    }));
  }

  // YouTube のURLから動画の番号（11文字）を取り出して差し替える
  const id = /(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/.exec(movie || '')?.[1];
  const frame = document.querySelector('.video iframe');
  if (id && !frame.src.endsWith(id)) {
    frame.src = `https://www.youtube-nocookie.com/embed/${id}`;
    frame.title = 'Music Video';
    const note = document.querySelector('#movie .note');
    note.replaceChildren('Music Video ／ ', note.querySelector('a'));
  }

  if (photo) {
    const image = el('img');
    image.src = photo;
    image.alt = 'zoo zoo sea の写真';
    document.querySelector('.photo').replaceChildren(image);
  }
})();
