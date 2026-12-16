window.DIAGRAMS = window.DIAGRAMS || {};
window.DIAGRAMS.windows_hybrid = {
 1:{"t":"flow","title":"Windows boot","n":["UEFI","Boot manager (BCD)","winload + kernel","Services","Logon"],"e":["","","",""]},
 8:{"t":"flow","title":"PowerShell remoting","n":["Client","WinRM / SSH","Endpoint (JEA)","Objects returned"],"e":["","",""]},
 11:{"t":"tiers","title":"AD hierarchy","rows":[["Forest (schema)"],["Domains"],["Sites + OUs + DCs"]],"lab":["","",""]},
 12:{"t":"flow","title":"Kerberos","n":["Logon to KDC","TGT issued","Request service ticket","Present to service"],"e":["","",""]},
 16:{"t":"flow","title":"GPO order","n":["Local","Site","Domain","OU (closest wins)"],"e":["","",""]},
 18:{"t":"cmp","title":"PHS vs PTA vs federation","a":["PHS / PTA","Cloud sign-in","Few servers"],"b":["Federation (AD FS)","On-prem sign-in","More infra to run"]},
 19:{"t":"flow","title":"Conditional Access","n":["Sign-in","Signals: user, device, risk","Policy decision","Allow / MFA / Block"],"e":["","",""]},
 20:{"t":"cmp","title":"Device join states","a":["Entra joined","Cloud-only, Intune","No DC needed"],"b":["Hybrid joined","AD + Entra ID","GPO + cloud SSO"]},
 22:{"t":"flow","title":"Managed identity token","n":["Azure resource","Local token endpoint","Entra ID","Access token to service"],"e":["","",""]},
 27:{"t":"tiers","title":"Hybrid connectivity","rows":[["Azure VNet (hub + spokes)"],["VPN gateway / ExpressRoute"],["On-premises network + DNS"]],"lab":["","",""]},
 31:{"t":"flow","title":"Sync troubleshooting","n":["Scheduler","Connector run","Export errors","Fix AD data","Delta sync"],"e":["","","",""]}
};
