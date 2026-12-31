import { Banner as NextbaseBanner } from '@nextbasecms/ui'

export function Banner(props: {
  children?: React.ReactNode
  className?: string
  description?: string
  message?: string
}) {
  const { children, className, description, message } = props
  return (
    <NextbaseBanner className={className} type="success">
      {children || message || description || 'A custom banner component'}
    </NextbaseBanner>
  )
}
