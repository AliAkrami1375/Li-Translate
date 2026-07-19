export function usePlayer() {
  const currentMs = useState('player-current', () => 0)
  const playing = useState('player-playing', () => false)
  const rate = useState('player-rate', () => 1)
  const volume = useState('player-volume', () => 1)
  const seekToken = useState('player-seek', () => ({ ms: 0, n: 0 }))
  const playToken = useState('player-toggle', () => ({ play: false, n: 0 }))

  function seek(ms: number) {
    seekToken.value = { ms: Math.max(0, ms), n: seekToken.value.n + 1 }
  }
  function requestPlay(play: boolean) {
    playToken.value = { play, n: playToken.value.n + 1 }
  }

  return { currentMs, playing, rate, volume, seekToken, playToken, seek, requestPlay }
}
