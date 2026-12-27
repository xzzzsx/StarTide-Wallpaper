// 星潮初遇 / 仅在当前交互会话运行，退出时销毁自己的子窗口，不改壁纸设置。
// 适用 Windows 11 x64。构建请看「编译桌面.ps1」。
using System;
using System.Drawing;
using System.Windows.Forms;
using System.Text;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Windows.Automation;

sealed class TideWindow : Form {
 [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p,IntPtr prev,string cl,string title);
 [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr h,uint m,IntPtr w,IntPtr l,uint f,int ms,out IntPtr result);
 [DllImport("user32.dll")] static extern IntPtr SetParent(IntPtr h,IntPtr p);
 [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int w,int height,int flags);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Rect r);
 [DllImport("user32.dll")] static extern bool ScreenToClient(IntPtr h,ref Point p);
 [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
 [DllImport("user32.dll")] static extern short GetAsyncKeyState(int button);
 [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h,int message,IntPtr w,IntPtr l);
 [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h,int index);
 [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr h,int index,int value);
 [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr h,uint color,byte alpha,uint mask);
 [DllImport("user32.dll")] static extern bool EnumWindows(Visit cb,IntPtr data);
 [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr h);
 delegate bool Visit(IntPtr hwnd, IntPtr data);
 [StructLayout(LayoutKind.Sequential)] struct Rect { public int left,top,right,bottom; }
 static readonly IntPtr Z=IntPtr.Zero;
 static readonly string root=AppDomain.CurrentDomain.BaseDirectory, profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"StarTideWall");
 const string origin="https://stardew-wall.example/";
 static readonly string logPath=Path.Combine(profile,"运行记录.txt");
 static readonly string[] actions={"exit","mute","reload","edit","pause","test","tapcheck","inspect","measure","near","tour","ask"};
 static void Log(string s){try{File.AppendAllText(logPath,DateTime.Now.ToString("MM-dd HH:mm:ss.fff ")+s+Environment.NewLine);}catch{}}
 [STAThread] static void Main(string[] args){
  SetProcessDpiAwarenessContext(new IntPtr(-4));
  Directory.CreateDirectory(profile);
  bool mine;
  using(var m=new System.Threading.Mutex(true,@"Local\StarTideWall-2a180c64",out mine)){
   string arg=args.Length>0?args[0].TrimStart('-','/').ToLowerInvariant():"start";
   if(!mine){
    if(arg=="start")return;
    if(Array.IndexOf(actions,arg)>=0)try{using(var e=System.Threading.EventWaitHandle.OpenExisting(@"Local\StarTideWall-2a180c64-"+arg))e.Set();}catch{}
    return;
   }
   if(arg!="start"&&arg!="test"&&arg!="edit")return;
   Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
   try{
    if(File.Exists(logPath)&&new FileInfo(logPath).Length>200000)File.WriteAllText(logPath,"");
    Application.ThreadException+=(s,e)=>Log(e.Exception.ToString());
    using(var wall=new TideWindow()){
     wall.openOptions=arg=="edit";wall.Launch(arg=="test");Application.Run(new ApplicationContext(wall));
    }
   }catch(Exception e){Log(e.ToString());}
  }
 }
 static IntPtr Child(IntPtr parent,string name){return FindWindowEx(parent,Z,name,null);}
 IntPtr desktop,worker,icons,view,list,mouse;
 bool raised,editing,going,ready,covered,activeDesktop,drag,prevButton,testing;
 bool mutedForWork,openOptions;
 Point previous=new Point(-1,-1);
 Rectangle bounds;
 Form dialog;
 WebView2 web=new WebView2();
 readonly Timer tick=new Timer(),status=new Timer();
 readonly NotifyIcon tray=new NotifyIcon();
 readonly System.Collections.Generic.Dictionary<string,System.Threading.EventWaitHandle> signals=new System.Collections.Generic.Dictionary<string,System.Threading.EventWaitHandle>();
 protected override bool ShowWithoutActivation{get{return true;}}
 public TideWindow(){
  Text="星潮初遇";ShowInTaskbar=false;FormBorderStyle=FormBorderStyle.None;TopLevel=false;AutoScaleMode=AutoScaleMode.None;
  BackColor=Color.FromArgb(25,49,98);web.Dock=DockStyle.Fill;web.DefaultBackgroundColor=BackColor;Controls.Add(web);
  foreach(string k in actions)signals[k]=new System.Threading.EventWaitHandle(false,System.Threading.EventResetMode.AutoReset,@"Local\StarTideWall-2a180c64-"+k);
  FormClosed+=(s,e)=>Clean();
 }
 bool Locate(){
  desktop=Child(Z,"Progman");if(desktop==Z)return false;
  raised=(GetWindowLong(desktop,-20)&0x00200000)!=0;
  IntPtr result;SendMessageTimeout(desktop,0x052C,new IntPtr(13),new IntPtr(1),2,1200,out result);
  worker=icons=view=Z;
  EnumWindows((h,d)=>{
   var check=Child(h,"SHELLDLL_DefView");if(check==Z)return true;
   var found=raised?desktop:FindWindowEx(Z,h,"WorkerW",null);
   if(found==Z||!IsWindowVisible(found))return true;
   icons=h;view=check;worker=found;return false;
  },Z);
  if(worker==Z)return false;
  list=Child(view,"SysListView32");
  return list!=Z;
 }
 void Mount(){
  bounds=Screen.PrimaryScreen.Bounds;
  IntPtr parent=editing?dialog.Handle:worker;
  Point p=bounds.Location;ScreenToClient(parent,ref p);
  if(GetParent(Handle)!=parent)SetParent(Handle,parent);
  if(GetParent(Handle)!=parent)throw new InvalidOperationException("桌面窗口没有挂载成功");
  if(!editing&&raised){
   SetWindowLong(Handle,-20,GetWindowLong(Handle,-20)|0x80000);SetLayeredWindowAttributes(Handle,0,255,2);
  }
  SetWindowPos(Handle,(!editing&&raised)?view:Z,p.X,p.Y,bounds.Width,bounds.Height,0x50);
  Log("挂载 "+(editing?"设置":"桌面")+" parent="+GetParent(Handle)+" icons="+icons+" view="+view+" child="+Handle+" "+bounds);
 }
 public void Launch(bool test){
  testing=test;Log("开始运行");
  // 登录时桌面图标层可能稍后才创建。就绪即继续，避免长时间占用登录过程。
  var wait=System.Diagnostics.Stopwatch.StartNew();
  while(!Locate()){
   if(wait.ElapsedMilliseconds>=30000)throw new InvalidOperationException("未找到图标后面的桌面层");
   System.Threading.Thread.Sleep(500);
  }
  bounds=Screen.PrimaryScreen.Bounds;Size=bounds.Size;
  Mount();Show();
  var menu=new ContextMenuStrip();
  menu.Items.Add("星潮初遇  ·  壁纸设置",null,(s,e)=>Edit());
  menu.Items.Add("来我面前",null,(s,e)=>Send("near"));
  menu.Items.Add("冒个泡",null,(s,e)=>Send("ask"));
  menu.Items.Add("看她的一天 / 结束预览",null,(s,e)=>Send("tour"));
  menu.Items.Add(new ToolStripSeparator());
  menu.Items.Add("暂停 / 继续",null,(s,e)=>Send("pause"));
  menu.Items.Add("立即静音",null,(s,e)=>Send("mute"));
  menu.Items.Add("重新载入",null,(s,e)=>Reload());
  menu.Items.Add(new ToolStripSeparator());
  menu.Items.Add("退出并恢复原桌面",null,(s,e)=>Close());
  tray.Text="星潮初遇 · 双击打开设置";tray.Icon=MakeIcon();tray.ContextMenuStrip=menu;
  tray.DoubleClick+=(s,e)=>Edit();tray.Visible=true;
  tick.Interval=16;tick.Tick+=(s,e)=>Input();
  status.Interval=150;status.Tick+=(s,e)=>MonitorState();status.Start();
  BeginInvoke(new Action(Init));
 }
 Icon MakeIcon(){
  using(var b=new Bitmap(48,48))using(var g=Graphics.FromImage(b)){
   g.SmoothingMode=System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
   g.FillEllipse(Brushes.CornflowerBlue,0,1,46,46);
   g.FillEllipse(Brushes.AliceBlue,5,17,29,20);g.FillEllipse(Brushes.AliceBlue,30,14,6,14);
   g.FillEllipse(Brushes.White,26,10,8,8);g.FillEllipse(Brushes.White,34,8,7,9);
   g.FillEllipse(Brushes.MidnightBlue,11,23,4,5);g.FillEllipse(Brushes.LightPink,8,28,6,3);
   IntPtr h=b.GetHicon();var ico=(Icon)Icon.FromHandle(h).Clone();DestroyIcon(h);return ico;
  }
 }
 async void Init(){
  try{
   var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(profile,"引擎"));
   if(going)return;
   await web.EnsureCoreWebView2Async(env);if(going)return;
   var core=web.CoreWebView2;
   core.Settings.AreDefaultContextMenusEnabled=false;
   core.Settings.IsStatusBarEnabled=false;core.Settings.AreDevToolsEnabled=false;
   core.Settings.IsZoomControlEnabled=false;core.Settings.AreBrowserAcceleratorKeysEnabled=false;
   core.Settings.AreHostObjectsAllowed=false;
   core.Settings.IsGeneralAutofillEnabled=false;core.Settings.IsPasswordAutosaveEnabled=false;
   core.SetVirtualHostNameToFolderMapping("stardew-wall.example",Path.Combine(root,"site"),CoreWebView2HostResourceAccessKind.Deny);
   core.NavigationStarting+=(s,e)=>{if(!String.Equals(e.Uri,origin+"index.html",StringComparison.Ordinal))e.Cancel=true;};
   core.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
   core.NewWindowRequested+=(s,e)=>e.Handled=true;
   core.DownloadStarting+=(s,e)=>e.Cancel=true;
   core.NavigationCompleted+=(s,e)=>{if(!e.IsSuccess)Fail("打开失败 "+e.WebErrorStatus);};
   core.WebMessageReceived+=(s,e)=>{
    if(e.Source!=origin+"index.html")return;
    string msg=e.TryGetWebMessageAsString();
    if(msg=="ready"){
     Log("网页已就绪 "+web.ClientSize+" 引擎 "+env.BrowserVersionString);
     ready=true;covered=false;previous=new Point(-1,-1);mouse=Z;
     sentLayout=null;nextScan=0;RefreshIcons(true);
     if(testing)Inspect(true);else if(openOptions){openOptions=false;BeginInvoke(new Action(Edit));}else MonitorState();
    }else if(msg=="failed")Fail("动画载入失败");
    else if(msg=="icons"&&(!covered||testing))RefreshIcons();
    else if(msg=="edit")BeginInvoke(new Action(Edit));
    else if(msg=="done")BeginInvoke(new Action(Back));
   };
   core.ProcessFailed+=(s,e)=>{Log("子进程 "+e.ProcessFailedKind);if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited)BeginInvoke(new Action(Reload));};
   core.Navigate(origin+"index.html");
  }catch(Exception e){Fail(e.ToString());}
 }
 void Fail(string message){Log(message);if(!going)BeginInvoke(new Action(Close));}
 void Clean(){
  if(going)return;going=true;ready=false;
  tick.Stop();status.Stop();tray.Visible=false;tray.Dispose();
  foreach(var ev in signals.Values)ev.Dispose();
  if(dialog!=null)dialog.Dispose();Log("已退出");
 }
 void Reload(){if(ready&&!going){Release();Send("focuslost");ready=false;tick.Stop();web.CoreWebView2.Reload();}}
 void Send(string action){if(ready&&!going)web.CoreWebView2.PostWebMessageAsString(action);}
 void Edit(){
  if(!ready||going||testing)return;
  if(editing){dialog.Activate();Send("edit");return;}
  mutedForWork=false;
  editing=true;tick.Stop();Release();covered=false;Send("uncover");
  dialog=new Form{Text="星潮初遇 · 调整壁纸",FormBorderStyle=FormBorderStyle.None,StartPosition=FormStartPosition.Manual,Bounds=bounds,ShowInTaskbar=true,BackColor=BackColor,Icon=tray.Icon};
  dialog.FormClosing+=(s,e)=>{if(editing&&e.CloseReason==CloseReason.UserClosing&&!going){e.Cancel=true;BeginInvoke(new Action(Back));}};
  dialog.Show();Mount();dialog.Activate();web.Focus();Send("edit");
 }
 void Back(){
  if(!editing||going)return;
  editing=false;Send("back");Mount();dialog.Close();dialog.Dispose();dialog=null;MonitorState();
 }
 bool IsCovered(IntPtr fg){
  if(fg==Z||fg==icons||fg==desktop||fg==worker||fg==Handle||IsIconic(fg)||!IsWindowVisible(fg))return false;
  var a=Screen.PrimaryScreen.WorkingArea;Rect r;
  if(!GetWindowRect(fg,out r))return false;
  return r.left<=a.Left+2&&r.top<=a.Top+2&&r.right>=a.Right-2&&r.bottom>=a.Bottom-2;
 }
 void MonitorState(){
  if(going)return;
  foreach(var pair in signals)if(pair.Value.WaitOne(0)){
   switch(pair.Key){
    case "exit": Close();return;
    case "reload": Reload();return;
    case "edit": Edit();return;
    case "inspect": Inspect(false);return;
    case "measure": Measure();return;
    case "test": Inspect(true);return;
    case "tapcheck": CheckTap();return;
    default: Send(pair.Key);break;
   }
  }
  if(!ready||testing||editing||going)return;
  if(!IsWindow(worker)||!IsWindow(view)||!IsWindow(list)){
   if(!Locate()){Close();return;}Mount();nextScan=0;
  }
  if(Screen.PrimaryScreen.Bounds!=bounds){Mount();nextScan=0;}
  var fg=GetForegroundWindow();
  bool hidden=IsCovered(fg);
  if(covered!=hidden){covered=hidden;Send(covered?"cover":"uncover");}
  if(!covered)RefreshIcons(work!=Screen.PrimaryScreen.WorkingArea&&work!=Rectangle.Empty);
  var focus=fg==icons||fg==desktop||fg==worker;
  if(!focus&&(activeDesktop||(!mutedForWork&&!hidden))){Send("focuslost");mutedForWork=true;}
  activeDesktop=focus;
  if(focus)mutedForWork=false;
  if(covered){tick.Stop();Release();}
  else if(!tick.Enabled){prevButton=(GetAsyncKeyState(1)&0x8000)!=0;tick.Start();}
 }
 // 只读取图标矩形，不读取图标名称、路径或桌面像素。查询放在后台线程，绝不阻塞鼠标轮询。
 Rectangle[] iconBounds=new Rectangle[0];
 Rectangle work;
 bool readingIcons;
 long nextScan;
 string sentLayout;
  static Rectangle[] ReadIconBoxes(IntPtr rootHandle,Rectangle screen){
  var boxes=new System.Collections.Generic.List<Rectangle>();
  if(!IsWindowVisible(rootHandle))return boxes.ToArray();
  var element=AutomationElement.FromHandle(rootHandle);
  var req=new CacheRequest{TreeScope=TreeScope.Element,AutomationElementMode=AutomationElementMode.None};
  req.Add(AutomationElement.BoundingRectangleProperty);
  var filter=new PropertyCondition(AutomationElement.ControlTypeProperty,ControlType.ListItem);
  using(req.Activate()){
   var items=element.FindAll(TreeScope.Children,filter);
   foreach(AutomationElement item in items){
    var b=item.Cached.BoundingRectangle;
    if(b.IsEmpty||b.Width<1||b.Height<1)continue;
    var rect=Rectangle.FromLTRB((int)Math.Floor(b.Left),(int)Math.Floor(b.Top),(int)Math.Ceiling(b.Right),(int)Math.Ceiling(b.Bottom));
    if(rect.IntersectsWith(screen))boxes.Add(rect);
   }
  }
  return boxes.ToArray();
 }
 async void RefreshIcons(bool force=false){
  if(going||!ready||readingIcons||!force&&DateTime.UtcNow.Ticks<nextScan)return;
  readingIcons=true;
  var host=list;var area=bounds;var available=Screen.PrimaryScreen.WorkingArea;
  try{
   var boxes=await Task.Run(()=>ReadIconBoxes(host,area));
   if(going||!ready||list!=host||bounds!=area)return;
   work=available;iconBounds=boxes;
   var s=new StringBuilder("icons:[");
   s.Append(area.Width).Append(',').Append(area.Height)
    .Append(',').Append(work.Left-area.Left).Append(',').Append(work.Top-area.Top)
    .Append(',').Append(work.Right-area.Left).Append(',').Append(work.Bottom-area.Top);
   foreach(var r in boxes)s.Append(",[").Append(r.Left-area.Left).Append(',').Append(r.Top-area.Top)
    .Append(',').Append(r.Width).Append(',').Append(r.Height).Append(']');
   var data=s.Append(']').ToString();
   if(data!=sentLayout){
    Send(data);sentLayout=data;
    Log("桌面布局已同步，图标 "+boxes.Length+" 个，工作区 "+work);
   }
  }catch(Exception ex){
   if(!going&&sentLayout==null)Log("桌面位置暂时不可用 "+ex.GetType().Name);
  }finally{
   readingIcons=false;nextScan=DateTime.UtcNow.AddSeconds(12).Ticks;
  }
 }
 bool IconAt(Point p){
  foreach(var b in iconBounds)if(b.Contains(p))return true;
  return false;
 }
 bool DesktopSpace(Point pt){
  try{
   // 仅判断桌面命中项类型，避免点开桌面图标时误触壁纸。
   var item=AutomationElement.FromPoint(new System.Windows.Point(pt.X,pt.Y));
   if(item==null)return false;
   var type=item.Current.ControlType;
   return type==ControlType.List||type==ControlType.Pane||type==ControlType.Window;
  }catch{return false;}
 }
 IntPtr InputTarget(){
  if(mouse!=Z&&IsWindow(mouse))return mouse;
  var first=Child(web.Handle,"Chrome_WidgetWin_0");if(first==Z)return Z;
  mouse=Child(first,"Chrome_WidgetWin_1");return mouse;
 }
 void MouseTo(int message,Point pt){
  var h=InputTarget();if(h==Z)return;
  if(!ScreenToClient(h,ref pt))return;
  PostMessage(h,message,new IntPtr((message==0x201||message==0x200&&drag)?1:0),new IntPtr((pt.Y<<16)|(pt.X&65535)));
 }
 Point pendingPoint;
 long pendingUntil;
 void Release(){
  pendingUntil=0;
  if(drag){
   drag=false;Send("cancel");
   // 在按钮之外收回按压，避免移入图标时在原位置触发一次误点。
   MouseTo(0x202,new Point(bounds.Left-2,bounds.Top-2));
  }
  prevButton=true;
 }
 void Input(){
  if(!ready||covered||editing||going)return;
  Point p=Cursor.Position;
  if(!bounds.Contains(p)||WindowFromPoint(p)!=list){Release();return;}
  if(IconAt(p)){
   // 指向桌面图标时不转发任何移动、按压或悬停提示，避免与资源管理器争夺光标形状。
   if(previous.X!=-1){
    Release();previous=new Point(-1,-1);
    var target=InputTarget();if(target!=Z)PostMessage(target,0x2A3,Z,Z);
   }
   prevButton=(GetAsyncKeyState(1)&0x8000)!=0;
   return;
  }
  bool down=(GetAsyncKeyState(1)&0x8000)!=0;
  if(previous!=p){previous=p;MouseTo(0x200,p);}
  // 桌面接收焦点可能晚于按下。仅短暂保留在空白区域开始的点击，移入图标即作废。
  if(down==prevButton&&pendingUntil==0)return;
  if(down&&!prevButton){
   pendingPoint=p;pendingUntil=DateTime.UtcNow.Ticks+1400000L;
  }
  prevButton=down;
  var fg=GetForegroundWindow();
  bool focus=fg==icons||fg==desktop||fg==worker;
  if(pendingUntil!=0){
   if(DateTime.UtcNow.Ticks>pendingUntil||Math.Abs(pendingPoint.X-p.X)>12||Math.Abs(pendingPoint.Y-p.Y)>12){
    pendingUntil=0;return;
   }
   if(!focus){if(!down)pendingUntil=0;return;}
   pendingUntil=0;
   if(IconAt(pendingPoint)||WindowFromPoint(pendingPoint)!=list||!DesktopSpace(pendingPoint))return;
   drag=true;MouseTo(0x201,pendingPoint);
  }
  if(!down&&drag){
   if(!focus){Release();prevButton=false;return;}
   drag=false;MouseTo(0x202,p);
  }
 }
 async void Measure(){
  if(!ready||going||editing||testing)return;
  try{
   tick.Stop();testing=true;covered=false;
   Send("focuslost");Send("uncover");
   Log("采样开始 "+await Run("JSON.stringify([tide.t,trail.key,road.state,visit.stage])"));
   await Task.Delay(17000);
   if(!going)Log("采样结束 "+await Run("JSON.stringify([tide.t,trail.key,road.state,visit.stage])"));
  }catch(Exception e){Log(e.Message);}finally{testing=false;if(!going)MonitorState();}
 }
 // 只在显式自检且桌面被覆盖时发送到本播放器，不移动系统光标，不操作资源管理器。
 async void CheckTap(){
  if(!ready||going||editing||testing||!covered)return;
  try{
   testing=true;tick.Stop();Release();Send("focuslost");
   var setup=await Run("(()=>{if(paused||!menu.hidden||diary.visible||daily.tour||!tapVoice||opt.banter===4)return false;window._tapLevel=$('level').value;$('level').value='0';daily.startTour();return true})()");
   if(setup!="true"){Log("跳过点按自检");return;}
   covered=false;Send("uncover");await Task.Delay(1050);
   var hit=await Run("targetAt(1030,590)==='actor' && $('level').value==='0' && daily.tour?.index===0");
   if(hit!="true"){Log("点按自检未定位到角色");return;}
   Point p=new Point(bounds.Left+bounds.Width*1030/1672,bounds.Top+bounds.Height*590/941);
   if(IconAt(p)){Log("点按自检位置有图标");return;}
   MouseTo(0x200,p);MouseTo(0x201,p);await Task.Delay(70);MouseTo(0x202,p);
   await Task.Delay(490);
   Log("静音点按自检 "+await Run("JSON.stringify([chat.shown,chat.tourDone,readBubble.player?.currentTime,readBubble.player?.volume,readBubble.enabled,talkAllowed])"));
  }catch(Exception e){Log(e.Message);}
  finally{EndTest("if(window._tapLevel!==undefined){chat.hide();daily.endTour();$('level').value=window._tapLevel;delete window._tapLevel}");}
 }
 async void EndTest(string cleanup){
  if(!going)try{await Run(cleanup);}catch(Exception ex){Log(ex.Message);}
  testing=false;if(!going)MonitorState();
 }
 async Task<string> Run(string code){return await web.CoreWebView2.ExecuteScriptAsync(code);}
 async void Inspect(bool trial){
  if(!ready||going)return;
  try{
   if(trial){testing=true;covered=false;tick.Stop();Send("uncover");await Task.Delay(900);}
   Log("检查 "+await Run("JSON.stringify([document.body.dataset.ready,innerWidth,innerHeight,field.width,field.height,document.hidden,!!window.coveredByWork,trail.key,road.state,visit.stage,tide.t,!!paint.background,!!readBubble.enabled,talkAllowed,paused,!!station,problem,safeUI.icons.length,safeUI.frame(),safeUI.gear,safeUI.bar,chat.position,tapVoice,opt.banter])")+" 点击层="+InputTarget()+" 图标层="+list);
   if(trial){
    await Run("window._oldTap=tapVoice;setTapVoice(false);window._hits=[0,0,0]; ['mousemove','pointerdown','pointerup'].forEach((s,i)=>window.addEventListener(s,()=>_hits[i]++,true));");
    Point test=new Point(bounds.Left+bounds.Width/3,bounds.Top+bounds.Height/2);
    MouseTo(0x200,test);MouseTo(0x201,test);MouseTo(0x202,test);
    await Task.Delay(1050);
    Log("自测 "+await Run("JSON.stringify([_hits,loaded,tide.t,trail.key,road.state,visit.stage,document.hidden,document.querySelectorAll('img:not([hidden])').length])"));
    using(var file=File.Create(Path.Combine(profile,"当前壁纸.png")))await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
    Log("仅壁纸画面已保存");
    if(!editing){
     // 专用自检仅操作自己的窗口，并且保持播放器静音。
     Log("桌面控件类型 "+AutomationElement.FromHandle(list).Current.ControlType.ProgrammaticName);
     dialog=new Form{StartPosition=FormStartPosition.Manual,Bounds=bounds,ShowInTaskbar=false,FormBorderStyle=FormBorderStyle.None};
     editing=true;Mount();Send("edit");await Task.Delay(250);
     Log("编辑器测试 "+await Run("JSON.stringify([menu.hidden, document.body.dataset.ready, !!nowAudio])"));
     Back();await Task.Delay(450);
     Log("回到桌面 "+await Run("JSON.stringify([menu.hidden,document.hidden,document.body.dataset.ready,field.width,tide.t])")+" 父层="+GetParent(Handle));
     await Run("window._testSound=new Audio(atlas.say132);_testSound.muted=true;_testSound.play().catch(e=>window._testErr=e.name)");
     await Task.Delay(1250);
     Log("静音播放检查 "+await Run("JSON.stringify([_testSound.muted,_testSound.currentTime,_testSound.duration,window._testErr])"));
     await Run("_testSound.pause();_testSound=null");
    }
   }
  }catch(Exception e){Log(e.Message);}
  finally{if(trial)EndTest("if(typeof window._oldTap==='boolean'){setTapVoice(_oldTap);delete window._oldTap}");}
 }
}
