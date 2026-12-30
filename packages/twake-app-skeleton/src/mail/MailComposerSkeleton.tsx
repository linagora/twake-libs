import React, { type ReactElement } from 'react'

import {
  ArrowUp,
  Assistant,
  Attachment,
  CloudPlusOutlined,
  Cross,
  Dots,
  FileOutline,
  FormatSize,
  Icon,
  Image as ImageIcon,
  Link as LinkIcon,
  Paperplane,
  Trash
} from '@linagora/twake-icons'
import {
  Avatar,
  Box,
  Chip,
  IconButton,
  nameToColor,
  Typography,
  type SxProps,
  type Theme
} from '@linagora/twake-mui'

const ROOT_SX = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  width: '100%',
  overflow: 'hidden',
  bgcolor: 'background.paper'
} as const

const HEADER_SX = {
  display: 'flex',
  alignItems: 'center',
  pl: 2,
  pr: 1,
  py: 1
} as const

const TITLE_SX = {
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
} as const

// The actions of the mobile layout, in a bar at the top
const TOP_BAR_SX = {
  display: 'flex',
  alignItems: 'center',
  height: 56,
  px: 0.5
} as const

const ROW_SX = {
  display: 'flex',
  alignItems: 'center',
  px: 2,
  borderBottom: 1,
  borderColor: 'divider'
} as const

// The recipients on one line, as in Mail: the first ones as chips, then a
// counter ("+2") for the others
const RECIPIENT_SX = {
  ...ROW_SX,
  height: 41,
  gap: 1,
  overflow: 'hidden'
} as const

// A long address is cut, the counter after it never is
const CHIP_SX = { flexShrink: 1, minWidth: 0 } as const

const SUBJECT_SX = { ...ROW_SX, height: 37 } as const

const SUBJECT_PLACEHOLDER_SX = {
  fontSize: 14,
  fontWeight: 500,
  letterSpacing: 0.25,
  color: 'text.disabled',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
} as const

// The subject the composer opens with, written as Mail writes it
const SUBJECT_VALUE_SX = {
  ...SUBJECT_PLACEHOLDER_SX,
  fontWeight: 400,
  color: 'text.primary'
} as const

const computeSubjectSx = (
  isMobile: boolean,
  hasSubject: boolean
): SxProps<Theme> => {
  const sx = hasSubject ? SUBJECT_VALUE_SX : SUBJECT_PLACEHOLDER_SX
  return isMobile ? { ...sx, fontSize: 16 } : sx
}

const BODY_SX = { flex: 1, px: 2, py: 1.5 } as const

// The text that says the composer is loading, where Mail writes the message
const LOADING_SX = { color: 'text.secondary' } as const

const TOOLBAR_SX = {
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  px: 2,
  pb: 2
} as const

const SPACER_SX = { flex: 1 } as const

// The buttons of Twake Mail, greyed as disabled ones: nothing to click yet
const BUTTON_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 40,
  height: 40,
  color: 'action.disabled'
} as const

const CLOSE_SX = { ...BUTTON_SX, width: 32, height: 32 } as const

// The close button once it works: the same place, in the colour of an action.
// No padding: the 16px of the large icon buttons of twake-mui would leave its
// icon no room
const CLOSE_BUTTON_SX = { width: 32, height: 32, flexShrink: 0, p: 0 } as const

const CLOSE_BUTTON_MOBILE_SX = {
  width: 40,
  height: 40,
  flexShrink: 1,
  minWidth: 0,
  p: 0
} as const

// On a narrow phone (320px) the buttons of the top bar shrink to fit
const BUTTON_MOBILE_SX = { ...BUTTON_SX, flexShrink: 1, minWidth: 0 } as const

const DRIVE_MOBILE_SX = { ...BUTTON_MOBILE_SX, ml: 1 } as const

// The contained Send button of Twake Mail, disabled
const SEND_SX = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  height: 40,
  ml: 1,
  px: 3,
  borderRadius: '100px',
  bgcolor: 'action.disabledBackground',
  color: 'action.disabled',
  fontSize: 14,
  fontWeight: 500,
  letterSpacing: 0.1
} as const

const SEND_ICON_SX = { display: 'flex', ml: -0.5, mr: 1 } as const

export interface MailComposerSkeletonLabels {
  /** The title of the composer without a subject: "New message" */
  title: string
  /** The placeholder of the subject: "Subject" */
  subject: string
  /** The label of the Send button: "Send" */
  send: string
  /** The text in the body of the composer while it loads: "Loading..." */
  loading: string
  /** The label of the close button, needed with `onClose`: "Close" */
  close?: string
}

export interface MailComposerSkeletonProps {
  /** The texts of the composer, in the language of the user */
  labels: MailComposerSkeletonLabels
  /**
   * The recipients the composer opens with: a chip for each of the first
   * three (one on mobile), then a counter of the others ("+2")
   */
  to?: string | string[]
  /**
   * The subject the composer opens with: Mail writes it in the subject line
   * and as the title
   */
  subject?: string
  /** The layout Twake Mail takes on a phone: its actions in a top bar */
  isMobile?: boolean
  /**
   * Makes the close button of the composer work, labelled `labels.close`:
   * the only control of the skeleton. Without it, the button is greyed as
   * the others and the host draws its own
   */
  onClose?: () => void
  'data-testid'?: string
}

interface ActionProps {
  icon: React.ComponentProps<typeof Icon>['icon']
  size?: number
  sx?: SxProps<Theme>
}

