import {securitySection} from '../src/modules/03-podstawy-bezpieczenstwa/modul.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {networkBasicsSection} from '../src/modules/01-podstawy-sieci/modul.js'
import {ipAddressingSection} from '../src/modules/02-adresacja-ip/modul.js'
import {secureCommunicationSection} from '../src/modules/07-bezpieczna-komunikacja/modul.js'
import {incidentResponseSection} from '../src/modules/09-reagowanie-na-incydenty/modul.js'

const sections = [networkBasicsSection, ipAddressingSection, securitySection, secureCommunicationSection, incidentResponseSection]

test('moduły lokalne zawierają tylko lekcje z unikalnymi identyfikatorami', () => {
    const ids = new Set()
    for (const section of sections) {
        assert.ok(section.lessons.length > 0)
        assert.equal(section.exercises, undefined)
        for (const lesson of section.lessons) {
            assert.ok(lesson.title && lesson.id)
            assert.ok(!ids.has(lesson.id))
            ids.add(lesson.id)
        }
    }
})
