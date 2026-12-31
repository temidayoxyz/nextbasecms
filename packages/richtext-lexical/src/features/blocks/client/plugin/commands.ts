'use client'
import type { LexicalCommand } from 'lexical'

import { createCommand } from 'lexical'

import type { InsertBlockNextbase } from './index.js'

export const INSERT_BLOCK_COMMAND: LexicalCommand<InsertBlockNextbase> =
  createCommand('INSERT_BLOCK_COMMAND')

export const INSERT_INLINE_BLOCK_COMMAND: LexicalCommand<Partial<InsertBlockNextbase>> =
  createCommand('INSERT_INLINE_BLOCK_COMMAND')
