// 星潮初遇 · 窗边陪伴。前台进程名只在本机瞬间归类，无截图、读标题、键盘监听或联网。
using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Diagnostics;
using System.Windows.Forms;
using System.Runtime.InteropServices;

sealed class DeskPet:PetSurface {
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint id);
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Frame f);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,System.Text.StringBuilder text,int len);
 [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h,int key,out Frame frame,int len);
 [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LastInput input);
 [DllImport("user32.dll")] static extern IntPtr RegisterPowerSettingNotification(IntPtr h,ref Guid setting,uint flags);
 [DllImport("user32.dll")] static extern bool UnregisterPowerSettingNotification(IntPtr registration);
 [DllImport("wtsapi32.dll")] static extern bool WTSRegisterSessionNotification(IntPtr h,int flags);
 [DllImport("wtsapi32.dll")] static extern bool WTSUnRegisterSessionNotification(IntPtr h);
 [StructLayout(LayoutKind.Sequential)] struct LastInput{public uint length,last;}
 [StructLayout(LayoutKind.Sequential)] struct Frame{public int left,top,right,bottom;}
 static Guid displayState=new Guid("6fe69556-704a-47a0-8f24-c28d936fda47");
 static readonly IntPtr Zero=IntPtr.Zero;
 readonly PetMotion motion=new PetMotion();
 readonly PetBubble bubble=new PetBubble();
 readonly Timer frames=new Timer();
 readonly Stopwatch clock=Stopwatch.StartNew();
 readonly Random random=new Random();
 readonly PetDiary diary;
 readonly string config,atlasPath;
 readonly bool solo;
 readonly Action<string> request;
 readonly uint self;
 readonly ContextMenuStrip popup=new ContextMenuStrip();
 Bitmap sheet;
 IntPtr watched,displayToken;
 Rectangle app,monitor;
 string activity="work",act="wave",words;
 bool sleeping,screenOff,registered,locked,disposed,press,showing,air,quiet,hover,pending,stay,react=true,stop,paused;
 bool opening;
 int size=168,mode,variant,lastFood=-1;
 double due,started,nowFrame,wordUntil,showAt,appDue,nextChat,idle,nextMove,nextLife,lastVisit=-100,lastUser=-100,holdUntil,restAt=2700,releaseAt,exitStart=-1,quietUntil;
 Point grab,pressAt;
 bool enterLeft;
 public string Rim{get{return motion.X<motion.Work.Left+motion.Work.Width*.5?"left":"right";}}
 double Today{get{return clock.Elapsed.TotalSeconds;}}
 public bool Away{get{return showing;}}
 public bool Returning{get{return showing&&!solo&&mode==0&&exitStart>=0;}}
 public bool Paused{get{return paused;}}
 public int Mode{get{return mode;}}
 public DeskPet(string folder,string profile,bool standalone,Action<string> command):base(false){
  solo=standalone;request=command;
  using(var p=Process.GetCurrentProcess())self=(uint)p.Id;
  config=Path.Combine(profile,"窗边设置.txt");atlasPath=Path.Combine(folder,"site","companion.png");
  if(!File.Exists(atlasPath))throw new FileNotFoundException("桌宠图集未安装");
  diary=new PetDiary(profile);
  LoadPrefs();
  frames.Tick+=(s,e)=>Tick();
  popup.Opening+=(s,e)=>RefreshMenu(popup);
  AddMenu(popup);
  popup.Items.Add(new ToolStripSeparator());
  popup.Items.Add(solo?"退出桌宠":"退出星潮初遇",null,(s,e)=>request("exit"));
  if(solo){
   registered=WTSRegisterSessionNotification(Handle,0);
   displayToken=RegisterPowerSettingNotification(Handle,ref displayState,0);
  }
 }
 protected override void WndProc(ref Message m) {
  if(solo&&m.Msg==0x2b1&&(m.WParam.ToInt64()==7||m.WParam.ToInt64()==8))locked=m.WParam.ToInt64()==7;
  if(solo&&m.Msg==0x218&&m.WParam.ToInt64()==0x8013&&m.LParam!=Zero){
   var key=(Guid)Marshal.PtrToStructure(m.LParam,typeof(Guid));
   if(key==displayState&&Marshal.ReadInt32(m.LParam,16)>=4)screenOff=Marshal.ReadInt32(m.LParam,20)==0;
  }
  base.WndProc(ref m);
 }
 protected override void Dispose(bool disposing){
  if(disposing&&!disposed){
   disposed=true;
   if(registered)WTSUnRegisterSessionNotification(Handle);
   if(displayToken!=Zero)UnregisterPowerSettingNotification(displayToken);
   frames.Dispose();bubble.Dispose();popup.Dispose();FreeSheet();
  }
  base.Dispose(disposing);
 }
 void LoadPrefs(){
  try{
   if(!File.Exists(config)||new FileInfo(config).Length>128)return;
   string[] p=File.ReadAllText(config).Trim().Split(',');
   if(p.Length!=6)return;
   int m,b,x;
   if(int.TryParse(p[0],out m)&&m>=0&&m<3)mode=m;
   if(int.TryParse(p[1],out b)&&(b==126||b==168||b==216))size=b;
   stay=p[2]=="1";react=p[3]!="0";quiet=p[4]=="1";
   if(int.TryParse(p[5],out x))motion.X=x;
  }catch(IOException){}catch(UnauthorizedAccessException){}
 }
 void SavePrefs(){
  try{File.WriteAllText(config,String.Join(",",mode,size,stay?1:0,react?1:0,quiet?1:0,(int)motion.X));}
  catch(IOException){}catch(UnauthorizedAccessException){}
 }
 public void SetMode(int next){
  mode=next;holdUntil=0;
  if(next==1) {Through=false;quietUntil=0;ShowGreeting();}
  if(next==2)Dismiss();
  SavePrefs();
 }
 public void HoldHome(double seconds){holdUntil=Today+seconds;Dismiss();}
 public void Pause(bool value){paused=value;if(value)Dismiss();}
 public void Summon(){
  if(!solo)SetMode(1);
  else {Through=false;quietUntil=0;ShowGreeting();}
  Pause(false);
 }
 public string Diagnostic(){
  return (solo?"独立":"联动")+" 模式="+mode+" 窗外="+showing+" 可见="+Visible+" 穿透="+Through+
    " 动作="+act+" 坐标="+(int)motion.X+","+(int)motion.Y+" 窗沿="+motion.OnEdge+
    " 尺寸="+size+" 气泡="+bubble.Visible+" 绘制定时="+(frames.Enabled?frames.Interval:0);
 }
 public void AddMenu(ContextMenuStrip m){
  if(!solo){
   m.Items.Add("跟随桌面 · 打开软件时出来",null,(s,e)=>SetMode(0)).Name="link";
   m.Items.Add("一直在窗外",null,(s,e)=>Summon()).Name="pin";
   m.Items.Add("只留壁纸",null,(s,e)=>SetMode(2)).Name="home";
   m.Items.Add("只开桌宠，关闭壁纸",null,(s,e)=>request("solo"));
  }else m.Items.Add("打开壁纸联动",null,(s,e)=>request("link"));
  m.Items.Add(new ToolStripSeparator());
  m.Items.Add("喂一碗大白饭",null,(s,e)=>Interact("feed")).Name="feed";
  m.Items.Add("陪她玩一会儿",null,(s,e)=>Interact("play")).Name="play";
  m.Items.Add("看陪伴日记",null,(s,e)=>OpenDiary());
  var opts=new ToolStripMenuItem("陪伴设置");
  foreach(int px in new[]{126,168,216}){
   int val=px;
   opts.DropDownItems.Add((px==126?"小巧":px==168?"标准":"放大")+"  ·  "+px+" 像素",null,(s,e)=>ResizePet(val)).Name="px"+px;
  }
  opts.DropDownItems.Add(new ToolStripSeparator());
  opts.DropDownItems.Add("根据软件类别做动作",null,(s,e)=>{react=!react;watched=Zero;pending=false;SavePrefs();}).Name="react";
  opts.DropDownItems.Add("原地陪伴，停止散步和上窗沿",null,(s,e)=>{stay=!stay;motion.Walking=false;if(stay)motion.Follow(Rectangle.Empty);SavePrefs();}).Name="stay";
  opts.DropDownItems.Add("只在互动时冒泡",null,(s,e)=>{quiet=!quiet;ClearBubble();SavePrefs();}).Name="quiet";
  opts.DropDownItems.Add("鼠标穿透 · 从托盘恢复",null,(s,e)=>{Through=!Through;hover=false;}).Name="through";
  opts.DropDownItems.Add("回到主屏右下角",null,(s,e)=>{Dismiss();motion.Work=Rectangle.Empty;motion.X=0;Through=false;quietUntil=0;SavePrefs();});
  opts.DropDownItems.Add("清空陪伴日记…",null,(s,e)=>{
   if(MessageBox.Show("要清除相伴日期和最近七天的互动次数吗？","鲸鲸的陪伴日记",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes){diary.Clear();OpenDiary();}
  });
  opts.Name="opts";m.Items.Add(opts);
  m.Items.Add("暂时藏起来 · 15 分钟",null,(s,e)=>{quietUntil=Today+900;Dismiss();}).Name="hide";
  m.Items.Add("叫她回来",null,(s,e)=>Summon()).Name="resume";
  if(m!=popup)m.Opening+=(s,e)=>RefreshMenu(m);
 }
 void RefreshMenu(ContextMenuStrip m){
  if(!solo){
   ((ToolStripMenuItem)m.Items["link"]).Checked=mode==0;
   ((ToolStripMenuItem)m.Items["pin"]).Checked=mode==1;
   ((ToolStripMenuItem)m.Items["home"]).Checked=mode==2;
  }
  var sub=((ToolStripMenuItem)m.Items["opts"]).DropDownItems;
  foreach(int px in new[]{126,168,216})((ToolStripMenuItem)sub["px"+px]).Checked=px==size;
  ((ToolStripMenuItem)sub["react"]).Checked=react;((ToolStripMenuItem)sub["stay"]).Checked=stay;
  ((ToolStripMenuItem)sub["quiet"]).Checked=quiet;((ToolStripMenuItem)sub["through"]).Checked=Through;
  m.Items["resume"].Visible=Through||quietUntil>Today||!showing||paused;
  m.Items["hide"].Visible=showing;m.Items["feed"].Enabled=m.Items["play"].Enabled=showing;
 }
 void OpenDiary(){
  MessageBox.Show(diary.Summary(),"星潮初遇 · 鲸鲸的陪伴日记",MessageBoxButtons.OK,MessageBoxIcon.None);
 }
 void ResizePet(int value){
  if(size==value)return;
  size=value;FreeSheet();Dismiss();SavePrefs();
 }
 void FreeSheet(){if(sheet!=null){sheet.Dispose();sheet=null;}}
 void LoadSheet(){
  if(sheet!=null)return;
  var file=size==168?atlasPath:Path.Combine(Path.GetDirectoryName(atlasPath),"companion-"+size+".png");
  using(var source=new Bitmap(file)){
   if(source.Width!=size*8||source.Height!=size*10)throw new InvalidDataException("桌宠图集规格有误");
   sheet=source.Clone(new Rectangle(0,0,source.Width,source.Height),PixelFormat.Format32bppPArgb);
  }
 }
 static double InactiveSeconds(){
  LastInput i=new LastInput{length=8};
  return GetLastInputInfo(ref i)?unchecked((uint)Environment.TickCount-i.last)*.001:0;
 }
 static Rectangle AppFrame(IntPtr h){
  if(h==Zero||IsIconic(h)||!IsWindowVisible(h))return Rectangle.Empty;
  Frame r;
  if(DwmGetWindowAttribute(h,9,out r,16)!=0&&!GetWindowRect(h,out r))return Rectangle.Empty;
  return Rectangle.FromLTRB(r.left,r.top,r.right,r.bottom);
 }
 string Kind(uint pid) {
  try{using(var process=Process.GetProcessById((int)pid))return PetScene.Category(process.ProcessName);}
  catch(ArgumentException){}catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
  return "work";
 }
 // 仅在前台窗口变化时查询一次软件类别。不会读取或存储标题、文档、键入内容。
 bool onDesk,utility;
 uint observedPid;
 void ObserveApp(IntPtr fg,bool desk,double now){
  uint pid=0;if(fg!=Zero)GetWindowThreadProcessId(fg,out pid);
  if(pid==self||fg==Zero)return;
  if(watched!=fg||pid!=observedPid||desk!=onDesk&&desk){
   var s=new System.Text.StringBuilder(80);GetClassName(fg,s,s.Capacity);
   var cl=s.ToString();
   if(cl=="#32768"||cl=="tooltips_class32"||cl=="Shell_TrayWnd"||cl=="Shell_SecondaryTrayWnd"||cl=="NotifyIconOverflowWindow")return;
   if(watched!=fg&&motion.OnEdge){motion.Follow(Rectangle.Empty);nextMove=now+3;}
   watched=fg;observedPid=pid;
   onDesk=desk||cl=="Progman"||cl=="WorkerW";
   utility=cl=="Windows.UI.Core.CoreWindow"||cl=="MultitaskingViewFrame";
   string next=onDesk||utility?"work":Kind(pid);
   if(!react&&next!="quiet")next="work";
   if(activity!=next||onDesk){activity=next;pending=!onDesk;appDue=now+1.7;}
  }
  if(watched!=Zero)app=onDesk||utility?Rectangle.Empty:AppFrame(watched);
 }
 public void Poll(bool desk,bool blocked){
  double now=Today;
  if(disposed)return;
  bool disabled=stop||blocked||locked||screenOff||paused||now<quietUntil||now<holdUntil||(!solo&&mode==2);
  if(disabled){
   Dismiss();
   if(sheet!=null&&(now>releaseAt||locked||screenOff||blocked||(!solo&&mode==2)))FreeSheet();
   return;
  }
  if(!popup.Visible)ObserveApp(GetForegroundWindow(),desk,now);
  // 默认在主屏生活。拖到另一块屏幕后，跟随落点所在屏幕。
  var screen=motion.Work.IsEmpty?Screen.PrimaryScreen:Screen.FromPoint(new Point((int)motion.X,(int)motion.Y-8));
  if(motion.Work!=screen.WorkingArea||size!=motion.Size||monitor!=screen.Bounds){
   bool first=motion.Work.IsEmpty;
   monitor=screen.Bounds;motion.Area(screen.WorkingArea,size);
   if(first&&motion.X<=motion.MinX+.1)motion.X=0;
   if(!motion.Dragging)motion.Appear();
  }
  idle=InactiveSeconds();
  if(activity=="quiet"||PetScene.Full(app,monitor)||utility||(!solo&&mode==0&&onDesk&&!press&&!popup.Visible)){
   if(!solo&&mode==0&&onDesk&&!utility&&showing&&idle<10){
    if(exitStart<0){exitStart=now;ClearBubble();frames.Interval=18;opening=false;motion.Walking=false;enterLeft=Rim=="left";}
    if(now-exitStart<.58)return;
   }
   Dismiss();
   if(now>releaseAt)FreeSheet();
   return;
  }
  exitStart=-1;
  if(!showing){
   try{
    LoadSheet();now=Today;
    motion.Appear();showing=true;showAt=nowFrame=now;air=false;opening=true;enterLeft=Rim=="left";
    ShowGreeting();lastVisit=now;
    nextMove=now+3.4;nextLife=now+10;
    pending=react&&!onDesk;appDue=now+2.2;
    Tick();frames.Start();
   }catch(Exception){stop=true;Dismiss();FreeSheet();throw;}
  }
  if(motion.OnEdge&&!press)motion.Follow(app);
  if(motion.Flying&&frames.Interval>25)frames.Interval=22;
  if(idle>=95&&!sleeping&&!press&&!popup.Visible&&!motion.Flying){
   sleeping=true;Do("sleep",86400);ClearBubble();
  }else if(sleeping&&idle<95){
   sleeping=false;Do("stretch",4.5);Say("return",false);nextLife=now+7;
  }
  if(showing&&nowFrame+1.5<now)Tick();
 }
 public void Dismiss(){
  if(!showing)return;
  frames.Stop();press=false;Capture=false;ClearBubble();RestSurface();showing=false;
  motion.Dragging=false;motion.Follow(Rectangle.Empty);sleeping=hover=false;releaseAt=Today+25;exitStart=-1;
 }
 void ShowGreeting(){
  if(!showing)return;
  Do("wave",2.05);
  if(Today-lastVisit>25)Say("hello",false);
 }
 void Do(string what,double seconds){
  motion.Walking=false;act=what;started=Today;due=started+seconds;
 }
 void ClearBubble(){words=null;wordUntil=0;if(bubble.Visible)bubble.RestSurface();}
 void Say(string kind,bool manual){
  double now=Today;
  if(!manual&&(quiet||now<nextChat||idle>65))return;
  words=diary.React(kind);wordUntil=now+4.7;
  nextChat=now+(manual?36:74);
 }
 void Interact(string kind){
  if(!showing)return;
  lastUser=Today;sleeping=false;nextMove=nextLife=lastUser+12;pending=false;
  variant++;
  switch(kind){
   case "feed":Do("rice",9.8);break;
   case "play":Do(new[]{"hi","hop","bubble","photo","hug"}[(variant-1)%5],4.8);break;
   case "head":Do(new[]{"heart","wink","shy","hi"}[variant%4],2.7);break;
   case "face":Do(new[]{"wink","shy","surprise","heart"}[variant%4],2.45);break;
   default:Do(variant%2==1?"hop":"surprise",1.13);break;
  }
  Say(kind,true);Tick();
 }
 protected override void OnMouseDown(MouseEventArgs e){
  base.OnMouseDown(e);
  if(e.Button!=MouseButtons.Left||Through)return;
  grab=e.Location;pressAt=Cursor.Position;press=true;Capture=true;opening=false;exitStart=-1;
  motion.Walking=false;
 }
 protected override void OnMouseEnter(EventArgs e){base.OnMouseEnter(e);hover=true;}
 protected override void OnMouseLeave(EventArgs e){base.OnMouseLeave(e);hover=false;}
 protected override void OnMouseMove(MouseEventArgs e){
  base.OnMouseMove(e);if(!press)return;
  var pos=Cursor.Position;
  if(!motion.Dragging&&Math.Abs(pos.X-pressAt.X)+Math.Abs(pos.Y-pressAt.Y)<6)return;
  if(!motion.Dragging){Do("drag",60);ClearBubble();}
  var screen=Screen.FromPoint(pos);
  if(screen.WorkingArea!=motion.Work){monitor=screen.Bounds;motion.Area(screen.WorkingArea,size);}
  motion.Drag(pos.X-grab.X+size*.5,pos.Y-grab.Y+size);MoveSurface(LocationNow);
 }
 protected override void OnMouseUp(MouseEventArgs e){
  base.OnMouseUp(e);
  if(e.Button==MouseButtons.Right&&showing&&!Through){popup.Show(Cursor.Position);return;}
  if(!press||e.Button!=MouseButtons.Left)return;
  press=false;Capture=false;
  if(motion.Dragging)EndDrag();
  else Interact(PetScene.Part((double)grab.X/size,(double)grab.Y/size));
 }
 protected override void OnMouseCaptureChanged(EventArgs e){
  base.OnMouseCaptureChanged(e);
  if(press&&!Capture){press=false;if(motion.Dragging)EndDrag();}
 }
 void EndDrag(){
  lastUser=Today;nextMove=nextLife=lastUser+9;
  motion.Drop(stay?Rectangle.Empty:app);pending=false;
  Do("land",.53);SavePrefs();Tick();
 }
 Point LocationNow{get{return new Point((int)Math.Round(motion.X-size*.5),(int)Math.Round(motion.Y-size));}}
 string NextLife(){
  var time=DateTime.Now;int hour=time.Hour;
  if((hour==7||hour==12||hour==18)&&lastFood!=hour){lastFood=hour;return "rice";}
  if(hour>=23||hour<6)return random.Next(4)==0?"stars":"sleep";
  if(random.Next(4)==0&&react&&activity!="work")return PetScene.Activity(activity);
  string[] list={"bubble","read","photo","paint","tea","fish","letter","hug","stretch","hi","hop","rest"};
  return list[random.Next(list.Length)];
 }
 void Choose(double now){
  if(motion.Dragging||motion.Flying||popup.Visible||press||sleeping||exitStart>=0)return;
  if(motion.Walking){if(hover&&!Through)motion.Walking=false;else return;}
  if(now>=due&&act!="stand")Do("stand",60);
  if((!Through&&hover)||now-lastUser<3)return;
  if(pending&&now>=appDue&&now-lastUser>=7&&react){
   pending=false;
   Do(PetScene.Activity(activity),7.2);Say(activity,false);
   nextLife=now+11;nextMove=Math.Max(nextMove,now+1.35);
  }
  if(!stay&&!motion.OnEdge&&now>=nextMove&&PetScene.Shelf(motion.Work,app,size)){
   motion.Leap(app);nextMove=now+16;ClearBubble();return;
  }
  if(act!="stand")return;
  if(now>=restAt&&idle<60){
   Do("stretch",4.6);Say("rest",false);restAt=now+2700;return;
  }
  if(now>=nextLife){
   string next=NextLife();
   double span=next=="sleep"?22:next=="rice"?9.8:next=="hop"?1.1:next=="stretch"?4.4:next=="hi"?2.7:5.8+random.NextDouble()*3;
   Do(next,span);nextLife=now+span+random.Next(8,18);
   if(now>nextChat&&random.Next(4)==0)Say(next=="sleep"?"sleep":"idle",false);
  }else if(!stay&&now>=nextMove){
   double dist=(.68+random.NextDouble()*1.8)*size;
   double direction=motion.X>motion.MaxX-size?-1:motion.X<motion.MinX+size?1:random.Next(2)==1?-1:1;
   // 留在屏幕两侧或可见窗沿上，避免长时间挡住内容中间。
   if(!motion.OnEdge){
    var w=motion.Work;
    if(motion.X+dist*direction>w.Left+w.Width*.24&&motion.X+dist*direction<w.Left+w.Width*.76)
     direction=motion.X>w.Left+w.Width*.5?1:-1;
   }
   motion.Walk(motion.X+direction*dist);nextMove=now+random.Next(17,34);
  }
 }
 void Tick(){
  if(!showing||disposed||sheet==null)return;
  double now=Today,dt=Math.Min(.09,now-nowFrame);nowFrame=now;
  if(now>=wordUntil&&words!=null)ClearBubble();
  if(motion.OnEdge&&watched!=Zero&&!press&&!popup.Visible&&now>=nextEdge){
   nextEdge=now+.047;app=AppFrame(watched);motion.Follow(app);
  }
  if(motion.Flying&&!air){air=true;ClearBubble();}
  if(motion.Step(dt)){
   air=false;Do("land",.38);nextMove=now+16;
   if(now-lastUser<2.5)Say("land",true);
  }
  if(opening&&now-showAt>.78)opening=false;
  Choose(now);
  bool moving=opening||motion.Walking||motion.Flying||motion.Dragging||exitStart>=0;
  int interval=moving||act=="hop"||act=="hi"||now-started<.48?17:
   act=="sleep"&&now-started>3?440:act=="stand"?125:act=="music"||act=="bubble"?48:75;
  if(frames.Interval!=interval)frames.Interval=interval;
  Render(now);
 }
 double nextEdge;
 static void Spark(Graphics g,float x,float y,float r,int alpha){
  using(var glow=new SolidBrush(Color.FromArgb(alpha/4,255,188,121)))
  using(var light=new SolidBrush(Color.FromArgb(alpha,255,240,187))){
   g.FillEllipse(glow,x-r,y-r,r*2,r*2);
   g.FillPolygon(light,new[]{new PointF(x,y-r*1.42f),new PointF(x+r*.24f,y-r*.26f),
    new PointF(x+r,y),new PointF(x+r*.24f,y+r*.26f),new PointF(x,y+r*1.42f),
    new PointF(x-r*.24f,y+r*.26f),new PointF(x-r,y),new PointF(x-r*.24f,y-r*.26f)});
  }
 }
 void Extras(Graphics g,string action,double a){
  float k=size/168f;
  if(action=="bubble"||action=="music"||action=="heart"||action=="shy"||action=="hi"||action=="wave"){
   for(int i=0;i<3;i++){
    double p=(a*.61+i*.333)%1;
    int alpha=(int)(228*Math.Sin(p*Math.PI));
    float x=(float)(i==1?141+Math.Sin(p*4)*11:21+13*Math.Cos(p*6+i))*k;
    float y=(float)(101-92*p)*k,r=(float)(4+3*Math.Sin(p*3))*k;
    if(action=="bubble"){
     using(var fill=new SolidBrush(Color.FromArgb(alpha/3,125,210,255)))
     using(var edge=new Pen(Color.FromArgb(alpha,217,248,255),1.35f*k)){
      g.FillEllipse(fill,x-r,y-r,r*2,r*2);g.DrawEllipse(edge,x-r,y-r,r*2,r*2);
      g.DrawArc(edge,x-r*.58f,y-r*.55f,r*1.2f,r*1.15f,182,80);
     }
    }else if(action=="music"){
     using(var note=new SolidBrush(Color.FromArgb(alpha,111,191,255)))
     using(var pen=new Pen(note,2.3f*k)){
      g.FillEllipse(note,x-5*k,y,7*k,5*k);g.DrawLines(pen,new[]{new PointF(x+1*k,y+2*k),new PointF(x+1*k,y-11*k),new PointF(x+7*k,y-8*k)});
     }
    }else if(action=="shy"||action=="heart"){
     using(var heart=new GraphicsPath())
     using(var pink=new SolidBrush(Color.FromArgb(alpha,255,140,166)))
     using(var rim=new Pen(Color.FromArgb(alpha,255,241,249),k)){
      heart.AddBezier(x,y+r,x-r*2,y-r*.28f,x-r*.65f,y-r*1.53f,x,y-r*.6f);
      heart.AddBezier(x,y-r*.6f,x+r*.65f,y-r*1.53f,x+r*2,y-r*.28f,x,y+r);
      g.FillPath(pink,heart);g.DrawPath(rim,heart);
     }
    }else Spark(g,x,y,r,alpha);
   }
  }else if(action=="sleep"&&a>2.5){
   using(var f=new Font("Segoe UI",14*k,FontStyle.Bold,GraphicsUnit.Pixel))
   for(int i=0;i<2;i++){
    double p=(a*.34+i*.5)%1;
    using(var ink=new SolidBrush(Color.FromArgb((int)(236*Math.Sin(p*Math.PI)),165,207,255)))
     g.DrawString(i==0?"Z":"z",f,ink,(float)(87+p*20)*k,(float)(92-p*50)*k);
   }
  }
 }
 void Render(double now){
  double a=Math.Max(0,now-started);
  bool leaving=exitStart>=0;
  string active=motion.Dragging?"drag":motion.Walking?"run":opening?"walkin":leaving?"run":act;
  int n=PetScene.Frame(active,active=="run"?now:a,due-now);
  if(motion.Flying)n=motion.Jumping?13:7;
  var pt=LocationNow;
  float k=size/168f;
  double phase=opening?PetScene.Clamp((now-showAt)/.78,0,1):leaving?PetScene.Clamp((now-exitStart)/.58,0,1):1;
  double emerge=opening?PetScene.Ease(phase):leaving?1-PetScene.Ease(phase):1;
  double lift=0;
  if(active=="hop")lift=.47*size*Math.Sin(Math.PI*PetScene.Clamp((a-.12)/.78,0,1));
  if(active=="run")lift=.026*size*Math.Abs(Math.Sin(now*4.8*Math.PI));
  if(active=="music")lift=.035*size*Math.Abs(Math.Sin(a*5.5));
  if(opening||leaving){
   // 接近时斜向跳入，离开时先蓄力，再往同侧的水花里跑。窗口始终在工作区内。
   if(leaving&&phase<.19)n=6;
   double arc=Math.Sin(phase*Math.PI);
   double distance=(enterLeft?-1:1)*(1-emerge)*size*.74;
   pt.X=(int)Math.Round(PetScene.Clamp(pt.X+distance,motion.Work.Left,motion.Work.Right-size));
   lift+=size*arc*(opening?.24:.15);
  }
  pt.Y=Math.Max(motion.Work.Top,pt.Y-(int)Math.Round(lift));
  var g=BeginInk(size,size);
  if(!motion.Flying&&!motion.Dragging&&lift<4*k){
   for(int i=1;i<=3;i++)using(var b=new SolidBrush(Color.FromArgb(24,27,41,92)))
    g.FillEllipse(b,(54-i*5)*k,(161-i)*k,(60+i*10)*k,(3+i)*k);
  }
  bool flip=(leaving?!enterLeft:motion.Face<0)&&(n<=5||n==7||n==12||n==13);
  double turn=active=="drag"?6*Math.Sin(a*6):active=="music"?3.1*Math.Sin(a*5.5):active=="wave"?2.6*Math.Sin(a*5):0;
  var crop=new Rectangle((n%8)*size,(n/8)*size,size,size);
  if(!opening&&!leaving&&turn==0){
   // 普通动作直接拷贝目标尺寸的原像素。呼吸只作整数位移，避免发丝及眼睛随时间忽清忽糊。
   int bob=active=="stand"||active=="sleep"?(int)Math.Round(.82*Math.Sin(now*(active=="sleep"?1.46:2.82))):0;
   if(flip){g.TranslateTransform(size,0);g.ScaleTransform(-1,1);}
   g.InterpolationMode=InterpolationMode.NearestNeighbor;
   g.DrawImage(sheet,new Rectangle(0,bob,size,size),crop,GraphicsUnit.Pixel);
  }else{
   g.InterpolationMode=InterpolationMode.HighQualityBicubic;
   float scale=(float)(.68+.32*emerge);
   g.TranslateTransform(size*.5f,size*.976f);
   if(turn!=0)g.RotateTransform((float)turn);
   g.ScaleTransform(flip?-scale:scale,scale);
   g.DrawImage(sheet,new RectangleF(-size*.5f,-size*.976f,size,size),crop,GraphicsUnit.Pixel);
  }
  g.ResetTransform();
  if(opening||leaving){
   for(int i=0;i<6;i++){
    double p=(phase*1.26+i*.146)%1;
    float x=(float)(size*(.50+Math.Cos(i*7.25)*(.23+p*.19))),y=(float)(size*(.94-p*.61));
    Spark(g,x,y,(float)((3+i%3)*k),(int)(227*Math.Sin(Math.PI*p)));
   }
  }
  if(!motion.Flying)Extras(g,active,a);
  Present(pt,(byte)(255*emerge));
  if(words!=null&&!motion.Flying&&!motion.Dragging&&!opening&&exitStart<0){
   bubble.Say(words,new Rectangle(pt,new Size(size,size)),motion.Work,Math.Min(1.16f,Math.Max(.94f,k)),n>=28&&n<=33?size/3:0);
  }
 }
}
