# 离线验证，仅读取这两个逻辑文件。模拟窗口边界、时间步和互动，不读取真实桌面或用户档案。
$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$motion = Join-Path $PSScriptRoot 'PetMotion.cs'
$diary = Join-Path $PSScriptRoot 'PetDiary.cs'
$temp = Join-Path ([IO.Path]::GetTempPath()) ('StarTideLogic-' + [Guid]::NewGuid().ToString('N'))
$source = Join-Path $temp 'Check.cs'
$runner = Join-Path $temp 'Check.exe'
$test = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;

static class Check {
    static string scene;
    static int layouts, animations;
    static void Expect(bool ok, string reason) {
        if (!ok) throw new Exception(scene + " / " + reason);
    }
    static void App(string name, string kind, string activity) {
        Expect(PetScene.Category(name) == kind, "前台分类错误 " + name);
        if (activity != null) Expect(PetScene.Activity(kind) == activity, "动作错误 " + name);
    }
    static void Frames(string action, params int[] expected) {
        // 只允许图集实际分配的帧，同时防止某些动作丢帧或一直播放第一帧。
        var seen = new HashSet<int>();
        for (int i = 0; i <= 500; i++) seen.Add(PetScene.Frame(action, i / 50.0, (500-i) / 50.0));
        Expect(seen.SetEquals(expected), action + " 实际帧号 " + String.Join(",", seen));
        animations++;
    }
    static void Scenes() {
        scene = "前台和动作";
        App("Code","code","read"); App("idea64","code","read"); App("EXCEL","sheet","paint");
        App("wps","word","letter"); App("Figma","draw","paint"); App("QQMusic","music","music");
        App("vlc","video","tea"); App("Weixin","chat","letter"); App("msedge","web","read");
        App("Acrobat","read","read"); App("Zoom","quiet",null); App("obs64","quiet",null);
        App("mstsc","quiet",null); App(null,"work","hug"); App("未知程序","work","hug");
        Expect(PetScene.Part(.5,.2)=="head" && PetScene.Part(.5,.5)=="face" &&
               PetScene.Part(.1,.8)=="tail" && PetScene.Part(.9,.8)=="tail", "点击区域判断错误");
        Frames("stand",4); Frames("run",0,1,2,3); Frames("walkin",66,67,68,69); Frames("wave",4,5);
        Frames("land",6); Frames("drag",7); Frames("hop",6,7,12); Frames("hug",14); Frames("rest",15);
        Frames("shy",16); Frames("heart",17); Frames("wink",18); Frames("surprise",19);
        Frames("rice",20,21,22,23,24,25,26,27); Frames("sleep",28,29,30,31,32,33);
        Frames("read",34,35); Frames("paint",36,37); Frames("tea",38,39); Frames("letter",40,41);
        Frames("photo",42,43,44,45); Frames("stretch",46,47,48,49); Frames("fish",50,51);
        Frames("stars",52,53); Frames("bubble",58,59,60,61); Frames("music",5,18); Frames("hi",70,71,72,73);
    }
    static void Inside(PetMotion p) {
        var w = p.Work;
        Expect(p.X-p.Size*.5 >= w.Left && p.X+p.Size*.5 <= w.Right &&
               p.Y-p.Size >= w.Top && p.Y <= w.Bottom, "越过工作区或压住任务栏");
    }
    static void Finish(PetMotion p, double dt, bool landing) {
        int landed = 0;
        for (int i=0; i<40/dt && (p.Walking || p.Flying); i++) {
            if (p.Step(dt)) landed++;
            Inside(p);
        }
        Expect(!p.Walking && !p.Flying && !p.Jumping && p.Y == p.Ground, "动作未能结束");
        Expect(landed == (landing ? 1 : 0) && !p.Step(dt), "落地事件次数错误");
    }
    static void Screen(Rectangle monitor, Rectangle w) {
        scene = "屏幕 " + monitor;
        Expect(!PetScene.Full(w,monitor), "普通最大化被识别为全屏");
        Expect(PetScene.Full(monitor,monitor) && PetScene.Full(Rectangle.Inflate(monitor,-1,-1),monitor),
               "全屏及一像素边界容差错误");
        Expect(!PetScene.Full(Rectangle.Empty,monitor) && !PetScene.Full(monitor,Rectangle.Empty), "空窗口被识别为全屏");
        foreach (int size in new[]{126,168,216}) foreach (double dt in new[]{.022,.09}) {
            scene = w + " 尺寸 " + size + " 步长 " + dt;
            var p = new PetMotion();
            p.Area(w,size); p.Appear(); Inside(p);
            var app = new Rectangle(w.Left+w.Width/4,w.Top+w.Height/2,w.Width/2,w.Height/3);
            Expect(!PetScene.Shelf(w,w,size) && !PetScene.Shelf(w,new Rectangle(app.Left,app.Top,size-1,100),size),
                   "最大化或过窄窗口不应成为落点");
            p.Walk(w.Left-500); Finish(p,dt,false);
            Expect(p.X==w.Left+size*.5, "未停在左边界");
            p.Walk(w.Right+500); Finish(p,dt,false);
            Expect(p.X==w.Right-size*.5, "未停在右边界");
            p.Leap(app); p.Step(dt); Inside(p);
            Expect(p.Jumping && p.Y<w.Bottom, "未能起跳");
            app.Offset(-20,-10); p.Follow(app); Finish(p,dt,true);
            Expect(p.OnEdge && p.Y==app.Top && p.X>=app.Left && p.X<=app.Right, "未落在移动的窗沿上");
            double x = p.X;
            app.Offset(30,24); p.Follow(app);
            Expect(p.X==x+30 && p.Y==app.Top, "没有随窗移动");
            p.Walk(w.Left); Finish(p,dt,false);
            Expect(p.X>=app.Left && p.X<=app.Right, "散步走出了窗沿");
            p.Follow(w); Finish(p,dt,true);
            Expect(!p.OnEdge && p.Y==w.Bottom, "窗口最大化后未回到地面");
            p.Leap(app); p.Step(dt); p.Follow(Rectangle.Empty); Finish(p,dt,true);
            Expect(!p.OnEdge && p.Y==w.Bottom, "跳跃途中窗口消失后仍悬空");
            p.Drag(w.Left-100,w.Top-100); Inside(p);
            p.Walk(w.Right); p.Leap(app);
            Expect(p.Dragging && !p.Step(dt) && !p.Walking && !p.Flying, "拖动被自主动作中断");
            p.Drag(app.Left+app.Width/2,w.Top); p.Drop(app); Finish(p,dt,true);
            Expect(p.OnEdge && p.Y==app.Top, "从上方放手未落到窗沿");
            p.Drag(p.X,app.Top+size); p.Drop(app); Finish(p,dt,true);
            Expect(!p.OnEdge && p.Y==w.Bottom, "从下方放手被错误吸到窗沿");
            layouts++;
        }
    }
    static string Day(int offset) {
        return DateTime.Today.AddDays(offset).ToString("yyyy-MM-dd",CultureInfo.InvariantCulture);
    }
    static void Diary(string temp) {
        scene = "陪伴日记";
        string file = Path.Combine(temp,"陪伴日记.txt");
        var d = new PetDiary(temp);
        string before = File.ReadAllText(file);
        foreach (var kind in "drag land hello return sleep rest code word sheet draw music video web chat read work idle".Split(' ')) {
            var line = d.React(kind);
            Expect(line.Length>0 && line.Length<=23 && line!=d.React(kind), kind+" 气泡缺失、过长或连续重复");
        }
        Expect(before.Trim()==Day(0) && File.ReadAllText(file)==before, "情景不应写入日记");
        string[] actions = {"head","face","tail","feed","play"};
        foreach (var kind in actions) {
            string last = null;
            for (int i=0; i<6; i++) {
                string line = d.React(kind);
                Expect(line.Length>0 && line.Length<=23 && line!=last, kind+" 连点回应错误");
                last = line;
            }
        }
        Expect(File.ReadAllLines(file).SequenceEqual(new[]{Day(0),Day(0)+",6,6,6,6,6"}), "出现额外数据或计数不符");
        Expect(new PetDiary(temp).Summary()==d.Summary(), "重启后记忆不符");
        File.WriteAllLines(file,new[]{Day(-20),Day(-7)+",50,0,0,50,0",Day(-6)+",1,0,0,3,0",
            Day(-1)+",1,2,3,4,5",Day(0)+",1,-1,1,1,1",Day(1)+",1,1,1,1,1","损坏行"});
        d = new PetDiary(temp);
        foreach (var kind in actions) Expect(d.React(kind).Contains("昨天"), kind+" 跨日回应缺失");
        string summary = d.Summary();
        Expect(summary.Contains("第 21 天") && summary.Contains("今天摸头 1 次，喂饭 1 次") &&
               summary.Contains("近 7 天摸头 3 次，喂饭 8 次") && File.ReadAllLines(file).Length==4, "七日统计错误");
        Expect(!new PetDiary(temp).React("head").Contains("昨天"), "重启重复触发跨日回应");
        File.WriteAllText(file,"损坏的日记");
        d = new PetDiary(temp);
        using (File.Open(file,FileMode.Open,FileAccess.Read,FileShare.None)) {
            d.React("feed");
            Expect(d.Summary().Contains("喂饭 1 次"), "写入失败时未保留内存计数");
        }
        d.React("head");
        Expect(new PetDiary(temp).Summary().Contains("今天摸头 1 次，喂饭 1 次"), "恢复写入后计数丢失");
        d.Clear();
        Expect(!File.Exists(file) && !File.Exists(file+".tmp") && d.Summary().Contains("今天摸头 0 次，喂饭 0 次"), "清除失败");
    }
    static int Main(string[] args) {
        try {
            Scenes();
            // 下、左、上、右任务栏，含负坐标副屏和高分辨率屏。
            Screen(new Rectangle(0,0,1366,768),new Rectangle(0,0,1366,720));
            Screen(new Rectangle(0,0,1920,1080),new Rectangle(64,0,1856,1080));
            Screen(new Rectangle(-2560,-180,2560,1440),new Rectangle(-2560,-120,2560,1380));
            Screen(new Rectangle(1920,0,3840,2160),new Rectangle(1920,0,3760,2160));
            Diary(args[0]);
            Console.WriteLine("通过前台分类、全屏几何、{0} 种动作帧、{1} 组运动场景和日记读写测试。",animations,layouts);
            return 0;
        } catch (Exception error) { Console.Error.WriteLine(error); return 1; }
    }
}
'@

[void](New-Item -ItemType Directory -Path $temp)
try {
    Set-Content -LiteralPath $source -Encoding UTF8 -Value $test
    & $compiler /nologo /langversion:5 /codepage:65001 /reference:System.Drawing.dll "/out:$runner" $source $motion $diary
    if ($LASTEXITCODE -ne 0) { throw '桌宠逻辑测试编译失败。' }
    & $runner $temp
    if ($LASTEXITCODE -ne 0) { throw '桌宠逻辑测试未通过。' }
} finally {
    # 仅清理本次新建目录下的四个已知文件，目录非空时不递归删除。
    foreach ($name in @('Check.cs','Check.exe','陪伴日记.txt','陪伴日记.txt.tmp')) {
        $path = Join-Path $temp $name
        if (Test-Path -LiteralPath $path -PathType Leaf) { Remove-Item -LiteralPath $path }
    }
    [IO.Directory]::Delete($temp)
}
