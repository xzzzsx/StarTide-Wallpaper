// 只根据本机前台程序的类别决定动作。下面的计算不依赖窗口句柄，便于离线重放。
using System;
using System.Drawing;

static class PetScene {
 public static string Category(string exe) {
  switch ((exe??"").ToLowerInvariant()) {
   case "idea64": case "idea": case "pycharm64": case "devenv": case "code":
   case "cursor": case "windsurf": case "trae": case "antigravity": case "webstorm64":
   case "rider64": case "eclipse": case "codex": case "windowsterminal": case "powershell":
   case "pwsh": case "cmd": case "mobaxterm": case "xshell": case "git-bash": return "code";
   case "excel": case "et": case "soffice.bin": return "sheet";
   case "winword": case "wps": case "notepad": case "notepad++": case "typora":
   case "obsidian": case "orca": case "onenote": return "word";
   case "mspaint": case "photoshop": case "figma": case "krita": case "draw.io":
   case "powerpnt": case "wpp": case "illustrator": case "inkscape": return "draw";
   case "cloudmusic": case "qqmusic": case "spotify": case "kugou": case "foobar2000": return "music";
   case "potplayermini64": case "potplayermini": case "vlc": case "mpv": case "bilibili":
   case "douyin": case "wmplayer": case "mpc-hc64": return "video";
   case "wechat": case "weixin": case "qq": case "tim": case "dingtalk": case "feishu":
   case "wxwork": case "telegram": case "discord": case "slack": return "chat";
   case "chrome": case "firefox": case "msedge": case "vivaldi": case "brave": case "opera": return "web";
   case "acrord32": case "acrobat": case "sumatrapdf": case "calibre": case "foxitpdfreader": return "read";
   case "wemeetapp": case "wemeet": case "zoom": case "ms-teams": case "teams": case "obs64":
   case "mstsc": case "classin": return "quiet";
   default: return "work";
  }
 }
 public static bool Full(Rectangle visible, Rectangle monitor) {
  return monitor.Width>0 && monitor.Height>0 && visible.Left<=monitor.Left+1 &&
    visible.Top<=monitor.Top+1 && visible.Right>=monitor.Right-1 && visible.Bottom>=monitor.Bottom-1;
 }
 public static string Activity(string kind) {
  switch(kind){
   case "code": case "read": case "web": return "read";
   case "word": case "chat": return "letter";
   case "sheet": case "draw": return "paint";
   case "music": return "music";
   case "video": return "tea";
   default: return "hug";
  }
 }
 public static string Part(double u,double v) {
  if(v<.345)return "head";
  if(v>.62&&Math.Abs(u-.5)>.225)return "tail";
  return "face";
 }
 // 只在窗顶有整只鲸鲸的空间时着陆。Windows 工作区已扣除了任务栏。
 public static bool Shelf(Rectangle work,Rectangle app,int size){
  return app.Width>=size && app.Height>=60 && app.Top>=work.Top+size &&
    app.Top<work.Bottom-40 && Math.Min(work.Right,app.Right)-Math.Max(work.Left,app.Left)>=size;
 }
 public static double Clamp(double n,double lo,double hi){return Math.Max(lo,Math.Min(n,Math.Max(lo,hi)));}
 public static double Ease(double n){n=Clamp(n,0,1);return n*n*(3-2*n);}
 public static int Frame(string a,double t,double left){
  switch(a){
   case "run":return (int)(t*9.6)%4;
   case "walkin":return 66+(int)(t*7.5)%4;
   case "wave":return t<.14?4:5;
   case "land":return 6;
   case "drag":return 7;
   case "shy":return 16;
   case "heart":return 17;
   case "wink":return 18;
   case "surprise":return 19;
   case "hug":return 14;
   case "rest":return 15;
   case "hi":return t<.28?70:t<.6?71:t<.93?72:t<1.8?73:t<2.16?72:70;
   case "sleep":return left<1.3?33:t<.91?28:t<1.57?29:t<2.06?30:t%9>7?32:31;
   case "rice":
    if(t<.9)return 20;
    if(t<6.42){double p=(t-.9)%1.84;return p<.42?21:p<.79?22:p<1.12?23:24;}
    return t<7.32?25:t<8.28?26:27;
   case "read":return t%2.72<1.92?34:35;
   case "paint":return t%1.82<1.16?36:37;
   case "tea":return t%2.92<1.8?38:39;
   case "letter":return t%2.11<1.32?40:41;
   case "photo":return t<.76?42:t<1.64?43:t<1.95?44:t<2.73?43:45;
   case "stretch":return t<.66?46:t<1.26?47:t<2.96?48:t<3.6?47:49;
   case "fish":return t%3.5<2.23?50:51;
   case "stars":return t%3.24<2.12?52:53;
   case "bubble":return t<.6?58:left<1?61:t%2.55<1.6?59:60;
   case "music":return t%2.2<1.7?5:18;
   case "hop":return t<.12||t>.9?6:t<.45?12:7;
   default:return 4;
  }
 }
}

