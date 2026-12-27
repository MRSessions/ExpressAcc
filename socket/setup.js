import {
  getIsSetup,
  getAdminSettings,
  getPublicSettings,
  checkAdminPassword,
  updateAdminSettings,
  getAllAdminSetupFromDb,
  loadSampleSetup,
  resetAllData
} from '../controllers/AdminSettingsController.js'
import {
  getAllItems,
  getItemsWithStatus,
  getItemById,
  createItems,
  deleteItemById
} from '../controllers/ItemController.js'
import {
  getAllUsers,
  getUserById,
  createUsers,
  deleteUserById,
  getUserItemsAndTime,
  getSingleUserItemAndTimeByUserId,
  verifyUserPin,
  checkoutItem,
  checkInItem,
  adjustUserTime
} from '../controllers/UserController.js'

function safeCb(cb, payload) {
  if (typeof cb === 'function') cb(payload)
}

class Socket {
  constructor(io, socket) {
    this.io = io
    this.socket = socket
  }

  async broadcastState() {
    const [allUsers, itemsWithStatus, publicSettings] = await Promise.all([
      getUserItemsAndTime(),
      getItemsWithStatus(),
      getPublicSettings()
    ])
    this.io.emit('updateCheckout', allUsers)
    this.io.emit('itemsStatusChanged', itemsWithStatus)
    this.io.emit('publicSettingsChanged', publicSettings)
  }

  clientConnection() {
    const { io, socket } = this

    socket.on('disconnect', () => {
      console.log('client disconnected:', socket.id)
    })

    // Item Endpoints
    socket.on('getAllItems', async (cb) => {
      safeCb(cb, await getAllItems())
    })

    socket.on('getItemsWithStatus', async (cb) => {
      safeCb(cb, await getItemsWithStatus())
    })

    socket.on('getItemById', async (itemId, cb) => {
      safeCb(cb, await getItemById(itemId))
    })

    socket.on('createItems', async (items, cb) => {
      const saved = await createItems(items)
      io.emit('itemsChanged', saved)
      await this.broadcastState()
      safeCb(cb, saved)
    })

    socket.on('deleteItemById', async (itemId, cb) => {
      const deleted = await deleteItemById(itemId)
      const allDb = await getAllAdminSetupFromDb()
      io.emit('itemsChanged', allDb.items)
      await this.broadcastState()
      safeCb(cb, deleted)
    })

    // User Endpoints
    socket.on('getAllUsers', async (cb) => {
      safeCb(cb, await getAllUsers())
    })

    socket.on('getUserById', async (userId, cb) => {
      safeCb(cb, await getUserById(userId))
    })

    socket.on('createUsers', async (users, cb) => {
      const saved = await createUsers(users)
      io.emit('usersChanged', saved)
      await this.broadcastState()
      safeCb(cb, saved)
    })

    socket.on('deleteUserById', async (userId, cb) => {
      const deleted = await deleteUserById(userId)
      const allDb = await getAllAdminSetupFromDb()
      io.emit('usersChanged', allDb.users)
      await this.broadcastState()
      safeCb(cb, deleted)
    })

    socket.on('getUserItemsAndTime', async (cb) => {
      const allUsers = await getUserItemsAndTime()
      safeCb(cb, allUsers)
    })

    socket.on('getSingleUserItemAndTimeByUserId', async (userId, cb) => {
      safeCb(cb, await getSingleUserItemAndTimeByUserId(userId))
    })

    socket.on('verifyUserPin', async ({ userId, pin } = {}, cb) => {
      safeCb(cb, await verifyUserPin(userId, pin))
    })

    socket.on('checkoutItem', async (association, cb) => {
      const result = await checkoutItem(association)
      if (result.ok) {
        await this.broadcastState()
      }
      safeCb(cb, result)
    })

    socket.on('checkInItem', async (associationId, cb) => {
      const result = await checkInItem(associationId)
      if (result.ok) {
        await this.broadcastState()
      }
      safeCb(cb, result)
    })

    socket.on('adjustUserTime', async (payload, cb) => {
      const result = await adjustUserTime(payload)
      if (result.ok) {
        await this.broadcastState()
      }
      safeCb(cb, result)
    })

    // Admin Settings Endpoints
    socket.on('getIsSetup', async (cb) => {
      safeCb(cb, await getIsSetup())
    })

    socket.on('getPublicSettings', async (cb) => {
      safeCb(cb, await getPublicSettings())
    })

    socket.on('getAdminSettings', async (cb) => {
      safeCb(cb, await getAdminSettings())
    })

    socket.on('checkAdminPassword', async (pass, cb) => {
      safeCb(cb, await checkAdminPassword(pass))
    })

    socket.on('updateAdminSettings', async (settings, cb) => {
      const updated = await updateAdminSettings(settings)
      io.emit('settingsChanged', updated)
      await this.broadcastState()
      safeCb(cb, updated)
    })

    socket.on('getAllAdminSetupFromDb', async (cb) => {
      safeCb(cb, await getAllAdminSetupFromDb())
    })

    socket.on('loadSampleSetup', async (cb) => {
      const data = await loadSampleSetup()
      io.emit('settingsChanged', data.adminSettings)
      io.emit('usersChanged', data.users)
      io.emit('itemsChanged', data.items)
      await this.broadcastState()
      safeCb(cb, { ok: true })
    })

    socket.on('resetAllData', async (cb) => {
      const data = await resetAllData()
      io.emit('settingsChanged', data.adminSettings)
      io.emit('usersChanged', data.users)
      io.emit('itemsChanged', data.items)
      await this.broadcastState()
      safeCb(cb, { ok: true })
    })

    socket.on('reloadApp', async (cb) => {
      io.emit('reloadApp')
      safeCb(cb, { ok: true })
    })
  }
}

export { Socket }