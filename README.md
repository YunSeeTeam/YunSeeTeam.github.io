# YunSee // CTF TEAM 官网



```
YunSee-Site/
├─ index.html                  页面结构
├─ library.html                文库页：文献目录 + 站内 PDF 阅读器
├─ niyagee.html                NiyaGee 产品官网
├─ assets/
│  ├─ css/style.css            设计令牌 + 全部组件与动效
│  ├─ css/library.css          文库页样式
│  ├─ css/niyagee.css          产品官网样式（与战队站互不影响）
│  ├─ images/                  合作伙伴 logo
│  ├─ library/                 文库 PDF 及打包数据 .pdf.js
│  ├─ niyagee/                 产品官网素材；release.js 为自动同步的版本信息
│  ├─ vendor/
│  │  ├─ vara.min.js           Vara.js 手写动画库
│  │  ├─ vara-font.js          Pacifico 单线手写字体数据
│  │  └─ pdfjs/                PDF.js 阅读器内核
│  └─ js/
│     ├─ data.js               站点内容
│     ├─ main.js               加载屏、渲染、筛选、表单、主题、滚动
│     ├─ library.js            文库目录 + 阅读器
│     └─ niyagee.js            产品官网交互
├─ tools/pack-pdf.py           新增 / 替换 PDF 后运行，生成阅读器读取的 .pdf.js
├─ tools/sync-niyagee.py       从发布后台同步 NiyaGee 的版本与下载链接
├─ .github/workflows/          每半小时自动运行一次上面的同步
└─ README.md
```



