'use client'
import type { LexicalCommand } from 'lexical'

import { createCommand } from 'lexical'

import type { LinkNextbase } from '../types.js'

export const TOGGLE_LINK_WITH_MODAL_COMMAND: LexicalCommand<LinkNextbase | null> = createCommand(
  'TOGGLE_LINK_WITH_MODAL_COMMAND',
)
