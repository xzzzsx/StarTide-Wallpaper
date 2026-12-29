// 星潮初遇 · 陪伴日记。首行是初遇日期，其余各行只有日期和下面五种互动的次数。
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

sealed class PetDiary
{
    static readonly string[] Actions = { "head", "face", "tail", "feed", "play" };
    static readonly string[] Yesterday = {
        "昨天摸顺的刘海，睡醒又翘了。", "昨天捏过的脸，今天又弹回来啦。", "尾巴还记得昨天打的那个拍子。",
        "昨天那口饭，害我梦里都在嚼。", "昨天玩得好开心，今天还来呀。"
    };
    const int Days = 7;
    const string DateFormat = "yyyy-MM-dd";
    static readonly CultureInfo Culture = CultureInfo.InvariantCulture;

    // 每组前 3 句轮流回应单次互动，后面的句子接着上一次的动作说。
    static readonly Dictionary<string, string[]> Lines = new Dictionary<string, string[]>
    {
        { "head", new[] {
            "刚好，帮我把这撮头发压一压。", "手心好暖，我再往上蹭一点。", "摸摸头的时间到了呀，我准备好啦。",
            "再往左一点点，对，就是这里。", "咦，怎么越摸越像个蒲公英了？", "替我按住刘海，我去找发卡。", "好啦，这回连小鲸也想排队了。"
        }},
        { "face", new[] {
            "脸颊借你戳一下，记得轻一点。", "我嘴边还有米粒吗？帮我瞧瞧。", "凉凉的，是你刚洗过手吗？",
            "这边都捏圆啦，换另一边吧。", "等一下，我先把腮帮子鼓起来。", "噗，刚攒的一口气又漏掉了。", "看，我还藏了一颗小酒窝。"
        }},
        { "tail", new[] {
            "尾巴尖有点痒，差点甩出一朵浪。", "你碰到我的小船桨啦，要出发吗？", "刚才那下摆尾，是在跟你招手。",
            "轻轻碰两下，尾巴就会打拍子。", "呀，小鲸也跟着摇起来了。", "再摇下去，桌角要涨潮啦。", "我先把尾巴盘好，你猜尖尖在哪？"
        }},
        { "feed", new[] {
            "闻到米饭香，我的勺子就醒啦。", "这一口好香，连小鲸都探头了。", "我把白饭堆成了小小一座雪山。",
            "还有一口呀，等我把勺子翻过来。", "慢一点，我的脸颊快装满啦。", "这份捏成饭团，留给小鲸吧。", "剩下的先装好，待会儿去野餐。"
        }},
        { "play", new[] {
            "来比划一下，谁先眨眼谁洗碗。", "我藏了一颗星星，猜猜在哪只手？", "手伸过来，跟我隔空击个掌吧。",
            "再来一局，这回换我先出手。", "小鲸自告奋勇要来当裁判。", "裁判睡着了，这局算咱俩都赢。", "赢来的小贝壳，咱们一人一半。"
        }},
        { "drag", new[] { "起飞啦，等我把发卡扶稳。", "脚尖离地了，海风从哪边来呀？", "捎上小鲸，我们一起搬个家。"} },
        { "land", new[] { "平稳靠岸，这里正好能看海。", "落地啦，尾巴也跟着到齐了。", "这个角落不错，我先坐一小会儿。"} },
        { "hello", new[] { "嗨，给你带来一口袋的海风。", "今天也来啦，我往旁边挪一点。", "早就给你留好看海的位置啦。"} },
        { "return", new[] { "回来啦，刚好赶上下一朵浪。", "你回来得正好，小鲸刚睡醒。", "我数到第几朵云了？见你就忘啦。"} },
        { "sleep", new[] { "小鲸已经睡熟了，我也眯一会儿。", "被角分你一半，一起听听海吧。", "我先去梦里，找一座白饭小岛。"} },
        { "rest", new[] { "一起伸个懒腰吧，尾巴也要伸直。", "捧杯水歇一歇，我陪你看会儿云。", "抬头看看远处，今天的天有多蓝？"} },
        { "code", new[] { "这对小括号，像不像小鲸的笑眼？", "我把尾巴收好，免得碰到回车。", "你写代码，我给小括号排排队。"} },
        { "word", new[] { "光标一闪一闪，像岸边的小灯塔。", "写到句号这里，就能喘口气啦。", "要是灵感游过来，我就轻轻招手。"} },
        { "sheet", new[] { "这些小格子，正好一格放一颗星。", "数字交给你，小鲸归我来数。", "一排排小格子，像个大大的冰盒。"} },
        { "draw", new[] { "要调海水的蓝吗？我的尾巴借你。", "给我一支小画笔，我来点星星。", "小鲸想当模特，可惜坐不住。"} },
        { "music", new[] { "听着听着，尾巴就自己摇起来了。", "我把拍子藏在尾巴尖上啦。", "小鲸说它只会唱咕噜咕噜。"} },
        { "video", new[] { "我坐在边边上，保证不挡字幕。", "小鲸也想看，我给它挪个位置。", "爆米花分你，最圆那颗留给我。"} },
        { "web", new[] { "我趴在岸边，看你在网上冲浪。", "你慢慢逛，我在这儿晒晒尾巴。", "这么多小窗口，哪扇能吹进海风？"} },
        { "chat", new[] { "你先聊，我和小鲸学一会儿手语。", "我也会发表情，给你眨个眼。", "今天的问候就拜托尾巴捎过去啦。"} },
        { "read", new[] { "读到喜欢的地方，折一束光当书签。", "书签我带了，是一片薄薄的贝壳。", "下一页先别翻，小鲸还差一行。"} },
        { "work", new[] { "你忙你的，我在旁边晒晒太阳。", "我把尾巴收起来，给你多留点空。", "今天的小浪花，我先替你数着。"} },
        { "idle", new[] { "发会儿呆吧，小鲸已经示范半天了。", "刚才有朵云，长得特别像饭团。", "我跟影子比了赛，它也没动。"} }
    };

