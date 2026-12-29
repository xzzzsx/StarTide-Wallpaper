# 仅对纯几何逻辑做隔离测试。所有屏幕、窗口和焦点均为模拟数据。
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$code = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $PSScriptRoot 'StarTide.cs')
$match = [regex]::Match($code, '(?ms)^static class DeskArea\s*\{.*?^\}')
if (!$match.Success) { throw '未找到 DeskArea 的源码。' }
if ($match.Value -match 'DllImport|extern|System\.Windows|System\.IO|System\.Diagnostics|Marshal\.|WebView|Process\.') {
    throw 'DeskArea 包含外部系统依赖，停止隔离测试。'
}

# 每次使用独立的命名空间，方便在同一个 PowerShell 窗口反复修改并重测。
$test = @"
using System;
using System.Collections.Generic;
using System.Drawing;
namespace Coverage_$([Guid]::NewGuid().ToString('N')) {
$($match.Value)
public static class CoverageTest {
    static void Check(string label, Rectangle area, double expected, int mode, params Rectangle[] boxes) {
        double value = DeskArea.Fraction(area, new List<Rectangle>(boxes));
        if (double.IsNaN(value) || value < 0 || value > 1 || Math.Abs(value - expected) > 1e-12)
            throw new Exception(label + " 遮挡率应为 " + expected + "，实测 " + value);
        int actual = DeskArea.Mode(value, false);
        if (actual != mode)
            throw new Exception(label + " 后台应为 " + mode + " 档，实测 " + actual);
        if (DeskArea.Mode(value, true) != 0)
            throw new Exception(label + " 桌面获焦后没有恢复普通档");
    }

    // 每一个像素只要命中任意一个窗口就计数一次，独立于被测算法的分段和排序。
    static double PixelFraction(Rectangle area, Rectangle[] boxes) {
        int covered = 0;
        for (int y = area.Top; y < area.Bottom; y++)
            for (int x = area.Left; x < area.Right; x++)
                foreach (Rectangle b in boxes)
                    if (b.Contains(x, y)) { covered++; break; }
        return covered / (double)(area.Width * area.Height);
    }

    public static string Run() {
        Rectangle work = new Rectangle(0, 0, 1920, 1020);
        Rectangle left = new Rectangle(0, 0, 960, 1020);
        Rectangle right = new Rectangle(960, 0, 960, 1020);
        int count = 0;
        Action<string,double,int,Rectangle[]> verify = (name, value, mode, boxes) => {
            Check(name, work, value, mode, boxes); count++;
        };
        verify("透明和工具浮层已剔除", 0, 0, new Rectangle[0]);
        verify("仅任务栏和副屏", 0, 0, new[]{new Rectangle(0,1020,1920,60),new Rectangle(1920,0,2560,1440)});
        verify("最大化窗口", 1, 3, new[]{work});
        verify("全屏超出工作区", 1, 3, new[]{new Rectangle(-8,-8,1936,1096)});
        verify("左半屏", .5, 1, new[]{left});
        verify("重复窗口只计一次", .5, 1, new[]{left,left,left});
        verify("多窗口部分重叠", .75, 1, new[]{left,new Rectangle(480,0,960,1020)});
        verify("左右拼满", 1, 3, new[]{right,left});
        verify("上下拼满", 1, 3, new[]{new Rectangle(0,510,1920,510),new Rectangle(0,0,1920,510)});
        verify("三窗拼接", 1, 3, new[]{left,new Rectangle(960,400,960,620),new Rectangle(960,0,960,400)});
        verify("跨屏仅计交集", .75, 1, new[]{new Rectangle(-120,0,1080,1100),new Rectangle(1440,-5,900,1140)});
        verify("中间留两像素缝", 1918.0/1920, 3, new[]{left,new Rectangle(962,0,958,1020)});
        verify("留四像素缝保持低帧", 1916.0/1920, 2, new[]{new Rectangle(0,0,1916,1020)});
        verify("窄边可见", .90, 2, new[]{new Rectangle(0,0,1728,1020)});
        verify("零面积窗口", 0, 0, new[]{new Rectangle(100,100,0,500),new Rectangle(200,0,500,0)});
        verify("非矩形组合留孔", .75, 1, new[]{new Rectangle(0,0,1920,255),new Rectangle(0,765,1920,255),new Rectangle(0,0,480,1020),new Rectangle(1440,0,480,1020)});

        foreach (int width in new[]{39,40,799,800,997,998}) {
            int mode = width == 39 ? 0 : width <= 799 ? 1 : width <= 997 ? 2 : 3;
            Check("负坐标工作区临界宽度 " + width, new Rectangle(-1000,40,1000,750),
                  width/1000.0, mode, new Rectangle(-1000,0,width,810));
            count++;
        }
        Check("空工作区", Rectangle.Empty, 0, 0, work); count++;
        Check("大片面积不溢出", new Rectangle(0,0,100000,100000), .9, 2,
              new Rectangle(0,0,75000,100000), new Rectangle(70000,0,20000,100000)); count++;

        const int trials = 1500;
        var rng = new Random(6055);
        for (int i = 0; i < trials; i++) {
            int w = rng.Next(1,65), h = rng.Next(1,49);
            Rectangle area = new Rectangle(rng.Next(-90,91),rng.Next(-60,61),w,h);
            var boxes = new Rectangle[rng.Next(0,18)];
            for (int k=0; k<boxes.Length; k++) {
                boxes[k] = new Rectangle(area.Left + rng.Next(-w, w+3), area.Top + rng.Next(-h, h+3),
                                         rng.Next(0,w+5),rng.Next(0,h+5));
            }
            double expected = PixelFraction(area, boxes);
            int tier = expected < .04 ? 0 : expected < .80 ? 1 : expected < .998 ? 2 : 3;
            Check("随机组 " + i, area, expected, tier, boxes);
            Array.Reverse(boxes);
            Check("反序组 " + i, area, expected, tier, boxes);
        }
        return "通过 " + count + " 个固定场景和 " + trials + " 组随机逐像素对照，反序、前后台档位均符合预期。";
    }
}
}
"@
$options = @{ TypeDefinition = $test; Language = 'CSharp'; PassThru = $true }
if ($PSVersionTable.PSEdition -eq 'Desktop') { $options.ReferencedAssemblies = @('System.Drawing.dll') }
$runner = Add-Type @options | Where-Object { $_.Name -eq 'CoverageTest' }
$runner::Run()