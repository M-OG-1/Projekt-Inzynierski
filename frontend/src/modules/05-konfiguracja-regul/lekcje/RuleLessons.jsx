import AccessScope from './AccessScope.jsx'
import {Chapter, Inspect, Sequence} from '../../wspolne/teoria/Learning.jsx'

import Order from './RuleOrderLab.jsx'
import RuleBuilder from './RuleBuilder.jsx'

function Fields({lesson}) {
    return <Chapter lesson={lesson} topics={[
        ['Punkty końcowe', 'IPv4 i CIDR', 'Adres źródłowy wskazuje nadawcę. Prefiks celu ogranicza grupę odbiorców do podsieci lub pojedynczego hosta.'],
        ['Usługa', 'Protokół i port', 'TCP/443 oraz UDP/443 to dwa różne przepływy. Numer portu nabiera znaczenia razem z protokołem.'],
        ['Decyzja', 'ALLOW lub DENY', 'Dopiero zgodność wszystkich pól uruchamia akcję wpisu. Przy braku zgodności analiza trwa dalej.']
    ]} panels={[<RuleBuilder key="builder"/>]}/>
}

function Exceptions({lesson}) {
    return <Chapter lesson={lesson} topics={[
        ['Wymaganie', 'Cel biznesowy', 'Pracownik potrzebuje portalu i rozwiązywania nazw. Każda z tych potrzeb ma konkretnego odbiorcę.'],
        ['Granica wyjątku', 'Zakres dostępu', 'Sprawdzenie innego hosta i innej usługi pomaga wykryć za szeroką zgodę.'],
        ['Kontrola efektu', 'Oczekiwane a faktyczne', 'Brak wymaganej usługi i nieplanowany dostęp to dwa różne rodzaje błędu.']
    ]} panels={[
        <Inspect key="a" title="Od potrzeby do wpisu" label="Potrzeba" options={[
            ['Portal', '10.10.10.0/24 → 10.10.100.10/32 · TCP/443', 'Pracownicy potrzebują HTTPS na jednym serwerze.'],
            ['DNS', '10.10.10.0/24 → 10.10.100.53/32 · UDP/53 i TCP/53', 'Dwa wpisy obejmują dwa transporty. TCP jest potrzebny m.in. przy ponowieniu zapytania po obciętej odpowiedzi UDP.'],
            ['Goście', 'Brak wyjątku · DENY', 'W tym przykładzie goście nie korzystają z zasobów wewnętrznych.']
        ]}/>,
        <AccessScope key="b"/>,
        <Sequence key="c" title="Jak opisać rozbieżność" steps={[
            ['Objaw', 'Część odpowiedzi DNS nie dociera', 'Zapisz adres klienta, adres właściwego resolvera i transport.'],
            ['Porównanie', 'UDP/53 działa, TCP/53 trafia do DENY', 'Obie próby dotyczą tego samego hosta. Różni je protokół transportowy.'],
            ['Wniosek', 'Brakuje wyjątku dla TCP/53', 'Wróć do tabeli i wybierz trzy wyjątki. Zweryfikuj także izolację gości.']
        ]}/>
    ]}/>
}

export default function Rules({lesson}) {
    const View = {'s04-l01': Fields, 's04-l02': Order, 's04-l03': Exceptions}[lesson.id]
    return <View lesson={lesson}/>
}

