import React, { type ReactElement } from 'react'

import {
  ArrowUp,
  AssistantColor,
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
  bgcolor: 'background.default'
} as const

const HEADER_SX = {
  display: 'flex',
  alignItems: 'center',
  pl: 2,
  pr: 1,
  py: 1
} as const

const TITLE_SX = { flex: 1 } as const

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

const RECIPIENT_SX = { ...ROW_SX, height: 41 } as const

const SUBJECT_SX = { ...ROW_SX, height: 37 } as const

const SUBJECT_TEXT_SX = {
  fontSize: 14,
  fontWeight: 500,
  letterSpacing: 0.25,
  color: 'text.disabled'
} as const

const SUBJECT_TEXT_MOBILE_SX = { ...SUBJECT_TEXT_SX, fontSize: 16 } as const

const BODY_SX = { flex: 1 } as const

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

const DRIVE_MOBILE_SX = { ...BUTTON_SX, ml: 1 } as const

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
  /** The title of the composer: "New message" */
  title: string
  /** The placeholder of the subject: "Subject" */
  subject: string
  /** The label of the Send button: "Send" */
  send: string
}

export interface MailComposerSkeletonProps {
  /** The texts of the composer, in the language of the user */
  labels: MailComposerSkeletonLabels
  /** The recipient the composer opens with, shown in its chip */
  to?: string
  /** The layout Twake Mail takes on a phone: its actions in a top bar */
  isMobile?: boolean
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
  <Box sx={sx}>
    <Icon icon={icon} size={size} />
  </Box>
)

const Recipient = ({ to }: { to: string }): ReactElement => (
  <Chip
    avatar={
      <Avatar size={24} color={nameToColor(to)}>
        {to.charAt(0).toUpperCase()}
      </Avatar>
    }
    label={to}
  />
)

const MobileTopBar = (): ReactElement => (
  <Box sx={TOP_BAR_SX}>
    <Action icon={Cross} size={24} />
    <Box sx={SPACER_SX} />
    <Action icon={AssistantColor} />
    <Action icon={FormatSize} size={28} />
    <Action icon={Attachment} />
    <Action icon={ImageIcon} />
    <Action icon={CloudPlusOutlined} sx={DRIVE_MOBILE_SX} />
    <Action icon={ArrowUp} size={24} />
    <Action icon={Dots} />
  </Box>
)

const DesktopToolbar = ({ send }: { send: string }): ReactElement => (
  <Box sx={TOOLBAR_SX}>
    <Action icon={FormatSize} size={24} />
    <Action icon={Attachment} />
    <Action icon={ImageIcon} />
    <Action icon={LinkIcon} />
    <Action icon={CloudPlusOutlined} />
    <Action icon={AssistantColor} />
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
 * composer, on desktop (title, recipient, subject, actions at the bottom)
 * and on mobile (actions in a top bar), every control greyed, so that the
 * composer takes its place without a jump. The emoji button of Twake Mail is
 * left out: its icon is not in @linagora/twake-icons. It fills its box and is
 * hidden from assistive technologies: the host says that the composer is
 * loading.
 */
export function MailComposerSkeleton({
  labels,
  to,
  isMobile = false,
  'data-testid': testId
}: MailComposerSkeletonProps): ReactElement {
  return (
    <Box sx={ROOT_SX} aria-hidden="true" data-testid={testId}>
      {isMobile ? (
        <MobileTopBar />
      ) : (
        <Box sx={HEADER_SX}>
          <Typography variant="h6" sx={TITLE_SX}>
            {labels.title}
          </Typography>
          <Action icon={Cross} size={16} sx={CLOSE_SX} />
        </Box>
      )}
      <Box sx={RECIPIENT_SX}>{to ? <Recipient to={to} /> : null}</Box>
      <Box sx={SUBJECT_SX}>
        <Typography sx={isMobile ? SUBJECT_TEXT_MOBILE_SX : SUBJECT_TEXT_SX}>
          {labels.subject}
        </Typography>
      </Box>
      <Box sx={BODY_SX} />
      {isMobile ? null : <DesktopToolbar send={labels.send} />}
    </Box>
  )
}
