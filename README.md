# 员工 TASK / Incident 单量统计

本地网页小工具：上传两个 Excel，按 **Assigned To** 汇总每位员工的 TASK、Incident 单量及合计，并支持导出 Excel。

## 使用步骤

1. 启动服务（见下方）
2. 浏览器打开 **http://localhost:8765**
3. 分别上传 **TASK**、**Incident** 两个 `.xlsx` 文件
4. 点击 **开始统计** 查看表格
5. 点击 **导出 Excel** 下载结果（文件名带当天日期）

数据仅在浏览器中处理，不会上传到任何服务器。

## 如何发给别人用？

`http://localhost:8765` **只能你自己用**，无法直接当链接发给别人。

| 方式 | 适合谁 | 别人怎么打开 |
|------|--------|----------------|
| **复制整个文件夹** | 同事各自统计、数据不出本机 | 对方也执行 `./start.sh`，打开自己的 localhost |
| **局域网分享** | 同一办公室 WiFi / 公司内网 | 你执行 `SHARE=1 ./start.sh`，把终端里显示的 `http://192.168.x.x:8765` 发给同事 |
| **部署到网站** | 固定公网链接、随时打开 | 见下方「部署到公网」 |

### 局域网分享（临时）

```bash
cd "/Users/lch158/Documents/Luby's Cursor/ticket-stats"
SHARE=1 ./start.sh
```

终端会打印类似 `http://192.168.1.23:8765`，把这个地址发给同事即可。**你的电脑要保持运行且不要休眠**；你按 Ctrl+C 停止后，别人就打不开了。

注意：公司防火墙可能拦截；仅用于内网，Excel 仍在各自浏览器里处理。

### 部署到公网（固定 URL）

把整个 `ticket-stats` 文件夹部署到 **GitHub Pages / Netlify / 公司静态站点** 后，会得到类似 `https://xxx.github.io/ticket-stats/` 的永久地址，任何人可打开，无需你电脑一直开着。

需要我帮你部署到 GitHub Pages 或 Netlify 时，说一下用哪个平台即可。

## 启动方式

```bash
cd "/Users/lch158/Documents/Luby's Cursor/ticket-stats"
chmod +x start.sh
./start.sh
```

默认端口 `8765`，可指定其他端口：

```bash
PORT=9000 ./start.sh
```

## 文件说明

| 文件 | 说明 |
|------|------|
| `index.html` | 页面入口 |
| `app.js` | 解析与统计逻辑 |
| `styles.css` | 样式 |
| `start.sh` | 本地 HTTP 服务 |

## 统计规则

- 读取每个 Excel 的**第一个工作表**
- 按列 **Assigned To** 分组计数（未指派记为 `(未分配)`）
- **合计** = TASK 单量 + Incident 单量
- 导出包含「员工单量汇总」「说明」两个工作表
