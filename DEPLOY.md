# 部署到 GitHub Pages（固定链接）

部署完成后，访问地址为：

**`https://<你的GitHub用户名>.github.io/ticket-stats/`**

把 `<你的GitHub用户名>` 换成你注册时的用户名（个人主页 URL 里那一段）。

---

## 方式 A：网页上传（不用装 Git，推荐新手）

### 1. 在 GitHub 新建仓库

1. 登录 https://github.com  
2. 右上角 **+** → **New repository**  
3. 填写：
   - **Repository name**：`ticket-stats`（必须和这里一致，链接才好看）
   - **Public**
   - 不要勾选 “Add a README”
4. 点 **Create repository**

### 2. 上传文件

在新建好的仓库页面，点 **uploading an existing file**（或 **Add file → Upload files**）。

把本文件夹里这些文件**全部拖进去**（不要上传 `.git` 文件夹）：

- `index.html`
- `app.js`
- `styles.css`
- `start.sh`
- `README.md`
- `DEPLOY.md`
- `.gitignore`

点 **Commit changes**。

### 3. 开启 GitHub Pages

1. 仓库里点 **Settings**  
2. 左侧 **Pages**  
3. **Build and deployment** → **Source** 选 **Deploy from a branch**  
4. **Branch** 选 `main`，文件夹选 **`/ (root)`**  
5. 点 **Save**

等 1～3 分钟，Pages 页面顶部会显示绿色地址，例如：

`https://你的用户名.github.io/ticket-stats/`

把这个链接发给同事即可。

---

## 方式 B：用终端 + Git（以后改代码方便）

在终端执行（把 `你的用户名` 换成真实 GitHub 用户名）：

```bash
cd "/Users/lch158/Documents/Luby's Cursor/ticket-stats"

git init
git add index.html app.js styles.css start.sh README.md DEPLOY.md .gitignore
git commit -m "Add employee ticket stats tool"

# 先在 github.com 用方式 A 的步骤 1 建好空仓库 ticket-stats，再执行：
git branch -M main
git remote add origin https://github.com/你的用户名/ticket-stats.git
git push -u origin main
```

然后同样到仓库 **Settings → Pages**，按方式 A 第 3 步开启 Pages。

首次 `git push` 会要求登录 GitHub（浏览器或 Personal Access Token）。

---

## 常见问题

**打开链接是 404**  
- 等几分钟再试  
- 确认仓库名是 `ticket-stats`，且 `index.html` 在仓库根目录  

**样式或统计不工作**  
- 必须用 **https://** 开头的 Pages 地址，不要用 `file://`  

**想改仓库名**  
- 若改成别的名字，链接会变成 `https://用户名.github.io/新仓库名/`
