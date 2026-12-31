/** The one page every tool renders: a heading, a photo in an article, and three small photos. */
export const photo = { width: 5272, height: 3948 };
/** The small photos are three quarters of the large one, cut out at half its width. */
export const smallPhoto = { width: 2636, height: 1974 };
export const heroSizes = "(min-width: 800px) 768px, calc(100vw - 32px)";
export const thumbSizes = "(min-width: 800px) 246px, calc(33.3vw - 21px)";
/** The widest each box gets, for the tools that ask for a width instead of `sizes`. */
export const heroWidth = 768;
export const thumbWidth = 246;
/** A width's height at the photo's own shape. */
export const tall = (width) => Math.round((width * photo.height) / photo.width);
export const title = "Red sand, white towers";
export const text =
  "The road ends two valleys before the towers do. From here the walk takes a day, and the rock changes color four times on the way.";
export const css = `
*{box-sizing:border-box}
body{margin:0;background:#f9f9f8;color:#21201c;font:18px/1.6 system-ui,sans-serif}
main{width:min(768px,calc(100vw - 32px));margin:0 auto;padding:32px 0}
h1{margin:0 0 12px;font-size:40px;line-height:1.1}
p{margin:0 0 20px}
.hero,.thumb{background:#dad9d6;aspect-ratio:4/3;overflow:hidden}
.row{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:16px}
.hero img,.thumb img{display:block;width:100%;height:auto}
`;
