import React, { type ReactElement, type ReactNode } from 'react'

import {
  ClockOutline,
  CrossMedium,
  Icon,
  LocationOutlined,
  OpenInFull,
  Peoples,
  Plus
} from '@linagora/twake-icons'
import { Box, radius, Skeleton, Typography } from '@linagora/twake-mui'

import { DescriptionLines, GreyDrive, GreyVisio } from './icons.js'

const ROOT_SX = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  width: '100%',
  overflow: 'hidden',
  bgcolor: 'background.paper',
  color: 'text.primary'
} as const

const HEADER_SX = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  height: 58,
  px: 4
} as const

const HEADER_MOBILE_SX = { ...HEADER_SX, px: 2 } as const

const ELLIPSIS_SX = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
} as const

const HEADING_SX = {
  ...ELLIPSIS_SX,
  flex: 1,
  fontSize: 24,
  fontWeight: 600,
  lineHeight: '32px'
} as const

const HEADER_BUTTON_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 34,
  height: 34,
  color: 'action.active'
} as const

const EXPAND_SX = { ...HEADER_BUTTON_SX, mr: 1 } as const

// A frame shorter than the form cuts it, the actions stay at the bottom
const BODY_SX = {
  flex: 1,
  minHeight: 0,
  overflow: 'hidden',
  px: 4,
  pt: 0.75
} as const

const BODY_MOBILE_SX = { ...BODY_SX, px: 2 } as const

const FIELD_SX = {
  display: 'flex',
  alignItems: 'center',
  // 16px with the border
  px: '15px',
  border: 1,
  borderColor: 'divider',
  borderRadius: radius.sm
} as const

const TITLE_FIELD_SX = { ...FIELD_SX, height: 48 } as const

const PARTICIPANTS_FIELD_SX = { ...FIELD_SX, height: 39 } as const

const PARTICIPANTS_ICON_SX = {
  display: 'flex',
  flexShrink: 0,
  mr: 2,
  color: 'text.secondary'
} as const

const FIELD_VALUE_SX = {
  ...ELLIPSIS_SX,
  fontSize: 14,
  letterSpacing: 0.25
} as const

// The opacity MUI gives a placeholder
const PLACEHOLDER_SX = { ...FIELD_VALUE_SX, opacity: 0.42 } as const

// The date row of Calendar keeps an empty third line, for its errors
const DATE_ROW_SX = {
  display: 'flex',
  alignItems: 'flex-start',
  height: 77,
  mt: 2,
  py: 1
} as const

const ROW_SX = {
  display: 'flex',
  alignItems: 'center',
  height: 40,
  mt: 2
} as const

const ATTACHMENT_ROW_SX = { ...ROW_SX, mb: 3 } as const

const ROW_ICON_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 24,
  height: 24,
  mr: 1.5
} as const

// Between the two lines of the date
const DATE_ICON_SX = { ...ROW_ICON_SX, mt: '15px', color: 'action.active' }

const DATE_SX = { minWidth: 0 } as const

const DATE_LINE_SX = {
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  height: 21,
  mb: 0.5
} as const

const TIMEZONE_LINE_SX = { ...DATE_LINE_SX, height: 16, mb: 0 } as const

const ROW_TEXT_SX = {
  ...ELLIPSIS_SX,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '21px',
  letterSpacing: -0.15
} as const

// On a phone a long date is cut, the hours after it never are
const TIME_SX = { ...ROW_TEXT_SX, flexShrink: 0 } as const

const CALENDAR_TEXT_SX = {
  ...ROW_TEXT_SX,
  fontWeight: 400,
  letterSpacing: 0.25
} as const

const CAPTION_SX = {
  ...ELLIPSIS_SX,
  fontSize: 12,
  fontWeight: 500,
  lineHeight: '16px',
  letterSpacing: 0.5
} as const

// The colour of the calendar, unknown yet
const CALENDAR_COLOR_SX = {
  width: 18,
  height: 18,
  borderRadius: '2px',
  bgcolor: 'action.disabledBackground'
} as const

const ACTIONS_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
  gap: 1,
  px: 4,
  py: 2
} as const

const ACTIONS_MOBILE_SX = { ...ACTIONS_SX, px: 2 } as const

// The buttons of Twake Calendar, greyed as disabled ones
const MORE_SX = {
  display: 'flex',
  alignItems: 'center',
  minWidth: 0,
  height: 40,
  gap: 1,
  pl: 0.5,
  pr: 1,
  color: 'text.disabled',
  fontSize: 14,
  fontWeight: 500,
  letterSpacing: 0.1
} as const

const MORE_ICON_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 20,
  height: 20
} as const

const SAVE_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  minWidth: 64,
  height: 40,
  px: 3,
  borderRadius: radius.pill,
  bgcolor: 'action.disabledBackground',
  color: 'common.white',
  fontSize: 14,
  fontWeight: 500,
  letterSpacing: 0.1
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
  /** The day of the event, as Calendar writes it; a grey bar without it */
  date?: string
  /** The hours of the event: "08:30 - 09:00"; a grey bar without it */
  time?: string
  /** The time zone: "(UTC+1) Europe/Paris"; a grey bar without it */
  timezone?: string
  /** The layout on a phone: narrow margins, no button to expand the form */
  isMobile?: boolean
  'data-testid'?: string
}

