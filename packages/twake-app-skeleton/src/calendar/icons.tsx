import React, { useId, type ReactElement, type ReactNode } from 'react'

// The icons of the loading state that @linagora/twake-icons does not have,
// as drawn in the design: the lines of the description, and the app icons of
// Visio and Drive greyed

const APP_ICON_SIZE = 18

const SHADOW_STYLE = {
  filter: 'drop-shadow(0 0.2px 0.5px rgb(0 0 0 / 10%))'
} as const

/** The lines of text of the description */
export const DescriptionLines = (): ReactElement => (
  <svg width={24} height={24} viewBox="0 0 24 24" fill="currentColor">
    <path d="M3 18H15V16H3V18ZM3 6V8H21V6H3ZM3 13H21V11H3V13Z" />
  </svg>
)

interface GreyAppIconProps {
  tile: string
  children: ReactNode
}

const GreyAppIcon = ({ tile, children }: GreyAppIconProps): ReactElement => {
  // Several icons on the page: each has its own gradient
  const gradientId = useId()
  return (
    <svg
      width={APP_ICON_SIZE}
      height={APP_ICON_SIZE}
      viewBox="0 0 18 18"
      fill="none"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="2.38"
          y1="16.19"
          x2="20.27"
          y2="-2.23"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0.238" stopColor="#CDCDCD" />
          <stop offset="1" stopColor="#F5F5F3" />
        </linearGradient>
      </defs>
      <path d={tile} fill={`url(#${gradientId})`} />
      <g fill="white" style={SHADOW_STYLE}>
        {children}
      </g>
    </svg>
  )
}

const TILE =
  'M12.0273 0.391636H6.10145C2.91788 0.391636 0.337091 2.97243 0.337091 6.156V12.0818C0.337091 15.2654 2.91788 17.8462 6.10145 17.8462H12.0273C15.2108 17.8462 17.7916 15.2654 17.7916 12.0818V6.156C17.7916 2.97243 15.2108 0.391636 12.0273 0.391636Z'

/** The app icon of Twake Visio, greyed */
export const GreyVisio = (): ReactElement => (
  <GreyAppIcon tile={TILE}>
    <g transform="translate(0.337 0.392)">
      <path d="M2.93568 8.01443C2.93568 6.90296 2.93568 6.3472 3.14495 5.92267C3.32902 5.54925 3.62275 5.24565 3.98402 5.05535C4.39473 4.83905 4.93238 4.83905 6.00768 4.83905H8.50368C9.57899 4.83905 10.1166 4.83905 10.5273 5.05535C10.8886 5.24565 11.1824 5.54925 11.3664 5.92267C11.5757 6.3472 11.5757 6.90296 11.5757 8.01443V9.60214C11.5757 10.7136 11.5757 11.2694 11.3664 11.6939C11.1824 12.0673 10.8886 12.3709 10.5273 12.5612C10.1166 12.7775 9.57899 12.7775 8.50368 12.7775H6.00768C4.93238 12.7775 4.39473 12.7775 3.98402 12.5612C3.62275 12.3709 3.32902 12.0673 3.14495 11.6939C2.93568 11.2694 2.93568 10.7136 2.93568 9.60214V8.01443Z" />
      <path d="M12.5357 7.55865C12.5357 7.47181 12.5357 7.4284 12.5482 7.38989C12.5594 7.3558 12.5775 7.3246 12.6015 7.29847C12.6285 7.26896 12.6656 7.24861 12.7398 7.20798L13.808 6.62276C14.1801 6.41892 14.3662 6.31703 14.518 6.33754C14.6504 6.35543 14.7697 6.42961 14.847 6.54225C14.9357 6.67125 14.9357 6.88889 14.9357 7.32421V10.2924C14.9357 10.7276 14.9357 10.9453 14.847 11.0743C14.7697 11.1869 14.6504 11.2611 14.518 11.279C14.3662 11.2995 14.1801 11.1976 13.808 10.9938L12.7398 10.4086C12.6656 10.3679 12.6285 10.3476 12.6015 10.3181C12.5775 10.292 12.5594 10.2608 12.5482 10.2267C12.5357 10.1881 12.5357 10.1447 12.5357 10.0579V7.55865Z" />
    </g>
  </GreyAppIcon>
)

/** The app icon of Twake Drive, greyed */
export const GreyDrive = (): ReactElement => (
  <GreyAppIcon tile={TILE}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M9.06 10.3162C9.06012 10.0316 9.01821 9.74853 8.93564 9.47618C8.87996 9.29518 8.80727 9.11985 8.71855 8.95255C8.58447 8.70163 8.41408 8.47188 8.21291 8.27073C7.77415 7.83176 7.20577 7.54566 6.59182 7.45473C6.45111 7.43412 6.30912 7.42355 6.16691 7.42309C5.88229 7.42315 5.59923 7.46524 5.32691 7.548C5.05511 7.63127 4.79679 7.75344 4.56 7.91073C4.08428 8.22852 3.71354 8.68031 3.49473 9.20891C3.33083 9.60408 3.25668 10.0307 3.27764 10.458C3.31316 11.1752 3.61403 11.8536 4.12178 12.3613C4.62953 12.8691 5.3079 13.1699 6.02509 13.2055C6.07236 13.2076 6.11964 13.2087 6.16691 13.2087H10.7956V10.3162H9.06Z"
    />
    <path d="M10.7951 13.2087C11.8692 13.2087 12.8994 12.782 13.6589 12.0225C14.4184 11.263 14.8451 10.2329 14.8451 9.15873C14.8451 8.0846 14.4184 7.05447 13.6589 6.29495C12.8994 5.53542 11.8692 5.10873 10.7951 5.10873C9.72096 5.10873 8.69083 5.53542 7.93131 6.29495C7.17179 7.05447 6.74509 8.0846 6.74509 9.15873C6.74509 10.2329 7.17179 11.263 7.93131 12.0225C8.69083 12.782 9.72096 13.2087 10.7951 13.2087Z" />
  </GreyAppIcon>
)
