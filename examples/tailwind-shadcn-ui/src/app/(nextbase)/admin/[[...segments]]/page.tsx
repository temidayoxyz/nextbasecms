/* THIS FILE WAS GENERATED AUTOMATICALLY BY NEXTBASE CMS. MODIFY AT YOUR OWN RISK. */
import config from '@nextbase-config'
import { RootPage } from '@nextbasecms/next/views'

type Args = {
  params: {
    segments: string[]
  }
  searchParams: {
    [key: string]: string | string[]
  }
}

const Page = ({ params, searchParams }: Args) => RootPage({ config, params, searchParams })

export default Page
