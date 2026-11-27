export function filterTableRows<T extends object>(rows: T[], search: string, filters: Record<string, string>, keys?: Array<keyof T | string>): T[] {
  const needle = search.toLowerCase(), active = Object.entries(filters).filter(([, value]) => value && value !== "all")
  return rows.filter(row => {
    const record = row as Record<string, unknown>
    if (needle && !(keys ? keys.map(key => record[String(key)]) : Object.values(record)).some(value => String(value).toLowerCase().includes(needle))) return false
    if (!needle && (keys ? !keys.length : !Object.keys(record).length)) return false
    return active.every(([key, value]) => String(record[key]) === value)
  })
}
export function tablePage(requested: number, count: number, size: number) {
  const totalPages = Math.max(1, Math.ceil(count / size))
  const page = Math.max(1, Math.min(requested, totalPages))
  return { page, totalPages, startIndex: (page - 1) * size }
}
