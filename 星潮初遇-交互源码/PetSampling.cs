// 仅用于打包。按屏幕实际像素直接从每帧原始 PNG 取样。预乘透明度，避免边缘渗入黑色。
using System;

namespace StarTide {
 public static class PetSampling {
  static double Sinc(double t) {
   if(Math.Abs(t)<1e-8)return 1;
   double u=Math.PI*t;return Math.Sin(u)/u;
  }
  static double Filter(double t) {
   return Math.Abs(t)>=3?0:Sinc(t)*Sinc(t/3);
  }
  static byte ByteOf(double d){return (byte)Math.Max(0,Math.Min(255,d+.5));}
  public static void Pack(byte[] pixels,int stride,int x0,int y0,int w,int h,
   int anchor,int foot,double mag,int slot,int size,byte[] atlas){
   double scale=mag*size/256.0;
   // 适当保留线稿的高频细节，透明区仍用完整抗锯齿。
   double freq=Math.Min(1,scale*1.08);
   int reach=(int)Math.Ceiling(3.0/freq);
   int left=(slot%8)*size,top=(slot/8)*size,outStride=size*8*4;
   var rows=new float[size*h*4];
   for(int x=1;x<size-1;x++){
    double at=anchor+(x+.5-size*.5)/scale-.5;
    int p=(int)Math.Floor(at);
    for(int sx=Math.Max(p-reach,x0);sx<=Math.Min(x0+w-1,p+reach);sx++){
     float k=(float)(freq*Filter((at-sx)*freq));
     if(k==0)continue;
     for(int y=0;y<h;y++){
      int s=(y0+y)*stride+sx*4,d=(y*size+x)*4;
      float a=k*pixels[s+3];if(a==0)continue;
      rows[d]+=pixels[s]*a;rows[d+1]+=pixels[s+1]*a;rows[d+2]+=pixels[s+2]*a;rows[d+3]+=a;
     }
    }
   }
   var result=new float[size*size*4];
   for(int y=1;y<size-1;y++){
    double at=foot-y0+(y+.5-size*251.0/256)/scale-.5;
    int p=(int)Math.Floor(at);
    for(int sy=Math.Max(0,p-reach);sy<=Math.Min(h-1,p+reach);sy++){
     float k=(float)(freq*Filter((at-sy)*freq));if(k==0)continue;
     for(int x=0;x<size*4;x++)result[y*size*4+x]+=k*rows[sy*size*4+x];
    }
   }
   int row=size*4;
   for(int y=1;y<size-1;y++)for(int x=1;x<size-1;x++){
    int s=y*row+x*4,d=(top+y)*outStride+(left+x)*4;
    float a=result[s+3];if(a<4)continue;
    float around=result[s-4+3]+result[s+4+3]+result[s-row+3]+result[s+row+3];
    for(int z=0;z<3;z++){
     int i=s+z;double c=result[i]/a;
     if(a>190&&around>660){
      double mean=(result[i-4]+result[i+4]+result[i-row]+result[i+row])/around;
      c+=Math.Max(-15,Math.Min(15,(c-mean)*.27));
     }
     atlas[d+z]=ByteOf(c);
    }
    atlas[d+3]=ByteOf(a);
   }
  }
 }
}
