import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'

const variants = cva('btn', { variants: { variant: { primary: '', secondary: 'secondary' } }, defaultVariants: { variant: 'primary' } })
export function Button({ asChild, variant, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean
  variant?: 'primary' | 'secondary'
}) {
  const Component = asChild ? Slot : 'button'
  return <Component className={variants({ variant, className })} {...props} />
}
