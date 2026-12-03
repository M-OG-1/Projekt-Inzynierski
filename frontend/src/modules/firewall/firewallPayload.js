/**
 * Mapuje płaskie klucze formularzy (np. flows.A.protocol) do JSON zagnieżdżonego.
 * Wyjątek: po "classification." występuje adres IPv4 z kropkami i ma pozostać
 * JEDNYM kluczem obiektu, żeby zachować zgodność ze starszą sekcją 01.
 */
export function serializeFirewallAnswers(answers) {
  const payload = Object.create(null)
  for (const [key, value] of Object.entries(answers)) {
    const path = key.startsWith('classification.')
      ? ['classification', key.slice('classification.'.length)]
      : key.split('.')
    let current = payload
    for (let i = 0; i < path.length - 1; i += 1) {
      const segment = path[i]
      if (!Object.prototype.hasOwnProperty.call(current, segment)) current[segment] = Object.create(null)
      current = current[segment]
    }
    current[path[path.length - 1]] = value
  }
  return payload
}
