// 像素透明的本机小窗。只创建角色和短气泡的表面，不读取桌面像素。
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using System.ComponentModel;

class PetSurface : Form {
 [StructLayout(LayoutKind.Sequential)]
 struct Info {
  public int bytes,width,height;
  public ushort planes,bpp;
  public int compression,imageBytes,x,y,used,important;
 }
 [StructLayout(LayoutKind.Sequential,Pack=1)]
 struct Blend {public byte function,flags,opacity,alpha;}
 [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr h);
 [DllImport("gdi32.dll",SetLastError=true)] static extern IntPtr CreateDIBSection(IntPtr dc,ref Info i,int use,out IntPtr pixels,IntPtr file,int offset);
 [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc,IntPtr bitmap);
 [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr bitmap);
 [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
 [DllImport("user32.dll",SetLastError=true)]
 static extern bool UpdateLayeredWindow(IntPtr h,IntPtr screen,ref Point at,ref Size size,IntPtr dc,ref Point start,int key,ref Blend b,int mode);
 [DllImport("user32.dll",EntryPoint="SetWindowLongW")]static extern int Style(IntPtr h,int i,int style);
 [DllImport("user32.dll",EntryPoint="GetWindowLongW")]static extern int Style(IntPtr h,int i);
 [DllImport("user32.dll")]static extern bool SetWindowPos(IntPtr h,IntPtr top,int x,int y,int width,int height,int flags);
 IntPtr dc,bits,old;
 Size surface;
 protected Bitmap Canvas;
 protected Graphics Ink;
 bool pass;
 protected override bool ShowWithoutActivation{get{return true;}}
 protected override CreateParams CreateParams {
  get{var cp=base.CreateParams;cp.ExStyle|=0x08080080|(pass?0x20:0);return cp;}
 }
 internal bool Through {
  get{return pass;}
  set{
   pass=value;
   if(IsHandleCreated)Style(Handle,-20,(Style(Handle,-20)&~0x20)|(value?0x20:0));
  }
 }
 public PetSurface(bool passThrough) {
  pass=passThrough;ShowInTaskbar=false;FormBorderStyle=FormBorderStyle.None;
  StartPosition=FormStartPosition.Manual;AutoScaleMode=AutoScaleMode.None;
  TopMost=true;Text="星潮初遇 · 鲸鲸";
 }
 protected override void WndProc(ref Message m){
  if(m.Msg==0x21){m.Result=new IntPtr(3);return;} // MA_NOACTIVATE，点击不抢输入焦点
  base.WndProc(ref m);
 }
 void ReleaseSurface(){
  if(Ink!=null){Ink.Dispose();Ink=null;}
  if(Canvas!=null){Canvas.Dispose();Canvas=null;}
  if(old!=IntPtr.Zero){SelectObject(dc,old);old=IntPtr.Zero;}
  if(bits!=IntPtr.Zero){DeleteObject(bits);bits=IntPtr.Zero;}
  if(dc!=IntPtr.Zero){DeleteDC(dc);dc=IntPtr.Zero;}
 }
 protected override void Dispose(bool disposing){if(disposing)ReleaseSurface();base.Dispose(disposing);}
 protected Graphics BeginInk(int w,int h){
  if(surface.Width!=w||surface.Height!=h||Canvas==null){
   ReleaseSurface();surface=new Size(w,h);
   var info=new Info{bytes=40,width=w,height=-h,planes=1,bpp=32};
   IntPtr pixels;
   dc=CreateCompatibleDC(IntPtr.Zero);
   bits=CreateDIBSection(dc,ref info,0,out pixels,IntPtr.Zero,0);
   if(dc==IntPtr.Zero||bits==IntPtr.Zero||pixels==IntPtr.Zero)throw new Win32Exception();
   old=SelectObject(dc,bits);
   Canvas=new Bitmap(w,h,w*4,PixelFormat.Format32bppPArgb,pixels);
   Ink=Graphics.FromImage(Canvas);
   Ink.SmoothingMode=SmoothingMode.AntiAlias;
   Ink.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
   Ink.InterpolationMode=InterpolationMode.HighQualityBilinear;
   Ink.PixelOffsetMode=PixelOffsetMode.HighQuality;
  }
  Ink.ResetTransform();Ink.Clear(Color.Transparent);return Ink;
 }
 protected void Present(Point pt,byte opacity){
  Ink.Flush(FlushIntention.Sync);
  var b=new Blend{opacity=opacity,alpha=1};var start=Point.Empty;
  if(!Visible)Bounds=new Rectangle(pt,surface);
  if(!UpdateLayeredWindow(Handle,IntPtr.Zero,ref pt,ref surface,dc,ref start,0,ref b,2))throw new Win32Exception();
  if(!Visible){Show();SetWindowPos(Handle,new IntPtr(-1),pt.X,pt.Y,surface.Width,surface.Height,0x10);}
 }
 public void MoveSurface(Point pt){
  if(Visible&&pt!=Location)SetWindowPos(Handle,IntPtr.Zero,pt.X,pt.Y,0,0,0x15);
 }
 public void RestSurface(){Hide();ReleaseSurface();}
}

// 气泡与角色的命中区域独立，任何位置都能点穿。优先横排短句，长句在标点处换行。
sealed class PetBubble:PetSurface {
 int tail;
 string last;
 float lastScale;
 bool below;
 public PetBubble():base(true){}
 static GraphicsPath Round(float x,float y,float w,float h,float r){
  var p=new GraphicsPath();float d=r*2;
  p.AddArc(x,y,d,d,180,90);p.AddArc(x+w-d,y,d,d,270,90);
  p.AddArc(x+w-d,y+h-d,d,d,0,90);p.AddArc(x,y+h-d,d,d,90,90);
  p.CloseFigure();return p;
 }
 static string Wrap(string s){
  if(s.Length<=14)return s;
  int mid=(s.Length+1)/2;
  for(int d=0;d<4;d++)foreach(int i in new[]{mid+d,mid-d})
   if(i<=14&&"！？，。…、～".Contains(s.Substring(i-1,1)))return s.Insert(i,"\n");
  return s.Insert(mid,"\n");
 }
 public void Say(string text,Rectangle actor,Rectangle work,float scale,int lift){
  string line=Wrap(text);
  var parts=line.Split('\n');int count=parts[0].Length;
  if(parts.Length>1)count=Math.Max(count,parts[1].Length);
  int w=(int)Math.Ceiling((count*14.5+56)*scale),h=(int)Math.Ceiling((parts.Length==1?56:77)*scale);
  int center=actor.Left+actor.Width/2;
  int x=(int)PetScene.Clamp(center-w/2,work.Left,work.Right-w);
  int y=actor.Top+lift-h+(int)(8*scale);
  bool down=y<work.Top;
  if(down)y=Math.Min(work.Bottom-h,actor.Bottom+(int)(1*scale));
  int pointer=(int)PetScene.Clamp(center-x,22*scale,w-22*scale);
  var at=new Point(x,y);
  if(Visible&&text==last&&tail==pointer&&lastScale==scale&&down==below){MoveSurface(at);return;}
  below=down;tail=pointer;last=text;lastScale=scale;
  var g=BeginInk(w,h);g.ScaleTransform(scale,scale);
  float W=w/scale,H=h/scale,top=down?12:3,body=H-17,cy=top+body/2;
  for(int a=3;a>0;a--)using(var shape=Round(5-a,top+2-a,W-10+2*a,body+2*a,16+a))
   using(var shade=new SolidBrush(Color.FromArgb(18,20,41,96)))g.FillPath(shade,shape);
  using(var card=Round(5,top,W-10,body,16))
  using(var fill=new LinearGradientBrush(new PointF(0,top),new PointF(0,top+body),Color.White,Color.FromArgb(245,249,255)))
  using(var stroke=new Pen(Color.FromArgb(162,191,239),1.15f)){
   g.FillPath(fill,card);g.DrawPath(stroke,card);
   float tip=pointer/scale,ay=down?top:top+body;
   var tri=new[]{new PointF(tip-7,ay),new PointF(tip,ay+(down?-8:8)),new PointF(tip+7,ay)};
   using(var white=new SolidBrush(down?Color.White:Color.FromArgb(245,249,255)))
    using(var pen=new Pen(white,2)){g.FillPolygon(white,tri);g.DrawLine(pen,tri[0],tri[2]);}
   g.DrawLines(stroke,tri);
  }
  // 一只带小水花的蓝鲸作为发言印记。
  using(var blue=new SolidBrush(Color.FromArgb(73,120,211)))
  using(var drop=new Pen(Color.FromArgb(89,174,233),1.6f)){
   g.FillEllipse(blue,15,cy-4,15,11);
   g.FillPolygon(blue,new[]{new PointF(26,cy),new PointF(29,cy-6),new PointF(31,cy-4),new PointF(35,cy-6),new PointF(33,cy),new PointF(28,cy+3)});
   g.FillEllipse(Brushes.White,18,cy,2.3f,2.3f);
   g.DrawArc(drop,18,cy-9,4,6,260,100);g.DrawArc(drop,24,cy-10,5,7,180,88);
  }
  using(var f=new Font("Microsoft YaHei UI",13.35f,FontStyle.Bold,GraphicsUnit.Pixel))
  using(var navy=new SolidBrush(Color.FromArgb(39,63,114)))
  using(var align=new StringFormat{LineAlignment=StringAlignment.Center,Alignment=StringAlignment.Near,FormatFlags=StringFormatFlags.NoWrap}){
   g.DrawString(line,f,navy,new RectangleF(40,top,W-46,body),align);
  }
  Present(at,255);
 }
}
