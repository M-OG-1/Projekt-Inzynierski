import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPacketTrace} from '../src/modules/symulacja-sieci/packetTrace.js'

const container = {left:20, top:15, width:800, height:600}
const source = {left:100, top:200, width:80, height:40}
const firewall = {left:350, top:80, width:100, height:60}
const destination = {left:640, top:280, width:100, height:40}

test('ALLOW: pakiet jest wizualizowany przez firewall do celu', () => {
    const route = buildPacketTrace(container, source, firewall, destination, 'ALLOW')
    assert.equal(route.allowed, true)
    assert.equal(route.entering, 'M 120 205 L 380 95')
    assert.equal(route.exiting, 'M 380 95 L 670 285')
    assert.equal(route.travel, 'M 120 205 L 380 95 L 670 285')
})

test('DENY: animacja zatrzymuje się na firewallu, nie u celu', () => {
    const route = buildPacketTrace(container, source, firewall, destination, 'DENY')
    assert.equal(route.allowed, false)
    assert.equal(route.travel, route.entering)
    assert.ok(!route.travel.includes('670 285'))
})

test('odrzuca niekompletne wejście i nieznaną decyzję', () => {
    assert.equal(buildPacketTrace(container, null, firewall, destination, 'ALLOW'), null)
    assert.equal(buildPacketTrace(container, source, firewall, destination, 'DROP'), null)
})
