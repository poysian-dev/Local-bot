# ✦ Minecraft AFK Bot

บอต AFK มายคราฟ **Java Edition** ใช้ [Mineflayer](https://github.com/PrismarineJS/mineflayer) รันบนมือถือ (Termux) หรือคอมได้ ไม่ต้องเปิดเกม มีหน้าจอสวยๆ ในเทอร์มินัล

- 🌌 หน้าโหลดเป็นหลุมดำหมุนๆ มีดาวบิน
- 📋 เมนูหลัก + ตั้งค่าในโปรแกรม (ไม่ต้องแก้ไฟล์)
- 📊 หน้าสถานะ: ออนไลน์/หลุด เวลา ping เลือด อาหาร ตำแหน่ง จำนวนผู้เล่น และล็อกแชท
- 💬 พิมพ์ข้อความหรือ `/คำสั่ง` ส่งเข้าเกมได้เลย
- 🔑 `/register` และ `/login` อัตโนมัติ รองรับทั้งแบบแชทและแบบหน้าต่าง Dialog (1.21.6+)
- 🔄 ต่อใหม่เองเมื่อหลุด และมีหน้า Error บอกสาเหตุกับวิธีแก้
- 🏃 กันโดนเตะ AFK (หันหน้า แกว่งแขน กระโดด) และกินอาหารเอง

รองรับเกม Java ตามที่ Mineflayer รองรับ (ทดสอบกับ 1.21.11) ใช้ Node.js 22 ขึ้นไป

## ติดตั้ง

### Termux (Android)

```bash
pkg install -y git
git clone https://github.com/poysian-dev/minecraft-afk-bot
cd Local-Bot
bash install.sh
```

### คอม (Windows / macOS / Linux)

ติดตั้ง [Node.js 22+](https://nodejs.org) และ git ก่อน แล้ว:

```bash
git clone https://github.com/poysian-dev/minecraft-afk-bot
cd Local-Bot
npm install
```

## ใช้งาน

```bash
npm start
```

1. เลือก **2 ตั้งค่า** ใส่ไอพีเซิร์ฟ พอร์ต ชื่อบอต โหมดล็อกอิน เวอร์ชัน และรหัสผ่าน
2. เลือก **1 เริ่มบอต**

ค่าที่ตั้งจะถูกเก็บในไฟล์ `config.json` (ดูตัวอย่างที่ `config.example.json`)

### คำสั่งในหน้าสถานะ

| พิมพ์ | ผล |
| --- | --- |
| ข้อความธรรมดา | ส่งเป็นแชท |
| `/spawn` | ส่งคำสั่งในเกม |
| `.menu` | หยุดบอตและกลับเมนู |
| `.help` | ดูคำสั่ง |
| `.quit` | ออกจากโปรแกรม |

หน้า Error: กด `Enter` ปิดหน้านี้ · `r` ต่อใหม่ทันที · `m` กลับเมนู

## อัปเดต

```bash
cd Local-Bot
git pull
npm install
```

`config.json` ไม่ถูกแตะ ค่าที่ตั้งไว้ยังอยู่

## ตั้งค่าเพิ่มเติม

เปิด `config.json` (ถ้าไม่มี ให้ตั้งค่าผ่านเมนูก่อนหนึ่งครั้ง) แล้วใส่ค่าเหล่านี้ได้

| ค่า | ค่าเริ่มต้น | ความหมาย |
| --- | --- | --- |
| `antiAfk` | `true` | หันหน้า แกว่งแขน กระโดด |
| `antiAfkSeconds` | `30` | ทำทุกกี่วินาที |
| `autoEat` | `true` | กินอาหารเองเมื่อหิว |
| `reconnectSeconds` | `15` | รอกี่วินาทีก่อนต่อใหม่ |
| `registerConfirm` | `true` | `/register รหัส รหัส` (false = ใส่รหัสครั้งเดียว) |
| `auth` | `offline` | `offline` หรือ `microsoft` (ยังไม่ได้ทดสอบ) |
| `debug` | `false` | แสดงข้อมูล Dialog ดิบในล็อก |

## เรื่องที่ควรรู้

- **ใช้กับเซิร์ฟที่อนุญาตให้ใช้บอตเท่านั้น** (เช่นเซิร์ฟของตัวเอง) หลายเซิร์ฟห้ามบอตและอาจแบน
- รหัสผ่านถูกเก็บใน `config.json` เป็นข้อความธรรมดา **ใช้รหัสที่ตั้งเฉพาะบอต อย่าใช้รหัสจริงของคุณ** และอย่านำ `config.json` ขึ้น GitHub (ใส่ใน `.gitignore` ไว้แล้ว)
- บอต **ไม่กดปุ่มหรือเปิดเมนูใดๆ เอง** นอกจากหน้า Login/Register ที่มีช่องกรอกรหัส
- โหมดบัญชีแท้ (`microsoft`) **ยังไม่ได้ทดสอบ** โปรแกรมนี้ทดสอบกับเซิร์ฟแบบ `offline` เป็นหลัก

## แก้ปัญหา

| อาการ | วิธีแก้ |
| --- | --- |
| `CANNOT LINK EXECUTABLE "node"` (Termux) | `pkg update && pkg upgrade -y` แล้ว `pkg install --reinstall libc++ nodejs-lts` |
| `Cannot find module 'mineflayer'` | รัน `npm install` ในโฟลเดอร์โปรเจกต์ |
| ต้องใช้ Node.js 22 ขึ้นไป | Termux: `pkg upgrade && pkg install nodejs-lts` |
| `ECONNREFUSED` / `ENOTFOUND` | เช็กไอพีและพอร์ตในเมนู 2 และเน็ต |
| `ECONNABORTED` | เน็ตหลุด หรือเซิร์ฟตัดบอต (อาจมี AntiBot) |
| โดนเตะตอนกดปุ่มใน Dialog | ลองสลับ `payloadLengthPrefix` ใน `config.json` เป็น `false` |

## English

A Java Edition Minecraft AFK bot built on Mineflayer, designed for Termux on Android (also works on desktop). Requires Node.js 22+.

```bash
git clone https://github.com/poysian-dev/minecraft-afk-bot
cd Local-Bot
bash install.sh   # or: npm install
npm start
```

Use the in-app menu (option 2) to set the server, name, version and password, then start the bot. Only use it on servers that allow bots.

## License

[MIT](LICENSE)
