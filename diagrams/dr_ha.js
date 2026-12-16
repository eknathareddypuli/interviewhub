window.DIAGRAMS = window.DIAGRAMS || {};
window.DIAGRAMS.dr_ha = {
 1:{"t":"tiers","title":"HA vs DR","rows":[["Disaster recovery: another region"],["High availability: multiple zones"],["Redundant components in one site"]],"lab":["","",""]},
 2:{"t":"flow","title":"RTO and RPO on a timeline","n":["Last good copy","Disaster","Service restored"],"e":["RPO = data lost","RTO = downtime"]},
 3:{"t":"tiers","title":"DR strategy ladder","rows":[["Backup & restore (hours-days)"],["Pilot light (tens of minutes)"],["Warm standby (minutes)"],["Active-active (seconds)"]],"lab":["","","",""]},
 9:{"t":"cmp","title":"Active-passive vs active-active","a":["Active-passive","Standby idle","Cheaper, failover delay"],"b":["Active-active","Both serve traffic","Faster, harder data design"]},
 10:{"t":"flow","title":"Split-brain","n":["Network partition","Both nodes think they lead","Conflicting writes","Fencing + quorum"],"e":["","","prevent"]},
 15:{"t":"flow","title":"3-2-1 backups","n":["3 copies","2 media types","1 off-site (immutable)"],"e":["",""]},
 23:{"t":"cmp","title":"Sync vs async replication","a":["Synchronous","Zero data loss","Higher write latency"],"b":["Asynchronous","Lag = RPO","Low latency, any distance"]},
 25:{"t":"flow","title":"Point-in-time recovery","n":["Base backup","Replay archived logs","Stop at target time","New instance"],"e":["","",""]},
 37:{"t":"flow","title":"DNS failover","n":["Health check fails","DNS record switched","Clients wait for TTL","Traffic at DR site"],"e":["","",""]},
 39:{"t":"flow","title":"Failback","n":["DR site is primary","Reverse replication","Validate data","Planned switch back"],"e":["","",""]},
 41:{"t":"loop","title":"Circuit breaker","n":["Closed","Failures exceed threshold","Open: fail fast","Half-open probe"],"c":"Success closes it again"},
 42:{"t":"flow","title":"Test ladder","n":["Tabletop","Component restore","Full failover drill","Game day"],"e":["","",""]}
};
