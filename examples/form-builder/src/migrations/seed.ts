import type { MigrateUpArgs } from '@nextbasecms/db-mongodb'

import { home } from '../seed/home'

import { advanced } from '../seed/advanced'
import { advancedForm } from '../seed/advancedForm'
import { basicForm } from '../seed/basicForm'
import { contact } from '../seed/contact'
import { contactForm } from '../seed/contactForm'
import { signUp } from '../seed/signUp'
import { signUpForm } from '../seed/signUpForm'

export async function up({ nextbase }: MigrateUpArgs): Promise<void> {
  await nextbase.create({
    collection: 'users',
    data: {
      email: 'demo@nextbasecms.com',
      password: 'demo',
    },
    overrideAccess: true,
  })

  const basicFormJSON = JSON.parse(JSON.stringify(basicForm))

  const { id: basicFormID } = await nextbase.create({
    collection: 'forms',
    data: basicFormJSON,
    overrideAccess: true,
  })

  const contactFormJSON = JSON.parse(JSON.stringify(contactForm))

  const { id: contactFormID } = await nextbase.create({
    collection: 'forms',
    data: contactFormJSON,
    overrideAccess: true,
  })

  const advancedFormJSON = JSON.parse(JSON.stringify(advancedForm))

  const { id: advancedFormID } = await nextbase.create({
    collection: 'forms',
    data: advancedFormJSON,
    overrideAccess: true,
  })

  const signUpFormJSON = JSON.parse(JSON.stringify(signUpForm))

  const { id: signUpFormID } = await nextbase.create({
    collection: 'forms',
    data: signUpFormJSON,
    overrideAccess: true,
  })

  const homePageJSON = JSON.parse(
    JSON.stringify(home).replace(/\{\{BASIC_FORM_ID\}\}/g, basicFormID.toString()),
  )

  const contactPageJSON = JSON.parse(
    JSON.stringify(contact).replace(/\{\{CONTACT_FORM_ID\}\}/g, contactFormID.toString()),
  )

  const advancedPageJSON = JSON.parse(
    JSON.stringify(advanced).replace(/\{\{ADVANCED_FORM_ID\}\}/g, advancedFormID.toString()),
  )

  const signupPageJSON = JSON.parse(
    JSON.stringify(signUp).replace(/\{\{SIGNUP_FORM_ID\}\}/g, signUpFormID.toString()),
  )

  await nextbase.create({
    collection: 'pages',
    data: homePageJSON,
    overrideAccess: true,
  })

  const { id: contactPageID } = await nextbase.create({
    collection: 'pages',
    data: contactPageJSON,
    overrideAccess: true,
  })

  const { id: advancedPageID } = await nextbase.create({
    collection: 'pages',
    data: advancedPageJSON,
    overrideAccess: true,
  })

  const { id: signupPageID } = await nextbase.create({
    collection: 'pages',
    data: signupPageJSON,
    overrideAccess: true,
  })

  await nextbase.updateGlobal({
    slug: 'main-menu',
    data: {
      navItems: [
        {
          link: {
            type: 'reference',
            label: 'Contact Form',
            reference: {
              relationTo: 'pages',
              value: contactPageID,
            },
          },
        },
        {
          link: {
            type: 'reference',
            label: 'Advanced Form',
            reference: {
              relationTo: 'pages',
              value: advancedPageID,
            },
          },
        },
        {
          link: {
            type: 'reference',
            label: 'Signup Form',
            reference: {
              relationTo: 'pages',
              value: signupPageID,
            },
          },
        },
      ],
    },
    overrideAccess: true,
  })
}
