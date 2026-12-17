import React, { type ReactElement, type ReactNode } from 'react'

import { Drive, Icon } from '@linagora/twake-icons'
import { Box, radius, Skeleton, Typography } from '@linagora/twake-mui'

import {
  formatLongDate,
  formatTimeRange,
  formatTimeZone,
  isSameDay
} from './formatEventDate.js'
import {
  AddIcon,
  CalendarColorIcon,
  ClockIcon,
  CloseIcon,
  LocationIcon,
  NotesIcon,
  PeopleIcon,
  VisioIcon
} from './icons.js'

// The sizes, colours and texts are those of the form of Twake Calendar in the
// frame of the intent (EmbeddedForm of EventModal), measured at the width of
// the frame, 570 px, and on a phone: the form replaces the skeleton without a
// move. Calendar draws it on the page, background.default.

const ROOT_SX = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  boxSizing: 'border-box',
  height: '100%',
  width: '100%',
  overflow: 'hidden',
  p: 3,
  bgcolor: 'background.default',
  color: 'text.primary'
} as const

const HEADER_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
  height: 34
} as const

const ELLIPSIS_SX = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
} as const

// The h3 of Calendar
const HEADING_SX = {
  ...ELLIPSIS_SX,
  fontSize: 24,
  fontWeight: 600,
  lineHeight: 1.333,
  letterSpacing: 'normal'
} as const

// An IconButton of size xsmall, disabled
const CLOSE_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 34,
  height: 34,
  color: 'action.disabled'
} as const

// A frame shorter than the form cuts it, the actions stay at the bottom
const BODY_SX = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  flex: 1,
  minHeight: 0,
  overflow: 'hidden'
} as const

// The fields of the form, as disabled TextFields of twake-mui: they cannot be
// typed in yet
const FIELD_SX = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  // 16px with the border
  px: '15px',
  border: 1,
  borderColor: 'action.disabled',
  borderRadius: radius.sm,
  bgcolor: 'background.contrast'
} as const

// A dense TextField of size small, of size medium on a phone
const TITLE_FIELD_SX = { ...FIELD_SX, height: 48, mt: '6px' } as const

const TITLE_FIELD_MOBILE_SX = { ...TITLE_FIELD_SX, height: 56 } as const

const PARTICIPANTS_FIELD_SX = { ...FIELD_SX, height: 39 } as const

const PARTICIPANTS_FIELD_MOBILE_SX = {
  ...PARTICIPANTS_FIELD_SX,
  height: 38
} as const

const PARTICIPANTS_ICON_SX = {
  display: 'flex',
  flexShrink: 0,
  mr: 2,
  color: 'action.disabled'
} as const

const PARTICIPANTS_ICON_MOBILE_SX = { ...PARTICIPANTS_ICON_SX, mr: '13px' }

// The inputs of Calendar, in the frame
const FIELD_VALUE_SX = {
  ...ELLIPSIS_SX,
  fontSize: 16,
  fontWeight: 400,
  lineHeight: '23px',
  letterSpacing: -0.15,
  color: 'text.disabled'
} as const

// The opacity MUI gives a placeholder, disabled too
const PLACEHOLDER_SX = { ...FIELD_VALUE_SX, opacity: 0.42 } as const

const ROW_SX = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  height: 40
} as const

// The button of Drive is followed by the list of its files, empty
const ATTACHMENT_ROW_SX = { ...ROW_SX, mb: 1 } as const

const ROW_ICON_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 24,
  height: 24,
  mr: 1.5
} as const

const DATE_ROW_SX = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  py: 1
} as const

// Calendar draws the clock 3px above the middle of the date (the icon is
// inline in its box, which the descent of the line makes taller)
const DATE_ICON_SX = {
  ...ROW_ICON_SX,
  mb: '6px',
  color: 'text.secondary'
} as const

const DATE_SX = { flex: 1, minWidth: 0 } as const

const ROW_TEXT_SX = {
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '21px',
  letterSpacing: -0.15
} as const

const ROW_LABEL_SX = { ...ELLIPSIS_SX, ...ROW_TEXT_SX } as const

const TIME_SX = { ml: 2 } as const

const DATE_BARS_SX = {
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  height: 21
} as const

const CAPTIONS_SX = {
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  mt: 0.5
} as const

const CAPTION_SX = {
  ...ELLIPSIS_SX,
  fontSize: 12,
  fontWeight: 500,
  lineHeight: 1.333,
  letterSpacing: 0.5
} as const

const CAPTION_BAR_SX = { flexShrink: 0 } as const

