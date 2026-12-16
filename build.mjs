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

async function api(path) {
  const res = await fetch(`https://${domain}.microcms.io/api/v1/${path}`, { headers: { 'X-MICROCMS-API-KEY': key } });
  // 失敗したらここで止める（前に公開した内容がそのまま残る）
  if (!res.ok) throw new Error(`microCMS の読み込みに失敗: ${path.split('?')[0]} ${res.status}`);
  return res.json();
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT);
for (const file of FILES) await cp(file, `${OUT}/${file}`);
await writeFile(`${OUT}/.nojekyll`, '');

const live = await api('live?limit=100&orders=date');
const photo = await api('photo');

const content = {
  lives: live.contents.map(({ date, title, venue, open, start, ticket }) => ({ date, title, venue, open, start, ticket })),
  photo: null,
};

// 写真はサイト側にコピーする（見る人が増えても microCMS の通信量を使わない）
if (photo.image?.url) {
  const url = new URL(photo.image.url);
  if (url.protocol !== 'https:' || url.hostname !== 'images.microcms-assets.io') throw new Error('写真のURLが想定と違います');
  url.search = '?w=1600&fm=jpg';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`写真の読み込みに失敗: ${res.status}`);
  await writeFile(`${OUT}/photo.jpg`, Buffer.from(await res.arrayBuffer()));
  content.photo = 'photo.jpg';
}

await writeFile(`${OUT}/content.json`, JSON.stringify(content));
console.log(`ライブ ${content.lives.length} 件、写真 ${content.photo ? 'あり' : 'なし'}`);
