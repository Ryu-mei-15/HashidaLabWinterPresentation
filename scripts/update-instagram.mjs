import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const token = process.env.INSTAGRAM_ACCESS_TOKEN;

if (!token) {
  if (process.env.GITHUB_EVENT_NAME === 'schedule') {
    throw new Error('INSTAGRAM_ACCESS_TOKEN is required for scheduled updates.');
  }
  console.log('Instagram token is not configured; keeping the included post previews.');
  process.exit(0);
}

async function graph(endpoint, params = {}) {
  const url = new URL(`https://graph.instagram.com/v27.0/${endpoint}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('access_token', token);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Instagram API request failed (${response.status}).`);
  const result = await response.json();
  if (result.error) throw new Error(`Instagram API error (${result.error.code ?? 'unknown'}).`);
  return result;
}

const accountResult = await graph('me', { fields: 'user_id,username' });
const account = accountResult.data?.[0] ?? accountResult;
if (account.username !== 'hashidalab5101' || !account.user_id) {
  throw new Error('The Instagram token does not belong to @hashidalab5101.');
}

const feed = await graph(`${account.user_id}/media`, {
  fields: 'id,media_type,media_url,thumbnail_url,permalink,timestamp,caption,children{media_type,media_url,thumbnail_url}',
  limit: '10',
});

const posts = [];
await mkdir(path.join(root, 'assets'), { recursive: true });

const latestMedia = [...(feed.data ?? [])].sort((a, b) =>
  String(b.timestamp ?? '').localeCompare(String(a.timestamp ?? '')),
);

for (const item of latestMedia) {
  if (posts.length >= 2) break;
  const postUrl = new URL(item.permalink ?? 'https://invalid.example/');
  if (postUrl.hostname !== 'www.instagram.com' && postUrl.hostname !== 'instagram.com') continue;
  if (!/^\/(p|reel)\/[A-Za-z0-9_-]+\/?$/.test(postUrl.pathname)) continue;

  const firstChild = item.children?.data?.[0];
  const imageUrl = item.media_type === 'VIDEO'
    ? item.thumbnail_url
    : item.media_url ?? firstChild?.media_url ?? firstChild?.thumbnail_url;
  if (!imageUrl) continue;

  const imageResponse = await fetch(imageUrl);
  if (!imageResponse.ok) continue;
  const mime = imageResponse.headers.get('content-type')?.split(';')[0];
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mime];
  if (!extension) continue;
  const image = Buffer.from(await imageResponse.arrayBuffer());
  if (image.length > 5_000_000) throw new Error('An Instagram preview image is too large.');

  const imageName = `instagram-latest-${posts.length + 1}.${extension}`;
  await writeFile(path.join(root, 'assets', imageName), image);
  posts.push({
    url: postUrl.toString(),
    image: `./assets/${imageName}`,
    alt: `橋田ゼミのInstagram投稿（${item.timestamp?.slice(0, 10) ?? '最新'}）`,
    caption: String(item.caption ?? '').replace(/\s+/g, ' ').slice(0, 120),
  });
}

if (posts.length === 0) throw new Error('No displayable Instagram posts were returned.');

await writeFile(
  path.join(root, 'instagram-posts.json'),
  `${JSON.stringify({ updatedAt: new Date().toISOString(), posts }, null, 2)}\n`,
);
console.log(`Prepared ${posts.length} Instagram posts for the site.`);
