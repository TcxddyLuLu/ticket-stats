#!/usr/bin/env bash
cd "$(dirname "$0")"
PORT="${PORT:-8765}"

# 本机访问：./start.sh
# 局域网分享：SHARE=1 ./start.sh  （同事连 http://你的IP:8765）
BIND="${BIND:-127.0.0.1}"
if [ "$SHARE" = "1" ] || [ "$SHARE" = "lan" ]; then
  BIND="0.0.0.0"
fi

echo ""
echo "  员工单量统计工具已启动"
echo "  本机访问: http://localhost:${PORT}"

if [ "$BIND" = "0.0.0.0" ]; then
  LAN_IP=""
  for iface in en0 en1; do
    ip=$(ipconfig getifaddr "$iface" 2>/dev/null)
    if [ -n "$ip" ]; then
      LAN_IP="$ip"
      break
    fi
  done
  if [ -n "$LAN_IP" ]; then
    echo "  局域网分享: http://${LAN_IP}:${PORT}"
    echo "  （把上面地址发给同一 WiFi/内网的同事；你关闭终端后别人无法访问）"
  else
    echo "  局域网模式已开启，请在「系统设置 → 网络」查看本机 IP，地址为 http://<你的IP>:${PORT}"
  fi
fi

echo "  按 Ctrl+C 停止服务"
echo ""

exec python3 -m http.server "$PORT" --bind "$BIND"
