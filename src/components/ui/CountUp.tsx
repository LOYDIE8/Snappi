'use client'

import { useEffect, useState } from 'react'
import { animate } from 'framer-motion'

export function CountUp({ to, duration = 1.5 }: { to: number, duration?: number }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const controls = animate(0, to, {
      duration: duration,
      ease: "easeOut",
      onUpdate(value) {
        setCount(Math.round(value))
      }
    })

    return () => controls.stop()
  }, [to, duration])

  return <span>{count}</span>
}
