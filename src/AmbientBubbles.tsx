const bubbles = [
  [4, 5, 18], [91, 7, 25], [15, 12, 8], [96, 16, 10], [5, 23, 12], [86, 21, 9],
  [12, 29, 21], [94, 32, 18], [3, 38, 8], [83, 40, 13], [8, 46, 16], [97, 48, 7],
  [17, 53, 9], [90, 56, 24], [4, 61, 20], [95, 65, 11], [12, 69, 10], [85, 73, 15],
  [3, 79, 9], [93, 80, 22], [16, 86, 17], [97, 90, 8], [6, 94, 23], [87, 96, 11],
]

export function AmbientBubbles() {
  return <div className="ambient-bubbles" aria-hidden="true">
    {bubbles.map(([x, y, size], index) => <span key={index} style={{
      left: `${x}%`, top: `${y}%`, width: size, height: size,
      animationDelay: `${-(index % 7) * 1.4}s`, animationDuration: `${9 + index % 5}s`,
    }}/>) }
  </div>
}
