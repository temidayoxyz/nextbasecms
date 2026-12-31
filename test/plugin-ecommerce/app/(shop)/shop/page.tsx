import configPromise, { currenciesConfig } from '@nextbase-config'
import { Cart } from '@/components/Cart.js'
import { getNextbase } from 'nextbase'
import React from 'react'
import { Product } from '@/components/Product.js'
import { CurrencySelector } from '@/components/CurrencySelector.js'
import { Payments } from '@/components/Payments.js'

export const Page = async () => {
  const nextbase = await getNextbase({
    config: configPromise,
  })

  const products = await nextbase.find({
    collection: 'products',
    depth: 2,
    limit: 10,
    overrideAccess: true,
  })

  return (
    <div>
      <h1>Shop Page - {nextbase?.config?.collections?.length} collections</h1>

      {products?.docs?.length > 0 ? (
        <ul>
          {products.docs.map((product) => (
            <li key={product.id}>
              <Product product={product} />
            </li>
          ))}
        </ul>
      ) : (
        <p>No products found.</p>
      )}

      <Cart />

      <CurrencySelector currenciesConfig={currenciesConfig} />

      <Payments currenciesConfig={currenciesConfig} />
    </div>
  )
}

export default Page
