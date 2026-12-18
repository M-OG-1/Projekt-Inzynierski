import test from 'node:test'
import assert from 'node:assert/strict'
import {exercisesFor} from '../src/modules/wspolne/cwiczenia/learningExercises.js'
import {networkBasicsSection} from '../src/modules/01-podstawy-sieci/modul.js'
import {ipAddressingSection} from '../src/modules/02-adresacja-ip/modul.js'
import {securitySection} from '../src/modules/03-podstawy-bezpieczenstwa/modul.js'
import {secureCommunicationSection} from '../src/modules/07-bezpieczna-komunikacja/modul.js'
import {incidentResponseSection} from '../src/modules/09-reagowanie-na-incydenty/modul.js'

const sections = [networkBasicsSection, ipAddressingSection, securitySection, secureCommunicationSection, incidentResponseSection]

test('każde ćwiczenie 01–03 i 07/09 odsyła do istniejących lekcji', () => {
    let total = 0
    for (const section of sections) {
        const lessonIds = new Set(section.lessons.map(l => l.id))
        for (const exercise of exercisesFor(section)) {
            total++
            assert.ok(exercise.prerequisites.length, exercise.id)
            for (const id of exercise.prerequisites) assert.ok(lessonIds.has(id), `${exercise.id}: brak ${id}`)
        }
    }
    assert.equal(total, 18)
})

test('scenariusz incydentu odsyła także do izolacji zasobu', () => {
    const exercises = exercisesFor(incidentResponseSection)
    const critical = exercises.find(e => e.id === 'incident-09-03')
    assert.ok(critical.prerequisites.includes('incident-containment'))
    assert.ok(critical.prerequisites.includes('incident-recovery'))
    assert.ok(critical.prerequisites.includes('incident-report'))
})

test('audyt TLS/VPN wskazuje również teorię certyfikatów', () => {
    const critical = exercisesFor(secureCommunicationSection).find(e => e.id === 'secure-07-03')
    assert.ok(critical.prerequisites.includes('secure-pki'))
    assert.ok(critical.prerequisites.includes('secure-tls'))
})