    readonly SortedDictionary<DateTime, int[]> counts = new SortedDictionary<DateTime, int[]>();
    readonly Random random = new Random();
    readonly string file;
    DateTime first = DateTime.Today;
    int lastAction = -1, lastTick, followUp;
    string lastLine, warning;

    public PetDiary(string profile)
    {
        try
        {
            if (String.IsNullOrWhiteSpace(profile)) throw new ArgumentException();
            file = Path.Combine(profile, "陪伴日记.txt");
            var info = new FileInfo(file);
            if (!info.Exists || info.Length > 4096) { Save(); return; }
            var rows = File.ReadAllLines(file, Encoding.UTF8);
            DateTime day;
            if (rows.Length == 0 || !ParseDate(rows[0], out day) || day > first)
            {
                Save();
                return;
            }
            first = day;
            foreach (var row in rows.Skip(1))
            {
                var cells = row.Split(',');
                if (cells.Length != Actions.Length + 1 || !ParseDate(cells[0], out day) ||
                    day < first || day > DateTime.Today || (DateTime.Today - day).Days >= Days) continue;
                var values = new int[Actions.Length];
                int i = 0;
                while (i < values.Length && Int32.TryParse(cells[i + 1], NumberStyles.None, Culture, out values[i])) i++;
                if (i == values.Length) counts[day] = values;
            }
            if (counts.Count + 1 != rows.Length) Save();
        }
        catch (Exception) { warning = "日记暂时打不开，这次先记在心里。"; }
    }

    static bool ParseDate(string value, out DateTime date)
    {
        return DateTime.TryParseExact(value, DateFormat, Culture, DateTimeStyles.None, out date);
    }

