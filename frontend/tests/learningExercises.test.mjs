import test from 'node:test'
import assert from 'node:assert/strict'
import {exercisesFor, exerciseEndpoint} from '../src/modules/wspolne/cwiczenia/learningExercises.js'
import {nestedPayload} from '../src/modules/wspolne/cwiczenia/exerciseUtils.js'

const mods = [
    ['podstawy-sieci', 4], ['s02', 5], ['security-basics', 3],
    ['secure-communication', 3], ['incident-response', 3],
]

test('nowe kursy 01–03, 07 i 09 mają zadania z linkami do teorii', () => {
    for (const [id, count] of mods) {
        const tasks = exercisesFor({id, lessons: []})
        assert.equal(tasks.length, count, id)
        for (const task of tasks) {
            assert.equal(task.source, 'training')
            assert.ok(task.prerequisites.length > 0)
            assert.match(exerciseEndpoint(task), /security-training\/exercises\//)
        }
    }
})

test('firewall używa oryginalnego katalogu z API i bez przemianowania identyfikatorów', () => {
    const section = {id:'s04', lessons:[{id:'s04-l01'}], exercises:[
        {id:'s04-e01', title:'Zablokuj jeden host', implementation_status:'ready'},
        {id:'s04-e02', title:'Napraw kolejność reguł', implementation_status:'planned'},
    ]}
    const tasks = exercisesFor(section)
    assert.deepEqual(tasks.map(t => t.id), ['s04-e01'])
    assert.equal(tasks[0].source, 'firewall')
    assert.match(exerciseEndpoint(tasks[0]), /firewall\/exercises\/s04-e01/)
})

test('pola formularza reguł tworzą poprawne zagnieżdżone JSON', () => {
    assert.deepEqual(nestedPayload({'rule.source':'10.0.0.0/24','rule.destination_port':'443',default_action:'DENY'}), {
        rule:{source:'10.0.0.0/24',destination_port:'443'},default_action:'DENY',
    })
})
