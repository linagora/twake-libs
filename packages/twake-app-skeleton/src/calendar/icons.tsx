import React, { useId, type ReactElement, type ReactNode } from 'react'

// The icons of the form of Twake Calendar, as it draws them: the Material
// icons of @mui/icons-material (MIT), not a dependency of this package, and
// the app icon of Twake Visio (icon-camera.svg of Calendar). The Drive icon
// is the one of @linagora/twake-icons, as in Calendar.

interface MaterialIconProps {
  size?: number
  children: ReactNode
}

const MaterialIcon = ({
  size = 24,
  children
}: MaterialIconProps): ReactElement => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    focusable="false"
  >
    {children}
  </svg>
)

/** AccessTime, the date */
export const ClockIcon = (): ReactElement => (
  <MaterialIcon>
    <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2M12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8" />
    <path d="M12.5 7H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
  </MaterialIcon>
)

/** PeopleOutlineOutlined, the participants */
export const PeopleIcon = (): ReactElement => (
  <MaterialIcon size={20}>
    <path d="M9 13.75c-2.34 0-7 1.17-7 3.5V19h14v-1.75c0-2.33-4.66-3.5-7-3.5M4.34 17c.84-.58 2.87-1.25 4.66-1.25s3.82.67 4.66 1.25zM9 12c1.93 0 3.5-1.57 3.5-3.5S10.93 5 9 5 5.5 6.57 5.5 8.5 7.07 12 9 12m0-5c.83 0 1.5.67 1.5 1.5S9.83 10 9 10s-1.5-.67-1.5-1.5S8.17 7 9 7m7.04 6.81c1.16.84 1.96 1.96 1.96 3.44V19h4v-1.75c0-2.02-3.5-3.17-5.96-3.44M15 12c1.93 0 3.5-1.57 3.5-3.5S16.93 5 15 5c-.54 0-1.04.13-1.5.35.63.89 1 1.98 1 3.15s-.37 2.26-1 3.15c.46.22.96.35 1.5.35" />
  </MaterialIcon>
)

/** Notes, the description */
export const NotesIcon = (): ReactElement => (
  <MaterialIcon>
    <path d="M3 18h12v-2H3zM3 6v2h18V6zm0 7h18v-2H3z" />
  </MaterialIcon>
)

/** LocationOnOutlined, the location */
export const LocationIcon = (): ReactElement => (
  <MaterialIcon>
    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7M7 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0 2.88-2.88 7.19-5 9.88C9.92 16.21 7 11.85 7 9" />
    <circle cx="12" cy="9" r="2.5" />
  </MaterialIcon>
)

/** SquareRounded, in the colour of the calendar */
export const CalendarColorIcon = (): ReactElement => (
  <MaterialIcon>
    <path d="M3 5v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2" />
  </MaterialIcon>
)

/** Add, the button of the other fields */
export const AddIcon = (): ReactElement => (
  <MaterialIcon size={20}>
    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z" />
  </MaterialIcon>
)

/** Close */
export const CloseIcon = (): ReactElement => (
  <MaterialIcon>
    <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
  </MaterialIcon>
)

const VISIO_TILE =
  'M22.0499 0.717773H11.1859C5.34937 0.717773 0.61792 5.44923 0.61792 11.2858V22.1498C0.61792 27.9863 5.34937 32.7178 11.1859 32.7178H22.0499C27.8865 32.7178 32.6179 27.9863 32.6179 22.1498V11.2858C32.6179 5.44923 27.8865 0.717773 22.0499 0.717773Z'

const VISIO_SHADOW_STYLE = {
  filter: 'drop-shadow(0 0.52px 1.3px rgb(0 0 0 / 10%))'
} as const

/** The app icon of Twake Visio */
export const VisioIcon = (): ReactElement => {
  // Several skeletons on the page: each has its own gradient
  const gradientId = useId()
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 33 33"
      fill="none"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="4.37102"
          y1="29.6819"
          x2="37.1698"
          y2="-4.09598"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0.23798" stopColor="#50C750" />
          <stop offset="1" stopColor="#EBFF00" />
        </linearGradient>
      </defs>
      <path d={VISIO_TILE} fill={`url(#${gradientId})`} />
      <g fill="white" style={VISIO_SHADOW_STYLE}>
        <path d="M6 15.4109C6 13.3732 6 12.3543 6.38366 11.576C6.72113 10.8914 7.25962 10.3348 7.92195 9.98592C8.67492 9.58936 9.66061 9.58936 11.632 9.58936H16.208C18.1794 9.58936 19.1651 9.58936 19.918 9.98592C20.5804 10.3348 21.1189 10.8914 21.4563 11.576C21.84 12.3543 21.84 13.3732 21.84 15.4109V18.3217C21.84 20.3594 21.84 21.3783 21.4563 22.1566C21.1189 22.8412 20.5804 23.3978 19.918 23.7466C19.1651 24.1432 18.1794 24.1432 16.208 24.1432H11.632C9.66061 24.1432 8.67492 24.1432 7.92195 23.7466C7.25962 23.3978 6.72113 22.8412 6.38366 22.1566C6 21.3783 6 20.3594 6 18.3217V15.4109Z" />
        <path d="M23.6 14.5753C23.6 14.4161 23.6 14.3365 23.623 14.2659C23.6434 14.2034 23.6767 14.1462 23.7206 14.0983C23.7702 14.0442 23.8382 14.0069 23.9743 13.9324L25.9326 12.8595C26.6148 12.4858 26.9559 12.299 27.2342 12.3366C27.477 12.3694 27.6957 12.5054 27.8375 12.7119C28 12.9484 28 13.3474 28 14.1455V19.5871C28 20.3851 28 20.7841 27.8375 21.0207C27.6957 21.2271 27.477 21.3631 27.2342 21.396C26.9559 21.4336 26.6148 21.2467 25.9326 20.873L23.9743 19.8002C23.8382 19.7256 23.7702 19.6884 23.7206 19.6342C23.6767 19.5864 23.6434 19.5292 23.623 19.4667C23.6 19.396 23.6 19.3164 23.6 19.1572V14.5753Z" />
      </g>
    </svg>
  )
}
