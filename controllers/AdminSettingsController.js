import { db, createDefaultTimeSettings, createEmptyDb, DAYS_OF_WEEK } from '../lowdb/index.js'

const getIsSetup = async () => {
  return Boolean(db.data?.adminSettings?.isSetup)
}

const getAdminSettings = async () => {
  return db.data?.adminSettings ?? createEmptyDb().adminSettings
}

const getPublicSettings = async () => {
  const settings = db.data?.adminSettings ?? createEmptyDb().adminSettings
  return {
    isSetup: Boolean(settings.isSetup),
    applicationName: settings.applicationName || 'ExpressAcc',
    hasPassword: Boolean(settings.password),
    timeSettings: Array.isArray(settings.timeSettings) && settings.timeSettings.length === 7
      ? settings.timeSettings
      : createDefaultTimeSettings()
  }
}

const checkAdminPassword = async (pass) => {
  const savedPassword = db.data?.adminSettings?.password
  if (!savedPassword) return true
  return String(pass ?? '') === String(savedPassword)
}

const normalizeTimeSettings = (timeSettings) => {
  const fallback = createDefaultTimeSettings()
  if (!Array.isArray(timeSettings) || timeSettings.length === 0) {
    return fallback
  }
  return fallback.map((defaultDay) => {
    const match = timeSettings.find((d) => d?.name === defaultDay.name)
    if (!match) return defaultDay
    const hours = Math.max(0, Math.min(24, Number.parseInt(match.hours, 10) || 0))
    const minutes = Math.max(0, Math.min(59, Number.parseInt(match.minutes, 10) || 0))
    return {
      name: defaultDay.name,
      hours,
      minutes
    }
  })
}

const updateAdminSettings = async (settings = {}) => {
  const existing = db.data.adminSettings || {}
  const nextSettings = {
    id: 1,
    isSetup: true,
    applicationName: (settings.applicationName ?? existing.applicationName ?? 'ExpressAcc').trim() || 'ExpressAcc',
    password: settings.password !== undefined ? String(settings.password).trim() : (existing.password ?? ''),
    timeSettings: normalizeTimeSettings(settings.timeSettings ?? existing.timeSettings)
  }

  db.data.adminSettings = nextSettings
  await db.write()
  return nextSettings
}

const getAllAdminSetupFromDb = async () => {
  return {
    adminSettings: await getAdminSettings(),
    users: db.data.users || [],
    items: db.data.items || [],
    userItemAssociations: db.data.userItemAssociations || []
  }
}

const loadSampleSetup = async () => {
  const currentDay = DAYS_OF_WEEK[new Date().getDay()]
  const timeSettings = createDefaultTimeSettings(60, 120)
  const todaySetting = timeSettings.find((d) => d.name === currentDay) || { hours: 1, minutes: 0 }
  const todaySeconds = (todaySetting.hours * 3600) + (todaySetting.minutes * 60)

  db.data = {
    adminSettings: {
      id: 1,
      isSetup: true,
      applicationName: 'Family Checkout',
      password: '',
      timeSettings
    },
    users: [
      {
        id: 'sample-user-1',
        userName: 'Maya',
        userPin: '1234',
        disabled: false,
        dayLastCheckedOut: currentDay,
        timeLeft: todaySeconds
      },
      {
        id: 'sample-user-2',
        userName: 'Leo',
        userPin: '',
        disabled: false,
        dayLastCheckedOut: currentDay,
        timeLeft: todaySeconds
      },
      {
        id: 'sample-user-3',
        userName: 'Sam',
        userPin: '',
        disabled: false,
        dayLastCheckedOut: currentDay,
        timeLeft: todaySeconds
      }
    ],
    items: [
      {
        id: 'sample-item-1',
        itemName: 'Living Room iPad',
        description: 'Blue case on the charging shelf',
        isTimed: true,
        disabled: false
      },
      {
        id: 'sample-item-2',
        itemName: 'Nintendo Switch',
        description: 'Docked by the TV',
        isTimed: true,
        disabled: false
      },
      {
        id: 'sample-item-3',
        itemName: 'Drawing Tablet',
        description: 'Desk drawer with stylus',
        isTimed: true,
        disabled: false
      },
      {
        id: 'sample-item-4',
        itemName: 'Board Game Shelf',
        description: 'Does not count toward screen time',
        isTimed: false,
        disabled: false
      }
    ],
    userItemAssociations: []
  }

  await db.write()
  return db.data
}

const resetAllData = async () => {
  db.data = createEmptyDb()
  await db.write()
  return db.data
}

export {
  getIsSetup,
  getAdminSettings,
  getPublicSettings,
  checkAdminPassword,
  updateAdminSettings,
  getAllAdminSetupFromDb,
  loadSampleSetup,
  resetAllData
}