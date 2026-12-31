// The time a lookup adds to a page: median and p95 of the whole HTML response.
//   node cost.mjs <next url> <astro url> <proxy /cache url> <origin url> [rounds]
const [next, astro, proxy, origin, rounds = "40"] = process.argv.slice(2);
const run = Date.now();
let count = 0;
const fresh = () => encodeURIComponent(`${origin}/photo.jpg?run=${run}-${count++}`);

const time = async (url) => {
  const start = performance.now();
  const response = await fetch(url);
  const html = await response.text();
  const took = performance.now() - start;
  if (!html.includes("--ratio")) throw new Error(`no image in ${url}`);
  // a failed lookup is fast, and would pass for a cheap one
  if (!url.includes("sized") && !/--ratio:\s*1\.33535/.test(html))
    throw new Error(`no size: ${url}`);
  return took;
};
const quantile = (values, q) => [...values].sort((a, b) => a - b)[Math.floor(q * values.length)];

const samples = {};
const add = (name, value) => (samples[name] ??= []).push(value);
for (const page of [next, astro]) await time(`${page}?src=${fresh()}`);
for (let i = 0; i < Number(rounds); i++) {
  for (const [name, page] of [
    ["next", next],
    ["astro", astro],
  ]) {
    const cold = fresh();
    add(`${name}: size written, no lookup`, await time(`${page}?src=${cold}&sized=1`));
    add(`${name}: cold, the proxy downloads the photo`, await time(`${page}?src=${cold}`));
    add(`${name}: same page again`, await time(`${page}?src=${cold}`));
    const known = fresh();
    await (await fetch(`${proxy}?image=${known}&meta=1`)).text();
    add(`${name}: warm in the proxy, first time on the page`, await time(`${page}?src=${known}`));
  }
}
for (const [name, values] of Object.entries(samples)) {
  console.log(
    `${name}: median ${quantile(values, 0.5).toFixed(1)} ms, p95 ${quantile(values, 0.95).toFixed(1)} ms`
  );
}
