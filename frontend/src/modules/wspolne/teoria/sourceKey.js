const sources=[
    ['NIST SP 800-41','firewallPolicy'],['NIST SP 800-207','zero'],['NIST SP 800-92','logs'],
    ['NIST SP 800-53','leastPrivilege'],['Netfilter','conntrack'],
    ['NIST SP 800-115','testing'],['CIS Controls','cis12'],['Dokumentacja nftables','nft']
]
export function sourceKey(text){
    return text.match(/^RFC (\d+)/)?.[1] ?? sources.find(([prefix])=>text.startsWith(prefix))?.[1]
}