// 位置的原点是脚底。窗沿移动时只更新锚点，消失时使用重力落到工作区底部。
sealed class PetMotion {
 public Rectangle Work, Ledge;
 public int Size, Face=1;
 public double X,Y,Goal,Ground,SpeedY,MinX,MaxX;
 public bool Flying,Walking,Dragging,OnEdge;
 double jumpOrigin,jumpX,jumpAge,jumpSeconds,landX;
 bool jumping;
 public bool Jumping{get{return jumping;}}
 public void Area(Rectangle work,int size) {
  Work=work;Size=size;
  Floor();
  X=LimitX(X);Y=LimitY(Y);
 }
 public double LimitX(double x){return PetScene.Clamp(x,Work.Left+Size*.5,Work.Right-Size*.5);}
 public double LimitY(double y){return PetScene.Clamp(y,Work.Top+Size,Work.Bottom);}
 void Floor(){
  Ledge=Rectangle.Empty;OnEdge=false;MinX=Work.Left+Size*.5;MaxX=Work.Right-Size*.5;Ground=Work.Bottom;
 }
 public void Appear(){
  if(X<=Work.Left+Size*.51||X>Work.Right-Size*.49)X=LimitX(Work.Right-Size*1.14);
  Y=Ground;Walking=Flying=jumping=Dragging=false;SpeedY=0;
 }
 public void Drag(double x,double y){
  Floor();Flying=Walking=jumping=false;Dragging=true;SpeedY=0;X=LimitX(x);Y=LimitY(y);
 }
 public void Drop(Rectangle ledge){
  Dragging=false;
  if(PetScene.Shelf(Work,ledge,Size)&&X>=ledge.Left&&X<=ledge.Right&&Y<=ledge.Top+Size*.24) {
   Edge(ledge);X=PetScene.Clamp(X,MinX,MaxX);Y=Math.Min(Y,Ground);
  } else Floor();
  Flying=true;SpeedY=0;
 }
 void Edge(Rectangle r) {
  Ledge=r;OnEdge=true;Ground=r.Top;MinX=LimitX(r.Left+Size*.28);MaxX=LimitX(r.Right-Size*.28);
  if(MaxX<MinX)MaxX=MinX;
 }
 public void Follow(Rectangle ledge) {
  if(Dragging||!OnEdge)return;
  if(!PetScene.Shelf(Work,ledge,Size)){
   Floor();Flying=true;Walking=jumping=false;SpeedY=0;return;
  }
  int dx=ledge.Left-Ledge.Left;
  Edge(ledge);Goal=PetScene.Clamp(Goal+dx,MinX,MaxX);
  landX=PetScene.Clamp(landX+dx,MinX,MaxX);
  if(!jumping)X=PetScene.Clamp(X+dx,MinX,MaxX);
  if(!Flying)Y=Ground;
 }
 public void Leap(Rectangle ledge){
  if(Dragging||Flying||OnEdge||!PetScene.Shelf(Work,ledge,Size))return;
  jumpOrigin=Y;jumpX=X;jumpAge=0;
  Edge(ledge);landX=PetScene.Clamp(X,MinX,MaxX);Face=landX>jumpX?-1:1;
  jumpSeconds=PetScene.Clamp(.58+(Math.Abs(jumpX-landX)+Math.Abs(jumpOrigin-Ground))/1460,.68,1.38);
  Flying=jumping=true;Walking=false;
 }
 public void Walk(double to) {
  if(Flying||Dragging)return;
  Goal=PetScene.Clamp(to,MinX,MaxX);Walking=Math.Abs(X-Goal)>4;
  if(Walking)Face=Goal>X?-1:1;
 }
 public bool Step(double dt) {
  if(Dragging)return false;
  if(Flying) {
   if(jumping) {
    jumpAge+=dt;double p=Math.Min(1,jumpAge/jumpSeconds);
    X=jumpX+(landX-jumpX)*PetScene.Ease(p);
    double peak=Math.Min(Size*.61,Math.Max(0,Ground-Work.Top-Size));
    Y=LimitY(Ground+(jumpOrigin-Ground)*(1-p)*(1-p)-peak*4*p*(1-p));
    if(p<1)return false;
   } else {
    SpeedY=Math.Min(Size*9,SpeedY+Size*15*dt);Y+=SpeedY*dt;
    if(Y<Ground)return false;
   }
   Y=Ground;Flying=jumping=false;SpeedY=0;return true;
  }
  if(Walking) {
   var move=Size*1.18*dt;
   if(Math.Abs(Goal-X)<=move){X=Goal;Walking=false;}
   else X+=Math.Sign(Goal-X)*move;
  }
  return false;
 }
}
