import type { AccessTokenProvider } from '../types.js'

export type NotificationPriority = 'normal' | 'high'

export type ActionState = 'pending' | 'done' | 'refused' | 'failed'

export type MailFrequency = 'instant' | 'daily'

/** A person, as common settings names them: the nickname is their key */
export interface Person {
  nickname: string
  email: string
  name?: string
  avatar_url?: string
}

export interface NotificationObject {
  type: string
  id: string
  title?: string
  container?: { kind: string; id: string; title?: string }
}

/** A line of the panel, as `GET /notifications` gives it (ADR 077) */
export interface Notification {
  id: string
  /** Registry slug of the app of origin */
  app: string
  /** Key of the notification event in the app's manifest */
  event: string
  priority: NotificationPriority
  /** Translation key of the title: its parameters are actor, object, container and count */
  title: string
  actor?: Person
  object: NotificationObject
  /** How many facts the line groups */
  count: number
  preview?: string
  /** Route relative to the app's URL */
  redirect: string
  actions: { id: string; label: string }[]
  /** The action that ran, absent until one does */
  action?: { id: string; state: ActionState; code?: string }
  read_at: string | null
  archived_at: string | null
  created_at: string
  updated_at: string
}

export interface NotificationPage {
  items: Notification[]
  /** Absent on the last page */
  next_cursor?: string
}

export interface NotificationFilters {
  app?: string
  read?: boolean
  /** Only the important ones */
  priority?: 'high'
  /** The archive view; archived lines are left out otherwise */
  archived?: boolean
  cursor?: string
  limit?: number
}

export interface ChannelPreference {
  enabled: boolean
  default: boolean
}

export interface MailPreference extends ChannelPreference {
  frequencies?: MailFrequency[]
  frequency?: MailFrequency
}

export interface PreferenceEvent {
  key: string
  /** Translation key of the event's name in the settings */
  label: string
  description?: string
  can_turn_off: boolean
  priority: NotificationPriority
  channels: { in_app: ChannelPreference; mail?: MailPreference }
}

export interface Preferences {
  app: string
  events: PreferenceEvent[]
}

export interface PreferenceChange {
  event: string
  channel: 'in_app' | 'mail'
  enabled?: boolean
  frequency?: MailFrequency
}

export interface PreferencesUpdate {
  app: string
  changes: PreferenceChange[]
}

/** What the stream tells; `reconnected` asks the reader to refetch what it shows */
export type NotificationsEvent =
  | {
      type: 'notification.created' | 'notification.updated'
      notification: Notification
    }
  | { type: 'unread_count'; count: number }
  | { type: 'reconnected' }

/** The client of the notifications service, over HTTP or in memory */
export interface NotificationsClient {
  list(filters?: NotificationFilters): Promise<NotificationPage>
  unreadCount(): Promise<number>
  markRead(id: string): Promise<void>
  markUnread(id: string): Promise<void>
  archive(id: string): Promise<void>
  /** Resolves with the line, its action pending or already done */
  runAction(id: string, action: string): Promise<Notification>
  getPreferences(app: string): Promise<Preferences>
  updatePreferences(update: PreferencesUpdate): Promise<Preferences>
  /** @returns a function that closes the stream */
  subscribe(listener: (event: NotificationsEvent) => void): () => void
}

export interface NotificationsClientOptions {
  /** URL of the notifications service API */
  url: string
  /**
   * The SSO access token of the host app, which the service accepts: not the
   * token of the platform, though the function has the same shape
   */
  getAccessToken: AccessTokenProvider
}
