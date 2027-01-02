import { NotificationsError } from './http.js'
import type {
  Notification,
  NotificationFilters,
  NotificationPage,
  NotificationsClient,
  NotificationsEvent,
  Preferences,
  PreferencesUpdate
} from './types.js'

const PAGE = 30

/** A client that adds a notification as the service would, for stories and tests */
export interface MemoryNotificationsClient extends NotificationsClient {
  push(notification: Notification): void
}

// As the HTTP client does, a refusal rejects the promise instead of throwing.
const attempt = <T>(work: () => T): Promise<T> =>
  new Promise(resolve => {
    resolve(work())
  })

const now = (): string => new Date().toISOString()

/**
 * The notifications service in memory: the same answers and errors as the
 * service, on seed data, with no network.
 */
export function createMemoryNotifications(
  seed: { notifications?: Notification[]; preferences?: Preferences[] } = {}
): MemoryNotificationsClient {
  const lines = new Map(
    (seed.notifications ?? []).map(line => [line.id, structuredClone(line)])
  )
  const preferences = new Map(
    (seed.preferences ?? []).map(entry => [entry.app, structuredClone(entry)])
  )
  const listeners = new Set<(event: NotificationsEvent) => void>()

  // An event a subscriber causes waits until every subscriber has the ones
  // before it, so all of them see the events in the same order.
  const queue: NotificationsEvent[] = []
  let delivering = false

  const emit = (...events: NotificationsEvent[]): void => {
    queue.push(...events.map(event => structuredClone(event)))
    if (delivering) return
    delivering = true
    try {
      for (let event = queue.shift(); event; event = queue.shift()) {
        for (const listener of listeners) {
          try {
            listener(structuredClone(event))
          } catch {
            // A broken subscriber must not stop the others or the state change.
          }
        }
      }
    } finally {
      delivering = false
    }
  }

  const unread = (): number =>
    [...lines.values()].filter(
      line => line.read_at === null && line.archived_at === null
    ).length

  const changed = (line: Notification): void => {
    emit(
      { type: 'notification.updated', notification: line },
      { type: 'unread_count', count: unread() }
    )
  }

  const lineOf = (id: string, path: string): Notification => {
    const line = lines.get(id)
    if (line === undefined) throw new NotificationsError(path, 404, 'not_found')
    return line
  }

  const preferencesOf = (app: string, path: string): Preferences => {
    const entry = preferences.get(app)
    if (entry === undefined)
      throw new NotificationsError(path, 404, 'not_found')
    return entry
  }

  return {
    list: (filters: NotificationFilters = {}): Promise<NotificationPage> =>
      attempt(() => {
        const matching = [...lines.values()]
          .filter(
            line =>
              (filters.archived === true) === (line.archived_at !== null) &&
              (filters.app === undefined || line.app === filters.app) &&
              (filters.read === undefined ||
                filters.read === (line.read_at !== null)) &&
              (filters.priority === undefined ||
                line.priority === filters.priority)
          )
          .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
        const start = filters.cursor === undefined ? 0 : Number(filters.cursor)
        const end = start + (filters.limit ?? PAGE)
        return {
          items: structuredClone(matching.slice(start, end)),
          ...(end < matching.length && { next_cursor: String(end) })
        }
      }),
    unreadCount: () => attempt(unread),
    markRead: id =>
      attempt(() => {
        const line = lineOf(id, `/notifications/${id}/read`)
        if (line.read_at !== null) return
        line.read_at = now()
        changed(line)
      }),
    markUnread: id =>
      attempt(() => {
        const line = lineOf(id, `/notifications/${id}/unread`)
        line.read_at = null
        changed(line)
      }),
    archive: id =>
      attempt(() => {
        const line = lineOf(id, `/notifications/${id}/archive`)
        line.archived_at = now()
        changed(line)
      }),
    runAction: (id, action) =>
      attempt(() => {
        const path = `/notifications/${id}/actions/${action}`
        const line = lineOf(id, path)
        if (!line.actions.some(offered => offered.id === action)) {
          throw new NotificationsError(path, 422, 'unknown_action')
        }
        if (line.action !== undefined && line.action.id !== action) {
          throw new NotificationsError(path, 409, 'action_taken')
        }
        if (line.action === undefined) {
          // Pending at once, done after the app of origin answered.
          const ran = { id: action, state: 'pending' as const }
          line.action = ran
          line.read_at ??= now()
          changed(line)
          setTimeout(() => {
            line.action = { ...ran, state: 'done' }
            changed(line)
          }, 0)
        }
        return structuredClone(line)
      }),
    getPreferences: app =>
      attempt(() =>
        structuredClone(preferencesOf(app, `/preferences?app=${app}`))
      ),
    updatePreferences: (update: PreferencesUpdate) =>
      attempt(() => {
        // Changed on a copy, kept only once every change is accepted.
        const entry = structuredClone(preferencesOf(update.app, '/preferences'))
        for (const change of update.changes) {
          const event = entry.events.find(
            candidate => candidate.key === change.event
          )
          const channel =
            change.channel === 'mail'
              ? event?.channels.mail
              : event?.channels.in_app
          if (event === undefined || channel === undefined) {
            throw new NotificationsError('/preferences', 422, 'unknown_event')
          }
          if (change.enabled === false && !event.can_turn_off) {
            throw new NotificationsError('/preferences', 422, 'cannot_turn_off')
          }
          if (change.enabled !== undefined) channel.enabled = change.enabled
          const mail = event.channels.mail
          if (change.frequency !== undefined) {
            if (
              change.channel !== 'mail' ||
              !mail?.frequencies?.includes(change.frequency)
            ) {
              throw new NotificationsError(
                '/preferences',
                422,
                'unknown_frequency'
              )
            }
            mail.frequency = change.frequency
          }
        }
        preferences.set(update.app, entry)
        return structuredClone(entry)
      }),
    subscribe(listener): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    // As the service does: one line per app, event and object, which a new
    // notification updates and makes unread again; a read line starts over.
    push(notification): void {
      const group = [...lines.values()].find(
        line =>
          line.app === notification.app &&
          line.event === notification.event &&
          line.object.type === notification.object.type &&
          line.object.id === notification.object.id
      )
      if (group === undefined) {
        lines.set(notification.id, structuredClone(notification))
        emit(
          { type: 'notification.created', notification },
          { type: 'unread_count', count: unread() }
        )
        return
      }
      group.count = group.read_at === null ? group.count + 1 : 1
      if (notification.actor === undefined) delete group.actor
      else group.actor = structuredClone(notification.actor)
      group.preview = notification.preview
      group.object = structuredClone(notification.object)
      group.updated_at = notification.updated_at
      group.read_at = null
      group.archived_at = null
      changed(group)
    }
  }
}
