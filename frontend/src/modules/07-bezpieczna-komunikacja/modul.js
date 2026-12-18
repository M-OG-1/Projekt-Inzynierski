export const secureCommunicationSection = {
    id: 'secure-communication',
    title: 'Bezpieczna komunikacja sieciowa',
    learning_goal: 'Ochrona transmisji TLS, certyfikaty, VPN i projektowanie bezpiecznych kanałów komunikacji.',
    lessons: [
        {
            id: 'secure-tls',
            title: 'HTTPS i TLS — ochrona transmisji',
            overview: 'Zrozum, co zabezpiecza TLS i dlaczego szyfrowane połączenie nie oznacza automatycznie bezpiecznej aplikacji.'
        },
        {
            id: 'secure-pki',
            title: 'Certyfikaty, tożsamość serwera i PKI',
            overview: 'Naucz się interpretować certyfikaty, łańcuch zaufania oraz ostrzeżenia przeglądarki.'
        },
        {
            id: 'secure-vpn',
            title: 'VPN i kontrolowany dostęp zdalny',
            overview: 'Porównaj rozwiązania VPN i zaprojektuj dostęp z wykorzystaniem MFA oraz minimalnych uprawnień.'
        },
        {
            id: 'secure-design',
            title: 'Projektowanie i audyt bezpiecznej komunikacji',
            overview: 'Połącz TLS, segmentację, VPN i monitoring w jeden plan ochrony połączeń firmy.'
        },
    ],
}
