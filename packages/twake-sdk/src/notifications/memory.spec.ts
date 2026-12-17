import { describe, expect, it, vi } from 'vitest'

import {
  createMemoryNotifications,
  type MemoryNotificationsClient
} from './memory.js'
import type { Notification, NotificationsEvent, Preferences } from './types.js'

const line = (
  id: string,
  overrides: Partial<Notification> = {}
): Notification => ({
  id,
  app: 'project',
  event: 'project.task.assigned',
  priority: 'normal',
  title: 'notifications.project.task.assigned.title',
  actor: {
    nickname: 'alice',
    email: 'alice@example.com',
    name: 'Alice Martin'
  },
  object: { type: 'task', id: `task-${id}`, title: 'Update onboarding flow' },
  count: 1,
  redirect: `/boards/b1?task=${id}`,
  actions: [],
  read_at: null,
  archived_at: null,
  created_at: '2026-12-10T09:00:00Z',
  updated_at: '2026-12-10T09:00:00Z',
  ...overrides
})

const preferences: Preferences = {
  app: 'project',
  events: [
    {
      key: 'project.task.assigned',
      label: 'notifications.project.task.assigned.label',
      can_turn_off: true,
      priority: 'normal',
      channels: {
        in_app: { enabled: true, default: true },
        mail: { enabled: true, default: true }
      }
    },
    {
      key: 'project.project.invited',
      label: 'notifications.project.project.invited.label',
      can_turn_off: false,
      priority: 'normal',
      channels: { in_app: { enabled: true, default: true } }
    }
  ]
}

const seeded = (): MemoryNotificationsClient =>
  createMemoryNotifications({
    notifications: [
      line('a', { updated_at: '2026-12-10T09:00:00Z' }),
      line('b', { updated_at: '2026-12-10T10:00:00Z', app: 'drive' }),
      line('c', {
        updated_at: '2026-12-10T11:00:00Z',
        priority: 'high',
        actions: [
          { id: 'accept', label: 'notifications.actions.accept' },
          { id: 'decline', label: 'notifications.actions.decline' }
        ]
      })
    ],
    preferences: [preferences]
  })

const ids = (items: Notification[]): string[] => items.map(item => item.id)

