# 🌸 妈妈，妇女节快乐！

一个温馨的三八妇女节祝福网页，专为表达对妈妈的爱与感激而设计。

![预览](preview.png)

## ✨ 项目介绍

这是一个纯静态的 HTML 网页项目，使用 HTML5、CSS3 和 JavaScript 构建。页面采用浪漫的粉色渐变主题，配以飘落的花朵和爱心动画，营造温馨感人的氛围。

## 🎯 功能特点

### 视觉设计
- **粉色渐变背景**：营造温馨浪漫的氛围
- **飘落动画**：爱心和花朵从屏幕上方缓缓飘落
- **花朵装饰**：摇摆的花朵动画增添生机
- **打字机效果**：祝福语逐字显示，更具感染力
- **闪烁星星**：卡片内随机闪烁的星星特效
- **响应式布局**：完美适配手机、平板和电脑屏幕

### 交互功能
- **💝 爱心按钮**：点击按钮弹出爱的祝福弹窗
- **爱心爆发特效**：弹窗出现时会有爱心飞散效果
- **🎵 背景音乐**：温馨轻柔的钢琴曲自动播放（可手动控制）
- **键盘快捷键**：
  - `Enter` / `空格键`：打开祝福弹窗
  - `ESC`：关闭弹窗
  - `M`：切换音乐播放/暂停

### 内容定制
你可以轻松修改以下内容来个性化你的祝福：
- 标题和祝福语（`index.html` 中的文字内容）
- 署名和日期
- 背景音乐链接
- 颜色主题（`style.css` 中的颜色值）

## 📁 项目结构

```
project/
├── index.html          # 主页面（页面结构和内容）
├── style.css           # 样式表（颜色、动画、布局）
├── script.js           # 交互脚本（动画、弹窗、音乐控制）
├── README.md           # 项目说明文档
└── preview.png         # 网页预览图
```

## 🚀 快速开始

### 方法一：本地查看（最简单）
1. 下载项目所有文件到本地文件夹
2. 双击 `index.html` 文件即可在浏览器中打开
3. 将网页链接发送给妈妈，或截图分享

### 方法二：部署到网站（推荐）

#### 方案 A：GitHub Pages（免费）
1. 注册/登录 [GitHub](https://github.com)
2. 创建新仓库（Repository），命名为 `mothers-day-gift`
3. 上传项目所有文件到仓库
4. 进入 Settings → Pages
5. Source 选择 "Deploy from a branch"，Branch 选择 "main"
6. 等待几分钟，访问 `https://你的用户名.github.io/mothers-day-gift`

#### 方案 B：Vercel（免费，推荐）
1. 注册/登录 [Vercel](https://vercel.com)
2. 点击 "Add New Project"
3. 导入 GitHub 仓库或拖拽上传项目文件夹
4. 点击 Deploy，几秒钟后即可获得网站链接

#### 方案 C：Netlify（免费）
1. 访问 [Netlify](https://www.netlify.com)
2. 拖拽项目文件夹到网页中
3. 自动生成网站链接，可自定义域名

## 🎨 自定义指南

### 修改祝福语
打开 `index.html`，找到以下部分进行修改：

```html
<h1 class="title">
    <span class="greeting">亲爱的妈妈</span>  <!-- 修改称呼 -->
    <span class="festival">三八妇女节快乐！</span>  <!-- 修改节日祝福 -->
</h1>

<div class="message">
    <p>在这个特别的日子里，</p>
    <p>我想对您说：</p>
    <p class="highlight">感谢您一直以来的付出与关爱</p>  <!-- 修改正文 -->
    <p class="highlight">您是我生命中最温暖的光</p>
    <p class="highlight">愿您永远健康、快乐、美丽！</p>
</div>

<div class="signature">
    <p>爱您的孩子</p>  <!-- 修改署名 -->
    <p class="date">2026年3月8日</p>  <!-- 修改日期 -->
</div>
```

### 更换背景音乐
打开 `index.html`，找到 `<audio>` 标签：

```html
<audio id="bgMusic" loop>
    <source src="你的音乐链接.mp3" type="audio/mpeg">
</audio>
```

将 `src` 替换为任意音乐链接（支持 MP3 格式）。

**推荐音乐来源**：
- [Free Music Archive](https://freemusicarchive.org) - 免费版权音乐
- [Bensound](https://www.bensound.com) - 免版税背景音乐
- [YouTube Audio Library](https://www.youtube.com/audiolibrary) - YouTube 免费音乐库

### 更换配色主题
打开 `style.css`，修改以下颜色值：

```css
body {
    background: linear-gradient(135deg, #ffeef8 0%, #ffe0f0 50%, #ffd4e5 100%);
    /* 修改这里的颜色代码即可改变背景 */
}
```

## 🛠️ 技术栈

- **HTML5** - 页面结构
- **CSS3** - 样式和动画（Flexbox、CSS Animation、Gradient）
- **JavaScript** - 交互逻辑（ES6+）
- **无依赖** - 纯原生代码，无需任何框架或库

## 📱 浏览器兼容性

- ✅ Chrome / Edge（推荐）
- ✅ Firefox
- ✅ Safari
- ✅ 手机浏览器（iOS Safari、Chrome for Android）

**注意**：由于浏览器自动播放策略，背景音乐可能需要用户首次交互后才能播放。

## 💡 创意建议

1. **录制语音祝福**：可以添加一个录音按钮，播放你亲口说的祝福语
2. **添加照片**：在卡片中插入你们的合照，让祝福更加个性化
3. **制作视频**：将这个网页录制成视频，配上更多音乐和特效
4. **二维码分享**：将网站链接生成二维码，打印在实体贺卡上

## 📄 开源协议

本项目采用 MIT 协议开源，可自由使用、修改和分发。

## 🙏 致谢

感谢所有伟大的母亲，愿每一位妈妈都被岁月温柔以待 💕

---

**祝天下所有妈妈：妇女节快乐！健康美丽，幸福安康！** 🌺
