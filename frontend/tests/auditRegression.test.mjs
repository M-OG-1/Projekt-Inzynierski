import test from 'node:test'
import assert from 'node:assert/strict'
import {learningPath} from '../src/modules/learningPath.js'
import {plans} from '../src/modules/02-adresacja-ip/lekcje/02-podsieci/subnetPlan.js'
import {getIPv4Subnet, parseIPv4} from '../src/modules/02-adresacja-ip/wspolne/ipv4.js'
import {expandIPv6, getIPv6Steps} from '../src/modules/02-adresacja-ip/wspolne/ipv6.js'
import {examples, initialRule, inspectRule} from '../src/modules/05-konfiguracja-regul/lekcje/ruleModel.js'
import {sourceKey} from '../src/modules/wspolne/teoria/sourceKey.js'

test('katalogi administratora i ucznia mają wspólną kolejność i lokalne zastępstwa', () => {
    const remote = ['s06','s05','s04','s03','s02','s01'].map(id => ({id}))
    const path = learningPath(remote)
    assert.deepEqual(path.map(row => row.id), ['podstawy-sieci','s02','security-basics','s03','s04','s05','secure-communication','s06','incident-response'])
    assert.equal(path[1].section.lessons.length, 5)
    assert.equal(path[7].section, remote[0])
    assert.equal(learningPath([]).filter(row => row.section).length, 5)
})

test('cztery przydziały VLSM pozostawiają 140 adresów', () => {
    assert.deepEqual(plans.VLSM.allocations.map(a => a.hosts), [50,25,10,2])
    assert.deepEqual(plans.VLSM.allocations.map(a => a.size), [64,32,16,4])
    assert.equal(plans.VLSM.free, 140)
    assert.equal(plans.FLSM.free, 0)
})

test('dla /30, /31 i /32 zakres nie wychodzi poza blok', () => {
    const ip = parseIPv4('192.168.10.10')
    for (const [prefix, first, last, end] of [[30,9,10,11],[31,10,11,null],[32,10,10,null]]) {
        const subnet = getIPv4Subnet(ip, prefix)
        assert.equal(subnet.firstHost, '192.168.10.' + first)
        assert.equal(subnet.lastHost, '192.168.10.' + last)
        assert.equal(subnet.broadcast, end && '192.168.10.' + end)
    }
    for (const edge of ['0.0.0.0','255.255.255.255']) {
        const subnet = getIPv4Subnet(parseIPv4(edge), 32)
        assert.equal(subnet.firstHost, edge)
        assert.equal(subnet.lastHost, edge)
    }
})

test('IPv6 skraca pierwszą z równie długich serii zer', () => {
    assert.equal(getIPv6Steps(expandIPv6('2001:0:0:1:0:0:2:3')).values.at(-1), '2001::1:0:0:2:3')
    assert.equal(expandIPv6('1::2::3'), null)
})

test('jawne i domyślne DENY mają różne źródła decyzji', () => {
    const deny = {...initialRule, action:'DENY'}
    assert.equal(inspectRule(deny, examples[0]).matched, true)
    assert.equal(inspectRule(deny, examples[1]).matched, false)
    assert.ok(examples.every(p => !inspectRule(deny,p).allow))
    assert.ok(inspectRule(initialRule, examples[0]).allow)
})

test('próbki UDP i ICMP oraz dowolny protokół', () => {
    for (const protocol of ['UDP','ICMP']) {
        const packet = examples.find(p => p.protocol === protocol)
        const result = inspectRule({...initialRule,protocol,port:'53'}, packet)
        assert.ok(result.allow)
        assert.equal(result.hasPort,protocol === 'UDP')
        assert.equal(inspectRule(initialRule,packet).matched,false)
    }
    assert.ok(inspectRule({...initialRule,protocol:'ANY'},examples.at(-1)).allow)
})

test('identyfikatory źródeł odróżniają dokumenty od zwykłego tekstu', () => {
    assert.equal(sourceKey('RFC 9293'), '9293')
    assert.equal(sourceKey('NIST SP 800-41'), 'firewallPolicy')
    assert.equal(sourceKey('Załącznik do lekcji'), undefined)
})

