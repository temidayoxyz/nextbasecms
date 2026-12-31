import { headers as getHeaders } from 'next/headers.js'
import { redirect } from 'next/navigation'
import { getNextbase } from 'nextbase'
import React from 'react'

import config from '../../../nextbase.config'
import { Gutter } from '../_components/Gutter'
import { RenderParams } from '../_components/RenderParams'
import classes from './index.module.scss'
import { LoginForm } from './LoginForm'

export default async function Login() {
  const headers = await getHeaders()
  const nextbase = await getNextbase({ config })
  const { user } = await nextbase.auth({ headers })

  if (user) {
    redirect(`/account?message=${encodeURIComponent('You are already logged in.')}`)
  }

  return (
    <Gutter className={classes.login}>
      <RenderParams className={classes.params} />
      <h1>Log in</h1>
      <LoginForm />
    </Gutter>
  )
}
