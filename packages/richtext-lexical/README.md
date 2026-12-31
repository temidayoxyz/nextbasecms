# Nextbase CMS Lexical Rich Text Editor

Lexical Rich Text Editor for Nextbase CMS.

- [Main Repository](https://example.invalid/nextbase)
- Nextbase CMS Docs

## Installation

```bash
npm install @nextbasecms/richtext-lexical
```

## Usage

```ts
import { buildConfig } from 'nextbase'
import { lexicalEditor } from '@nextbasecms/richtext-lexical'

export default buildConfig({
  editor: lexicalEditor({}),
  // ...rest of config
})
```

More detailed usage can be found in the Nextbase CMS Docs.