const Action = ({
  icon,
  size = 20,
  sx = BUTTON_SX
}: ActionProps): ReactElement => (
  <Box sx={sx} aria-hidden="true">
    <Icon icon={icon} size={size} />
  </Box>
)

// The chips Mail fits on its line: three on a composer window, one on a phone
const SHOWN_RECIPIENTS = 3
const SHOWN_RECIPIENTS_MOBILE = 1

// The counter of Mail ("+2"), after the chips
const MORE_SX = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  height: 32,
  px: 1,
  borderRadius: '10px',
  bgcolor: 'background.default',
  fontWeight: 500
} as const

const Recipient = ({ to }: { to: string }): ReactElement => (
  <Chip
    sx={CHIP_SX}
    avatar={
      <Avatar size={24} color={nameToColor(to)}>
        {to.charAt(0).toUpperCase()}
      </Avatar>
    }
    label={to}
  />
)

interface CloseProps {
  onClose?: () => void
  label?: string
  isMobile: boolean
}

// Where Mail draws its close button: a greyed icon, or a real button
const Close = ({ onClose, label, isMobile }: CloseProps): ReactElement => {
  const size = isMobile ? 24 : 16
  if (!onClose) {
    return (
      <Action
        icon={Cross}
        size={size}
        sx={isMobile ? BUTTON_MOBILE_SX : CLOSE_SX}
      />
    )
  }
  return (
    <IconButton
      aria-label={label}
      onClick={onClose}
      sx={isMobile ? CLOSE_BUTTON_MOBILE_SX : CLOSE_BUTTON_SX}
    >
      <Icon icon={Cross} size={size} />
    </IconButton>
  )
}

const MobileTopBar = ({ close }: { close: ReactElement }): ReactElement => (
  <Box sx={TOP_BAR_SX}>
    {close}
    <Box sx={SPACER_SX} />
    <Action icon={Assistant} sx={BUTTON_MOBILE_SX} />
    <Action icon={FormatSize} size={28} sx={BUTTON_MOBILE_SX} />
    <Action icon={Attachment} sx={BUTTON_MOBILE_SX} />
    <Action icon={ImageIcon} sx={BUTTON_MOBILE_SX} />
    <Action icon={CloudPlusOutlined} sx={DRIVE_MOBILE_SX} />
    <Action icon={ArrowUp} size={24} sx={BUTTON_MOBILE_SX} />
    <Action icon={Dots} sx={BUTTON_MOBILE_SX} />
  </Box>
)

const DesktopToolbar = ({ send }: { send: string }): ReactElement => (
  <Box sx={TOOLBAR_SX} aria-hidden="true">
    <Action icon={FormatSize} size={24} />
    <Action icon={Attachment} />
    <Action icon={ImageIcon} />
    <Action icon={LinkIcon} />
    <Action icon={CloudPlusOutlined} />
    <Action icon={Assistant} />
    <Action icon={Dots} />
    <Box sx={SPACER_SX} />
    <Action icon={Trash} />
    <Action icon={FileOutline} />
    <Box sx={SEND_SX}>
      <Box sx={SEND_ICON_SX}>
        <Icon icon={Paperplane} size={18} />
      </Box>
      {send}
    </Box>
  </Box>
)

/**
 * The composer of Twake Mail while it loads, as Twake Contacts shows it in
 * the dialog of the intent CREATE io.cozy.mails: the same layout as the
 * composer, on desktop (title, recipients, subject, actions at the bottom)
 * and on mobile (actions in a top bar), every control greyed, so that the
 * composer takes its place without a jump. The emoji button of Twake Mail is
 * left out: its icon is not in @linagora/twake-icons. It fills its box and is
 * hidden from assistive technologies, but for its close button when
 * `onClose` makes it work: the host says that the composer is loading.
 */
export function MailComposerSkeleton({
  labels,
  to,
  subject,
  isMobile = false,
  onClose,
  'data-testid': testId
}: MailComposerSkeletonProps): ReactElement {
  const recipients = (Array.isArray(to) ? to : [to]).filter(
    (recipient): recipient is string => Boolean(recipient)
  )
  const shown = recipients.slice(
    0,
    isMobile ? SHOWN_RECIPIENTS_MOBILE : SHOWN_RECIPIENTS
  )
  const hidden = recipients.length - shown.length
  const close = (
    <Close onClose={onClose} label={labels.close} isMobile={isMobile} />
  )
  // Each part is hidden from assistive technologies, the close button aside
  return (
    <Box sx={ROOT_SX} data-testid={testId}>
      {isMobile ? (
        <MobileTopBar close={close} />
      ) : (
        <Box sx={HEADER_SX}>
          <Typography variant="h6" sx={TITLE_SX} aria-hidden="true">
            {subject || labels.title}
          </Typography>
          {close}
        </Box>
      )}
      <Box sx={RECIPIENT_SX} aria-hidden="true">
        {shown.map((recipient, index) => (
          // The same address may come twice: the key is its place
          <Recipient key={index} to={recipient} />
        ))}
        {hidden > 0 ? (
          <Typography variant="body2" sx={MORE_SX}>
            +{hidden}
          </Typography>
        ) : null}
      </Box>
      <Box sx={SUBJECT_SX} aria-hidden="true">
        <Typography sx={computeSubjectSx(isMobile, Boolean(subject))}>
          {subject || labels.subject}
        </Typography>
      </Box>
      <Box sx={BODY_SX} aria-hidden="true">
        <Typography variant="body2" sx={LOADING_SX}>
          {labels.loading}
        </Typography>
      </Box>
      {isMobile ? null : <DesktopToolbar send={labels.send} />}
    </Box>
  )
}
