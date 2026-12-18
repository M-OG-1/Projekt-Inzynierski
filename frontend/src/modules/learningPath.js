import {networkBasicsSection} from './01-podstawy-sieci/modul.js'
import {ipAddressingSection} from './02-adresacja-ip/modul.js'
import {securitySection} from './03-podstawy-bezpieczenstwa/modul.js'
import {secureCommunicationSection} from './07-bezpieczna-komunikacja/modul.js'
import {incidentResponseSection} from './09-reagowanie-na-incydenty/modul.js'

// Numery modułów są niezależne od identyfikatorów API i historii konta.
const path = [
    networkBasicsSection, ipAddressingSection, securitySection,
    's03', 's04', 's05', secureCommunicationSection, 's06', incidentResponseSection
]

export function learningPath(sections) {
    const remote = new Map(sections.map(section => [section.id, section]))
    return path.map((entry, index) => {
        const section = typeof entry === 'string' ? remote.get(entry) : entry
        return {id: section?.id ?? entry, number: String(index + 1).padStart(2, '0'), section}
    })
}
