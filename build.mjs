// 公開するときに GitHub 上で動く。microCMS から中身を取って、公開用フォルダを作る。
// APIキーは環境変数（GitHub の Secrets）から受け取り、出来上がるサイトには入れない。
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const domain = (process.env.MICROCMS_SERVICE_DOMAIN || '').trim();
const key = (process.env.MICROCMS_API_KEY || '').trim();
if (!/^[a-z0-9-]+$/.test(domain) || !key) {
  throw new Error('MICROCMS_SERVICE_DOMAIN（サービスID）と MICROCMS_API_KEY を設定してください');
}

const OUT = '_site';
const FILES = ['index.html', 'style.css', 'show.js', 'dive.js', 'cms.js'];

// optional: 入力欄がまだ無いときは null を返して、サイトは仮の表示のままにする
async function api(path, optional) {
  const res = await fetch(`https://${domain}.microcms.io/api/v1/${path}`, { headers: { 'X-MICROCMS-API-KEY': key } });
  const name = path.split('?')[0];
  if (res.status === 404 && optional) {
    console.log(`${name}: 入力欄がまだ無い（または未公開）`);
    return null;
  }
  // 失敗したらここで止める（前に公開した内容がそのまま残る）
  if (!res.ok) throw new Error(`microCMS の読み込みに失敗: ${name} ${res.status}`);
  return res.json();
}

// 写真はサイト側にコピーする（見る人が増えても microCMS の通信量を使わない）
async function copyImage(image, file, query) {
  if (!image?.url) return null;
  const url = new URL(image.url);
  if (url.protocol !== 'https:' || url.hostname !== 'images.microcms-assets.io') throw new Error('写真のURLが想定と違います');
  url.search = query;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`写真の読み込みに失敗: ${res.status}`);
  await writeFile(`${OUT}/${file}`, Buffer.from(await res.arrayBuffer()));
  return file;
}

// 指定した項目だけを取り出す。フィールドIDの打ち間違いに気づけるように知らせる
function pick(name, items, fields, needed) {
  return items.map((item, i) => {
    const missing = needed.filter(f => !item[f]);
    if (missing.length) console.log(`${name} の${i + 1}件目: ${missing.join(', ')} が空です（フィールドIDも確認）`);
    return Object.fromEntries(fields.map(f => [f, item[f]]));
  });
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT);
for (const file of FILES) await cp(file, `${OUT}/${file}`);
await writeFile(`${OUT}/.nojekyll`, '');

const live = await api('live?limit=100&orders=date');
const photo = await api('photo', true);
const news = await api('news?limit=10&orders=-date', true);
const music = await api('music?limit=100&orders=-date', true);
const member = await api('member?limit=20', true);

const content = {
  lives: pick('ライブ', live.contents, ['date', 'title', 'venue', 'open', 'start', 'ticket'], ['date', 'title']),
  news: pick('NEWS', news?.contents ?? [], ['date', 'category', 'text', 'url'], ['date', 'text']),
  music: pick('曲', music?.contents ?? [], ['title', 'kind', 'date', 'url'], ['title']),
  members: pick('メンバー', member?.contents ?? [], ['name', 'part'], ['name']),
  photo: await copyImage(photo?.image, 'photo.jpg', '?w=1600&fm=jpg'),
  movie: photo?.movie || null,
};

const square = '?w=600&h=600&fit=crop&fm=jpg';
for (const [i, item] of content.music.entries()) item.image = await copyImage(music.contents[i].jacket, `jacket${i}.jpg`, square);
// メンバーは管理画面の一覧と同じ順に並ぶ
for (const [i, item] of content.members.entries()) item.image = await copyImage(member.contents[i].image, `member${i}.jpg`, square);

await writeFile(`${OUT}/content.json`, JSON.stringify(content));
console.log(`ライブ ${content.lives.length} / NEWS ${content.news.length} / 曲 ${content.music.length} / メンバー ${content.members.length} / 写真 ${content.photo ? 'あり' : 'なし'} / 動画 ${content.movie ? 'あり' : 'なし'}`);