const CALENDAR_TEXT_SX = {
  ...ROW_LABEL_SX,
  fontWeight: 400,
  lineHeight: 1.429,
  letterSpacing: 0.25
} as const

// The colour of the calendar, unknown yet
const CALENDAR_COLOR_SX = {
  ...ROW_ICON_SX,
  color: 'action.disabledBackground'
} as const

const ACTIONS_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
  gap: 1,
  height: 40
} as const

const BUTTON_TEXT_SX = {
  fontSize: 14,
  fontWeight: 500,
  letterSpacing: 0.1
} as const

// A text Button with a start icon, disabled: the form cannot be used yet
const MORE_SX = {
  ...BUTTON_TEXT_SX,
  display: 'flex',
  alignItems: 'center',
  minWidth: 0,
  height: 40,
  gap: 1,
  pl: 0.5,
  pr: 1,
  color: 'action.disabled'
} as const

const MORE_ICON_SX = { display: 'flex', flexShrink: 0 } as const

// A contained Button, disabled
const SAVE_SX = {
  ...BUTTON_TEXT_SX,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  minWidth: 64,
  height: 40,
  px: 3,
  borderRadius: radius.pill,
  bgcolor: 'action.disabledBackground',
  color: 'action.disabled'
} as const

export interface CalendarEventSkeletonLabels {
  /** The title of the form: "Create" */
  heading: string
  /** The placeholder of the title of the event: "Add title" */
  title: string
  /** The repetition of the event: "Doesn't repeat" */
  repeat: string
  /** The placeholder of the participants: "Add participants" */
  participants: string
  /** "Add Visio conference" */
  videoConference: string
  /** "Add description" */
  description: string
  /** "Add Drive attachment" */
  attachment: string
  /** "Add location" */
  location: string
  /** The calendar of the event: "Calendar" */
  calendar: string
  /** The label of the button of the other fields: "More options" */
  moreOptions: string
  /** The label of the Save button: "Save" */
  save: string
}

export interface CalendarEventSkeletonProps {
  /** The texts of the form, in the language of the user */
  labels: CalendarEventSkeletonLabels
  /** The title the form opens with, in place of its placeholder */
  title?: string
  /**
   * The start of the event: the skeleton writes its day, its hours and the
   * offset of its time zone as Calendar does. Grey bars without it.
   */
  start?: Date
  /** The end of the event, for its hours; an hour after the start without it */
  end?: Date
  /** The time zone of the event: "Europe/Paris"; the browser's without it */
  timeZone?: string
  /** The language of the date: "fr"; English without it */
  locale?: string
  /** The day of the event, already written: in place of the one of `start` */
  date?: string
  /** The hours of the event, already written: "08:30 - 09:00" */
  time?: string
  /** The time zone, already written: "(UTC+1) Europe/Paris" */
  timezone?: string
  /** The layout of a frame narrower than 550 px: a phone */
  isMobile?: boolean
  'data-testid'?: string
}

const HOUR_MS = 60 * 60 * 1000

interface EventDate {
  date: string | null
  time: string | null
  timezone: string | null
  /** The event ends on another day: the hours go under the days */
  isMultiDay: boolean
}

function isValidDate(date: Date | undefined): date is Date {
  return date instanceof Date && !Number.isNaN(date.getTime())
}

// The texts given win over the ones of `start`
function getEventDate({
  start,
  end,
  timeZone,
  locale = 'en',
  date,
  time,
  timezone
}: CalendarEventSkeletonProps): EventDate {
  const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone
  if (!isValidDate(start)) {
    return {
      date: date || null,
      time: time || null,
      timezone:
        timezone || (timeZone ? formatTimeZone(zone, new Date()) : null),
      isMultiDay: false
    }
  }
  const eventEnd = isValidDate(end) ? end : new Date(start.getTime() + HOUR_MS)
  const isMultiDay = !date && !isSameDay(start, eventEnd, zone)
  const startDay = formatLongDate(start, locale, zone)
  const days = isMultiDay
    ? `${startDay} - ${formatLongDate(eventEnd, locale, zone)}`
    : startDay
  return {
    date: date || days,
    time: time || formatTimeRange(start, eventEnd, zone),
    timezone: timezone || formatTimeZone(zone, start),
    isMultiDay
  }
}

interface RowProps {
  icon: ReactNode
  label: string
}

const Row = ({ icon, label }: RowProps): ReactElement => (
  <Box sx={ROW_SX}>
    <Box sx={ROW_ICON_SX}>{icon}</Box>
    <Typography sx={ROW_LABEL_SX}>{label}</Typography>
  </Box>
)

