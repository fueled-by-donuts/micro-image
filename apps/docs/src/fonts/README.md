# Fonts

Archivo is the text and the headings. Martian Mono is code, and the numbers in the figures. Both are under the SIL Open Font License, in the `.txt` file next to each.

Each file is the variable font from Fontsource 6.0.0, cut down to the weights, widths and characters the site uses. Archivo went from 92,600 B to 33,296 B, and Martian Mono from 37,532 B to 18,640 B. A character outside the list below is drawn in the fallback font, so add it here and rebuild.

```sh
npm pack @fontsource-variable/archivo@6.0.0 @fontsource-variable/martian-mono@6.0.0
# unpack both, then with fonttools and brotli installed:
CHARS="U+0020-007E,U+00A0,U+00A9,U+00B0,U+00B1,U+00B7,U+00D7,U+00E9,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026,U+2191,U+2193,U+2212"

fonttools varLib.instancer archivo-latin-standard-normal.woff2 wght=400:800 wdth=100:115 -o archivo.ttf
pyftsubset archivo.ttf --unicodes="$CHARS" --flavor=woff2 --output-file=archivo.woff2 \
  --layout-features=kern,liga,tnum,lnum,ccmp,locl,rvrn,frac

fonttools varLib.instancer martian-mono-latin-standard-normal.woff2 wght=300:600 wdth=75:100 -o martian-mono.ttf
pyftsubset martian-mono.ttf --unicodes="$CHARS" --flavor=woff2 --output-file=martian-mono.woff2 \
  --layout-features=kern,ccmp,locl,rvrn,calt
```
