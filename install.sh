#!/usr/bin/env bash
# ตัวติดตั้งอัตโนมัติ: Termux (Android) และ Linux/macOS ที่มี Node.js 22+
set -e
cd "$(dirname "$0")"

echo "✦ ติดตั้ง Minecraft AFK Bot"

if command -v pkg >/dev/null 2>&1 && [ -n "$PREFIX" ] && [ -d "$PREFIX/bin" ] && echo "$PREFIX" | grep -q termux; then
  echo "→ พบ Termux กำลังอัปเดตแพ็กเกจและติดตั้ง Node.js"
  pkg update -y && pkg upgrade -y
  pkg install -y nodejs-lts git
fi

if ! command -v node >/dev/null 2>&1; then
  echo "❌ ไม่พบ Node.js กรุณาติดตั้ง Node.js 22 ขึ้นไปก่อน (https://nodejs.org)"
  exit 1
fi

MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$MAJOR" -lt 22 ]; then
  echo "❌ ต้องใช้ Node.js 22 ขึ้นไป (ตอนนี้ $(node -v))"
  echo "   Termux: pkg upgrade && pkg install nodejs-lts"
  exit 1
fi

echo "→ ติดตั้งโมดูล (ใช้เวลาประมาณ 1 นาที)"
npm install --no-audit --no-fund

echo ""
echo "✅ ติดตั้งเสร็จแล้ว"
echo "   เริ่มใช้งาน:  npm start"
echo "   แล้วเลือก 2 (ตั้งค่า) ใส่ไอพีเซิร์ฟก่อนเริ่มบอต"
