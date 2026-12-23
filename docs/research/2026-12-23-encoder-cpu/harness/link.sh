# link.sh <aom build>...: one henc per libaom build
for a in "$@"; do g++ -O2 -DLIBHEIF_STATIC_BUILD -I/w/b/heif/include /w/h/henc.cc -o /w/h/henc-$a /w/b/heif/lib/libheif.a /w/b/$a/lib/libaom.a /w/b/svt/lib/libSvtAv1Enc.a -lz -lpthread -lm -ldl; ls -l /w/h/henc-$a; done
