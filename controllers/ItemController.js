import { db } from '../lowdb/index.js'

const getAllItems = async () => {
  const items = db.data.items || []
  const associations = db.data.userItemAssociations || []
  return items.filter((item) => {
    if (item.disabled) return false
    return !associations.some((assoc) => assoc.itemId === item.id)
  })
}

const getItemsWithStatus = async () => {
  const items = db.data.items || []
  const associations = db.data.userItemAssociations || []
  const users = db.data.users || []

  return items
    .filter((item) => !item.disabled)
    .map((item) => {
      const assoc = associations.find((a) => a.itemId === item.id)
      const holder = assoc ? users.find((u) => u.id === assoc.userId) : null
      return {
        ...item,
        checkedOutBy: holder ? { id: holder.id, userName: holder.userName } : null
      }
    })
}

const getItemById = async (itemId) => {
  return (db.data.items || []).find((item) => item.id === itemId) || null
}

const createItems = async (items = []) => {
  const normalized = items
    .filter((item) => item && String(item.itemName ?? '').trim() !== '')
    .map((item) => ({
      id: item.id,
      itemName: String(item.itemName).trim(),
      description: String(item.description ?? '').trim(),
      isTimed: Boolean(item.isTimed),
      disabled: Boolean(item.disabled)
    }))

  const validIds = new Set(normalized.map((item) => item.id))
  db.data.items = normalized
  db.data.userItemAssociations = (db.data.userItemAssociations || []).filter(
    (assoc) => validIds.has(assoc.itemId)
  )
  await db.write()
  return normalized
}

const deleteItemById = async (itemId) => {
  const itemIndex = db.data.items.findIndex((item) => item.id === itemId)
  if (itemIndex === -1) return 'not found'
  db.data.items.splice(itemIndex, 1)
  db.data.userItemAssociations = (db.data.userItemAssociations || []).filter(
    (assoc) => assoc.itemId !== itemId
  )
  await db.write()
  return 'deleted'
}

export {
  getAllItems,
  getItemsWithStatus,
  getItemById,
  createItems,
  deleteItemById
}