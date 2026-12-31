import type { Config } from 'nextbase'

// Calling nextbase.update() with publishSpecificLocale and no locale prop
const result1 = await nextbase.update({
  collection: 'posts',
  id: '123',
  data: { _status: 'published' },
  publishSpecificLocale: 'en',
})

// Calling nextbase.updateGlobal() with publishSpecificLocale and no locale prop
const result2 = await nextbase.updateGlobal({
  slug: 'settings',
  data: { _status: 'published' },
  publishSpecificLocale: req.locale,
})
