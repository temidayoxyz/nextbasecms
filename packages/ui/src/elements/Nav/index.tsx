import type { NextbaseRequest, ServerProps } from 'nextbase'

import { EntityType } from 'nextbase'
import { NAV_SIDEBAR_TAB_SLUG } from 'nextbase/shared'
import React from 'react'

import type { EntityToGroup } from '../../utilities/groupNavItems.js'
import type { UserMenuSettingsGroup } from '../UserMenu/SettingsMenu/index.js'

/* eslint-disable nextbase/no-imports-from-exports-dir -- Server component must reference exports dir for proper client boundary */
import {
  DefaultNavClient,
  NavSidebarToggle,
  NavWrapper,
  SettingsMenuButton,
  UserMenu,
} from '../../exports/client/index.js'
/* eslint-enable nextbase/no-imports-from-exports-dir */
import { AlignJustifiedIcon } from '../../icons/AlignJustified/index.js'
import { groupNavItems } from '../../utilities/groupNavItems.js'
import { Logo } from '../Logo/index.js'
import { RenderServerComponent } from '../RenderServerComponent/index.js'
import { SidebarTabs } from './SidebarTabs/index.js'
import { sortSidebarTabs } from './SidebarTabs/sortSidebarTabs.js'
import './index.css'

const baseClass = 'nav'

import { getNavPrefs } from './getNavPrefs.js'

export type NavProps = {
  CustomAvatar?: React.ReactNode
  CustomLogoutButton?: React.ReactNode
  req?: NextbaseRequest
  settingsItemGroups?: UserMenuSettingsGroup[]
} & ServerProps

export const DefaultNav: React.FC<NavProps> = async (props) => {
  const {
    CustomAvatar,
    CustomLogoutButton,
    documentSubViewType,
    i18n,
    locale,
    params,
    nextbase,
    permissions,
    req,
    searchParams,
    settingsItemGroups,
    user,
    viewType,
    visibleEntities,
  } = props

  if (!nextbase?.config) {
    return null
  }

  const {
    admin: {
      components: { afterNav, afterNavLinks, beforeNav, beforeNavLinks, settingsMenu },
    },
    collections,
    globals,
  } = nextbase.config

  // Group collections and globals for nav display
  // These groups are passed to SidebarTabs -> CollectionsTab to avoid recomputing
  const groups = groupNavItems(
    [
      ...collections
        .filter(({ slug }) => visibleEntities.collections.includes(slug))
        .map(
          (collection) =>
            ({
              type: EntityType.collection,
              entity: collection,
            }) satisfies EntityToGroup,
        ),
      ...globals
        .filter(({ slug }) => visibleEntities.globals.includes(slug))
        .map(
          (global) =>
            ({
              type: EntityType.global,
              entity: global,
            }) satisfies EntityToGroup,
        ),
    ],
    permissions,
    i18n,
  )

  const navPreferences = await getNavPrefs(req)

  const RenderedSettingsMenu =
    settingsMenu && Array.isArray(settingsMenu)
      ? settingsMenu.map((item, index) =>
          RenderServerComponent({
            clientProps: {
              documentSubViewType,
              viewType,
            },
            Component: item,
            importMap: nextbase.importMap,
            key: `settings-menu-item-${index}`,
            serverProps: {
              i18n,
              locale,
              params,
              nextbase,
              permissions,
              searchParams,
              user,
            },
          }),
        )
      : []

  const RenderedBeforeNav = RenderServerComponent({
    clientProps: {
      documentSubViewType,
      viewType,
    },
    Component: beforeNav,
    importMap: nextbase.importMap,
    serverProps: {
      i18n,
      locale,
      params,
      nextbase,
      permissions,
      searchParams,
      user,
    },
  })

  const RenderedBeforeNavLinks = RenderServerComponent({
    clientProps: {
      documentSubViewType,
      viewType,
    },
    Component: beforeNavLinks,
    importMap: nextbase.importMap,
    serverProps: {
      i18n,
      locale,
      params,
      nextbase,
      permissions,
      searchParams,
      user,
    },
  })

  const RenderedAfterNavLinks = RenderServerComponent({
    clientProps: {
      documentSubViewType,
      viewType,
    },
    Component: afterNavLinks,
    importMap: nextbase.importMap,
    serverProps: {
      i18n,
      locale,
      params,
      nextbase,
      permissions,
      searchParams,
      user,
    },
  })

  const RenderedAfterNav = RenderServerComponent({
    clientProps: {
      documentSubViewType,
      viewType,
    },
    Component: afterNav,
    importMap: nextbase.importMap,
    serverProps: {
      i18n,
      locale,
      params,
      nextbase,
      permissions,
      searchParams,
      user,
    },
  })

  const sidebarTabsConfig = nextbase.config.admin?.components?.sidebar?.tabs

  // The built-in Collections tab comes first, unless `order` says otherwise
  const allTabs = sortSidebarTabs({
    order: sidebarTabsConfig?.order,
    tabs: [
      {
        slug: NAV_SIDEBAR_TAB_SLUG,
        components: {
          Content: (
            <>
              {RenderedBeforeNavLinks}
              <DefaultNavClient groups={groups} navPreferences={navPreferences} />
              {RenderedAfterNavLinks}
            </>
          ),
          Icon: <AlignJustifiedIcon size={24} />,
        },
        label: i18n.t('general:collections'),
      },
      ...(sidebarTabsConfig?.items?.filter((tab) => !tab.disabled) || []),
    ],
  })

  return (
    <NavWrapper
      baseClass={baseClass}
      footer={
        <div className={`${baseClass}__footer`}>
          <UserMenu
            CustomAvatar={CustomAvatar}
            CustomLogoutButton={CustomLogoutButton}
            settingsItemGroups={settingsItemGroups}
            showTitle
          />
        </div>
      }
      header={
        <div className={`${baseClass}__header`}>
          <div className={`${baseClass}__brand`}>
            <Logo
              i18n={i18n}
              locale={locale}
              params={params}
              nextbase={nextbase}
              permissions={permissions}
              searchParams={searchParams}
              server={req?.server}
              user={user}
            />
          </div>
          <NavSidebarToggle baseClass={baseClass} />
        </div>
      }
    >
      {RenderedBeforeNav}
      <nav className={`${baseClass}__wrap`}>
        <SidebarTabs
          documentSubViewType={documentSubViewType}
          i18n={i18n}
          locale={locale}
          navPreferences={navPreferences}
          params={params}
          nextbase={nextbase}
          permissions={permissions}
          req={req}
          searchParams={searchParams}
          server={req?.server}
          tabs={allTabs}
          user={user}
          viewType={viewType}
        />
        <div className={`${baseClass}__controls`}>
          <SettingsMenuButton settingsMenu={RenderedSettingsMenu} />
        </div>
      </nav>
      {RenderedAfterNav}
    </NavWrapper>
  )
}