interface RowProps {
  icon: ReactNode
  label: string
}

const Row = ({ icon, label }: RowProps): ReactElement => (
  <Box sx={ROW_SX}>
    <Box sx={ROW_ICON_SX}>{icon}</Box>
    <Typography sx={ROW_TEXT_SX}>{label}</Typography>
  </Box>
)

interface HeaderProps {
  heading: string
  isMobile: boolean
}

const Header = ({ heading, isMobile }: HeaderProps): ReactElement => (
  <Box sx={isMobile ? HEADER_MOBILE_SX : HEADER_SX}>
    {/* Not a heading: the host names its own dialog */}
    <Typography component="div" sx={HEADING_SX}>
      {heading}
    </Typography>
    {isMobile ? null : (
      <Box sx={EXPAND_SX}>
        <Icon icon={OpenInFull} size={20} />
      </Box>
    )}
    <Box sx={HEADER_BUTTON_SX}>
      <Icon icon={CrossMedium} size={16} />
    </Box>
  </Box>
)

interface DateRowProps {
  date?: string
  time?: string
  timezone?: string
  repeat: string
}

const DateRow = ({
  date,
  time,
  timezone,
  repeat
}: DateRowProps): ReactElement => (
  <Box sx={DATE_ROW_SX}>
    <Box sx={DATE_ICON_SX}>
      <Icon icon={ClockOutline} size={20} />
    </Box>
    <Box sx={DATE_SX}>
      <Box sx={DATE_LINE_SX}>
        {date ? (
          <Typography sx={ROW_TEXT_SX}>{date}</Typography>
        ) : (
          <Skeleton variant="rounded" width={200} height={14} />
        )}
        {time ? (
          <Typography sx={TIME_SX}>{time}</Typography>
        ) : (
          <Skeleton variant="rounded" width={90} height={14} />
        )}
      </Box>
      <Box sx={TIMEZONE_LINE_SX}>
        {timezone ? (
          <Typography sx={CAPTION_SX}>{timezone}</Typography>
        ) : (
          <Skeleton variant="rounded" width={134} height={12} />
        )}
        <Typography sx={CAPTION_SX}>{repeat}</Typography>
      </Box>
    </Box>
  </Box>
)

const Actions = ({
  moreOptions,
  save,
  isMobile
}: {
  moreOptions: string
  save: string
  isMobile: boolean
}): ReactElement => (
  <Box sx={isMobile ? ACTIONS_MOBILE_SX : ACTIONS_SX}>
    <Box sx={MORE_SX}>
      <Box sx={MORE_ICON_SX}>
        <Icon icon={Plus} size={12} />
      </Box>
      <Box sx={ELLIPSIS_SX}>{moreOptions}</Box>
    </Box>
    <Box sx={SAVE_SX}>{save}</Box>
  </Box>
)

/**
 * The form of Twake Calendar that creates an event while it loads, as the
 * intent CREATE io.cozy.calendar.events shows it: the title, the date, the
 * participants, the rows of the other fields and the actions, greyed. It
 * fills its box and is hidden from assistive technologies: the host says
 * that the form is loading.
 */
export function CalendarEventSkeleton({
  labels,
  title,
  date,
  time,
  timezone,
  isMobile = false,
  'data-testid': testId
}: CalendarEventSkeletonProps): ReactElement {
  return (
    <Box sx={ROOT_SX} aria-hidden="true" data-testid={testId}>
      <Header heading={labels.heading} isMobile={isMobile} />
      <Box sx={isMobile ? BODY_MOBILE_SX : BODY_SX}>
        <Box sx={TITLE_FIELD_SX}>
          <Typography sx={title ? FIELD_VALUE_SX : PLACEHOLDER_SX}>
            {title || labels.title}
          </Typography>
        </Box>
        <DateRow
          date={date}
          time={time}
          timezone={timezone}
          repeat={labels.repeat}
        />
        <Box sx={PARTICIPANTS_FIELD_SX}>
          <Box sx={PARTICIPANTS_ICON_SX}>
            <Icon icon={Peoples} size={20} />
          </Box>
          <Typography sx={PLACEHOLDER_SX}>{labels.participants}</Typography>
        </Box>
        <Row icon={<GreyVisio />} label={labels.videoConference} />
        <Row icon={<DescriptionLines />} label={labels.description} />
        <Box sx={ATTACHMENT_ROW_SX}>
          <Box sx={ROW_ICON_SX}>
            <GreyDrive />
          </Box>
          <Typography sx={ROW_TEXT_SX}>{labels.attachment}</Typography>
        </Box>
        <Row
          icon={<Icon icon={LocationOutlined} width={14} height={20} />}
          label={labels.location}
        />
        <Box sx={ROW_SX}>
          <Box sx={ROW_ICON_SX}>
            <Box sx={CALENDAR_COLOR_SX} />
          </Box>
          <Typography sx={CALENDAR_TEXT_SX}>{labels.calendar}</Typography>
        </Box>
      </Box>
      <Actions
        moreOptions={labels.moreOptions}
        save={labels.save}
        isMobile={isMobile}
      />
    </Box>
  )
}
