import { db, DAYS_OF_WEEK } from '../lowdb/index.js'

const setTimeInSeconds = (hours, minutes, seconds = 0) => {
  return ((Number(hours) || 0) * 3600) + ((Number(minutes) || 0) * 60) + (Number(seconds) || 0)
}

const getTodayDayName = () => DAYS_OF_WEEK[new Date().getDay()]

const getTodayLimitSeconds = () => {
  const timeSettings = db.data?.adminSettings?.timeSettings
  if (!Array.isArray(timeSettings)) return 0
  const currentDay = getTodayDayName()
  const daySetting = timeSettings.find((t) => t.name === currentDay)
  if (!daySetting) return 0
  return setTimeInSeconds(daySetting.hours, daySetting.minutes)
}

const formatUserSnapshot = (user, todayLimit) => {
  const association = (db.data.userItemAssociations || []).find((a) => a.userId === user.id) || null
  const item = association
    ? (db.data.items || []).find((i) => i.id === association.itemId) || null
    : null

  return {
    id: user.id,
    userName: user.userName,
    hasPin: Boolean(user.userPin),
    disabled: Boolean(user.disabled),
    item,
    associationId: association ? association.id : null,
    timer: typeof user.timeLeft === 'number' ? user.timeLeft : todayLimit,
    dailyLimit: todayLimit
  }
}

const getAllUsers = async () => {
  return db.data.users || []
}

const getUserById = async (userId) => {
  return (db.data.users || []).find((user) => user.id === userId) || null
}

const createUsers = async (users = []) => {
  const existingById = new Map((db.data.users || []).map((u) => [u.id, u]))
  const currentDay = getTodayDayName()
  const todayLimit = getTodayLimitSeconds()

  const normalized = users
    .filter((u) => u && String(u.userName ?? '').trim() !== '')
    .map((u) => {
      const prev = existingById.get(u.id)
      return {
        id: u.id,
        userName: String(u.userName).trim(),
        userPin: String(u.userPin ?? '').trim(),
        disabled: Boolean(u.disabled),
        dayLastCheckedOut: prev?.dayLastCheckedOut ?? currentDay,
        timeLeft: typeof prev?.timeLeft === 'number' ? prev.timeLeft : todayLimit
      }
    })

  const validIds = new Set(normalized.map((u) => u.id))
  db.data.users = normalized
  db.data.userItemAssociations = (db.data.userItemAssociations || []).filter(
    (assoc) => validIds.has(assoc.userId)
  )
  await db.write()
  return normalized
}

const deleteUserById = async (userId) => {
  const userIndex = db.data.users.findIndex((user) => user.id === userId)
  if (userIndex === -1) return 'not found'
  db.data.users.splice(userIndex, 1)
  db.data.userItemAssociations = (db.data.userItemAssociations || []).filter(
    (assoc) => assoc.userId !== userId
  )
  await db.write()
  return 'deleted'
}

const taskGetUserItemsAndTime = async () => {
  if (!db.data?.adminSettings?.isSetup) return []
  const users = db.data.users || []
  const currentDay = getTodayDayName()
  const todayLimit = getTodayLimitSeconds()
  let dirty = false

  const snapshots = []
  for (const user of users) {
    if (user.dayLastCheckedOut !== currentDay || typeof user.timeLeft !== 'number') {
      user.dayLastCheckedOut = currentDay
      user.timeLeft = todayLimit
      dirty = true
    }

    const association = (db.data.userItemAssociations || []).find((a) => a.userId === user.id)
    const item = association
      ? (db.data.items || []).find((i) => i.id === association.itemId) || null
      : null

    if (item && item.isTimed && user.timeLeft > 0) {
      user.timeLeft -= 1
      dirty = true
    }

    snapshots.push({
      id: user.id,
      userName: user.userName,
      hasPin: Boolean(user.userPin),
      disabled: Boolean(user.disabled),
      item,
      associationId: association ? association.id : null,
      timer: user.timeLeft,
      dailyLimit: todayLimit
    })
  }

  if (dirty) {
    await db.write()
  }
  return snapshots
}

const getUserItemsAndTime = async () => {
  const users = db.data.users || []
  const currentDay = getTodayDayName()
  const todayLimit = getTodayLimitSeconds()
  let dirty = false

  for (const user of users) {
    if (db.data?.adminSettings?.isSetup && (user.dayLastCheckedOut !== currentDay || typeof user.timeLeft !== 'number')) {
      user.dayLastCheckedOut = currentDay
      user.timeLeft = todayLimit
      dirty = true
    }
  }
  if (dirty) {
    await db.write()
  }

  return users.map((user) => formatUserSnapshot(user, todayLimit))
}

