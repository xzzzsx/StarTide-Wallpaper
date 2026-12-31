# 纯内存自检。提取桌面播放器的输入方法，所有系统接口均由下方假对象代替。
param([string]$Source = (Join-Path $PSScriptRoot 'StarTide.cs'))
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$code=Get-Content -Raw -Encoding UTF8 -LiteralPath $Source
$methods=foreach($name in 'IconAt','FreePoint','AcceptDeskInput','DesktopSpace','Release','Input','ButtonEdge'){
    $match=[regex]::Match($code,'(?ms)^ (?:bool|void) '+$name+'\([^\r\n]*\{.*?^ \}')
    if(!$match.Success){throw "提取失败 $name"}
    $match.Value.Replace('DateTime.UtcNow.Ticks','nowTicks').Replace('Environment.TickCount','uptime')
}
$body=$methods -join [Environment]::NewLine
if ($body -match 'DllImport|extern|System\.Windows|System\.IO|System\.Diagnostics|Marshal\.|WebView|Process\.') {throw '输入方法包含未替代的外部依赖'}
$test=@'
using System;
using System.Drawing;
using System.Collections.Generic;

public class MouseEdgeSandbox {
 // 与真实桌面没有任何联系。窗口、指针、前台状态、按钮、时间、消息队列仅在内存中表示。
 readonly IntPtr Z=IntPtr.Zero,desktop=(IntPtr)1,worker=(IntPtr)2,icons=(IntPtr)3,view=(IntPtr)4,list=(IntPtr)5,other=(IntPtr)7;
 bool ready=true, covered=false, editing=false, going=false, testing=false, drag=false, prevButton=false;
 int presses,blocked; bool foreground=true, physical=false, blank=true, visible=true;
 long nowTicks=10000000L, pendingUntil;
 int? polledRelease;
 int uptime {get{return unchecked((int)(nowTicks/10000L));}}
 int messageTime;
 int GetMessageTime(){return messageTime;}
 readonly Queue<Tuple<int,bool>> events=new Queue<Tuple<int,bool>>();
 void QueueEdge(bool down){
    physical=down;
    events.Enqueue(Tuple.Create(uptime,down));
 }
 void Deliver(){
    var packet=events.Dequeue();
    messageTime=packet.Item1;
    Input(packet.Item2);
 }
 Point previous=new Point(-1,-1), pendingPoint;
 Rectangle bounds=new Rectangle(0,0,1920,1080);
 Rectangle[] iconBounds=new[]{new Rectangle(120,100,60,60)};
 class FakeCursor {public Point Position;}
 readonly FakeCursor Cursor=new FakeCursor();
 bool DesktopFocus(IntPtr fg){return fg==desktop||fg==worker||fg==icons;}
 IntPtr GetForegroundWindow(){return foreground ? desktop : other;}
 IntPtr WindowFromPoint(Point p){return p.X<80?other:visible?list:view;}
 bool IsWindowVisible(IntPtr h){return visible;}
 class FakePet {public bool Returning;}
 readonly FakePet pet=new FakePet();
 bool sentAway=false;
 object iconHit=0;
 object HitIconList(IntPtr host,Point p){
   if(host!=list)throw new Exception("未指定桌面图标列表");
   if(!blank)throw new InvalidOperationException("模拟查询失败");
   return iconHit;
 }
 void Home(double seconds){trace+="H";sentAway=false;pet.Returning=false;}
 int GetAsyncKeyState(int b){return physical?0x8000:0;}
 IntPtr InputTarget(){return (IntPtr)6;}
 bool PostMessage(IntPtr t,int m,IntPtr w,IntPtr l){if(m!=0x2a3)throw new Exception("未预期的消息");return true;}
 string trace="";
 void Send(string s){if(s!="cancel")throw new Exception("未预期的消息 "+s);trace+="C";}
 void MouseTo(int m,Point p){
   if(m==0x201)trace+="D";
   else if(m==0x202)trace+=bounds.Contains(p)?"U":"X";
   else if(m!=0x200)throw new Exception("未预期的指针消息");
 }
 // 下面替换成被测源码，唯一替换项为时钟。
 %%METHODS%%
 // r/R 均表示原始输入，p/P 为轮询，大小写分别表示按下/抬起。
 // d/D 仅产生并排队原始按下和抬起，记录时间。l 处理最早一条排队消息，q 轮询当下状态。
 // w/W 让当前时间接近 32 位有符号翻转点或完整回绕点，测试消息时间比较。
 // n/y 切换前台，i/a/f/t 更换位置，符号 + 表示等待 100 毫秒。
 int x=800;
 void Step(char op){
    nowTicks+=10000;
    switch(op){
      case 'r': QueueEdge(true);Deliver();break;
      case 'R': QueueEdge(false);Deliver();break;
      case 'd': QueueEdge(true);break;
      case 'D': QueueEdge(false);break;
      case 'l': Deliver();break;
      case 'w': nowTicks=((long)int.MaxValue-25)*10000L;break;
      case 'W': nowTicks=((long)uint.MaxValue-25)*10000L;break;
      case 'p': physical=true; Input();break;
      case 'P': physical=false; Input();break;
      case 'q': Input();break;
      case 'n': foreground=false; break;case 'y': foreground=true;break;
      case '+': nowTicks+=100*10000L;break;
      case ':': nowTicks+=16*10000L;break;
      case 'i': x=130;break;
      case 'a': x=55;break;
      case 'f': x=800;break;
      case 'm': x=812;break;
      case 'j': x=813;break;
      case 't': x=1980;break;
      case 'z': blank=false;break;
      case 'b': iconHit=1;break;
      case 'o': iconHit=new object();break;
      case 'e': iconHit=null;break;
      case 'v': sentAway=true;pet.Returning=true;break;
      case 's': sentAway=true;pet.Returning=false;break;
      case 'h': visible=false;iconBounds=new Rectangle[0];break;
      case 'c': covered=true; Release();break;
      case 'u': covered=false;Input();break;
      default: throw new Exception("未知场景 "+op);
    }
    Cursor.Position=new Point(x,120);
 }
 public static string[] Run(){
    var lines=new List<string>();
    int passes=0,failures=0;
    Action<string,string,string> check=(label,seq,want)=>{
       var m=new MouseEdgeSandbox();
       m.Cursor.Position=new Point(m.x,120);
       foreach(char op in seq)m.Step(op);
       if(m.events.Count!=0)throw new Exception("用例未处理完排队消息 "+seq);
       bool ok=m.trace==want && !m.drag && m.pendingUntil==0 && !m.prevButton;
       if(ok)passes++;else failures++;
       lines.Add((ok?"通过  ":"失败  ")+label+" ["+seq+"]  期待 "+(want==""?"∅":want)+"  实测 "+(m.trace==""?"∅":m.trace)+(!m.drag && m.pendingUntil==0 && !m.prevButton?"":" 有残留按键"));
    };
    check("原始输入 1 毫秒快按","rR","DU");
    check("纯轮询普通按下抬起","ppPP","DU");
    check("不按键时持续轮询","qqqq","");
    check("原始输入两次独立快按","rRrR","DUDU");
    check("原始快按两端均被轮询抬起包围","PdD:llP","DU");
    check("原始输入界面阻塞，按下收到时实际上已抬起","dD+ll","DU");
    check("纯轮询两次独立快按","pPpP","DUDU");
    check("正常一对轮询之后迅速开始新的原始输入","pPrR","DUDU");
    check("相同点两次原始快按，间隔足够一次系统轮询","rR:q:rR","DUDU");
    check("原始和轮询交替完成两次独立点击","p:r:RPrp:R:P","DUDU");
    check("进图标取消后移回桌面立刻重新轻点","riqfqRrR","DCDU");
    check("桌面重新显现当前已按下，首击应送达","cpuP","DU");
    check("轮询按下与原始抬起","pR","DU");
    check("原始按下与轮询抬起","rP","DU");
    check("轮询先取按下，原始输入先取抬起","prRP","DU");
    check("原始输入先取按下，轮询先取抬起","rpPR","DU");
    check("两次按下均为同状态的重复采样","rprpqRPRP","DU");
    check("按下时未获焦，松开后才获焦","nrR+yq","DU");
    check("延迟获得焦点后再抬起","np+yqpP","DU");
    check("延迟获焦 200 毫秒，超时丢弃","nrR++yq","");
    check("按住等焦且移动到阈值","nrmyqR","DU");
    check("按住等焦且移动超出阈值","nrjyqR","");
    check("抬起前失焦，取消且不再补发抬起","rnR","DC");
    check("切到遮挡时取消，再恢复首击","rcRurR","DCDU");
    check("前一个取样在别的窗口，直接移入点击","aqfpP","DU");
    check("在别的窗口按下才进入桌面","apfqP","");
    check("图标上按下才进入空白区域","irfqR","");
    check("从任务栏进入桌面时已经按住","tpfpP","");
    check("始终点击图标","irR","");
    check("空白处开始拖进图标再返回","riqfqR","DC");
    check("空白处开始拖出屏幕","rtqR","DC");
    check("未获焦挂起时移入图标","nriqyR","");
    check("图标查询异常时拒绝点击","zrR","");
    check("列表中的新图标优先于旧坐标缓存","brR","");
    check("命中图标子对象时拒绝点击","orR","");
    check("列表未给出命中结果时不转发","erR","");
    check("退场期间空白区快按先归位后只发一次","vrR","HDU");
    check("退场时点击新图标不触发归位","vbrR","");
    check("退场时点击已有图标不触发归位","virR","");
    check("固定在窗外时不接管桌面点按","srR","");
    check("退场时失焦不触发归位","vnrR++q","");
    check("退场时连续两次点击只归位一次","vrRrR","HDUDU");
    check("桌面隐藏图标后点击视图","hrR","DU");
    check("轮询已完整采到一次按下和抬起，延迟处理两条旧消息","d:q:Dq:ll","DU");
    check("轮询优先采完，旧消息处理后立即新的一次快按","dq:Dq:llrR","DUDU");
    check("先完成轮询，旧的和新的两对消息都在排队","dq:Dq:dD:llll","DUDU");
    check("两次完整轮询对，四条旧消息延迟处理","dq:Dq:dq:Dq:llll","DUDU");
    check("按下消息及时，抬起消息落后轮询完成","dl:Dq:l","DU");
    check("首次延迟获焦后补发时同时出现旧消息","ndq:Dqll+yq","DU");
    check("轮询去重跨有符号时间翻转","wd:q:Dq:llrR","DUDU");
    check("轮询去重跨计时器完整回绕","Wd:q:Dq:llrR","DUDU");
    check("轮询和旧消息均未弄丢真正的新连击","dq:Dq:lldD:dD:llll","DUDUDU");
    lines.Add("合计 "+passes+" 通过，"+failures+" 失败。H 归位，D 按下，U 桌面内松开，C 取消。");
    return lines.ToArray();
 }
}
'@
Add-Type -TypeDefinition ($test.Replace('%%METHODS%%',$body)) -Language CSharp
$results=[MouseEdgeSandbox]::Run()
$results
if($results -match '^失败'){exit 1}
