import styles from './StatsCard.module.css'

type Props = {
  title: string
  value: string
  className?: string
  titleClassName?: string
  valueClassName?: string
}

export function StatsCard({ title, value, className, titleClassName, valueClassName }: Props) {
  return (
    <section className={className}>
      <div className={valueClassName ?? styles.value}>{value}</div>
      <div className={titleClassName ?? styles.title}>{title}</div>
    </section>
  )
}
