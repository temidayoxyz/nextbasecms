import { notFound } from 'next/navigation'
import { getNextbase } from 'nextbase'
import React, { Fragment } from 'react'

import type { Page as PageType } from '../../../nextbase-types'

import config from '../../../nextbase.config'
import { Gutter } from '../_components/Gutter'
import RichText from '../_components/RichText'
import classes from './index.module.scss'
import { RefreshRouteOnSave } from './RefreshRouteOnSave'

interface PageParams {
  params: Promise<{
    slug?: string
  }>
}

// eslint-disable-next-line no-restricted-exports
export default async function Page({ params: paramsPromise }: PageParams) {
  const { slug = 'home' } = await paramsPromise
  const nextbase = await getNextbase({ config })

  const pageRes = await nextbase.find({
    collection: 'pages',
    draft: true,
    limit: 1,
    where: {
      slug: {
        equals: slug,
      },
    },
    overrideAccess: true,
  })

  const data = pageRes?.docs?.[0] as null | PageType

  if (data === null) {
    return notFound()
  }

  return (
    <Fragment>
      <RefreshRouteOnSave />
      <main className={classes.page}>
        <Gutter>
          <RichText content={data?.richText} />
        </Gutter>
      </main>
    </Fragment>
  )
}

export async function generateStaticParams() {
  const nextbase = await getNextbase({ config })

  const pagesRes = await nextbase.find({
    collection: 'pages',
    depth: 0,
    draft: true,
    limit: 100,
    overrideAccess: true,
  })

  const pages = pagesRes?.docs

  return pages.map(({ slug }) =>
    slug !== 'home'
      ? {
          slug,
        }
      : {},
  )
}
