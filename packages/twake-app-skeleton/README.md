# twake-app-skeleton

The loading skeletons of Twake applications, for the apps that show one of them in a frame: the skeleton fills the frame until the framed app says it is ready. One entry point per app.

## Requirements

You need to use Node 24+

## Installation

```bash
npm install @linagora/twake-app-skeleton
```

`@linagora/twake-mui`, `@linagora/twake-icons` and `react` are peer dependencies.

## Twake Drive

`DrivePickerSkeleton` is the Drive file picker while it loads: the Twake Drive logotype, the toolbar (the pills of the path, the list and grid views) and rows of files (name, date, size). It fills its box, draws on `background.paper`, and is hidden from assistive technologies: the host says that the picker is loading (a `role="status"` text, `aria-busy` on the frame).

Show it over the frame of the intent until the picker is ready (`readyToUse` of cozy-interapp), under the app's `TwakeMuiThemeProvider`:

```tsx
import { Box } from '@linagora/twake-mui'
import { DrivePickerSkeleton } from '@linagora/twake-app-skeleton/drive'

const FILL_SX = { position: 'absolute', inset: 0 } as const

interface PickerFrameProps {
  isReady: boolean
  /** The box cozy-interapp appends the frame of the intent to */
  frameContainerRef: React.Ref<HTMLDivElement>
}

const PickerFrame = ({
  isReady,
  frameContainerRef
}: PickerFrameProps): React.ReactElement => (
  <Box position="relative" height="100%">
    <Box ref={frameContainerRef} sx={FILL_SX} />
    {isReady ? null : (
      <Box sx={FILL_SX}>
        <DrivePickerSkeleton />
      </Box>
    )}
  </Box>
)
```

The close button stays the host's: the skeleton has none.

## Twake Mail

`MailComposerSkeleton` is the Twake Mail composer while it loads, as the intent `CREATE io.cozy.mails` shows it: the title, a chip per recipient (`to`: one address or a list; past three, one on a phone, a counter of the others, "+2"), the subject, a grey loading text in the body (`labels.loading`) and the actions, each control greyed. With a `subject`, it is written in the subject line and as the title, as Mail does; without one, the subject line shows its placeholder and the title `labels.title`. On a phone (`isMobile`) a top bar of actions replaces the title, as in Mail: the subject is only in the subject line. It fills its box, draws on `background.paper` (white, as the composer of Mail), and is hidden from assistive technologies: the host says that the composer is loading. With `onClose`, its close button works and is the only control assistive technologies reach, labelled `labels.close`: the host no longer draws its own over it. Without it, the button is greyed as the others. The emoji button of Mail is left out: its icon is not in `@linagora/twake-icons`. It needs `@linagora/twake-icons` 2.17.0 or later.

The library has no translations: pass the texts in the user's language.

```tsx
import { MailComposerSkeleton } from '@linagora/twake-app-skeleton/mail'

interface ComposerLoadingProps {
  to: string[]
  subject?: string
  isMobile: boolean
  onClose: () => void
  t: (key: string) => string
}

const ComposerLoading = ({
  to,
  subject,
  isMobile,
  onClose,
  t
}: ComposerLoadingProps): React.ReactElement => (
  <MailComposerSkeleton
    to={to}
    subject={subject}
    isMobile={isMobile}
    labels={{
      title: t('newMessage'),
      subject: t('subject'),
      send: t('send'),
      loading: t('loading'),
      close: t('close')
    }}
    onClose={onClose}
  />
)
```

## Twake Chat

`ChatConversationSkeleton` fills an embedded chat frame while the conversation loads. It shows a conversation header, message and voice note placeholders, and a composer. Call, search, the conversation menu, the composer menu, and recording each have a circular loading placeholder. Pass the conversation name and localized composer placeholder when available. The host announces loading to assistive technologies.

```tsx
import { ChatConversationSkeleton } from '@linagora/twake-app-skeleton/chat'

;<ChatConversationSkeleton
  conversationName={conversationName}
  messagePlaceholder={t('message')}
/>
```

## Twake Calendar

`CalendarEventSkeleton` is the Twake Calendar form that creates an event while it loads, as the intent `CREATE io.cozy.calendar.events` shows it: the title, the date, the participants, the rows of the other fields and the actions, at the sizes and in the colours of the form, so that the form replaces it without a move. Its fields and buttons look disabled, as the form cannot be used yet. It draws on `background.default`, as Calendar draws the page of the intent, fills its box (570 × 624 px in the frame of the intent, 631 px high on a phone) and is hidden from assistive technologies: the host says that the form is loading.

Pass the event the form opens with. With `start`, the skeleton writes its day, its hours and its time zone as Calendar does ("Tuesday, 15 December 2026", "16:00 - 17:00", "(UTC+1) Europe/Paris"): `end` defaults to an hour after the start, `timeZone` to the browser's, `locale` to English (Calendar speaks `en`, `fr`, `es`, `de`, `it`, `ru` and `vi`). A new event of Calendar starts at the next full hour and lasts an hour. Texts already written (`date`, `time`, `timezone`) take their place. Without a start, grey bars stand for the date. Without a `title`, the field shows its placeholder. In a frame narrower than 550 px (`isMobile`), the fields are taller, as in Calendar.

The library has no translations: pass the texts in the user's language.

```tsx
import { CalendarEventSkeleton } from '@linagora/twake-app-skeleton/calendar'

interface EventLoadingProps {
  isMobile: boolean
  lang: string
  t: (key: string) => string
}

// The next full hour, where Calendar starts a new event
const nextHour = (): Date => {
  const start = new Date()
  start.setHours(start.getHours() + 1, 0, 0, 0)
  return start
}

const EventLoading = ({
  isMobile,
  lang,
  t
}: EventLoadingProps): React.ReactElement => (
  <CalendarEventSkeleton
    isMobile={isMobile}
    start={nextHour()}
    locale={lang}
    labels={{
      heading: t('create'),
      title: t('addTitle'),
      repeat: t('doesNotRepeat'),
      participants: t('addParticipants'),
      videoConference: t('addVisioConference'),
      description: t('addDescription'),
      attachment: t('addDriveAttachment'),
      location: t('addLocation'),
      calendar: t('calendar'),
      moreOptions: t('moreOptions'),
      save: t('save')
    }}
  />
)
```
