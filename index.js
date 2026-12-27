import express from 'express'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { initDb } from './lowdb/index.js'
import { taskGetUserItemsAndTime } from './controllers/UserController.js'
import { getIsSetup } from './controllers/AdminSettingsController.js'
import { Socket } from './socket/setup.js'

const app = express()
const server = createServer(app)
const io = new Server(server, {
  cors: {
    origin: '*'
  }
})

const __dirname = dirname(fileURLToPath(import.meta.url))
const publicPath = join(__dirname, './public')

app.use(express.static(publicPath))
app.get('/*', (req, res) => {
  res.sendFile(join(publicPath, 'index.html'))
})

await initDb()

io.on('connection', (socket) => {
  console.log('client connected:', socket.id)
  new Socket(io, socket).clientConnection()
})

// Tick timers once per second for checked-out timed items
let ticking = false
setInterval(async () => {
  if (ticking) return
  ticking = true
  try {
    if (await getIsSetup()) {
      const allUsers = await taskGetUserItemsAndTime()
      io.emit('updateCheckout', allUsers)
    }
  } catch (err) {
    console.error('Timer tick error:', err)
  } finally {
    ticking = false
  }
}, 1000)

const PORT = Number(process.env.PORT) || 3001
server.listen(PORT, '0.0.0.0', () => {
  console.log(`ExpressAcc listening on http://0.0.0.0:${PORT}`)
})