    void Save()
    {
        if (file == null) return;
        string temp = file + ".tmp";
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(file));
            var data = new StringBuilder(first.ToString(DateFormat, Culture)).AppendLine();
            foreach (var pair in counts)
            {
                data.Append(pair.Key.ToString(DateFormat, Culture));
                foreach (int value in pair.Value) data.Append(',').Append(value.ToString(Culture));
                data.AppendLine();
            }
            File.WriteAllText(temp, data.ToString(), Encoding.UTF8);
            if (File.Exists(file)) File.Replace(temp, file, null);
            else File.Move(temp, file);
            warning = null;
        }
        catch (Exception)
        {
            warning = "日记暂时存不了，这次先记在心里。";
            try { File.Delete(temp); } catch (Exception) { }
        }
    }

    bool Trim(DateTime today)
    {
        var expired = counts.Keys.Where(d => d > today || (today - d).Days >= Days).ToArray();
        foreach (var day in expired) counts.Remove(day);
        if (first <= today) return expired.Length != 0;
        first = today;
        return true;
    }

    public string React(string kind)
    {
        if (kind == null || !Lines.ContainsKey(kind)) kind = "idle";
        var lines = Lines[kind];
        int action = Array.IndexOf(Actions, kind);
        if (action >= 0)
        {
            var today = DateTime.Today;
            Trim(today);
            int[] values;
            if (!counts.TryGetValue(today, out values)) counts[today] = values = new int[Actions.Length];
            if (values[action] < Int32.MaxValue) values[action]++;
            int tick = Environment.TickCount;
            bool again = action == lastAction && unchecked((uint)(tick - lastTick)) <= 6000u;
            lastAction = action;
            lastTick = tick;
            if (!again) followUp = 0;
            int index = again ? 3 + followUp : (values[action] - 1) % 3;
            if (again) followUp = (followUp + 1) % (lines.Length - 3);
            Save();
            int[] yesterday;
            if (!again && values[action] == 1 && counts.TryGetValue(today.AddDays(-1), out yesterday) && yesterday[action] > 0)
                return Yesterday[action];
            return lines[index];
        }

        // 情景仅在当下选择台词，去重用的上句话也不写入日记。
        lastAction = -1;
        int choice = random.Next(lines.Length);
        if (lines[choice] == lastLine) choice = (choice + 1) % lines.Length;
        lastLine = lines[choice];
        return lastLine;
    }

    public string Summary()
    {
        var today = DateTime.Today;
        if (Trim(today)) Save();
        int[] now;
        if (!counts.TryGetValue(today, out now)) now = new int[Actions.Length];
        string note = now[3] > 0 ? "碗底的小鲸又露面啦。" :
                      now[0] > 0 ? "刘海被摸得软乎乎的。" :
                      now[1] > 0 ? "脸颊还热乎乎的。" :
                      now[2] > 0 ? "尾巴尖还在晃呢。" :
                      now[4] > 0 ? "今天玩得好开心。" : "我给你留了个看海的位置。";
        return String.Join(Environment.NewLine, new[] {
            "相伴第 " + ((today - first).Days + 1) + " 天，" + (warning ?? note),
            "今天摸头 " + now[0] + " 次，喂饭 " + now[3] + " 次。",
            "捏脸 " + now[1] + " 次，逗尾巴 " + now[2] + " 次，玩了 " + now[4] + " 回。",
            "近 7 天摸头 " + counts.Values.Sum(v => (long)v[0]) + " 次，喂饭 " + counts.Values.Sum(v => (long)v[3]) + " 次。"
        });
    }

    public void Clear()
    {
        counts.Clear();
        first = DateTime.Today;
        lastAction = -1;
        lastLine = null;
        if (file == null) return;
        warning = null;
        foreach (var path in new[] { file, file + ".tmp" })
        {
            try { File.Delete(path); }
            catch (Exception) { warning = "旧日记没能删掉，请稍后再试。"; }
        }
    }
}