const Header = ({ heading }: { heading: string }): ReactElement => (
  <Box sx={HEADER_SX}>
    {/* Not a heading: the host names its own dialog */}
    <Typography component="div" sx={HEADING_SX}>
      {heading}
    </Typography>
    <Box sx={CLOSE_SX}>
      <CloseIcon />
    </Box>
  </Box>
)

interface DateRowProps {
  eventDate: EventDate
  repeat: string
}

const DateRow = ({ eventDate, repeat }: DateRowProps): ReactElement => {
  const { date, time, timezone, isMultiDay } = eventDate
  return (
    <Box sx={DATE_ROW_SX}>
      <Box sx={DATE_ICON_SX}>
        <ClockIcon />
      </Box>
      <Box sx={DATE_SX}>
        {date ? (
          // As Calendar: the hours follow the day, under it on several days
          <Typography sx={ROW_TEXT_SX}>
            {date}
            {isMultiDay ? <br /> : null}
            {time ? (
              <Box component="span" sx={isMultiDay ? null : TIME_SX}>
                {time}
              </Box>
            ) : null}
          </Typography>
        ) : (
          <Box sx={DATE_BARS_SX}>
            <Skeleton variant="rounded" width={186} height={14} />
            <Skeleton variant="rounded" width={85} height={14} />
          </Box>
        )}
        <Box sx={CAPTIONS_SX}>
          {timezone ? (
            <Typography sx={CAPTION_SX}>{timezone}</Typography>
          ) : (
            <Skeleton
              variant="rounded"
              width={134}
              height={12}
              sx={CAPTION_BAR_SX}
            />
          )}
          <Typography sx={CAPTION_SX}>{repeat}</Typography>
        </Box>
      </Box>
    </Box>
  )
}

interface ActionsProps {
  moreOptions: string
  save: string
}

const Actions = ({ moreOptions, save }: ActionsProps): ReactElement => (
  <Box sx={ACTIONS_SX}>
    <Box sx={MORE_SX}>
      <Box sx={MORE_ICON_SX}>
        <AddIcon />
      </Box>
      <Box sx={ELLIPSIS_SX}>{moreOptions}</Box>
    </Box>
    <Box sx={SAVE_SX}>{save}</Box>
  </Box>
)

/**
 * The form of Twake Calendar that creates an event while it loads, as the
 * intent CREATE io.cozy.calendar.events shows it: the title, the date, the
 * participants, the rows of the other fields and the actions, at their size
 * and in their colours. It fills its box and is hidden from assistive
 * technologies: the host says that the form is loading.
 */
export function CalendarEventSkeleton(
  props: CalendarEventSkeletonProps
): ReactElement {
  const { labels, title, isMobile = false, 'data-testid': testId } = props
  return (
    <Box sx={ROOT_SX} aria-hidden="true" data-testid={testId}>
      <Header heading={labels.heading} />
      <Box sx={BODY_SX}>
        <Box sx={isMobile ? TITLE_FIELD_MOBILE_SX : TITLE_FIELD_SX}>
          <Typography sx={title ? FIELD_VALUE_SX : PLACEHOLDER_SX}>
            {title || labels.title}
          </Typography>
        </Box>
        <DateRow eventDate={getEventDate(props)} repeat={labels.repeat} />
        <Box
          sx={isMobile ? PARTICIPANTS_FIELD_MOBILE_SX : PARTICIPANTS_FIELD_SX}
        >
          <Box
            sx={isMobile ? PARTICIPANTS_ICON_MOBILE_SX : PARTICIPANTS_ICON_SX}
          >
            <PeopleIcon />
          </Box>
          <Typography sx={PLACEHOLDER_SX}>{labels.participants}</Typography>
        </Box>
        <Row icon={<VisioIcon />} label={labels.videoConference} />
        <Row icon={<NotesIcon />} label={labels.description} />
        <Box sx={ATTACHMENT_ROW_SX}>
          <Box sx={ROW_ICON_SX}>
            <Icon icon={Drive} size={18} />
          </Box>
          <Typography sx={ROW_LABEL_SX}>{labels.attachment}</Typography>
        </Box>
        <Row icon={<LocationIcon />} label={labels.location} />
        <Box sx={ROW_SX}>
          <Box sx={CALENDAR_COLOR_SX}>
            <CalendarColorIcon />
          </Box>
          <Typography sx={CALENDAR_TEXT_SX}>{labels.calendar}</Typography>
        </Box>
      </Box>
      <Actions moreOptions={labels.moreOptions} save={labels.save} />
    </Box>
  )
}
