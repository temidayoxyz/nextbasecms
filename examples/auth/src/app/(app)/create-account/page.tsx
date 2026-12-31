import { headers as getHeaders } from 'next/headers.js'
import { redirect } from 'next/navigation'
import { getNextbase } from 'nextbase'
import React from 'react'

import config from '../../../nextbase.config'
import { Gutter } from '../_components/Gutter'
import { RenderParams } from '../_components/RenderParams'
import { CreateAccountForm } from './CreateAccountForm'
import classes from './index.module.scss'

export default async function CreateAccount() {
  const headers = await getHeaders()
  const nextbase = await getNextbase({ config })
  const { user } = await nextbase.auth({ headers })

  if (user) {
    redirect(
      `/account?message=${encodeURIComponent(
        'Cannot create a new account while logged in, please log out and try again.',
      )}`,
    )
  }

  return (
    <Gutter className={classes.createAccount}>
      <h1>Create Account</h1>
      <RenderParams />
      <CreateAccountForm />
    </Gutter>
  )
}
