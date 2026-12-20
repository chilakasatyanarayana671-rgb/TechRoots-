import { BookOpen, CircleCheck, Clock, Circle, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function Logo({ size = 48 }: { size?: number }) {
  return (
    <img
      className="brand-logo"
      src="/brand.png"
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  )
}

export function Banner({
  title,
  icon: Icon,
  children,
  kicker,
}: {
  title: string
  icon: LucideIcon
  children?: ReactNode
  kicker?: string
}) {
  return (
    <div className="tr-banner">
      <div>
        {kicker && <b>{kicker}</b>}
        <h1>{title}</h1>
        {children}
      </div>
      <div className="tr-symbol" aria-hidden="true">
        <Icon strokeWidth={1.45} />
      </div>
    </div>
  )
}

export function Metrics({
  total,
  done,
  started,
  te,
}: {
  total: number
  done: number
  started: number
  te: boolean
}) {
  const icons = [BookOpen, CircleCheck, Clock, Circle]
  const labels = te
    ? ['మొత్తం అంశాలు', 'పూర్తయినవి', 'కొనసాగుతున్నవి', 'ప్రారంభించనివి']
    : ['Total topics', 'Completed', 'In progress', 'Not started']
  return (
    <div className="tr-metrics">
      {icons.map((Icon, i) => (
        <article key={i}>
          <Icon />
          <strong>{[total, done, started, total - done - started][i]}</strong>
          <span>{labels[i]}</span>
        </article>
      ))}
    </div>
  )
}
