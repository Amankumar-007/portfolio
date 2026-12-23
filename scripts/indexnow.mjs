/**
 * Tell Bing (and engines that share IndexNow: Yandex, Seznam, Naver) that pages changed.
 * Run after a deploy: npm run indexnow
 * Reads the live sitemap, so only deployed URLs are sent. Google does not use IndexNow.
 */
const HOST = "amankumarr.in";
const KEY = "d4fe8a77d9a199d523b803bf0288caa4"; // public by design: proves ownership via /d4fe8a77d9a199d523b803bf0288caa4.txt

const xml = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length) throw new Error("No URLs found in the live sitemap");

const keyFile = await fetch(`https://${HOST}/${KEY}.txt`);
if (!keyFile.ok) throw new Error("Key file is not live yet. Deploy first, then run this again.");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, urlList }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} URLs`);
if (!res.ok) process.exit(1);
