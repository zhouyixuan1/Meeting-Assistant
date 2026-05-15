# 视频会议助手

轻量级单页应用：会前简报、与会人角色、会后中文纪要模板（Markdown）、待办清单。会议数据默认保存在浏览器本地（`localStorage`），无需后端服务。

## 本地运行

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
```

静态资源输出在 `dist/`。

## 部署（Vercel）

1. 将本目录推送到你的 GitHub 仓库。  
2. 打开 [vercel.com](https://vercel.com) → New Project → Import 该仓库。  
3. Framework Preset 选 **Vite**，Root Directory 选 `meeting-assistant`（若仓库根目录只有本项目则留空）。  
4. Deploy 完成后即可得到可访问的线上地址（如 `https://xxx.vercel.app`）。

也可使用 Netlify、Cloudflare Pages 等，构建命令 `npm run build`，发布目录 `dist`。

## 说明

- 会议信息由用户在页面中维护，数据仅存本机浏览器。  
- 待办支持截止日期与负责人；纪要与简报支持一键复制，便于粘贴到文档或协作工具。
