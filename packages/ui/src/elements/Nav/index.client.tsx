'use client'

import type { NavPreferences } from 'nextbase'

import { useModal } from '@faceless-ui/modal'
import { getTranslation } from '@nextbasecms/translations'
import { EntityType, formatAdminURL, stripTrailingSlash } from 'nextbase/shared'
import React, { Fragment } from 'react'

import type { groupNavItems } from '../../utilities/groupNavItems.js'

import { DocumentIcon } from '../../icons/Document/index.js'
import { GridViewIcon } from '../../icons/GridView/index.js'
import { ImageStackIcon } from '../../icons/ImageStack/index.js'
import { PeopleIcon } from '../../icons/People/index.js'
import { SearchIcon } from '../../icons/Search/index.js'
import { useConfig } from '../../providers/Config/index.js'
import { usePathname } from '../../providers/RouterAdapter/index.js'
import { useTranslation } from '../../providers/Translation/index.js'
import { commandPaletteSlug } from '../CommandPalette/index.js'
import { Link } from '../Link/index.js'
import { NavGroup } from '../NavGroup/index.js'

const baseClass = 'nav'

/**
 * @internal
 */
export const DefaultNavClient: React.FC<{
  groups: ReturnType<typeof groupNavItems>
  navPreferences: NavPreferences
}> = ({ groups, navPreferences }) => {
  const pathname = usePathname()

  const {
    config: {
      routes: { admin: adminRoute },
    },
    getEntityConfig,
  } = useConfig()

  const { i18n, t } = useTranslation()
  const { openModal } = useModal()
  const dashboard = formatAdminURL({ adminRoute })
  const onDashboard = stripTrailingSlash(pathname) === stripTrailingSlash(dashboard)

  return (
    <Fragment>
      <div className="nav__shortcuts">
        <button
          aria-haspopup="dialog"
          title={t('commandPalette:title')}
          className="nav__commands"
          onClick={() => openModal(commandPaletteSlug)}
          type="button"
        >
          <span aria-hidden="true">
            <SearchIcon />
          </span>
          {t('commandPalette:title')}
        </button>
        <Link
          aria-current={onDashboard ? 'page' : undefined}
          className={onDashboard ? 'nav__link nav__link--selected' : 'nav__link'}
          title={t('general:dashboard')}
          href={dashboard}
        >
          <span aria-hidden="true">
            <GridViewIcon size={16} />
          </span>
          {t('general:dashboard')}
        </Link>
      </div>
      {groups.map(({ entities, label }, key) => {
        return (
          <NavGroup isOpen={navPreferences?.groups?.[label]?.open} key={key} label={label}>
            {entities.map(({ slug, type, label }, i) => {
              const collection =
                type === EntityType.collection
                  ? getEntityConfig({ collectionSlug: slug })
                  : undefined
              const Icon = collection?.upload
                ? ImageStackIcon
                : collection?.auth
                  ? PeopleIcon
                  : DocumentIcon
              let href: string
              let id: string

              if (type === EntityType.collection) {
                href = formatAdminURL({ adminRoute, path: `/collections/${slug}` })
                id = `nav-${slug}`
              }

              if (type === EntityType.global) {
                href = formatAdminURL({ adminRoute, path: `/globals/${slug}` })
                id = `nav-global-${slug}`
              }

              const isActive =
                pathname.startsWith(href) && ['/', undefined].includes(pathname[href.length])

              const linkClass = `${baseClass}__link${isActive ? ` ${baseClass}__link--selected` : ''}`

              const Label = (
                <span className={`${baseClass}__link-label`}>{getTranslation(label, i18n)}</span>
              )

              return (
                <div className={`${baseClass}__link-wrapper`} key={i}>
                  <Link
                    aria-current={isActive ? (pathname === href ? 'page' : 'location') : undefined}
                    className={linkClass}
                    href={href}
                    id={id}
                    title={getTranslation(label, i18n)}
                    prefetch={false}
                  >
                    <span aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    {Label}
                  </Link>
                </div>
              )
            })}
          </NavGroup>
        )
      })}
    </Fragment>
  )
}
