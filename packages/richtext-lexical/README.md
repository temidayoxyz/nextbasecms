# Nextbase CMS Lexical Rich Text Editor

Lexical Rich Text Editor for Nextbase CMS.

- [Main Repository](https://github.com/payloadcms/payload)
- Nextbase CMS Docs

## Installation

```bash
npm install @payloadcms/richtext-lexical
```

## Usage

```ts
import { buildConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

export default buildConfig({
  editor: lexicalEditor({}),
  // ...rest of config
})
```

More detailed usage can be found in the Nextbase CMS Docs.
