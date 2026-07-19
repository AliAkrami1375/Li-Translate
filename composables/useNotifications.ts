export interface Notif {
  id: string
  title: string
  message: string
  time: number
  read: boolean
}

const KEY = 'li-notifs'

export function useNotifications() {
  const items = useState<Notif[]>('notifs', () => [])
  const loaded = useState('notifs-loaded', () => false)

  function persist() {
    if (import.meta.client) localStorage.setItem(KEY, JSON.stringify(items.value.slice(0, 50)))
  }

  function load() {
    if (loaded.value || !import.meta.client) return
    try {
      items.value = JSON.parse(localStorage.getItem(KEY) || '[]')
    } catch {
      items.value = []
    }
    loaded.value = true
  }

  function push(title: string, message: string) {
    const id = 'n_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
    items.value = [{ id, title, message, time: Date.now(), read: false }, ...items.value].slice(0, 50)
    persist()
  }

  function markAllRead() {
    if (!items.value.some((n) => !n.read)) return
    items.value = items.value.map((n) => ({ ...n, read: true }))
    persist()
  }

  function clear() {
    items.value = []
    persist()
  }

  const unread = computed(() => items.value.filter((n) => !n.read).length)

  return { items, unread, load, push, markAllRead, clear }
}
