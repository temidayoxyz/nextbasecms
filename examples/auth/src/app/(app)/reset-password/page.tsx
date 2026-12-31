import { headers as getHeaders } from 'next/headers.js'
import { redirect } from 'next/navigation'
import { getNextbase } from 'nextbase'
import React from 'react'

import config from '../../../nextbase.config'
import { Gutter } from '../_components/Gutter'
import classes from './index.module.scss'
import { ResetPasswordForm } from './ResetPasswordForm'

export default async function ResetPassword() {
  const headers = await getHeaders()
  const nextbase = await getNextbase({ config })
  const { user } = await nextbase.auth({ headers })

  if (user) {
    redirect(`/account?message=${encodeURIComponent('Cannot reset password while logged in.')}`)
  }

  return (
    <Gutter className={classes.resetPassword}>
      <h1>Reset Password</h1>
      <p>Please enter a new password below.</p>
      <ResetPasswordForm />
    </Gutter>
  )
}
