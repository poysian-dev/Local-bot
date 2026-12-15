#!/usr/bin/env node
if (Number(process.versions.node.split('.')[0]) < 22) {
  console.log('\n❌ ต้องใช้ Node.js 22 ขึ้นไป (ตอนนี้ ' + process.version + ')')
  console.log('Termux: pkg upgrade && pkg install nodejs-lts\n')
  process.exit(1)
}
let mineflayer, nbt
try {
  mineflayer = require('mineflayer')
  nbt = require('prismarine-nbt')
} catch (e) {
  console.log('\n❌ ยังไม่ได้ติดตั้งโมดูล: ' + e.message.split('\n')[0])
  console.log('แก้โดยพิมพ์: npm install mineflayer\n')
  process.exit(1)
}
const readline = require('readline')
const fs = require('fs')
const path = require('path')

// ===== ตั้งค่าเริ่มต้น (แก้ผ่านเมนู 2 ในโปรแกรมได้ จะเก็บไว้ใน config.json) =====
const CONFIG = {
  host: '',
  port: 25565,
  username: 'AFK_Bot',
  auth: 'offline',            // เซิร์ฟแท้ใช้ 'microsoft'
  version: '1.21.11',
  loginPassword: '',          // รหัสที่ใช้ register / login อัตโนมัติ
  registerConfirm: true,      // true = /register รหัส รหัส
  antiAfk: true,              // หันหน้า แกว่งแขน กระโดด กันโดนเตะ AFK
  antiAfkSeconds: 30,
  autoEat: true,
  reconnectSeconds: 15,
  payloadLengthPrefix: true,  // ตัวเลือกส่งข้อมูลปุ่ม Dialog ตอนล็อกอิน
  payloadHasBoolean: false,
  debug: false                // true = แสดงข้อมูล Dialog ดิบในล็อก
}
const CONFIG_FILE = path.join(__dirname, 'config.json')
try { Object.assign(CONFIG, JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'))) } catch (e) {}

// ===== เครื่องมือวาดหน้าจอ =====
const ESC = '\x1b['
const RESET = ESC + '0m'
const fg = n => `${ESC}38;5;${n}m`
const out = s => process.stdout.write(s)
const size = () => ({
  cols: Math.max(30, process.stdout.columns || 60),
  rows: Math.max(12, process.stdout.rows || 24)
})
const len = s => Array.from(String(s)).length
const cut = (s, n) => Array.from(String(s)).slice(0, n).join('')
const pad = (s, cols) => ' '.repeat(Math.max(0, Math.floor((cols - len(s)) / 2))) + s
const cc = (s, color, cols) => fg(color) + pad(s, cols) + RESET

// ===== หลุมดำ: จานรอบหลุมหมุน + วงแหวนแสง + ดาวบิน =====
const PALETTE = [231, 230, 223, 216, 209, 203, 168, 133, 99, 63]
const RAMP = ['.', ':', 'o', 'O', '0', '@']
const disk = Array.from({ length: 720 }, () => ({ u: Math.random(), th0: Math.random() * 6.2832, j: Math.random() }))
const halo = Array.from({ length: 260 }, () => ({ a: Math.random() * 6.2832, j: Math.random() }))
const arc = Array.from({ length: 200 }, () => ({ a: Math.PI + Math.random() * Math.PI, j: (Math.random() - 0.5) }))
const stars = Array.from({ length: 70 }, () => ({ a: Math.random() * 6.283, d: Math.random(), v: 0.004 + Math.random() * 0.012 }))

function holeLines (width, rows, time, cols) {
  const left = ' '.repeat(Math.max(0, Math.floor((cols - width) / 2)))
  const cx = (width - 1) / 2
  const cy = (rows - 1) / 2
  const Ax = width / 2 - 1
  const rh = Math.max(2, Math.min(rows * 0.42, Ax * 0.24))
  const rin = rh * 1.45
  const rout = Math.max(rin * 1.5, Ax)
  const K = 0.2
  const N = width * rows
  const cnt = new Float32Array(N)
  const sumC = new Float32Array(N)
  const star = new Array(N).fill(null)

  const put = (px, py, w, ci) => {
    const x = Math.round(cx + px)
    const y = Math.round(cy + py / 2)
    if (x < 0 || x >= width || y < 0 || y >= rows || w <= 0) return
    const i = y * width + x
    cnt[i] += w
    sumC[i] += ci * w
  }

  for (const s of stars) {
    s.d += s.v * (0.4 + s.d * 2)
    if (s.d > 1) { s.d = 0.05; s.a = Math.random() * 6.283 }
    const px = Math.cos(s.a) * s.d * (width / 2 - 1)
    const py = Math.sin(s.a) * s.d * rows
    if (px * px + py * py < rh * rh * 4) continue
    const x = Math.round(cx + px)
    const y = Math.round(cy + py / 2)
    if (x >= 0 && x < width && y >= 0 && y < rows) star[y * width + x] = s.d > 0.7 ? '*' : s.d > 0.35 ? '+' : '.'
  }

  // จานรอบหลุมดำ (หมุนเร็วที่ขอบใน ช้าที่ขอบนอก)
  for (const p of disk) {
    const r = rin * Math.pow(rout / rin, p.u)
    const th = p.th0 + time * 2.2 * Math.pow(rin / r, 1.5)
    const x = r * Math.cos(th)
    const y = r * K * Math.sin(th)
    if (Math.sin(th) < 0 && x * x + y * y < rh * rh) continue // ส่วนหลังจานถูกหลุมดำบัง
    const f = Math.log(r / rin) / Math.log(rout / rin)
    const w = (0.5 + 0.9 * (1 - Math.cos(th)) / 2) * (1.4 - 0.9 * f)
    put(x, y, w, f * (PALETTE.length - 1))
  }
  // วงแหวนโฟตอนรอบขอบหลุมดำ (ด้านบนสว่างกว่า)
  for (const p of halo) {
    const rr = rh * (1.1 + 0.2 * p.j)
    const w = Math.max(0.35, (1.1 - Math.sin(p.a)) * (0.8 + 0.4 * Math.cos(p.a - time * 1.5)))
    put(rr * Math.cos(p.a), rr * Math.sin(p.a), w, 0.5 + p.j)
  }
  // แสงจานที่ถูกแรงโน้มถ่วงบิดโค้งขึ้นเหนือหลุมดำ
  const A = Math.min(Ax * 0.6, rh * 3.2)
  const B = rh * 1.7
  for (const p of arc) {
    const w = 0.45 + 0.5 * Math.abs(Math.cos(p.a - Math.PI * 1.5 + time * 0.3))
    put(A * Math.cos(p.a) * (1 + 0.05 * p.j), B * Math.sin(p.a) * (1 + 0.08 * p.j), w, 1.5 + (Math.abs(Math.cos(p.a))) * 3)
  }

  const lines = []
  for (let y = 0; y < rows; y++) {
    let line = left
    let cur = -1
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      let ch = ' '
      let col = 0
      if (cnt[i] > 0) {
        ch = RAMP[Math.min(RAMP.length - 1, Math.floor(cnt[i] * 0.55))]
        col = PALETTE[Math.max(0, Math.min(PALETTE.length - 1, Math.round(sumC[i] / cnt[i])))]
      } else if (star[i]) {
        ch = star[i]
        col = ch === '.' ? 244 : 250
      }
      if (ch !== ' ' && col !== cur) { line += fg(col); cur = col }
      line += ch
    }
    lines.push(line + RESET)
  }
  return lines
}

// ===== สถานะโปรแกรม =====
let screen = 'loading'      // loading | menu | settings | dashboard
let loadMode = 'start'      // start | connect
let lineMode = null
let buf = ''
let dirty = true
let lastRender = 0
const t0 = Date.now()
const LOAD_MS = 3500
let loadStart = Date.now()
let menuNote = ''
let settingsInfo = []
let errorInfo = null
let dismissedKey = ''

let bot = null
let state = 'idle'          // idle | connecting | online | reconnecting
let stopping = false
let firstSpawn = false
let timers = []
let reconnectTimer = null
let reconnectAt = 0
let reconnects = 0
let onlineSince = 0

const logs = []
function log (text) {
  const t = new Date().toTimeString().slice(0, 5)
  logs.push(`${t} ${text}`)
  if (logs.length > 300) logs.shift()
  dirty = true
}

// ===== สร้างหน้าจอ =====
function loadingLines (cols, rows) {
  const time = (Date.now() - t0) / 1000
  const gh = Math.max(6, rows - 8)
  const lines = holeLines(Math.min(cols - 1, 70), gh, time, cols)
  const BAR = Math.min(30, cols - 8)
  let bar, msg, hint
  if (loadMode === 'start') {
    const p = Math.min(1, (Date.now() - loadStart) / LOAD_MS)
    const f = Math.round(p * BAR)
    bar = '█'.repeat(f) + '░'.repeat(BAR - f) + ` ${Math.round(p * 100)}%`
    msg = p < 0.35 ? 'กำลังโหลดโมดูล...' : p < 0.7 ? 'ตรวจสอบการตั้งค่า...' : p < 1 ? 'เตรียมระบบบอต...' : 'พร้อมแล้ว!'
    hint = ''
  } else {
    const pos = Math.floor(((Math.sin(time * 3) + 1) / 2) * (BAR - 4))
    bar = '░'.repeat(pos) + '████' + '░'.repeat(BAR - 4 - pos)
    msg = '|/-\\'[Math.floor(time * 8) % 4] + ' กำลังเชื่อมต่อ ' + CONFIG.host + ':' + CONFIG.port
    hint = cut(logs.length ? logs[logs.length - 1] : '', cols - 2) || 'พิมพ์ .menu เพื่อกลับเมนู'
  }
  lines.push('')
  lines.push(cc('✦  A F K   B O T  ✦', 147, cols))
  lines.push(cc(bar, 141, cols))
  lines.push(cc(msg, 252, cols))
  if (hint) lines.push(cc(hint, 244, cols))
  return lines
}

function stateText () {
  if (state === 'online') return `${fg(114)}● ออนไลน์${RESET}`
  if (state === 'connecting') return `${fg(221)}● กำลังเชื่อมต่อ${RESET}`
  if (state === 'reconnecting') {
    const s = Math.max(0, Math.ceil((reconnectAt - Date.now()) / 1000))
    return `${fg(209)}● หลุด ต่อใหม่ใน ${s} วิ${RESET}`
  }
  return `${fg(203)}● ปิดอยู่${RESET}`
}

function menuLines (cols, rows) {
  const time = (Date.now() - t0) / 1000
  const gh = Math.max(0, Math.min(11, rows - 14))
  const lines = gh >= 5 ? holeLines(Math.min(cols - 1, 60), gh, time, cols) : []
  const w = Math.min(cols - 1, 50)
  const sep = fg(60) + '─'.repeat(w) + RESET
  lines.push(cc('✦  A F K   B O T  ✦', 147, cols))
  lines.push(sep)
  lines.push(` สถานะ : ${stateText()}`)
  lines.push(` เซิร์ฟ : ${CONFIG.host ? CONFIG.host + ':' + CONFIG.port : fg(203) + 'ยังไม่ได้ตั้งค่า' + RESET}`)
  lines.push(` ชื่อบอต : ${CONFIG.username}  (${CONFIG.auth})   เวอร์ชัน : ${CONFIG.version}`)
  lines.push(sep)
  lines.push(`  ${fg(114)}[1]${RESET} เริ่มบอต`)
  lines.push(`  ${fg(221)}[2]${RESET} ตั้งค่า`)
  lines.push(`  ${fg(203)}[3]${RESET} ออก`)
  if (menuNote) lines.push(` ${fg(203)}${cut(menuNote, cols - 3)}${RESET}`)
  return lines
}

function settingsLines (cols) {
  const lines = [cc('✦  ตั้งค่า  ✦', 147, cols), fg(60) + '─'.repeat(Math.min(cols - 1, 50)) + RESET]
  settingsInfo.forEach(s => lines.push(' ' + cut(s, cols - 2)))
  lines.push('')
  if (lineMode) lines.push(` ${fg(221)}${cut(lineMode.label || '', cols - 2)}${RESET}`)
  lines.push(` ${fg(244)}กด Enter เพื่อใช้ค่าเดิม${RESET}`)
  return lines
}

function fmtTime (ms) {
  const s = Math.floor(ms / 1000)
  const p = n => String(n).padStart(2, '0')
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`
}

function dashLines (cols, rows) {
  const w = Math.min(cols - 1, 60)
  const sep = fg(60) + '─'.repeat(w) + RESET
  const ent = bot && bot.entity
  const pos = ent ? `${Math.floor(ent.position.x)} ${Math.floor(ent.position.y)} ${Math.floor(ent.position.z)}` : '-'
  const online = bot && bot.players ? Object.keys(bot.players).length : 0
  const ping = bot && bot.player && bot.player.ping != null ? bot.player.ping + 'ms' : '-'
  const head = [
    ` ${fg(147)}✦ AFK BOT${RESET}   ${stateText()}`,
    sep,
    cut(` เซิร์ฟ : ${CONFIG.host}:${CONFIG.port}   บอต : ${CONFIG.username}`, cols - 1),
    ` ออนไลน์ : ${state === 'online' ? fmtTime(Date.now() - onlineSince) : '-'}   ping : ${ping}`,
    ` HP : ${bot && bot.health != null ? Math.round(bot.health) : '-'}   อาหาร : ${bot && bot.food != null ? bot.food : '-'}   ตำแหน่ง : ${pos}`,
    ` ผู้เล่นในเซิร์ฟ : ${online}   ต่อใหม่ : ${reconnects} ครั้ง`,
    sep
  ]
  const space = Math.max(1, rows - 1 - head.length - 1)
  const shown = logs.slice(-space).map(l => {
    const c = /❌|⚠️/.test(l) ? 203 : /»/.test(l) ? 114 : /✅|🔑|📝/.test(l) ? 120 : 252
    return fg(c) + cut(l, cols - 1) + RESET
  })
  while (shown.length < space) shown.unshift('')
  return head.concat(shown, [`${fg(244)} พิมพ์ข้อความ/คำสั่งแล้วกด Enter  •  .menu  .help${RESET}`])
}

let prevFrame = []
function inputLine (cols) {
  const prompt = lineMode ? lineMode.prompt : '> '
  const text = lineMode && lineMode.mask ? '*'.repeat(len(buf)) : buf
  const room = Math.max(4, cols - len(prompt) - 3)
  const shown = len(text) > room ? Array.from(text).slice(-room).join('') : text
  return `${fg(114)}${prompt}${RESET}${shown}${ESC}7m ${RESET}`
}

// วาดทั้งเฟรมในครั้งเดียว และเขียนทับเฉพาะบรรทัดที่เปลี่ยน กันจอกระพริบ
function render () {
  const { cols, rows } = size()
  let lines
  if (screen === 'loading') lines = loadingLines(cols, rows)
  else if (screen === 'menu') lines = menuLines(cols, rows)
  else if (screen === 'settings') lines = settingsLines(cols)
  else if (screen === 'error') lines = errorLines(cols, rows)
  else lines = dashLines(cols, rows)
  const frame = lines.slice(0, rows - 1)
  while (frame.length < rows - 1) frame.push('')
  frame.push(inputLine(cols))
  let o = ''
  for (let i = 0; i < rows; i++) {
    if (frame[i] !== prevFrame[i]) o += `${ESC}${i + 1};1H${frame[i]}${RESET}${ESC}K`
  }
  prevFrame = frame
  if (o) out(`${ESC}?2026h${o}${ESC}?2026l`)
  dirty = false
  lastRender = Date.now()
}

// ===== เปลี่ยนหน้า + รับคำสั่งแต่ละหน้า =====
function setScreen (name) {
  screen = name
  buf = ''
  if (name === 'menu') lineMode = { prompt: 'เลือก [1-3] : ', onLine: menuChoice }
  else if (name === 'dashboard') lineMode = { prompt: '> ', onLine: dashCommand }
  else if (name === 'loading') lineMode = { prompt: '> ', onLine: t => { if (loadMode === 'connect' && t.trim() === '.menu') backToMenu() } }
  dirty = true
}

function menuChoice (t) {
  menuNote = ''
  const c = t.trim()
  if (c === '1') {
    if (!CONFIG.host) { menuNote = 'ยังไม่ได้ตั้งค่าไอพีเซิร์ฟ เลือก 2 ก่อน'; return }
    logs.length = 0
    reconnects = 0
    firstSpawn = false
    dismissedKey = ''
    errorInfo = null
    loadMode = 'connect'
    setScreen('loading')
    spawnBot()
  } else if (c === '2') runSettings()
  else if (c === '3') quit()
  else menuNote = 'เลือก 1, 2 หรือ 3'
}

function dashCommand (t) {
  const text = t.trim()
  if (!text) return
  if (text === '.menu') return backToMenu()
  if (text === '.quit') return quit()
  if (text === '.help') {
    log('คำสั่ง: .menu กลับเมนู | .quit ออก | อย่างอื่นจะส่งเป็นแชท')
    log('ขึ้นต้นด้วย / จะเป็นคำสั่งในเกม เช่น /spawn')
    return
  }
  if (state !== 'online' || !bot) return log('⚠️ ยังไม่ได้เข้าเซิร์ฟ ส่งข้อความไม่ได้')
  bot.chat(text)
  log('» ' + text)
}

function backToMenu () {
  stopBot()
  setScreen('menu')
}

function runSettings () {
  screen = 'settings'
  settingsInfo = []
  const fields = [
    ['host', 'ไอพีเซิร์ฟ (เช่น play.example.com)'],
    ['port', 'พอร์ต'],
    ['username', 'ชื่อบอต'],
    ['auth', 'โหมดล็อกอิน (offline หรือ microsoft)'],
    ['version', 'เวอร์ชันเกม'],
    ['loginPassword', 'รหัสผ่านของบอต (พิมพ์ - เพื่อลบ)']
  ]
  const answers = {}
  let i = 0
  const next = () => {
    if (i >= fields.length) return saveSettings(answers)
    const [key, label] = fields[i]
    const cur = key === 'loginPassword' ? (CONFIG[key] ? '(ตั้งไว้แล้ว)' : '(ว่าง)') : CONFIG[key] || '(ว่าง)'
    buf = ''
    lineMode = {
      label: `${label}  ค่าเดิม: ${cur}`,
      prompt: '> ',
      mask: key === 'loginPassword',
      onLine: t => {
        let v = t.trim()
        if (key === 'loginPassword') v = v === '-' ? '' : v || CONFIG[key]
        else if (!v) v = CONFIG[key]
        if (key === 'port') v = Number(v) > 0 ? Number(v) : CONFIG.port
        if (key === 'auth' && v !== 'offline' && v !== 'microsoft') v = CONFIG.auth
        answers[key] = v
        settingsInfo.push(`${label.split(' (')[0]} : ${key === 'loginPassword' ? (v ? '****' : '(ว่าง)') : v}`)
        i++
        next()
      }
    }
    dirty = true
  }
  next()
}

function saveSettings (answers) {
  Object.assign(CONFIG, answers)
  let old = {}
  try { old = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) } catch (e) {}
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(Object.assign(old, answers), null, 2))
    menuNote = ''
  } catch (e) {
    menuNote = 'บันทึกไฟล์ไม่ได้: ' + e.message
  }
  setScreen('menu')
}

// ===== หน้า Error: ถ้ามีข้อผิดพลาดร้ายแรง จะเด้งขึ้นหน้านี้ทันที =====
function explainError (text) {
  const t = String(text)
  if (/ECONNREFUSED/.test(t)) return 'เซิร์ฟปิดอยู่ หรือไอพี/พอร์ตไม่ถูก ลองเช็กในเมนู 2 (ตั้งค่า)'
  if (/ENOTFOUND|EAI_AGAIN/.test(t)) return 'หาเซิร์ฟไม่เจอ เช็กว่าพิมพ์ไอพีถูก และเน็ตยังใช้ได้'
  if (/ECONNRESET|ECONNABORTED|EPIPE|socketClosed/.test(t)) return 'การเชื่อมต่อถูกตัด อาจเน็ตหลุดหรือเซิร์ฟตัดบอต (เช็กว่ามี AntiBot ไหม)'
  if (/ETIMEDOUT|timed out|timeout/i.test(t)) return 'เชื่อมต่อนานเกินไป เซิร์ฟอาจช้า หรือบล็อกไอพีของคุณ'
  if (/version|protocol|unsupported/i.test(t)) return 'เวอร์ชันเกมอาจไม่ตรงกับเซิร์ฟ ลองแก้เวอร์ชันในเมนู 2'
  if (/session|microsoft|authenticate|auth/i.test(t)) return 'ล็อกอินบัญชีไม่ผ่าน ถ้าเป็นเซิร์ฟแครกให้ใช้โหมด offline'
  if (/banned|\bban\b/i.test(t)) return 'บอตหรือไอพีโดนแบน ต้องติดต่อแอดมินเซิร์ฟ'
  if (/whitelist/i.test(t)) return 'เซิร์ฟเปิด whitelist บอตไม่อยู่ในรายชื่อ'
  if (/full/i.test(t)) return 'เซิร์ฟเต็ม รอสักพักแล้วบอตจะลองต่อใหม่เอง'
  if (/already|logged in/i.test(t)) return 'ชื่อบอตนี้ออนไลน์อยู่แล้ว ลองเปลี่ยนชื่อในเมนู 2'
  if (/afk|idle/i.test(t)) return 'โดนเตะเพราะ AFK ลองลดค่า antiAfkSeconds'
  if (/decode|custom_click/i.test(t)) return 'ส่งข้อมูลปุ่ม Dialog ผิดรูปแบบ ลองสลับ payloadLengthPrefix ที่ด้านบนไฟล์'
  return 'ลองต่อใหม่ ถ้ายังไม่หายให้ก๊อปข้อความด้านบนไปให้คนช่วยดู'
}

function reasonText (r) {
  const raw = typeof r === 'string' ? r : JSON.stringify(r)
  const parts = []
  const re = /"(?:text|value|translate)":\s*"((?:[^"\\]|\\.)*)"/g
  let m
  while ((m = re.exec(raw))) parts.push(m[1])
  const t = parts.join(' ').trim()
  return t || raw
}

function wrap (text, w) {
  const out2 = []
  let rest = Array.from(String(text).replace(/\s+/g, ' ').trim())
  while (rest.length > w) {
    let cutAt = rest.slice(0, w + 1).lastIndexOf(' ')
    if (cutAt < Math.floor(w / 2)) cutAt = w
    out2.push(rest.slice(0, cutAt).join('').trim())
    rest = rest.slice(cutAt)
    while (rest[0] === ' ') rest.shift()
  }
  out2.push(rest.join(''))
  return out2
}

function showError (title, detail, hintSource) {
  const key = title + '|' + detail
  const hint = explainError(hintSource || (title + ' ' + detail))
  log(`❌ ${title}: ${cut(detail, 100)}`)
  if (errorInfo && errorInfo.key === key) { errorInfo.count++; errorInfo.time = new Date() }
  else errorInfo = { key, title, detail, hint, time: new Date(), count: 1 }
  if (screen === 'settings') return
  if (screen !== 'error' && key === dismissedKey) return // ปิดหน้านี้ไปแล้ว ไม่เด้งซ้ำ
  if (screen !== 'error') {
    screen = 'error'
    buf = ''
    lineMode = { prompt: '', onLine: closeError }
  }
  dirty = true
}

function closeError () {
  if (errorInfo) dismissedKey = errorInfo.key
  setScreen(state === 'idle' ? 'menu' : firstSpawn ? 'dashboard' : 'loading')
}

function reconnectNow () {
  if (errorInfo) dismissedKey = errorInfo.key
  stopBot()
  loadMode = 'connect'
  setScreen(firstSpawn ? 'dashboard' : 'loading')
  if (CONFIG.host) spawnBot()
}

function errorLines (cols, rows) {
  const e = errorInfo || { title: '-', detail: '-', hint: '', time: new Date(), count: 1 }
  const w = Math.min(cols - 3, 56)
  const sep = fg(60) + '─'.repeat(Math.min(cols - 1, 56)) + RESET
  const lines = [
    `${ESC}41;97m ✖ เกิดข้อผิดพลาด${e.count > 1 ? '  ×' + e.count : ''} ${RESET}`,
    ` ${fg(244)}เวลา ${e.time.toTimeString().slice(0, 8)}${RESET}`,
    sep,
    ` ${fg(221)}สาเหตุ${RESET}`
  ]
  wrap(e.title, w).forEach(l => lines.push(' ' + l))
  lines.push(` ${fg(221)}รายละเอียด${RESET}`)
  wrap(e.detail, w).slice(0, 5).forEach(l => lines.push(' ' + fg(210) + l + RESET))
  lines.push(sep)
  lines.push(` ${fg(114)}วิธีแก้${RESET}`)
  wrap(e.hint, w).forEach(l => lines.push(' ' + l))
  lines.push(sep)
  lines.push(` สถานะ : ${stateText()}`)
  lines.push('')
  lines.push(` ${fg(114)}[Enter]${RESET} ปิดหน้านี้   ${fg(221)}[r]${RESET} ต่อใหม่ทันที   ${fg(203)}[m]${RESET} กลับเมนู`)
  return lines
}

// ===== ตัวบอต =====
function clearTimers () {
  timers.forEach(t => { clearTimeout(t); clearInterval(t) })
  timers = []
}

function spawnBot () {
  state = 'connecting'
  const b = mineflayer.createBot({
    host: CONFIG.host,
    port: CONFIG.port,
    username: CONFIG.username,
    auth: CONFIG.auth,
    version: CONFIG.version
  })
  bot = b
  log(`🔄 กำลังเชื่อมต่อ ${CONFIG.host}:${CONFIG.port}`)

  b.once('spawn', () => {
    state = 'online'
    onlineSince = Date.now()
    didRegister = false
    didLogin = false
    dismissedKey = ''
    log('✅ บอตเข้าเซิร์ฟแล้ว')
    if (screen === 'error') errorInfo = null
    if (!firstSpawn) { firstSpawn = true; setScreen('dashboard') }
    if (CONFIG.antiAfk) timers.push(setInterval(antiAfk, CONFIG.antiAfkSeconds * 1000))
    if (CONFIG.autoEat) timers.push(setInterval(autoEat, 5000))
  })
  b.on('messagestr', msg => {
    if (msg.trim()) log('[แชท] ' + msg)
    handleAuth(msg)
  })
  b.on('windowOpen', () => log('📦 เซิร์ฟเปิดเมนู (ไม่ทำอะไร)'))
  b._client.on('show_dialog', onDialog)
  b.on('death', () => log('💀 บอตตาย กำลังเกิดใหม่'))
  b.on('kicked', reason => { const t = reasonText(reason); showError('โดนเตะออกจากเซิร์ฟ', t, t) })
  b.on('error', err => { if (b === bot) showError('เชื่อมต่อไม่สำเร็จ', (err.code ? err.code + ' ' : '') + err.message, (err.code || '') + ' ' + err.message) })
  b.on('end', () => {
    clearTimers()
    if (b !== bot) return
    if (stopping) { state = 'idle'; return }
    state = 'reconnecting'
    reconnects++
    reconnectAt = Date.now() + CONFIG.reconnectSeconds * 1000
    log(`🔄 หลุด ต่อใหม่ใน ${CONFIG.reconnectSeconds} วินาที`)
    reconnectTimer = setTimeout(spawnBot, CONFIG.reconnectSeconds * 1000)
  })
}

function stopBot () {
  stopping = true
  clearTimeout(reconnectTimer)
  clearTimers()
  const b = bot
  bot = null
  state = 'idle'
  try { if (b) b.quit() } catch (e) {}
  stopping = false
}

function antiAfk () {
  if (!bot || !bot.entity) return
  bot.look(Math.random() * Math.PI * 2, 0)
  bot.swingArm()
  bot.setControlState('jump', true)
  timers.push(setTimeout(() => bot && bot.setControlState('jump', false), 400))
}

let eating = false
async function autoEat () {
  if (eating || !bot || !bot.entity || bot.food >= 15) return
  const bad = ['rotten_flesh', 'spider_eye', 'poisonous_potato', 'pufferfish', 'chorus_fruit', 'chicken']
  const food = bot.inventory.items().find(i => bot.registry.foodsByName[i.name] && !bad.includes(i.name))
  if (!food) return
  eating = true
  try {
    await bot.equip(food, 'hand')
    await bot.consume()
  } catch (e) {}
  eating = false
}

// ===== register / login อัตโนมัติผ่านแชท (ครั้งเดียวต่อการเข้าเซิร์ฟ) =====
let didRegister = false
let didLogin = false
function handleAuth (msg) {
  const pw = CONFIG.loginPassword
  if (!pw || !bot) return
  const text = msg.toLowerCase()
  if (!didRegister && text.includes('/register')) {
    didRegister = true
    const cmd = CONFIG.registerConfirm ? `/register ${pw} ${pw}` : `/register ${pw}`
    setTimeout(() => { if (bot) { bot.chat(cmd); log('📝 ส่ง register แล้ว') } }, 1500)
  } else if (!didLogin && text.includes('/login')) {
    didLogin = true
    setTimeout(() => { if (bot) { bot.chat(`/login ${pw}`); log('🔑 ส่ง login แล้ว') } }, 1500)
  }
}

// ===== Dialog: กรอกเฉพาะหน้า Login/Register (ที่มีช่องกรอก) อย่างอื่นไม่แตะ =====
function varInt (n) {
  const o = []
  do {
    let x = n & 0x7f
    n >>>= 7
    if (n) x |= 0x80
    o.push(x)
  } while (n)
  return Buffer.from(o)
}

function mcString (s) {
  const b = Buffer.from(s, 'utf8')
  return Buffer.concat([varInt(b.length), b])
}

function toTag (v) {
  if (typeof v === 'string') return nbt.string(v)
  if (typeof v === 'number') return Number.isInteger(v) ? nbt.int(v) : nbt.double(v)
  if (Array.isArray(v) && v.length && v.every(n => typeof n === 'number')) return nbt.intArray(v)
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const o = {}
    for (const [k, x] of Object.entries(v)) o[k] = toTag(x)
    return nbt.comp(o)
  }
  return nbt.string(JSON.stringify(v))
}

function sendCustomClick (id, values, additions) {
  const state = bot._client.state === 'configuration' ? 'configuration' : 'play'
  const map = bot.registry.protocol[state].toServer.types.packet[1][0].type[1].mappings
  const packetId = Number(Object.keys(map).find(k => map[k] === 'custom_click_action'))
  const fields = {}
  for (const [k, v] of Object.entries(additions || {})) fields[k] = toTag(v)
  for (const [k, v] of Object.entries(values)) fields[k] = nbt.string(String(v))
  const full = nbt.writeUncompressed(nbt.comp(fields), 'big')
  const anon = Buffer.concat([full.subarray(0, 1), full.subarray(3)])
  const body = CONFIG.payloadHasBoolean ? Buffer.concat([Buffer.from([1]), anon]) : anon
  const wrapped = CONFIG.payloadLengthPrefix ? Buffer.concat([varInt(body.length), body]) : body
  bot._client.writeRaw(Buffer.concat([varInt(packetId), mcString(id), wrapped]))
}

function findButtons (node, o = []) {
  if (!node || typeof node !== 'object') return o
  if (node.action && typeof node.action === 'object' && node.action.type && 'label' in node) o.push(node)
  for (const c of Object.values(node)) findButtons(c, o)
  return o
}

const plain = v => typeof v === 'string' ? v : (v && typeof v === 'object')
  ? (v.text || '') + Object.values(v).filter(x => typeof x === 'object').map(plain).join('')
  : ''

function onDialog (packet) {
  if (!bot) return
  const holder = packet.dialog || {}
  const raw = holder.data || (holder.type ? holder : null)
  if (!raw) return log('📋 Dialog (อ่านไม่ได้ ข้าม)')
  let dialog
  try { dialog = nbt.simplify(raw) } catch (e) { return log('📋 Dialog (อ่านไม่ได้ ข้าม)') }
  if (CONFIG.debug) log(cut(JSON.stringify(dialog), 300))

  const inputs = (Array.isArray(dialog.inputs) ? dialog.inputs : []).filter(i => i && i.key)
  if (!inputs.length) return log(`📋 Dialog "${plain(dialog.title)}" (ข้าม ไม่กดอะไร)`)

  const pw = CONFIG.loginPassword
  if (!pw) return log('⚠️ เซิร์ฟขอรหัส แต่ยังไม่ได้ตั้งรหัสผ่านในเมนู 2')
  const values = {}
  inputs.forEach(i => { values[i.key] = pw })

  const good = findButtons(dialog).filter(b => !/cancel|ยกเลิก|back|close/i.test(JSON.stringify(b.label || '')))
  const button = good.find(b => /sign|log|regist|submit|confirm|ok|เข้า|สมัคร|ยืนยัน/i.test(JSON.stringify(b.label || ''))) || good[0]
  if (!button) return log('⚠️ ไม่เจอปุ่มในหน้ากรอกรหัส')

  const act = button.action
  const type = String(act.type).replace('minecraft:', '')
  const label = plain(button.label)
  const inConfig = bot._client.state === 'configuration'
  setTimeout(() => {
    if (!bot) return
    try {
      if (inConfig && !/custom/.test(type)) log('⚠️ ยังไม่ได้เข้าเกม สั่งคำสั่งไม่ได้')
      else if (type === 'dynamic/run_command' && act.template) {
        bot.chat('/' + act.template.replace(/\$\(([A-Za-z0-9_]+)\)/g, (_, k) => values[k] ?? '').replace(/^\//, ''))
        log(`🔑 กรอกรหัสและกด "${label}"`)
      } else if (type === 'run_command' && act.command) {
        bot.chat('/' + String(act.command).replace(/^\//, ''))
        log(`🔑 กด "${label}"`)
      } else if ((type === 'dynamic/custom' || type === 'custom') && act.id) {
        sendCustomClick(act.id, values, act.additions || act.payload)
        log(`🔑 กรอกรหัสและกด "${label}"`)
      } else log('⚠️ ปุ่มแบบนี้ยังกดไม่ได้')
    } catch (e) {
      log('⚠️ กดปุ่มไม่สำเร็จ: ' + e.message)
    }
  }, 1000)
}

// ===== ออกจากโปรแกรม =====
function quit () {
  try { stopBot() } catch (e) {}
  out(ESC + '?25h' + ESC + '?1049l')
  try { process.stdin.setRawMode(false) } catch (e) {}
  process.exit(0)
}

// ===== เริ่มโปรแกรม =====
if (require.main === module) {
  readline.emitKeypressEvents(process.stdin)
  if (process.stdin.isTTY) process.stdin.setRawMode(true)
  process.stdin.resume()
  out(ESC + '?1049h' + ESC + '2J' + ESC + '?25l')

  // กันไลบรารีพิมพ์ข้อความลงจอ (ทำให้จอกระพริบ/เพี้ยน) ส่งไปล็อกแทน
  const sink = (...a) => log('ℹ ' + cut(a.map(x => typeof x === 'string' ? x : (x && x.message) || JSON.stringify(x)).join(' '), 160))
  console.log = console.info = console.warn = console.debug = console.error = sink
  process.stderr.write = chunk => { log('ℹ ' + cut(String(chunk).trim(), 160)); return true }
  process.removeAllListeners('warning')
  process.on('warning', w => log('ℹ ' + w.message))

  process.stdin.on('keypress', (str, key) => {
    key = key || {}
    if (key.ctrl && key.name === 'c') return quit()
    if (screen === 'error') {
      const c = (str || '').toLowerCase()
      if (key.name === 'return' || key.name === 'enter') closeError()
      else if (c === 'r') reconnectNow()
      else if (c === 'm') backToMenu()
      render()
      return
    }
    if (!lineMode) return
    if (key.name === 'return' || key.name === 'enter') {
      const text = buf
      buf = ''
      lineMode.onLine(text)
      dirty = true
      return
    }
    if (key.name === 'backspace') buf = Array.from(buf).slice(0, -1).join('')
    else if (str && !key.ctrl && !key.meta && str >= ' ') buf += str
    render()
  })

  process.on('uncaughtException', e => showError('โปรแกรมผิดพลาด', e && e.message ? e.message : String(e), e && e.message))
  process.on('unhandledRejection', e => showError('โปรแกรมผิดพลาด', e && e.message ? e.message : String(e), e && e.message))
  process.stdout.on('resize', () => { out(ESC + '2J'); prevFrame = []; dirty = true })

  setScreen('loading')
  loadStart = Date.now()
  setInterval(() => { try {
    if (screen === 'loading' && loadMode === 'start' && Date.now() - loadStart > LOAD_MS) setScreen('menu')
    const animated = screen === 'menu' || screen === 'loading'
    if (animated || dirty || screen === 'error' || Date.now() - lastRender > 1000) render()
  } catch (e) { showError('โปรแกรมผิดพลาด', e.message, e.message) } }, 90)
}

module.exports = { holeLines, errorLines, showError, dashLines, menuLines, loadingLines, onDialog, CONFIG, _setBot: b => { bot = b }, _log: log, _logs: logs }