describe('createMemoryNotifications', () => {
  it('lists most recent first, with the filters and pages of the service', async () => {
    const client = seeded()
    expect(ids((await client.list()).items)).toEqual(['c', 'b', 'a'])
    expect(ids((await client.list({ app: 'drive' })).items)).toEqual(['b'])
    expect(ids((await client.list({ priority: 'high' })).items)).toEqual(['c'])
    const first = await client.list({ limit: 2 })
    expect(ids(first.items)).toEqual(['c', 'b'])
    const next = await client.list({ limit: 2, cursor: first.next_cursor })
    expect(ids(next.items)).toEqual(['a'])
    expect(next.next_cursor).toBeUndefined()
  })

  it('reads, unreads and archives, and tells the subscribers', async () => {
    const client = seeded()
    const events: NotificationsEvent[] = []
    client.subscribe(event => events.push(event))
    await client.markRead('a')
    await client.markRead('a')
    expect(await client.unreadCount()).toBe(2)
    expect(ids((await client.list({ read: true })).items)).toEqual(['a'])
    await client.markUnread('a')
    await client.archive('b')
    expect(ids((await client.list()).items)).toEqual(['c', 'a'])
    expect(ids((await client.list({ archived: true })).items)).toEqual(['b'])
    expect(events.map(event => event.type)).toEqual([
      'notification.updated',
      'unread_count',
      'notification.updated',
      'unread_count',
      'notification.updated',
      'unread_count'
    ])
  })

  it('runs one action per notification, and marks it read', async () => {
    const client = seeded()
    const states: string[] = []
    client.subscribe(event => {
      if (event.type === 'notification.updated') {
        states.push(event.notification.action?.state ?? 'none')
      }
    })
    const pending = await client.runAction('c', 'accept')
    expect(pending.action).toEqual({ id: 'accept', state: 'pending' })
    expect(pending.read_at).not.toBeNull()
    await vi.waitFor(() => expect(states).toEqual(['pending', 'done']))
    await expect(client.runAction('c', 'decline')).rejects.toMatchObject({
      status: 409,
      code: 'action_taken'
    })
    expect((await client.runAction('c', 'accept')).action?.id).toBe('accept')
    await expect(client.runAction('a', 'accept')).rejects.toMatchObject({
      status: 422,
      code: 'unknown_action'
    })
    await expect(client.markRead('nope')).rejects.toMatchObject({ status: 404 })
  })

  it('lists by date, whatever the precision of the timestamps', async () => {
    const client = createMemoryNotifications({
      notifications: [
        line('a', { updated_at: '2026-12-10T09:00:00Z' }),
        line('b', { updated_at: '2026-12-10T09:00:00.500Z' })
      ]
    })
    expect(ids((await client.list()).items)).toEqual(['b', 'a'])
  })

  it('gives every subscriber an event before the ones a subscriber causes', async () => {
    const client = seeded()
    client.subscribe(event => {
      if (event.type === 'notification.created') {
        void client.markRead(event.notification.id)
      }
    })
    const types: string[] = []
    let count = -1
    client.subscribe(event => {
      types.push(event.type)
      if (event.type === 'unread_count') count = event.count
    })
    client.push(line('d', { updated_at: '2026-12-10T12:00:00Z' }))
    expect(types).toEqual([
      'notification.created',
      'unread_count',
      'notification.updated',
      'unread_count'
    ])
    expect(count).toBe(await client.unreadCount())
  })

  it('pushes a new notification to the subscribers', async () => {
    const client = seeded()
    const events: NotificationsEvent[] = []
    const close = client.subscribe(event => events.push(event))
    client.push(line('d', { updated_at: '2026-12-10T12:00:00Z' }))
    close()
    client.push(line('e'))
    expect(events.map(event => event.type)).toEqual([
      'notification.created',
      'unread_count'
    ])
    expect(events[0]).toMatchObject({ notification: { id: 'd' } })
    expect(events[1]).toEqual({ type: 'unread_count', count: 4 })
    expect(ids((await client.list()).items)[0]).toBe('d')
  })

  it('groups a pushed notification into the line of the same event and object', async () => {
    const client = seeded()
    await client.archive('a')
    const events: NotificationsEvent[] = []
    client.subscribe(event => events.push(event))
    const bob = { nickname: 'bob', email: 'bob@example.com', name: 'Bob' }
    client.push(
      line('a2', {
        object: { type: 'task', id: 'task-a', title: 'Update onboarding flow' },
        actor: bob,
        updated_at: '2026-12-10T12:00:00Z'
      })
    )
    const [first] = (await client.list()).items
    expect(first).toMatchObject({
      id: 'a',
      count: 2,
      actor: bob,
      read_at: null,
      archived_at: null,
      updated_at: '2026-12-10T12:00:00Z'
    })
    expect(events.map(event => event.type)).toEqual([
      'notification.updated',
      'unread_count'
    ])
  })

  it('keeps the actor of a group apart from the pushed notification', async () => {
    const client = seeded()
    const bob = { nickname: 'bob', email: 'bob@example.com', name: 'Bob' }
    const object = {
      type: 'task',
      id: 'task-a',
      title: 'Update onboarding flow'
    }
    client.push(
      line('a2', { object, actor: bob, updated_at: '2026-12-10T12:00:00Z' })
    )
    bob.name = 'Changed'
    expect((await client.list()).items[0]?.actor?.name).toBe('Bob')

    const { actor: _actor, ...noActor } = line('a3', {
      object,
      updated_at: '2026-12-10T13:00:00Z'
    })
    client.push(noActor)
    expect((await client.list()).items[0]).not.toHaveProperty('actor')
  })

  it('keeps going when a subscriber throws', async () => {
    const client = seeded()
    client.subscribe(() => {
      throw new Error('broken subscriber')
    })
    const states: string[] = []
    client.subscribe(event => {
      if (event.type === 'notification.updated') {
        states.push(event.notification.action?.state ?? 'none')
      }
    })
    await client.runAction('c', 'accept')
    await vi.waitFor(() => expect(states).toEqual(['pending', 'done']))
  })

  it('starts the group again when the line was read', async () => {
    const client = seeded()
    await client.markRead('a')
    client.push(
      line('a2', {
        object: { type: 'task', id: 'task-a', title: 'Update onboarding flow' },
        updated_at: '2026-12-10T12:00:00Z'
      })
    )
    const [first] = (await client.list()).items
    expect(first).toMatchObject({ id: 'a', count: 1, read_at: null })
  })

  it('keeps the preferences of an app, and refuses what cannot be turned off', async () => {
    const client = seeded()
    const updated = await client.updatePreferences({
      app: 'project',
      changes: [
        { event: 'project.task.assigned', channel: 'mail', enabled: false }
      ]
    })
    expect(updated.events[0]?.channels.mail?.enabled).toBe(false)
    expect(
      (await client.getPreferences('project')).events[0]?.channels.mail?.enabled
    ).toBe(false)
    await expect(
      client.updatePreferences({
        app: 'project',
        changes: [
          {
            event: 'project.project.invited',
            channel: 'in_app',
            enabled: false
          }
        ]
      })
    ).rejects.toMatchObject({ status: 422, code: 'cannot_turn_off' })
    await expect(client.getPreferences('chat')).rejects.toMatchObject({
      status: 404
    })
  })
})

describe('createMemoryNotifications preferences', () => {
  it('refuses a mail frequency the event does not offer', async () => {
    const client = seeded()
    await expect(
      client.updatePreferences({
        app: 'project',
        changes: [
          {
            event: 'project.task.assigned',
            channel: 'mail',
            frequency: 'daily'
          }
        ]
      })
    ).rejects.toMatchObject({ status: 422, code: 'unknown_frequency' })
  })
})

describe('createMemoryNotifications preference changes', () => {
  it('applies none of the changes when one is refused', async () => {
    const client = seeded()
    await expect(
      client.updatePreferences({
        app: 'project',
        changes: [
          { event: 'project.task.assigned', channel: 'mail', enabled: false },
          {
            event: 'project.project.invited',
            channel: 'in_app',
            enabled: false
          }
        ]
      })
    ).rejects.toMatchObject({ code: 'cannot_turn_off' })
    const { events } = await client.getPreferences('project')
    expect(events[0]?.channels.mail?.enabled).toBe(true)
  })
})
