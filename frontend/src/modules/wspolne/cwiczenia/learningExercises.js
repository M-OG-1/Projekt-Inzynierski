// Zadania dla bieżącej ścieżki React. Nie mieszamy starych s01/s02
// z nową teorią podstaw sieci i adresacji.
const foundation = {
    'podstawy-sieci': [
        ['foundation-01-01', 'Model OSI i TCP/IP — analiza komunikacji', 'podstawowy', ['podstawy-osi-tcp-ip']],
        ['foundation-01-02', 'Topologie i punkty awarii', 'średni', ['podstawy-topologie']],
        ['foundation-01-03', 'Hub, switch i router — dobór urządzenia', 'średni', ['podstawy-urzadzenia']],
        ['foundation-01-04', 'Ethernet, VLAN i diagnostyka ramki', 'zaawansowany', ['podstawy-ethernet']],
    ],
    s02: [
        ['foundation-02-01', 'Adres IPv4 i maska CIDR', 'podstawowy', ['adresacja-ipv4']],
        ['foundation-02-02', 'FLSM i VLSM — przydzielanie podsieci', 'średni', ['adresacja-podsieci']],
        ['foundation-02-03', 'IPv6 — zapis i rodzaje adresów', 'średni', ['adresacja-ipv6']],
        ['foundation-02-04', 'TCP, UDP, ARP i ICMP', 'średni', ['adresacja-protokoly']],
        ['foundation-02-05', 'DHCP, DNS i NAT/PAT', 'zaawansowany', ['adresacja-lab']],
    ],
    'security-basics': [
        ['foundation-03-01', 'Triada CIA i ciągłość działania', 'podstawowy', ['security-cia']],
        ['foundation-03-02', 'Zagrożenia, podatności i analiza ryzyka', 'średni', ['security-risk']],
        ['foundation-03-03', 'Tożsamość i minimalne uprawnienia', 'zaawansowany', ['security-access']],
    ],
    'secure-communication': [
        ['secure-07-01', 'Bezpieczne połączenie HTTPS', 'podstawowy', ['secure-tls', 'secure-pki']],
        ['secure-07-02', 'Certyfikaty i bezpieczny dostęp zdalny', 'średni', ['secure-pki', 'secure-vpn']],
        ['secure-07-03', 'Audyt komunikacji w sieci firmy', 'zaawansowany', ['secure-tls', 'secure-pki', 'secure-vpn', 'secure-design']],
    ],
    'incident-response': [
        ['incident-09-01', 'Rozpoznawanie i klasyfikacja incydentów', 'podstawowy', ['incident-detection']],
        ['incident-09-02', 'Ograniczanie skutków i zabezpieczenie dowodów', 'średni', ['incident-detection', 'incident-containment', 'incident-recovery']],
        ['incident-09-03', 'Odtworzenie usług i raport po incydencie', 'zaawansowany', ['incident-detection', 'incident-containment', 'incident-recovery', 'incident-report']],
    ],
}

// Sekcje firewall pochodzą z API, więc podpinamy zadania zgodne
// z tymi samymi identyfikatorami, które zna serwer.
const firewallSections = new Set(['s03', 's04', 's05', 's06'])

export function exercisesFor(section) {
    const local = foundation[section.id]
    if (local) {
        return local.map(([id, title, difficulty, prerequisites]) => ({
            id, title, difficulty, prerequisites, source: 'training', type: 'exercise',
        }))
    }
    if (!firewallSections.has(section.id)) return []
    const lessons = section.lessons ?? []
    return (section.exercises ?? [])
        .filter(item => !item.implementation_status || item.implementation_status === 'ready')
        .map((item, index) => ({
            ...item,
            prerequisites: item.lesson_ids?.length ? item.lesson_ids :
                lessons.slice(0, Math.min(index + 1, lessons.length)).map(lesson => lesson.id),
            source: 'firewall', type: 'exercise',
        }))
}

export function exerciseEndpoint(exercise) {
    const base = exercise.source === 'firewall'
        ? '/api/modules/firewall/exercises/'
        : '/api/modules/security-training/exercises/'
    return base + encodeURIComponent(exercise.id)
}
