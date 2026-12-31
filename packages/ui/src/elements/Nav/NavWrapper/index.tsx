'use client'
import { useWindowInfo } from '@faceless-ui/window-info'
import React from 'react'
import { useTranslation } from '../../../providers/Translation/index.js'
import { TABBABLE_SELECTOR } from '../../../utilities/tabbableSelector.js'

import { useEmbed } from '../../../providers/Embed/index.js'
import { useNav } from '../context.js'
import { useConfig } from '../../../providers/Config/index.js'
import './index.css'

/**
 * @internal
 */
export const NavWrapper: React.FC<{
  baseClass?: string
  children: React.ReactNode
  footer?: React.ReactNode
  header?: React.ReactNode
}> = (props) => {
  const { baseClass, children, footer, header } = props

  const { hydrated, navOpen, navRef, navToggleRef, setNavOpen } = useNav()
  const { isEmbedded } = useEmbed()

  const { t } = useTranslation()
  const {
    breakpoints: { s: small },
  } = useWindowInfo()
  const { config } = useConfig()
  const [wide, setWide] = React.useState(false)
  React.useEffect(() => {
    const media = window.matchMedia('(min-width:1024px)')
    const sync = () => setWide(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  const rail = Boolean(config.admin.custom?.publishingWorkspace && hydrated && wide && !small)
  const drawer = hydrated && small && navOpen && !isEmbedded
  const panel = React.useRef<HTMLElement>(null)
  const restore = React.useRef(false)

  React.useEffect(() => {
    if (drawer) {
      panel.current?.querySelector<HTMLElement>(TABBABLE_SELECTOR)?.focus({ preventScroll: true })
    } else if (restore.current) {
      restore.current = false
      navToggleRef?.current?.focus({ preventScroll: true })
    }
  }, [drawer, navToggleRef])

  function onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return
    if (event.key === 'Escape') {
      event.preventDefault()
      restore.current = true
      setNavOpen(false)
    } else if (event.key === 'Tab') {
      const controls = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR),
      ).filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.closest('[inert]') &&
          el.checkVisibility({ visibilityProperty: true }),
      )
      const first = controls[0]
      const last = controls.at(-1)
      if (event.target === (event.shiftKey ? first : last)) {
        event.preventDefault()
        const next = event.shiftKey ? last : first
        next?.focus()
      }
    }
  }

  return (
    <aside
      ref={panel}
      role={drawer ? 'dialog' : undefined}
      aria-label={drawer ? t('general:menu') : undefined}
      aria-modal={drawer || undefined}
      onKeyDown={drawer ? onKeyDown : undefined}
      className={[
        baseClass,
        navOpen && `${baseClass}--nav-open`,
        hydrated && `${baseClass}--nav-hydrated`,
      ]
        .filter(Boolean)
        .join(' ')}
      data-theme="dark"
      inert={!navOpen && !rail ? true : undefined}
    >
      {!isEmbedded && header}
      <div className={`${baseClass}__scroll`} ref={navRef}>
        {children}
      </div>
      {!isEmbedded && footer}
    </aside>
  )
}