const getSingleUserItemAndTimeByUserId = async (userId) => {
  const user = (db.data.users || []).find((u) => u.id === userId)
  if (!user) return null

  const todayLimit = getTodayLimitSeconds()
  const association = (db.data.userItemAssociations || []).find((a) => a.userId === user.id) || null
  const item = association
    ? (db.data.items || []).find((i) => i.id === association.itemId) || null
    : null

  return {
    id: user.id,
    userName: user.userName,
    hasPin: Boolean(user.userPin),
    disabled: Boolean(user.disabled),
    item,
    timer: typeof user.timeLeft === 'number' ? user.timeLeft : todayLimit,
    dailyLimit: todayLimit,
    userItemAssociation: association
  }
}

const verifyUserPin = async (userId, pin) => {
  const user = (db.data.users || []).find((u) => u.id === userId)
  if (!user) return false
  if (!user.userPin) return true
  return String(pin ?? '') === String(user.userPin)
}

const checkoutItem = async (association) => {
  const user = (db.data.users || []).find((u) => u.id === association.userId)
  const item = (db.data.items || []).find((i) => i.id === association.itemId)

  if (!user || user.disabled) {
    return { ok: false, error: 'Person not found or disabled.' }
  }
  if (!item || item.disabled) {
    return { ok: false, error: 'Item is not available.' }
  }

  const existingForUser = db.data.userItemAssociations.find((a) => a.userId === user.id)
  if (existingForUser) {
    return { ok: false, error: 'Return your current item before checking out another.' }
  }

  const existingForItem = db.data.userItemAssociations.find((a) => a.itemId === item.id)
  if (existingForItem) {
    return { ok: false, error: 'That item is already checked out.' }
  }

  const currentDay = getTodayDayName()
  const todayLimit = getTodayLimitSeconds()
  if (user.dayLastCheckedOut !== currentDay || typeof user.timeLeft !== 'number') {
    user.dayLastCheckedOut = currentDay
    user.timeLeft = todayLimit
  }

  if (item.isTimed && user.timeLeft <= 0) {
    return { ok: false, error: 'No daily time left for timed items.' }
  }

  const newAssociation = {
    id: association.associationId || `assoc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId: user.id,
    itemId: item.id
  }

  db.data.userItemAssociations.push(newAssociation)
  await db.write()
  return { ok: true, association: newAssociation }
}

const checkInItem = async (associationId) => {
  const associationIndex = db.data.userItemAssociations.findIndex(
    (a) => a.id === associationId || a.userId === associationId
  )
  if (associationIndex === -1) {
    return { ok: false, error: 'Item is already checked in.' }
  }
  db.data.userItemAssociations.splice(associationIndex, 1)
  await db.write()
  return { ok: true }
}

const adjustUserTime = async ({ userId, deltaSeconds = 0, resetToToday = false }) => {
  const user = (db.data.users || []).find((u) => u.id === userId)
  if (!user) return { ok: false, error: 'Person not found.' }

  const currentDay = getTodayDayName()
  const todayLimit = getTodayLimitSeconds()
  user.dayLastCheckedOut = currentDay

  if (resetToToday) {
    user.timeLeft = todayLimit
  } else {
    const base = typeof user.timeLeft === 'number' ? user.timeLeft : todayLimit
    user.timeLeft = Math.max(0, Math.min(24 * 3600, base + Number(deltaSeconds || 0)))
  }

  await db.write()
  return { ok: true, timer: user.timeLeft }
}

const getSetTime = async (associationId) => {
  const association = db.data.userItemAssociations.find((a) => a.id === associationId)
  if (!association) return 0
  const user = db.data.users.find((u) => u.id === association.userId)
  return user ? user.timeLeft : 0
}

const saveUserTime = async (clientUser) => {
  const dbUser = db.data.users.find((user) => user.id === clientUser.id)
  if (!dbUser) return 'not found'
  dbUser.timeLeft = Math.max(0, Number(clientUser.timer) || 0)
  await db.write()
  return 'saved'
}

export {
  getAllUsers,
  getUserById,
  createUsers,
  deleteUserById,
  taskGetUserItemsAndTime,
  getUserItemsAndTime,
  getSingleUserItemAndTimeByUserId,
  verifyUserPin,
  checkoutItem,
  getSetTime,
  saveUserTime,
  checkInItem,
  adjustUserTime
}