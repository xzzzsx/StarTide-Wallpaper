# 在 Windows PowerShell 或 PowerShell 7 离线运行。只读取原始透明素材，不需要启动壁纸程序。
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$site = Join-Path (Split-Path $PSScriptRoot -Parent) '星潮初遇-桌面程序\site'
if (-not ('StarTide.PetSampling' -as [type])) {Add-Type -Path (Join-Path $PSScriptRoot 'PetSampling.cs')}
$sheets=@{}
foreach($px in @(126,168,216)){$sheets[$px]=[byte[]]::new($px*$px*8*10*4)}
$format = [Drawing.Imaging.PixelFormat]::Format32bppArgb

# 正面跑步原图的透明区有一层淡灰底。只去除底噪，保留发丝的半透明过渡。
if (-not ('StarTide.CompanionAlpha' -as [type])) {
    Add-Type -TypeDefinition @'
namespace StarTide {
    public static class CompanionAlpha {
        public static void Clean(byte[] bgra, int floor) {
            for (int i = 3; i < bgra.Length; i += 4) {
                int a = bgra[i];
                if (a <= floor) bgra[i] = bgra[i-1] = bgra[i-2] = bgra[i-3] = 0;
                else if (a < 216) bgra[i] = (byte)((a - floor) * 216 / (216 - floor));
            }
        }
    }
}
'@
}

function Add-CompanionSheet {
    param([string]$Name, [int[]]$X, [int[]]$Y, [int[]]$Anchor, [int[]]$Foot,
          [double]$Scale, [int[]]$Slots, [int]$Floor = 12)
    $stream = $null
    $source = $null
    try {
        if ($Name -eq 'whale') {
            # 小鲸在壁纸源码中以 data URI 存放，无需先构建站点。
            $uri = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'cache\whale.txt'))
            $stream = [IO.MemoryStream]::new([Convert]::FromBase64String($uri.Split(',')[1]))
            $source = [Drawing.Bitmap]::new($stream)
        } else {
            $source = [Drawing.Bitmap]::new((Join-Path $PSScriptRoot "$Name.png"))
        }
        if ($source.Width -ne $X[-1] -or $source.Height -ne $Y[-1] -or
            $Anchor.Count -ne $Slots.Count -or $Foot.Count -ne $Slots.Count -or
            ($X.Count-1)*($Y.Count-1) -ne $Slots.Count) { throw "$Name 原图尺寸或分帧数据不符" }

        $bounds = [Drawing.Rectangle]::new(0, 0, $source.Width, $source.Height)
        $data = $source.LockBits($bounds, [Drawing.Imaging.ImageLockMode]::ReadWrite, $format)
        try {
            $buffer = [byte[]]::new($data.Stride * $data.Height)
            [Runtime.InteropServices.Marshal]::Copy($data.Scan0, $buffer, 0, $buffer.Length)
            [StarTide.CompanionAlpha]::Clean($buffer, $Floor)
            $stride=$data.Stride
        } finally { $source.UnlockBits($data) }

        for ($n=0; $n -lt $Slots.Count; $n++) {
            $col = $n % ($X.Count-1)
            $row = [int][Math]::Floor($n / ($X.Count-1))
            $w = $X[$col+1] - $X[$col]
            $h = $Y[$row+1] - $Y[$row]
            foreach($px in $sheets.Keys){
                [StarTide.PetSampling]::Pack($buffer,$stride,$X[$col],$Y[$row],$w,$h,$Anchor[$n],$Foot[$n],$Scale,$Slots[$n],$px,$sheets[$px])
            }
        }
    } finally {
        if ($source) { $source.Dispose() }
        if ($stream) { $stream.Dispose() }
    }
}

    # 0–15 漫游与坐姿，16–19 害羞、比心、眨眼、惊喜。锚点来自 roam.js 和 reactions.js。
    Add-CompanionSheet poses @(0,314,627,941,1254) @(0,311,626,930,1254) @(
        143,458,770,1088, 153,466,782,1089, 156,468,786,1092, 148,466,775,1095
    ) @(304,306,302,304, 617,618,618,593, 916,916,917,917, 1242,1200,1239,1232) 0.746 (0..15)
    Add-CompanionSheet reactions @(0,627,1254) @(0,627,1254) @(317,927,289,903) @(621,618,1242,1242) 0.365 (16..19)

    # 20–27 开饭和吃饱，28–33 入睡、翻身与醒来。卧姿按床垫对齐。
    Add-CompanionSheet rice @(0,444,888,1332,1774) @(0,444,887) @(
        211,651,1092,1537,207,652,1094,1545
    ) @(429,429,429,429,872,872,872,872) 0.50 (20..27)
    Add-CompanionSheet sleep @(0,868,1774) @(0,343,590,887) @(
        447,1296,444,1297,438,1297
    ) @(337,337,587,587,881,881) 0.376 (28..33)

    # 34–41 读书、画画、喝茶、写信，50–57 钓鱼、观星、撑伞、堆雪人。每组两帧。
    Add-CompanionSheet days @(0,314,627,941,1254) @(0,313,627,941,1254) @(
        145,459,800,1113, 145,459,800,1112, 175,480,771,1084, 159,479,802,1115
    ) @(302,302,301,302, 618,618,620,620, 928,928,926,926, 1248,1248,1243,1243) 0.733 @(
        34,35,36,37, 38,39,50,51, 52,53,40,41, 54,55,56,57
    )

    # 42–49 拍照、伸懒腰，58–65 吹泡泡、放风筝。每组四帧。
    Add-CompanionSheet fun @(0,328,634,948,1254) @(0,314,625,941,1254) @(
        150,458,780,1076, 154,469,782,1097, 144,460,771,1077, 144,453,769,1081
    ) @(307,307,307,307, 622,622,622,622, 934,934,928,934, 1248,1248,1248,1248) 0.735 @(
        46,47,48,49, 58,59,60,61, 62,63,64,65, 42,43,44,45
    )

    # 66–69 正面跑步，70–73 合手到击掌。锚点来自 visit.js。
    Add-CompanionSheet stride @(0,443,887,1330,1774) @(0,444,887) @(
        232,670,1116,1562,230,675,1110,1553
    ) @(434,429,434,429,871,877,872,871) 0.525 (66..73) 66

    # 74 独立小鲸，75–79 留空。
    Add-CompanionSheet whale @(0,880) @(0,760) @(459) @(659) 0.344 @(74)
[void][IO.Directory]::CreateDirectory($site)
foreach($px in $sheets.Keys){
    $name=if($px -eq 168){'companion.png'}else{"companion-$px.png"}
    $atlas=[Drawing.Bitmap]::new($px*8,$px*10,$format)
    try {
        $rect=[Drawing.Rectangle]::new(0,0,$atlas.Width,$atlas.Height)
        $data=$atlas.LockBits($rect,[Drawing.Imaging.ImageLockMode]::WriteOnly,$format)
        try {
            [Runtime.InteropServices.Marshal]::Copy($sheets[$px],0,$data.Scan0,$sheets[$px].Length)
        } finally { $atlas.UnlockBits($data) }
        $atlas.Save((Join-Path $site $name),[Drawing.Imaging.ImageFormat]::Png)
    } finally { $atlas.Dispose() }
}