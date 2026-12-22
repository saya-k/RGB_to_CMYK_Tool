#include <stdlib.h>
#include "lcms2.h"
#define API(n) __attribute__((export_name(n)))
static cmsHTRANSFORM forward, reverse;
API("alloc") void* alloc(size_t n){return malloc(n);}
API("drop") void drop(void* p){free(p);}
API("reset") void reset(void){
  if (forward) cmsDeleteTransform(forward);
  if (reverse) cmsDeleteTransform(reverse);
  forward = reverse = NULL;
}
API("configure") int configure(const void *a,unsigned na,const void *b,unsigned nb,unsigned intent){
  reset();
  cmsHPROFILE rgb=cmsOpenProfileFromMem(a,na), cmyk=cmsOpenProfileFromMem(b,nb);
  cmsHPROFILE screen=cmsCreate_sRGBProfile();
  if (rgb && cmyk && screen && cmsGetColorSpace(rgb)==cmsSigRgbData &&
      cmsGetColorSpace(cmyk)==cmsSigCmykData && intent<=3){
    forward=cmsCreateTransform(rgb,TYPE_RGB_8,cmyk,TYPE_CMYK_8,intent,0);
    reverse=cmsCreateTransform(cmyk,TYPE_CMYK_8,screen,TYPE_RGB_8,INTENT_PERCEPTUAL,0);
  }
  if (rgb) cmsCloseProfile(rgb);
  if (cmyk) cmsCloseProfile(cmyk);
  if (screen) cmsCloseProfile(screen);
  return forward && reverse;
}
API("run") void run(const void *in, void *out,unsigned count,int preview){
  cmsDoTransform(preview ? reverse : forward,in,out,count);
}
