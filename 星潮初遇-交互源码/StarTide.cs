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
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,ExactSpelling=true)]
 static extern int RegisterApplicationRestart(string command,uint flags);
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
 [DllImport("user32.dll")] static extern int GetMessageTime();
 [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h,int message,IntPtr w,IntPtr l);
 [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h,int index);
 [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr h,int index,int value);
 [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr h,uint color,byte alpha,uint mask);
 [DllImport("user32.dll")] static extern bool EnumWindows(Visit cb,IntPtr data);
 delegate bool Visit(IntPtr hwnd, IntPtr data);
 [StructLayout(LayoutKind.Sequential)] struct Rect { public int left,top,right,bottom; }
 static readonly IntPtr Z=IntPtr.Zero;
 static readonly string root=AppDomain.CurrentDomain.BaseDirectory, profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"StarTideWall");
 const string origin="https://stardew-wall.example/";
 static readonly string logPath=Path.Combine(profile,"运行记录.txt");
 static readonly string[] actions={"exit","mute","reload","edit","pause","test","tapcheck","inspect","measure","near","tour","ask","pet","link","solo","home","start"};
 static void Log(string s){try{File.AppendAllText(logPath,DateTime.Now.ToString("MM-dd HH:mm:ss.fff ")+s+Environment.NewLine);}catch{}}
 // 仅向 Windows 登记当前运行实例。重启电脑仍由原有的登录快捷方式负责。
 // 恢复参数不放入 actions，迟到的恢复请求不能把用户已切换的模式改回去。
 static void RegisterRecovery(bool solo){
  const uint noReboot=8;
  string action=solo?"/restoresolo":"/restorewall";
  int hr=RegisterApplicationRestart(action,noReboot);
  Log(hr==0?"系统恢复已登记 "+action:"系统恢复登记失败 0x"+hr.ToString("X8"));
 }
 [STAThread] static void Main(string[] args){
  SetProcessDpiAwarenessContext(new IntPtr(-4));
  Directory.CreateDirectory(profile);
  bool mine;
  using(var m=new System.Threading.Mutex(true,@"Local\StarTideWall-2a180c64",out mine)){
   string arg=args.Length>0?args[0].TrimStart('-','/').ToLowerInvariant():"start";
   if(!mine){
    if(Array.IndexOf(actions,arg)>=0)try{using(var e=System.Threading.EventWaitHandle.OpenExisting(@"Local\StarTideWall-2a180c64-"+arg))e.Set();}catch{}
    return;
   }
   bool restoring=arg=="restorewall"||arg=="restoresolo";
   if(restoring)arg=arg=="restoresolo"?"solo":"start";
   if(arg!="start"&&arg!="test"&&arg!="edit"&&arg!="pet"&&arg!="link"&&arg!="solo")return;
   Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
   try{
    if(File.Exists(logPath)&&new FileInfo(logPath).Length>200000)File.WriteAllText(logPath,"");
    using(var process=System.Diagnostics.Process.GetCurrentProcess())
     Log((restoring?"系统恢复启动":"程序启动")+" 进程="+process.Id+" 模式="+arg);
    Application.ThreadException+=(s,e)=>Log(e.Exception.ToString());
    int retries=0;
    using(var mascot=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath))
    while(arg!=null){
     if(arg!="test"&&arg!="recover")RegisterRecovery(arg=="pet"||arg=="solo");
     if(arg=="pet"||arg=="solo"){arg=Solo(mascot);retries=0;continue;}
     // 消息循环独立于桌面子窗口。资源管理器重建桌面时可能直接销毁子窗口，
     // 既收不到 FormClosed，也不能再给它发送 Close 或 BeginInvoke。
     var wall=new TideWindow();
     try{
      if(mascot!=null)wall.Icon=mascot;
      wall.openOptions=arg=="edit";
      if(wall.Launch(arg=="test",arg=="link",retries))Application.Run();
     }finally{wall.Clean();}
     arg=wall.nextSession;
     if(arg=="recover"){
      if(wall.readyAt>=0&&wall.elapsed.ElapsedMilliseconds-wall.readyAt>=30000)retries=0;
      if(++retries>5){Log("连续恢复失败，已停止重试，可从快捷方式重新启动");break;}
     }
    }
   }catch(Exception e){Log(e.ToString());}
   finally{Log("程序已结束");}
  }
 }
 // 独立模式不建壁纸窗口，也不初始化浏览器或天气。两种入口共用同一互斥锁。
 static string Solo(Icon icon){
  string next=null;
  var hub=new System.Collections.Generic.Dictionary<string,System.Threading.EventWaitHandle>();
  try{
   foreach(string k in actions)hub[k]=new System.Threading.EventWaitHandle(false,System.Threading.EventResetMode.AutoReset,@"Local\StarTideWall-2a180c64-"+k);
   using(var pet=new DeskPet(root,profile,true,s=>hub[s].Set()))
   using(var pulse=new Timer{Interval=175})
   using(var menu=new ContextMenuStrip())
   using(var notify=new NotifyIcon{Icon=icon,Text="星潮初遇 · 窗边鲸鲸"}){
    pet.AddMenu(menu);
    menu.Items.Add(new ToolStripSeparator());
    menu.Items.Add("退出桌宠",null,(s,e)=>hub["exit"].Set());
    notify.ContextMenuStrip=menu;notify.DoubleClick+=(s,e)=>pet.Summon();notify.Visible=true;
    pulse.Tick+=(s,e)=>{
     foreach(var pair in hub)if(pair.Value.WaitOne(0)){
      switch(pair.Key){
       case "exit":case "link":case "start":case "edit":
        Log("桌宠收到指令 "+pair.Key);
        next=pair.Key=="exit"?null:pair.Key=="start"?"link":pair.Key;
        pulse.Stop();notify.Visible=false;Application.ExitThread();return;
       case "pet":case "solo":pet.Summon();break;
       case "pause":pet.Pause(!pet.Paused);break;
       case "inspect":Log(pet.Diagnostic());break;
      }
     }
     pet.Poll(false,false);
    };
    Log("启动独立桌宠");pulse.Start();Application.Run();
   }
  }finally{foreach(var ev in hub.Values)ev.Dispose();}
  return next;
 }
 static IntPtr Child(IntPtr parent,string name){return FindWindowEx(parent,Z,name,null);}
 IntPtr desktop,worker,icons,view,list,mouse;
 // 鼠标快点可能短于一帧。只在桌面是前台时订阅鼠标键变化，移开即撤销。
 // 不装钩子、不拦截资源管理器，既有轮询同时照顾触控板和没有原始输入的环境。
 [StructLayout(LayoutKind.Sequential)]
 struct MouseDevice { public ushort page,usage; public uint flags; public IntPtr target; }
 // 本程序编译为 x64。RAWINPUTHEADER 占 24 字节，RAWMOUSE 的按钮联合体从偏移 4 开始。
 [StructLayout(LayoutKind.Explicit,Size=48)]
 struct MousePacket { [FieldOffset(0)] public uint type; [FieldOffset(28)] public ushort buttons; }
 [DllImport("user32.dll")] static extern bool RegisterRawInputDevices(ref MouseDevice d,uint count,uint size);
 [DllImport("user32.dll")] static extern uint GetRawInputData(IntPtr data,uint command,out MousePacket packet,ref uint size,uint headerSize);
 bool listenMouse,rawFailed;
 void FastButtons(bool enabled){
  if(enabled==listenMouse||rawFailed&&enabled)return;
  var d=new MouseDevice{page=1,usage=2,flags=enabled?0x100u:1u,target=enabled?Handle:Z};
  if(RegisterRawInputDevices(ref d,1,(uint)Marshal.SizeOf(typeof(MouseDevice))))listenMouse=enabled;
  else if(enabled)rawFailed=true;
 }
 [DllImport("user32.dll")] static extern IntPtr RegisterPowerSettingNotification(IntPtr h,ref Guid setting,uint flags);
 [DllImport("user32.dll")] static extern bool UnregisterPowerSettingNotification(IntPtr registration);
 [DllImport("wtsapi32.dll")] static extern bool WTSRegisterSessionNotification(IntPtr h,int flags);
 [DllImport("wtsapi32.dll")] static extern bool WTSUnRegisterSessionNotification(IntPtr h);
 static Guid displayState=new Guid("6fe69556-704a-47a0-8f24-c28d936fda47");
 IntPtr powerRegistration;
 bool sessionNotifications,locked,screenOff;
 void WatchDisplay(){
  sessionNotifications=WTSRegisterSessionNotification(Handle,0);
  powerRegistration=RegisterPowerSettingNotification(Handle,ref displayState,0);
  if(!sessionNotifications||powerRegistration==Z)Log("系统显示状态通知未完全启用");
 }
 void UnwatchDisplay(){
  if(sessionNotifications&&!IsDisposed&&IsHandleCreated)WTSUnRegisterSessionNotification(Handle);
  if(powerRegistration!=Z)UnregisterPowerSettingNotification(powerRegistration);
 }
 protected override void WndProc(ref Message m){
  // 只订阅当前用户会话的锁定/解锁和显示器开关，不修改 Windows 电源方案。
  if(m.Msg==0x2b1&&(m.WParam.ToInt64()==7||m.WParam.ToInt64()==8)){
   locked=m.WParam.ToInt64()==7;nextLayout=0;
  }else if(m.Msg==0x218&&m.WParam.ToInt64()==0x8013&&m.LParam!=Z){
   var id=(Guid)Marshal.PtrToStructure(m.LParam,typeof(Guid));
   if(id==displayState&&Marshal.ReadInt32(m.LParam,16)>=4){
    screenOff=Marshal.ReadInt32(m.LParam,20)==0;nextLayout=0;
   }
  }
  if(m.Msg==0xff&&listenMouse&&ready&&!covered&&!going&&!editing&&!testing){
   MousePacket packet;uint size=48;
   if(GetRawInputData(m.LParam,0x10000003,out packet,ref size,24)==48&&packet.type==0){
    if((packet.buttons&1)!=0)Input(true);
    if((packet.buttons&2)!=0)Input(false);
   }
  }
  base.WndProc(ref m);
 }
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
  FormClosed+=(s,e)=>{
   if(!going)EndSession(e.CloseReason==CloseReason.WindowsShutDown||e.CloseReason==CloseReason.TaskManagerClosing?null:"recover","窗口关闭 "+e.CloseReason);
  };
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
 DeskPet pet;
 bool sentAway;
 string nextSession;
 void PetTransfer(){
  bool away=pet!=null&&pet.Away;
  if(ready&&away!=sentAway){
   sentAway=away;
   if(pet!=null)Send("petrim:"+pet.Rim);
   Send(away?"petout":"pethome");
  }
 }
 void Home(double seconds){
  if(pet!=null)pet.HoldHome(seconds);
  PetTransfer();
 }
 void WallAction(string id){
  if(id=="ask"||id=="near"||id=="tour")Home(id=="tour"?84:15);
  Send(id);
 }
 bool Launch(bool test,bool forceLink,int retries){
  testing=test;Log("开始运行");
  if(retries>0&&signals["exit"].WaitOne(Math.Min(2000,400*retries)))return false;
  // 登录或外壳重启时，任务栏可能已出现，图标层仍未创建。等待时也能退出。
  while(!Locate()){
   if(elapsed.ElapsedMilliseconds>=90000){Log("等待桌面层超时");return false;}
   if(signals["exit"].WaitOne(500)){Log("等待桌面时收到退出指令");return false;}
   if(signals["solo"].WaitOne(0)){nextSession="solo";return false;}
  }
  bounds=Screen.PrimaryScreen.Bounds;Size=bounds.Size;
  try{Mount();}catch(InvalidOperationException){nextSession="recover";Log("桌面挂载期间发生变化，稍后重试");return false;}
  Show();WatchDisplay();loadingAt=elapsed.ElapsedMilliseconds;
  var menu=new ContextMenuStrip();
  if(!testing)try{
   pet=new DeskPet(root,profile,false,s=>signals[s].Set());
   if(forceLink)pet.SetMode(0);
   pet.AddMenu(menu);menu.Items.Add(new ToolStripSeparator());
  }catch(Exception ex){Log("暂时只启用壁纸 "+ex.Message);}
  menu.Items.Add("星潮初遇  ·  壁纸设置",null,(s,e)=>Edit());
  menu.Items.Add("来我面前",null,(s,e)=>WallAction("near"));
  menu.Items.Add("冒个泡",null,(s,e)=>WallAction("ask"));
  menu.Items.Add("看她的一天 / 结束预览",null,(s,e)=>WallAction("tour"));
  menu.Items.Add(new ToolStripSeparator());
  menu.Items.Add("暂停 / 继续",null,(s,e)=>Send("pause"));
  menu.Items.Add("立即静音",null,(s,e)=>Send("mute"));
  menu.Items.Add("重新载入",null,(s,e)=>Reload());
  menu.Items.Add(new ToolStripSeparator());
  menu.Items.Add("退出并恢复原桌面",null,(s,e)=>EndSession(null,"托盘退出"));
  tray.Text="星潮初遇 · 双击打开设置";tray.Icon=Icon;tray.ContextMenuStrip=menu;
  tray.DoubleClick+=(s,e)=>Edit();tray.Visible=true;
  tick.Interval=16;tick.Tick+=(s,e)=>Input();
  status.Interval=150;status.Tick+=(s,e)=>MonitorState();status.Start();
  BeginInvoke(new Action(Init));
  return true;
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
    if(going||e.Source!=origin+"index.html")return;
    string msg=e.TryGetWebMessageAsString();
    if(msg=="ready"){
     Log("网页已就绪 "+web.ClientSize+" 引擎 "+env.BrowserVersionString);
     ready=true;readyAt=elapsed.ElapsedMilliseconds;sentAway=false;covered=false;loadMode=-1;nextLayout=0;previous=new Point(-1,-1);mouse=Z;
     sentLayout=null;nextScan=0;if(testing||openOptions)RefreshIcons(true);
     if(testing)Inspect(true);else if(openOptions){openOptions=false;BeginInvoke(new Action(Edit));}else MonitorState();
    }else if(msg=="failed")Fail("动画载入失败");
    else if(msg=="petpause"||msg=="petresume"){if(pet!=null)pet.Pause(msg=="petpause");PetTransfer();}
    else if(msg=="icons"&&(!covered||testing))RefreshIcons();
    else if(msg=="edit")BeginInvoke(new Action(Edit));
    else if(msg=="done")BeginInvoke(new Action(Back));
   };
   core.ProcessFailed+=(s,e)=>{
    if(going)return;
    Log("子进程 "+e.ProcessFailedKind);
    if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited)playerLost=true;
    else if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited&&IsHandleCreated)BeginInvoke(new Action(Reload));
   };
   core.Navigate(origin+"index.html");
  }catch(Exception e){Fail(e.ToString());}
 }
 bool playerLost;
 long loadingAt,readyAt=-1;
 bool DesktopAlive(){return IsWindow(worker)&&IsWindow(view)&&IsWindow(list);}
 bool PlayerAlive(){
  return !playerLost&&!IsDisposed&&IsHandleCreated&&IsWindow(Handle)&&!web.IsDisposed&&
    (!ready||web.IsHandleCreated&&IsWindow(web.Handle));
 }
 void Fail(string message){
  if(going)return;
  Log(message);
  if(PlayerAlive()&&DesktopAlive())BeginInvoke(new Action(()=>EndSession(null,"载入失败")));
  else playerLost=true;
 }
 void EndSession(string next,string reason=null){
  if(going)return;going=true;ready=false;
  nextSession=next;
  if(reason!=null)Log("结束当前会话 "+reason);
  if(next=="recover")Log("桌面或播放器已失效，等待重新挂载");
  tick.Stop();status.Stop();
  Application.ExitThread();
 }
 void Clean(){
  going=true;ready=false;
  tick.Dispose();status.Dispose();FastButtons(false);UnwatchDisplay();
  var menu=tray.ContextMenuStrip;tray.Visible=false;tray.Dispose();if(menu!=null)menu.Dispose();
  if(pet!=null)pet.Dispose();
  foreach(var ev in signals.Values)ev.Dispose();
  // 外壳先销毁浏览器窗口时，旧版 WebView2 在释放控制器时也可能抛错。
  try{Dispose();}catch(InvalidOperationException ex){Log("旧播放器已失效 "+ex.GetType().Name);}
  if(dialog!=null)dialog.Dispose();
  Log(nextSession=="recover"?"旧会话已清理":"已退出");
 }
 void Reload(){
  if(!ready||going||!PlayerAlive())return;
  MemoryTarget(false);FastButtons(false);Release();Send("focuslost");
  ready=false;loadingAt=elapsed.ElapsedMilliseconds;tick.Stop();
  if(!playerLost)web.CoreWebView2.Reload();
 }
 void Send(string action){
  if(!ready||going||playerLost)return;
  try{
   var core=web.CoreWebView2;
   if(core==null){playerLost=true;return;}
   core.PostWebMessageAsString(action);
  }
  catch(InvalidOperationException){playerLost=true;}
 }
 void Edit(){
  if(!ready||going||testing)return;
  if(editing){dialog.Activate();Send("edit");return;}
  Home(.7);mutedForWork=false;
  editing=true;FastButtons(false);tick.Stop();Release();SwitchBudget(locked||screenOff?Hidden:Normal);
  dialog=new Form{Text="星潮初遇 · 调整壁纸",FormBorderStyle=FormBorderStyle.None,StartPosition=FormStartPosition.Manual,Bounds=bounds,ShowInTaskbar=true,BackColor=BackColor,Icon=tray.Icon};
  dialog.FormClosing+=(s,e)=>{if(editing&&e.CloseReason==CloseReason.UserClosing&&!going){e.Cancel=true;BeginInvoke(new Action(Back));}};
  dialog.Show();Mount();dialog.Activate();web.Focus();Send("edit");
 }
 void Back(){
  if(!editing||going)return;
  if(!PlayerAlive()||!DesktopAlive()){EndSession("recover");return;}
  editing=false;nextLayout=0;Send("back");Mount();dialog.Close();dialog.Dispose();dialog=null;MonitorState();
 }
 // 按工作区计算矩形并集。一个区域即使被多扇窗口覆盖也只计算一次。
 // 只使用位置、可见性与外壳窗口类型，不接触标题、文档、程序名或屏幕画面。
 [DllImport("dwmapi.dll",EntryPoint="DwmGetWindowAttribute")] static extern int DwmRect(IntPtr h,int key,out Rect r,int size);
 [DllImport("dwmapi.dll",EntryPoint="DwmGetWindowAttribute")] static extern int DwmFlag(IntPtr h,int key,out int result,int size);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder name,int max);
 [DllImport("user32.dll")] static extern bool GetLayeredWindowAttributes(IntPtr h,out uint color,out byte alpha,out uint flags);
 readonly StringBuilder classBuffer=new StringBuilder(128);
 readonly System.Collections.Generic.List<Rectangle> masks=new System.Collections.Generic.List<Rectangle>();
 readonly System.Diagnostics.Stopwatch elapsed=System.Diagnostics.Stopwatch.StartNew();
 Rectangle cachedWork;
 IntPtr cachedForeground;
 long nextLayout,coveredAt;
 int loadMode=-1;
 double coverage;
 bool lowMemory,unsupportedMemory;
 const int Normal=0,Working=1,MostlyHidden=2,Hidden=3;
 bool AppRect(IntPtr h,Rectangle area,out Rectangle box){
  box=Rectangle.Empty;
  if(h==Z||h==Handle||h==desktop||h==worker||h==icons||IsIconic(h)||!IsWindowVisible(h))return false;
  int style=GetWindowLong(h,-20);
  if((style&(0x80|0x20|0x08000000))!=0)return false;
  if((style&0x80000)!=0){
   uint color,flags;byte alpha;
   if(!GetLayeredWindowAttributes(h,out color,out alpha,out flags)||(flags&1)!=0||alpha!=255)return false;
  }
  int cloak;
  if(DwmFlag(h,14,out cloak,4)==0&&cloak!=0)return false;
  Rect r;
  if(DwmRect(h,9,out r,16)!=0&&!GetWindowRect(h,out r))return false;
  var cut=Rectangle.Intersect(area,Rectangle.FromLTRB(r.left,r.top,r.right,r.bottom));
  if(cut.Width<32||cut.Height<32)return false;
  if(GetClassName(h,classBuffer,classBuffer.Capacity)==0)return false;
  switch(classBuffer.ToString()){
   case "WorkerW":case "Progman":case "Shell_TrayWnd":case "Shell_SecondaryTrayWnd":
   case "#32768":case "tooltips_class32":return false;
  }
  box=cut;
  return true;
 }
 double CoveredFraction(IntPtr fg,Rectangle area){
  Rectangle r;
  if(AppRect(fg,area,out r)&&r.Contains(area))return 1;
  masks.Clear();
  EnumWindows((h,d)=>{
   // 图标层以下的窗口都在桌面背后。
   if(h==icons)return false;
   Rectangle part;
   if(!AppRect(h,area,out part))return true;
   masks.Add(part);return !part.Contains(area);
  },Z);
  return DeskArea.Fraction(area,masks);
 }
 int Budget(IntPtr fg,bool focus){
  if(locked||screenOff)return Hidden;
  if(editing)return Normal;
  var a=Screen.PrimaryScreen.WorkingArea;long now=elapsed.ElapsedMilliseconds;
  if(now>=nextLayout||cachedForeground!=fg||cachedWork!=a){
   cachedForeground=fg;cachedWork=a;
   coverage=CoveredFraction(fg,a);nextLayout=now+460;
  }
  return DeskArea.Mode(coverage,focus);
 }
 void MemoryTarget(bool low){
  if(lowMemory==low||unsupportedMemory||going||web.CoreWebView2==null)return;
  try{
   web.CoreWebView2.MemoryUsageTargetLevel=low?CoreWebView2MemoryUsageTargetLevel.Low:CoreWebView2MemoryUsageTargetLevel.Normal;
   lowMemory=low;
  }catch(Exception ex){unsupportedMemory=true;Log("引擎内存提示不可用 "+ex.GetType().Name);}
 }
 void SwitchBudget(int mode){
  bool stop=mode==Hidden;
  if(mode!=loadMode||covered!=stop){
   if(stop){coveredAt=elapsed.ElapsedMilliseconds;FastButtons(false);tick.Stop();Release();}
   else MemoryTarget(false);
   covered=stop;loadMode=mode;
   Send(stop?"cover":mode==MostlyHidden?"sliver":mode==Working?"work":"uncover");
  }
  if(stop&&elapsed.ElapsedMilliseconds-coveredAt>=20000)MemoryTarget(true);
 }
 void MonitorState(){
  if(going)return;
  // 控件失效后不再访问 Handle，不让托盘指令和布局定时器操作旧播放器。
  if(!PlayerAlive()||(!editing&&(!DesktopAlive()||GetParent(Handle)!=worker))||
     (!ready&&elapsed.ElapsedMilliseconds-loadingAt>=45000)){
   if(signals["exit"].WaitOne(0))EndSession(null,"退出指令");
   else EndSession(signals["solo"].WaitOne(0)?"solo":"recover");
   return;
  }
  foreach(var pair in signals)if(pair.Value.WaitOne(0)){
   switch(pair.Key){
    case "exit":EndSession(null,"退出指令");return;
    case "reload": Reload();return;
    case "edit": Edit();return;
    case "start":break;
    case "solo":EndSession("solo");return;
    case "link":if(pet!=null)pet.SetMode(0);break;
    case "home":if(pet!=null)pet.SetMode(2);break;
    case "pet":if(editing)Back();if(pet!=null)pet.Summon();break;
    case "inspect":if(pet!=null)Log(pet.Diagnostic());Inspect(false);return;
    case "measure": Measure();return;
    case "test": Inspect(true);return;
    case "tapcheck": CheckTap();return;
    default: WallAction(pair.Key);break;
   }
  }
  if(!ready||testing||going)return;
  if(editing){SwitchBudget(locked||screenOff?Hidden:Normal);return;}
  if(Screen.PrimaryScreen.Bounds!=bounds){Mount();nextScan=nextLayout=0;}
  var fg=GetForegroundWindow();
  var focus=DesktopFocus(fg);
  if(pet!=null){
   try{pet.Poll(focus,locked||screenOff);}
   catch(Exception ex){Log("暂停桌宠 "+ex.Message);pet.Pause(true);}
  }
  SwitchBudget(Budget(fg,focus));
  PetTransfer();
  if(covered||!AcceptDeskInput(focus)){FastButtons(false);if(tick.Enabled){tick.Stop();Release();}activeDesktop=false;mutedForWork=true;return;}
  RefreshIcons(work!=Screen.PrimaryScreen.WorkingArea&&work!=Rectangle.Empty);
  if(!focus&&(activeDesktop||!mutedForWork)){Send("focuslost");mutedForWork=true;}
  activeDesktop=focus;
  if(focus)mutedForWork=false;
  FastButtons(focus);
  if(!tick.Enabled){tick.Start();Input();}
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
 // 与窗边桌宠使用同一套桌面判断。资源管理器可以让另一层 WorkerW 获得焦点。
 bool DesktopFocus(IntPtr fg){
  if(fg==Z)return false;
  if(fg==icons||fg==desktop||fg==worker||fg==view||fg==list)return true;
  if(GetClassName(fg,classBuffer,classBuffer.Capacity)==0)return false;
  string name=classBuffer.ToString();
  return name=="WorkerW"||name=="Progman";
 }
 int presses,blocked,delivered,released;
 [DllImport("oleacc.dll")]
 static extern int AccessibleObjectFromWindow(IntPtr hwnd,uint objectId,ref Guid iid,
   [MarshalAs(UnmanagedType.Interface)] out Accessibility.IAccessible target);
 // 透明桌面上 FromPoint 可能穿过图标层，命中整屏的壁纸文档。直接问资源管理器的列表。
 static object HitIconList(IntPtr host,Point pt){
  const uint OBJID_CLIENT=0xfffffffc;
  var iid=typeof(Accessibility.IAccessible).GUID;
  Accessibility.IAccessible iconsAtPoint;
  if(AccessibleObjectFromWindow(host,OBJID_CLIENT,ref iid,out iconsAtPoint)!=0||iconsAtPoint==null)return null;
  return iconsAtPoint.accHitTest(pt.X,pt.Y);
 }
 bool DesktopSpace(Point pt){
  if(!IsWindowVisible(list))return WindowFromPoint(pt)==view;
  try{
   // 仅 CHILDID_SELF 表示列表本身。图标、其子对象、空结果和查询异常均不转发。
   object hit=HitIconList(list,pt);
   return hit is int&&(int)hit==0;
  }catch(Exception){return false;}
 }
 bool AcceptDeskInput(bool focus){
  return !sentAway||(focus&&pet!=null&&pet.Returning);
 }
 IntPtr InputTarget(){
  if(mouse!=Z&&IsWindow(mouse))return mouse;
  var first=Child(web.Handle,"Chrome_WidgetWin_0");if(first==Z)return Z;
  mouse=Child(first,"Chrome_WidgetWin_1");return mouse;
 }
 void MouseTo(int message,Point pt){
  // 子窗口在别的进程里，重建、缩放或切换前台时可能吞掉模拟鼠标键。
  // 按键只走播放器消息，附主屏物理尺寸。移动仍用原生悬停，按钮绝不双发。
  if(message==0x201||message==0x202){
   if(!bounds.Contains(pt))return;
   if(message==0x201)delivered++;else released++;
   Send("desk:"+(message==0x201?"1":"0")+","+(pt.X-bounds.Left)+","+(pt.Y-bounds.Top)+","+bounds.Width+","+bounds.Height);
   return;
  }
  var h=InputTarget();if(h==Z)return;
  if(!ScreenToClient(h,ref pt))return;
  PostMessage(h,message,Z,new IntPtr((pt.Y<<16)|(pt.X&65535)));
 }
 Point pendingPoint;
 long pendingUntil;
 int? polledRelease;
 void Release(){
  pendingUntil=0;
  if(drag){
   drag=false;Send("cancel");
  }
  prevButton=(GetAsyncKeyState(1)&0x8000)!=0;
 }
 bool FreePoint(Point p){
  if(!bounds.Contains(p)||IconAt(p))return false;
  IntPtr h=WindowFromPoint(p);
  return h==list||h==view;
 }
 void Input(bool? edge=null){
  if(!ready||covered||editing||going||testing)return;
  Point p=Cursor.Position;
  bool down=edge??((GetAsyncKeyState(1)&0x8000)!=0);
  // 轮询已经看见松开时，丢弃更早入队的原始按钮消息。按消息时间去重，保留真实连点。
  if(edge.HasValue&&polledRelease.HasValue){
   int elapsed=unchecked(GetMessageTime()-polledRelease.Value);
   if(elapsed<0&&elapsed>-2000)return;
   polledRelease=null;
  }
  if(!edge.HasValue&&prevButton&&!down)polledRelease=Environment.TickCount;
  if(!FreePoint(p)){
   // 移到图标、任务栏或其他程序后立刻撤销。不要把没有按下的鼠标记成按住。
   if(previous.X!=-1||drag||pendingUntil!=0){
    Release();previous=new Point(-1,-1);
    var target=InputTarget();if(target!=Z)PostMessage(target,0x2A3,Z,Z);
   }
   prevButton=down;
   return;
  }
  if(previous!=p){previous=p;MouseTo(0x200,p);}
  if(down==prevButton&&pendingUntil==0)return;
  var fg=GetForegroundWindow();
  bool focus=DesktopFocus(fg);
  ButtonEdge(p,down,focus,DateTime.UtcNow.Ticks);
 }
 // 按下到松开之间，桌面可能还没有拿到焦点。原处快点在短暂等焦后只补发一次。
 void ButtonEdge(Point p,bool down,bool focus,long now){
  if(down&&!prevButton){
   presses++;pendingPoint=p;pendingUntil=now+1800000L;
  }
  prevButton=down;
  if(pendingUntil!=0){
   if(now>pendingUntil||Math.Abs(pendingPoint.X-p.X)>12||Math.Abs(pendingPoint.Y-p.Y)>12){
    pendingUntil=0;return;
   }
   if(!focus)return;
   pendingUntil=0;
   if(!AcceptDeskInput(focus)||!FreePoint(pendingPoint)||!DesktopSpace(pendingPoint)||
      !DesktopFocus(GetForegroundWindow())||!FreePoint(pendingPoint)){blocked++;return;}
   // 跟随模式退场时先让角色归位，再依次投递按下和松开。点图标不打断退场。
   if(sentAway)Home(.35);
   drag=true;MouseTo(0x201,pendingPoint);
  }
  if(!down&&drag){
   if(!focus){Release();return;}
   drag=false;MouseTo(0x202,p);
  }
 }
 async void Measure(){
  if(!ready||going||editing||testing)return;
  try{
   MemoryTarget(false);tick.Stop();testing=true;covered=false;loadMode=-1;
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
   MemoryTarget(false);loadMode=-1;testing=true;tick.Stop();Release();Send("focuslost");
   if(sentAway)Send("pethome");
   var setup=await Run("(()=>{if(paused||!menu.hidden||diary.visible||daily.tour||opt.banter===4)return false;window._tapLevel=$('level').value;$('level').value='0';daily.startTour();return true})()");
   if(setup!="true"){Log("跳过点按自检");return;}
   covered=false;Send("uncover");await Task.Delay(1050);
   var hit=await Run("targetAt(1030,590)==='actor' && $('level').value==='0' && daily.tour?.index===0");
   if(hit!="true"){Log("点按自检未定位到角色");return;}
   Point p=new Point(bounds.Left+bounds.Width*1030/1672,bounds.Top+bounds.Height*590/941);
   if(IconAt(p)){Log("点按自检位置有图标");return;}
   MouseTo(0x200,p);MouseTo(0x201,p);await Task.Delay(32);MouseTo(0x202,p);
   await Task.Delay(490);
   Log("静音点按自检 "+await Run("JSON.stringify([chat.shown,chat.tourDone,reaction.kind,!!readBubble.player,readBubble.enabled,talkAllowed,tapVoice])"));
  }catch(Exception e){Log(e.Message);}
  finally{
   if(sentAway)Send("petout");
   EndTest("if(window._tapLevel!==undefined){chat.hide();daily.endTour();$('level').value=window._tapLevel;delete window._tapLevel}");
  }
 }
 async void EndTest(string cleanup){
  if(!going)try{await Run(cleanup);}catch(Exception ex){Log(ex.Message);}
  testing=false;if(!going)MonitorState();
 }
 async Task<string> Run(string code){return await web.CoreWebView2.ExecuteScriptAsync(code);}
 async void Inspect(bool trial){
  if(!ready||going)return;
  try{
   if(!trial)Log("壁纸人物外出="+await Run("road.away===true")+" 桌面前台="+activeDesktop+" 按下/拦截/送达/松开="+presses+"/"+blocked+"/"+delivered+"/"+released+" 页面按下/松开/回应="+await Run("window.deskCounts"));
   if(trial){MemoryTarget(false);loadMode=-1;testing=true;covered=false;tick.Stop();Send("uncover");await Task.Delay(900);}
   Log("检查 "+await Run("JSON.stringify([document.body.dataset.ready,innerWidth,innerHeight,field.width,field.height,document.hidden,!!window.coveredByWork,trail.key,road.state,visit.stage,tide.t,!!paint.background,!!readBubble.enabled,talkAllowed,paused,!!station,problem,safeUI.icons.length,safeUI.frame(),safeUI.gear,safeUI.bar,chat.position,tapVoice,opt.banter,reaction.kind,chat.shown,reaction.posed(),backgroundFps,!!wxTicker,!!raf,!!slowTimer])")+" 负载档="+loadMode+" 遮挡="+Math.Round(coverage*100,1)+"% 低内存="+lowMemory+" 点击层="+InputTarget()+" 图标层="+list);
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

// 窗口重叠、分屏、跨屏及边缘缝隙的纯几何计算。用桌面遮挡测试.ps1 单独验证。
static class DeskArea {
 public static double Fraction(Rectangle screen,System.Collections.Generic.List<Rectangle> boxes){
  if(screen.Width<=0||screen.Height<=0||boxes.Count==0)return 0;
  var xs=new System.Collections.Generic.List<int>(boxes.Count*2);
  foreach(Rectangle b in boxes){
   if(b.Contains(screen))return 1;
   if(!b.IntersectsWith(screen))continue;
   xs.Add(Math.Max(screen.Left,b.Left));xs.Add(Math.Min(screen.Right,b.Right));
  }
  xs.Sort();boxes.Sort((a,b)=>a.Top.CompareTo(b.Top));
  long covered=0;
  for(int i=1;i<xs.Count;i++){
   int x=xs[i-1],w=xs[i]-x,line=screen.Top;
   if(w==0)continue;
   foreach(Rectangle b in boxes){
    if(b.Left>x||b.Right<=x)continue;
    int top=Math.Max(line,b.Top),bottom=Math.Min(screen.Bottom,b.Bottom);
    if(top>=bottom)continue;
    covered+=(long)w*(bottom-top);line=bottom;
    if(line>=screen.Bottom)break;
   }
  }
  return covered/((double)screen.Width*screen.Height);
 }
 public static int Mode(double fraction,bool focus){
  // 桌面获得焦点后立刻放开限制。仅容忍拼接边缘约 2 像素的缝隙。
  if(focus||fraction<.04)return 0;
  if(fraction>=.998)return 3;
  return fraction>=.80?2:1;
 }
}
