# 素材来源与许可

## 角色与画面

- [上善无形的原角色「溟月」](https://www.bilibili.com/opus/1231977657712771073)
- [ZipZipPipe 的鲸鱼娘女仆造型与三视图](https://www.bilibili.com/opus/1238267551429951496)
- [AI Girls Atlas 收录的角色参考](https://github.com/HABAI182/ai-girls-atlas/blob/main/characters/deepseek/README.md)

项目以《星潮初遇》为基础，借助图像生成工具绘制场景、动作和道具，使用 Real-ESRGAN 动漫模型超分。作品包含二次构图、分层、动画、天气与交互改编。桌面图标、立绘、同人插画、相关动画与演示画面沿用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)，请保留署名、标明改编、限非商业使用并以相同方式共享。本作品与 DeepSeek 官方无隶属关系。

## 语音和天气

- 当前 F 轻甜版的 279 句气泡和 11 句互动对白使用 MiniMax 预设音色「俏皮萌妹」合成，逐句调整速度、均衡和音量。[配音存档](配音存档/)保留了合成原声和几组备选音色。试音时对照了[社区整理的角色说话样本](https://github.com/HeXiaoShu520/dafeiyu-voice-model)，仓库未收录该项目的录音或模型。
- 11 句互动台词及旧版对应录音来自 [bauerelizabeth07139/dsh-pet-dafeiyu](https://github.com/bauerelizabeth07139/dsh-pet-dafeiyu)。原作者的 MIT 许可与声明保留在 `星潮初遇-交互源码/voice/LICENSE.txt`。
- 气泡台词为同人创作，参考[社区用语](https://www.bilibili.com/video/BV11J4R6wEtW/)。旧版气泡配音使用 [ZipVoice](https://github.com/k2-fsa/ZipVoice)、Vocos 和 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 制作。演示视频无音轨。
- 选用实时天气时，数据由 [Open-Meteo](https://open-meteo.com/) 提供，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名。天气代码和日照信息转换为场景效果。

## 程序组件

桌面播放器使用 Microsoft WebView2，随附组件及其声明见桌面程序目录中的 `LICENSE.txt` 和 `NOTICE.txt`。桌面分层处理参考 [Lively Wallpaper](https://github.com/rocksdanister/lively) 的公开实现思路。各第三方组件保留原有许可。以上素材许可不替代程序代码或第三方组件的各自授权。
