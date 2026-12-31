/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */

import { LLMInstructionsMenuItem as LLMInstructionsMenuItem_3817bf644402e67bfe6577f60ef982de } from '@nextbasecms/ui'
import { LLMInstructionsDescription as LLMInstructionsDescription_3817bf644402e67bfe6577f60ef982de } from '@nextbasecms/ui'
import { RscEntryLexicalCell as RscEntryLexicalCell_44fe37237e0ebf4470c9990d8cb7b07e } from '@nextbasecms/richtext-lexical/rsc'
import { RscEntryLexicalField as RscEntryLexicalField_44fe37237e0ebf4470c9990d8cb7b07e } from '@nextbasecms/richtext-lexical/rsc'
import { LexicalDiffComponent as LexicalDiffComponent_44fe37237e0ebf4470c9990d8cb7b07e } from '@nextbasecms/richtext-lexical/rsc'
import { InlineToolbarFeatureClient as InlineToolbarFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { FixedToolbarFeatureClient as FixedToolbarFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { OrderedListFeatureClient as OrderedListFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { UnorderedListFeatureClient as UnorderedListFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { StrikethroughFeatureClient as StrikethroughFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { BoldFeatureClient as BoldFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { ItalicFeatureClient as ItalicFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { HeadingFeatureClient as HeadingFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { ParagraphFeatureClient as ParagraphFeatureClient_e70f5e05f09f93e00b997edb1ef0c864 } from '@nextbasecms/richtext-lexical/client'
import { LLMInstructionsCell as LLMInstructionsCell_ab83ff7e88da8d3530831f296ec4756a } from '@nextbasecms/ui/rsc'
import { WelcomeWidget as WelcomeWidget_ab83ff7e88da8d3530831f296ec4756a } from '@nextbasecms/ui/rsc'
import { CollectionCards as CollectionCards_ab83ff7e88da8d3530831f296ec4756a } from '@nextbasecms/ui/rsc'
import { CollectionQueryWidget as CollectionQueryWidget_ab83ff7e88da8d3530831f296ec4756a } from '@nextbasecms/ui/rsc'
import { QueryPresetsWhereField as QueryPresetsWhereField_3817bf644402e67bfe6577f60ef982de } from '@nextbasecms/ui'
import { CollectionQuerySortField as CollectionQuerySortField_3817bf644402e67bfe6577f60ef982de } from '@nextbasecms/ui'
import { ActivityWidget as ActivityWidget_ab83ff7e88da8d3530831f296ec4756a } from '@nextbasecms/ui/rsc'
import { CollectionFilter as CollectionFilter_3817bf644402e67bfe6577f60ef982de } from '@nextbasecms/ui'
import { UploadDropzoneWidget as UploadDropzoneWidget_ab83ff7e88da8d3530831f296ec4756a } from '@nextbasecms/ui/rsc'
import { UploadDropzoneCollectionsField as UploadDropzoneCollectionsField_3817bf644402e67bfe6577f60ef982de } from '@nextbasecms/ui'
import { R2ClientUploadHandler as R2ClientUploadHandler_85cc02ed84006fcc91d3aff39dda669d } from '@nextbasecms/storage-r2/client'

/** @type import('nextbase').ImportMap */
export const importMap = {
  '@nextbasecms/ui#LLMInstructionsMenuItem':
    LLMInstructionsMenuItem_3817bf644402e67bfe6577f60ef982de,
  '@nextbasecms/ui#LLMInstructionsDescription':
    LLMInstructionsDescription_3817bf644402e67bfe6577f60ef982de,
  '@nextbasecms/richtext-lexical/rsc#RscEntryLexicalCell':
    RscEntryLexicalCell_44fe37237e0ebf4470c9990d8cb7b07e,
  '@nextbasecms/richtext-lexical/rsc#RscEntryLexicalField':
    RscEntryLexicalField_44fe37237e0ebf4470c9990d8cb7b07e,
  '@nextbasecms/richtext-lexical/rsc#LexicalDiffComponent':
    LexicalDiffComponent_44fe37237e0ebf4470c9990d8cb7b07e,
  '@nextbasecms/richtext-lexical/client#InlineToolbarFeatureClient':
    InlineToolbarFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/richtext-lexical/client#FixedToolbarFeatureClient':
    FixedToolbarFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/richtext-lexical/client#OrderedListFeatureClient':
    OrderedListFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/richtext-lexical/client#UnorderedListFeatureClient':
    UnorderedListFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/richtext-lexical/client#StrikethroughFeatureClient':
    StrikethroughFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/richtext-lexical/client#BoldFeatureClient':
    BoldFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/richtext-lexical/client#ItalicFeatureClient':
    ItalicFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/richtext-lexical/client#HeadingFeatureClient':
    HeadingFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/richtext-lexical/client#ParagraphFeatureClient':
    ParagraphFeatureClient_e70f5e05f09f93e00b997edb1ef0c864,
  '@nextbasecms/ui/rsc#LLMInstructionsCell': LLMInstructionsCell_ab83ff7e88da8d3530831f296ec4756a,
  '@nextbasecms/ui/rsc#WelcomeWidget': WelcomeWidget_ab83ff7e88da8d3530831f296ec4756a,
  '@nextbasecms/ui/rsc#CollectionCards': CollectionCards_ab83ff7e88da8d3530831f296ec4756a,
  '@nextbasecms/ui/rsc#CollectionQueryWidget':
    CollectionQueryWidget_ab83ff7e88da8d3530831f296ec4756a,
  '@nextbasecms/ui#QueryPresetsWhereField': QueryPresetsWhereField_3817bf644402e67bfe6577f60ef982de,
  '@nextbasecms/ui#CollectionQuerySortField':
    CollectionQuerySortField_3817bf644402e67bfe6577f60ef982de,
  '@nextbasecms/ui/rsc#ActivityWidget': ActivityWidget_ab83ff7e88da8d3530831f296ec4756a,
  '@nextbasecms/ui#CollectionFilter': CollectionFilter_3817bf644402e67bfe6577f60ef982de,
  '@nextbasecms/ui/rsc#UploadDropzoneWidget': UploadDropzoneWidget_ab83ff7e88da8d3530831f296ec4756a,
  '@nextbasecms/ui#UploadDropzoneCollectionsField':
    UploadDropzoneCollectionsField_3817bf644402e67bfe6577f60ef982de,
  '@nextbasecms/storage-r2/client#R2ClientUploadHandler':
    R2ClientUploadHandler_85cc02ed84006fcc91d3aff39dda669d,
}
