import { useEffect, useState } from 'react'

type Props = { text: string; speed?: number; instant?: boolean; onDone?: () => void; className?: string }

export default function Typewriter({ text, speed = 18, instant = false, onDone, className = '' }: Props) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (instant) {
      onDone?.()
      return
    }
    let i = 0
    const id = window.setInterval(() => {
      i += text[i] === '\n' ? 1 : 1
      setCount(i)
      if (i >= text.length) {
        window.clearInterval(id)
        onDone?.()
      }
    }, text[i] === '.' ? speed * 6 : speed)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed, instant])

  const shown = instant ? text.length : count
  return <p className={`whitespace-pre-wrap ${shown < text.length ? 'caret' : ''} ${className}`}>{text.slice(0, shown)}</p>
}
