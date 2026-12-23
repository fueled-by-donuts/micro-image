// pngbench <in.png> <reps>: CPU ms to decode with libpng and with libspng (same zlib-ng), then to encode with libpng (adaptive filters, level 6, sharp's setting) and fpnge.
#include <png.h>
#include <spng.h>
#include <fpnge.h>
#include <sys/resource.h>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
static double cpu(){rusage r;getrusage(RUSAGE_SELF,&r);return (r.ru_utime.tv_sec+r.ru_stime.tv_sec)*1e3+(r.ru_utime.tv_usec+r.ru_stime.tv_usec)/1e3;}
int main(int c,char**v){std::vector<unsigned char>in;FILE*f=fopen(v[1],"rb");fseek(f,0,2);in.resize(ftell(f));rewind(f);if(fread(in.data(),1,in.size(),f)!=in.size())return 1;fclose(f);int n=atoi(v[2]);
std::vector<unsigned char>a,b;png_image im;double t=cpu();
for(int i=0;i<n;i++){memset(&im,0,sizeof im);im.version=PNG_IMAGE_VERSION;png_image_begin_read_from_memory(&im,in.data(),in.size());im.format=PNG_FORMAT_RGB;a.resize(PNG_IMAGE_SIZE(im));if(!png_image_finish_read(&im,0,a.data(),0,0))return 2;}
double d1=(cpu()-t)/n;t=cpu();
for(int i=0;i<n;i++){spng_ctx*x=spng_ctx_new(0);spng_set_png_buffer(x,in.data(),in.size());size_t s;spng_decoded_image_size(x,SPNG_FMT_RGB8,&s);b.resize(s);if(spng_decode_image(x,b.data(),s,SPNG_FMT_RGB8,0))return 3;spng_ctx_free(x);}
double d2=(cpu()-t)/n;size_t W=im.width,H=im.height;t=cpu();std::vector<unsigned char>o;
for(int i=0;i<n;i++){o.clear();png_structp p=png_create_write_struct(PNG_LIBPNG_VER_STRING,0,0,0);png_infop q=png_create_info_struct(p);png_set_write_fn(p,&o,[](png_structp p,png_bytep d,size_t l){auto*o=(std::vector<unsigned char>*)png_get_io_ptr(p);o->insert(o->end(),d,d+l);},0);png_set_compression_level(p,6);png_set_filter(p,0,PNG_ALL_FILTERS);png_set_IHDR(p,q,W,H,8,PNG_COLOR_TYPE_RGB,0,0,0);png_write_info(p,q);for(size_t y=0;y<H;y++)png_write_row(p,&a[y*W*3]);png_write_end(p,q);png_destroy_write_struct(&p,&q);}
double e1=(cpu()-t)/n;FPNGEOptions fo;memset(&fo,0,sizeof fo);FPNGEFillOptions(&fo,FPNGE_COMPRESS_LEVEL_BEST,FPNGE_CICP_NONE);t=cpu();size_t z=0;std::vector<unsigned char>g(FPNGEOutputAllocSize(1,3,W,H,&fo));for(int i=0;i<n;i++)z=FPNGEEncode(1,3,a.data(),W,W*3,H,g.data(),g.size(),&fo);double e2=(cpu()-t)/n;
printf("%s %zux%zu decode libpng %.1f libspng %.1f same=%d | encode libpng %.1f ms %zu B, fpnge %.1f ms %zu B\n",strrchr(v[1],'/')+1,W,H,d1,d2,a==b,e1,o.size(),e2,z);}
