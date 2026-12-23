// henc in.rgb W H out.avif <aom|svt> Q reps [key=value ...] [ds=average|sharp|nearest]
// Copied from ../../2026-12-23-encoder-cpu/harness/henc.cc. Adds ds=, the chroma downsampling
// algorithm libheif uses for 4:2:0; libvips leaves libheif's default, which is average when libheif
// is built without libsharpyuv, as sharp-libvips builds it.
// Drives libheif exactly as libvips 8.18.3 heifsave does (heifsave.c). Prints "<cpu_ms per encode> <wall_ms> <bytes>".
// One warm-up encode, then `reps` measured ones in the same process.
#include <libheif/heif.h>
#include <sys/resource.h>
#include <time.h>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
static double cpu(){rusage r;getrusage(RUSAGE_SELF,&r);return (r.ru_utime.tv_sec+r.ru_stime.tv_sec)*1e3+(r.ru_utime.tv_usec+r.ru_stime.tv_usec)/1e3;}
static double wall(){timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1e3+t.tv_nsec/1e6;}
#define CK(e) do{heif_error x=(e);if(x.code){fprintf(stderr,"%s:%d %s\n",#e,__LINE__,x.message);exit(2);}}while(0)
static heif_error wr(heif_context*,const void*d,size_t n,void*u){((std::string*)u)->assign((const char*)d,n);return {heif_error_Ok,heif_suberror_Unspecified,""};}
int main(int c,char**v){
  heif_chroma_downsampling_algorithm ds=heif_chroma_downsampling_average;
  int W=atoi(v[2]),H=atoi(v[3]),Q=atoi(v[6]),reps=atoi(v[7]);
  std::vector<unsigned char> px((size_t)W*H*3);FILE*f=fopen(v[1],"rb");if(!f||fread(px.data(),1,px.size(),f)!=px.size()){fprintf(stderr,"short read\n");return 2;}fclose(f);
  heif_init(nullptr);
  std::string out;double c0=0,w0=0;
  for(int i=0;i<=reps;i++){
    if(i==1||reps==0){c0=cpu();w0=wall();}
    heif_context*ctx=heif_context_alloc();
    const heif_encoder_descriptor*d;if(!heif_get_encoder_descriptors(heif_compression_AV1,v[5],&d,1)){fprintf(stderr,"no encoder\n");return 2;}
    heif_encoder*e;CK(heif_context_get_encoder(ctx,d,&e));
    CK(heif_encoder_set_lossy_quality(e,Q));CK(heif_encoder_set_lossless(e,0));
    if(!strcmp(v[5],"aom")){CK(heif_encoder_set_parameter_boolean(e,"auto-tiles",1));CK(heif_encoder_set_parameter_boolean(e,"enable-intrabc",0));}
    heif_encoder_set_parameter_string(e,"chroma","420");heif_encoder_set_parameter_integer(e,"threads",1);
    for(int k=8;k<c;k++){std::string s=v[k];size_t q=s.find('=');
      if(s.substr(0,q)=="ds"){std::string a=s.substr(q+1);ds=a=="sharp"?heif_chroma_downsampling_sharp_yuv:a=="nearest"?heif_chroma_downsampling_nearest_neighbor:heif_chroma_downsampling_average;continue;}
      CK(heif_encoder_set_parameter(e,s.substr(0,q).c_str(),s.substr(q+1).c_str()));}
    heif_image*im;CK(heif_image_create(W,H,heif_colorspace_RGB,heif_chroma_interleaved_RGB,&im));CK(heif_image_add_plane(im,heif_channel_interleaved,W,H,8));
    int st;unsigned char*p=heif_image_get_plane(im,heif_channel_interleaved,&st);for(int y=0;y<H;y++)memcpy(p+(size_t)y*st,&px[(size_t)y*W*3],W*3);
    heif_encoding_options*o=heif_encoding_options_alloc();o->save_alpha_channel=0;o->image_orientation=heif_orientation_normal;
    o->color_conversion_options.preferred_chroma_downsampling_algorithm=ds;o->color_conversion_options.only_use_preferred_chroma_algorithm=1;
    heif_image_handle*h;CK(heif_context_encode_image(ctx,im,e,o,&h));
    heif_writer w;w.writer_api_version=1;w.write=wr;CK(heif_context_write(ctx,&w,&out));
    heif_image_handle_release(h);heif_encoding_options_free(o);heif_image_release(im);heif_encoder_release(e);heif_context_free(ctx);
  }
  int n=reps?reps:1;printf("%.2f %.2f %zu\n",(cpu()-c0)/n,(wall()-w0)/n,out.size());
  f=fopen(v[4],"wb");fwrite(out.data(),1,out.size(),f);fclose(f);
}
