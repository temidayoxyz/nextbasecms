'use client'
import type { GroupFieldClientProps } from 'nextbase'
import type React from 'react'

import { RichTextViewProvider } from '@nextbasecms/richtext-lexical/client'
import { GroupField } from '@nextbasecms/ui'

/**
 * Custom group field component that forces currentView="default" with inheritable={true}.
 *
 * Tests that explicit currentView inheritance works even when the value is "default".
 * The hasExplicitCurrentView flag should be true, hiding the ViewSelector in nested fields.
 */
export const ViewProviderDefaultWrapper: React.FC<GroupFieldClientProps> = (props) => {
  return (
    <RichTextViewProvider currentView="default" inheritable={true}>
      <GroupField {...props} />
    </RichTextViewProvider>
  )
}
