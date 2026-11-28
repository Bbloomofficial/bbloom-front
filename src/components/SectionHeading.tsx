import type { ReactNode } from 'react'

export default function SectionHeading({
  title,
  description,
  align = 'center',
}: {
  title: ReactNode
  description?: ReactNode
  align?: 'center' | 'left'
}) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <h2 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl lg:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-sm leading-relaxed text-ink-600 sm:text-base">{description}</p>
      )}
    </div>
  )
}
