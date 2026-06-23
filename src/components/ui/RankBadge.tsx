export function RankBadge({ rank, showText = true }: { rank: string, showText?: boolean }) {
  // Map ranks to specific visual configurations (SVG geometric shapes)
  const renderInsignia = () => {
    switch (rank) {
      case 'Midshipman':
      case 'Midshipwoman': // Small anchor or distinct shape
        return (
          <svg width="14" height="14" viewBox="0 0 24 24" className="fill-none stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="5" r="3"></circle>
            <line x1="12" y1="22" x2="12" y2="8"></line>
            <path d="M5 12H2a10 10 0 0 0 20 0h-3"></path>
          </svg>
        )
      case 'ENS': // 1 gold bar
        return (
          <svg width="12" height="16" viewBox="0 0 12 16" className="fill-primary">
            <rect x="2" y="1" width="8" height="14" />
          </svg>
        )
      case 'LT': // 2 gold bars
        return (
          <svg width="18" height="16" viewBox="0 0 18 16" className="fill-primary">
            <rect x="2" y="1" width="5" height="14" />
            <rect x="11" y="1" width="5" height="14" />
          </svg>
        )
      case 'LCDR': // 1 gold star
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" className="fill-primary">
            <polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9" />
          </svg>
        )
      case 'CDR': // 2 gold stars (usually CDR is oak leaf, but let's use geometric stars for this UI)
        return (
          <svg width="24" height="16" viewBox="0 0 40 24" className="fill-primary">
            <polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9" />
            <polygon points="28,2 31,9 38,9 33,14 35,21 28,17 21,21 23,14 18,9 25,9" />
          </svg>
        )
      case 'CAPT': // 1 silver eagle (or 3 stars for UI simplicity)
        return (
          <svg width="32" height="16" viewBox="0 0 56 24" className="fill-foreground">
            <polygon points="12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9" />
            <polygon points="28,2 31,9 38,9 33,14 35,21 28,17 21,21 23,14 18,9 25,9" />
            <polygon points="44,2 47,9 54,9 49,14 51,21 44,17 37,21 39,14 34,9 41,9" />
          </svg>
        )
      default:
        return <div className="w-2 h-2 rounded-full bg-muted-foreground" />
    }
  }

  return (
    <div className={`flex items-center gap-2 ${showText ? 'px-2 py-1 bg-secondary border border-border rounded-sm w-fit' : ''}`}>
      {renderInsignia()}
      {showText && (
        <span className="text-xs font-playfair font-bold tracking-widest text-secondary-foreground uppercase">
          {rank}
        </span>
      )}
    </div>
  )
}
