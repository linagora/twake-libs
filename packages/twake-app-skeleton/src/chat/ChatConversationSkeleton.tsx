import React, { type ReactElement } from 'react'

import { CrossMedium, Dash, Icon } from '@linagora/twake-icons'
import { Box, radius, Skeleton, Typography } from '@linagora/twake-mui'

const ROOT_SX = {
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  bgcolor: 'background.paper',
  color: 'text.primary',
  px: 'clamp(8px, 2.6%, 14px)',
  pb: 2
} as const

const HEADER_SX = {
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  gap: 1,
  height: 56
} as const

const TITLE_SX = {
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontWeight: 600
} as const

const PILL_SX = {
  display: 'flex',
  alignItems: 'center',
  border: 1,
  borderColor: 'divider',
  borderRadius: radius.pill
} as const

const TOOLBAR_SX = { ...PILL_SX, flexShrink: 0, px: 0.5 } as const

const CONTROL_SX = {
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  width: 36,
  height: 38,
  color: 'text.disabled'
} as const

const HISTORY_SX = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'flex-end',
  alignItems: 'center',
  flex: 1,
  minHeight: 0,
  overflow: 'hidden',
  gap: 2.5,
  pb: 2
} as const

const EVENT_SX = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 1,
  width: '100%'
} as const

const BUBBLE_SX = {
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  alignSelf: 'flex-end',
  gap: 1,
  p: 2,
  borderRadius: radius.lg,
  bgcolor: 'action.hover'
} as const

const VOICE_SX = { ...BUBBLE_SX, width: '49%' } as const

const VOICE_PLAYER_SX = {
  display: 'flex',
  alignItems: 'center',
  gap: 1
} as const

const TIME_SX = { alignSelf: 'flex-end', maxWidth: '100%' } as const

const COMPOSER_SX = {
  ...PILL_SX,
  flexShrink: 0,
  height: 54,
  px: 0.75
} as const

const PLACEHOLDER_SX = {
  ...TITLE_SX,
  px: 1,
  color: 'text.disabled',
  fontWeight: 400
} as const

export interface ChatConversationSkeletonProps {
  /** Conversation name, when known by the host */
  conversationName?: string
  /** Localized placeholder for the message composer */
  messagePlaceholder?: string
  'data-testid'?: string
}

const ControlPlaceholder = (): ReactElement => (
  <Box sx={CONTROL_SX}>
    <Skeleton variant="circular" width={18} height={18} />
  </Box>
)

/** The loading frame of an embedded Twake Chat conversation. */
export function ChatConversationSkeleton({
  conversationName,
  messagePlaceholder,
  'data-testid': testId
}: ChatConversationSkeletonProps): ReactElement {
  return (
    <Box sx={ROOT_SX} aria-hidden="true" data-testid={testId}>
      <Box sx={HEADER_SX}>
        <Skeleton
          variant="circular"
          width={32}
          height={32}
          sx={{ flexShrink: 0 }}
        />
        <Typography component="div" sx={TITLE_SX}>
          {conversationName || (
            <Skeleton
              variant="rounded"
              width="60%"
              height={14}
              sx={{ maxWidth: 96 }}
            />
          )}
        </Typography>
        <Box sx={TOOLBAR_SX}>
          {/* Call, search and conversation menu */}
          <ControlPlaceholder />
          <ControlPlaceholder />
          <ControlPlaceholder />
        </Box>
        <Box sx={CONTROL_SX}>
          <Icon icon={Dash} size={16} />
        </Box>
        <Box sx={CONTROL_SX}>
          <Icon icon={CrossMedium} size={16} />
        </Box>
      </Box>
      <Box sx={HISTORY_SX}>
        <Box sx={EVENT_SX}>
          <Skeleton variant="rounded" width="44%" height={12} />
          <Skeleton variant="rounded" width="28%" height={12} />
        </Box>
        <Skeleton variant="rounded" width="26%" height={12} />
        <Box sx={{ ...BUBBLE_SX, width: '72%' }}>
          <Skeleton variant="rounded" width="100%" height={12} />
          <Skeleton variant="rounded" width="85%" height={12} />
          <Skeleton variant="rounded" width={54} height={10} sx={TIME_SX} />
        </Box>
        <Skeleton variant="rounded" width="12%" height={12} />
        <Box sx={VOICE_SX}>
          <Skeleton variant="rounded" width="80%" height={12} />
          <Box sx={VOICE_PLAYER_SX}>
            <Skeleton
              variant="circular"
              width={32}
              height={32}
              sx={{ flexShrink: 0 }}
            />
            <Skeleton variant="rounded" height={8} sx={{ flex: 1 }} />
          </Box>
          <Skeleton variant="rounded" width={54} height={10} sx={TIME_SX} />
        </Box>
      </Box>
      <Box sx={COMPOSER_SX}>
        {/* Composer menu and voice recording */}
        <ControlPlaceholder />
        <Typography component="div" sx={PLACEHOLDER_SX}>
          {messagePlaceholder || (
            <Skeleton
              variant="rounded"
              width="50%"
              height={12}
              sx={{ maxWidth: 72 }}
            />
          )}
        </Typography>
        <ControlPlaceholder />
      </Box>
    </Box>
  )
}
