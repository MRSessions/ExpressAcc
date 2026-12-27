import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'

const __dirname = dirname(fileURLToPath(import.meta.url))
const file = process.env.DB_FILE || (process.env.K_SERVICE ? '/tmp/expressacc-db.json' : join(__dirname, 'db.json'))

const adapter = new JSONFile(file)
const db = new Low(adapter)

export const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
]

export function createDefaultTimeSettings(weekdayMinutes = 60, weekendMinutes = 120) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  return days.map((name) => {
    const isWeekend = name === 'Saturday' || name === 'Sunday'
    const total = isWeekend ? weekendMinutes : weekdayMinutes
    return {
      name,
      hours: Math.floor(total / 60),
      minutes: total % 60
    }
  })
}

export function createEmptyDb() {
  return {
    adminSettings: {
      isSetup: false,
      applicationName: 'ExpressAcc',
      password: '',
      timeSettings: createDefaultTimeSettings()
    },
    users: [],
    items: [],
    userItemAssociations: []
  }
}

export async function initDb() {
  await db.read()
  if (!db.data || typeof db.data !== 'object') {
    db.data = createEmptyDb()
    await db.write()
    return
  }

  let changed = false
  if (!db.data.adminSettings || typeof db.data.adminSettings !== 'object') {
    db.data.adminSettings = createEmptyDb().adminSettings
    changed = true
  }
  if (!Array.isArray(db.data.users)) {
    db.data.users = []
    changed = true
  }
  if (!Array.isArray(db.data.items)) {
    db.data.items = []
    changed = true
  }
  if (!Array.isArray(db.data.userItemAssociations)) {
    db.data.userItemAssociations = []
    changed = true
  }

  if (changed) {
    await db.write()
  }
}

export { db }