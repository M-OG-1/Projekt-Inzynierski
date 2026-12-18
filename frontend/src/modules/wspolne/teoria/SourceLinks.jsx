import {ExternalLink} from 'lucide-react'

const references = {
    nft: ['Reguły · nftables','https://netfilter.org/projects/nftables/manpage.html'],
    cis12: ['Infrastruktura · CIS 12','https://cas.docs.cisecurity.org/en/latest/source/Controls12/'],
    logs: ['Dzienniki · NIST SP 800-92','https://csrc.nist.gov/pubs/sp/800/92/final'],
    testing: ['Weryfikacja · NIST SP 800-115','https://csrc.nist.gov/pubs/sp/800/115/final'],
    firewallPolicy: ['Polityka zapory · NIST SP 800-41','https://csrc.nist.gov/pubs/sp/800/41/r1/final'],
    leastPrivilege: ['AC-6 · NIST SP 800-53','https://csrc.nist.gov/pubs/sp/800/53/r5/final'],
    conntrack: ['Conntrack · Netfilter','https://conntrack-tools.netfilter.org/manual.html'],
    continuity: ['Ciągłość działania · NIST SP 800-34','https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final'],
    rbac: ['Kontrola dostępu RBAC · NIST', 'https://csrc.nist.gov/glossary/term/role_based_access_control'],
    abac: ['Kontrola dostępu ABAC · NIST SP 800-162','https://csrc.nist.gov/pubs/sp/800/162/upd2/final'],
    ethernet: ['Ethernet · IEEE 802.3','https://www.ieee802.org/3/'],
    ddos: ['DDoS · Cloudflare','https://www.cloudflare.com/learning/ddos/what-is-a-ddos-attack/'],
    osi: ['Model OSI · Cloudflare','https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/'],
    topology: ['Topologie sieci · Cisco','https://www.cisco.com/site/us/en/learn/topics/networking/what-is-network-topology.html'],
    ieee: ['Mosty i VLAN · IEEE 802.1','https://1.ieee802.org/'],
    ports: ['Rejestr portów · IANA','https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml'],
    csf: ['NIST CSF 2.0','https://www.nist.gov/publications/nist-cybersecurity-framework-csf-20'],
    risk: ['Ocena ryzyka · NIST SP 800-30','https://csrc.nist.gov/pubs/sp/800/30/r1/final'],
    controls: ['Zabezpieczenia · NIST SP 800-53','https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final'],
    zero: ['Zero Trust · NIST SP 800-207','https://csrc.nist.gov/pubs/sp/800/207/final'],
    auth: ['Uwierzytelnianie · NIST SP 800-63B','https://pages.nist.gov/800-63-4/sp800-63b.html'],
    ir: ['Reagowanie na incydenty · NIST SP 800-61 Rev. 3','https://csrc.nist.gov/pubs/sp/800/61/r3/final']
}

export function SourceLinks({refs}) {
    return <div className="nt-links">{refs.map(key=>{
    if (!Object.hasOwn(references, key) && !/^\d+$/.test(key)) return <span key={key}>{key}</span>
    const [name,url]=references[key] ?? ['RFC '+key,'https://www.rfc-editor.org/rfc/rfc'+key+'.html']
    return <a key={key} href={url} target="_blank" rel="noopener noreferrer">{name}<ExternalLink size={14}/></a>
})}</div>
}
