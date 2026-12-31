import React from 'react'

export const BeforeLogin: React.FC = () => {
  if (process.env.NEXTBASE_PUBLIC_SEED === 'true') {
    return (
      <p>
        {'Log in with the email '}
        <strong>demo@nextbasecms.com</strong>
        {' and the password '}
        <strong>demo</strong>.
      </p>
    )
  }
  return null
}
