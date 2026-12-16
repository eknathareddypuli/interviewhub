window.DIAGRAMS = window.DIAGRAMS || {};
window.DIAGRAMS.storage_virtualization = {
 1:{"t":"cmp","title":"Block vs file vs object","a":["Block / file","Volumes, shares","Low latency, POSIX"],"b":["Object","Flat keys over HTTP","Scale, cheap, immutable"]},
 6:{"t":"tiers","title":"Linux storage stack","rows":[["Application"],["VFS + filesystem + page cache"],["Block layer + scheduler"],["Device mapper (LVM, RAID, multipath)"],["Driver + device"]],"lab":["","","","",""]},
 7:{"t":"tiers","title":"LVM layers","rows":[["Logical volumes (filesystem)"],["Volume group (pool)"],["Physical volumes (disks)"]],"lab":["","",""]},
 10:{"t":"flow","title":"Copy-on-write snapshot","n":["Origin block changes","Old block copied to CoW area","Snapshot reads old data"],"e":["",""]},
 11:{"t":"flow","title":"Multipath","n":["Server HBA 1 + 2","Fabric A + B","Array controllers","One LUN, one device"],"e":["","",""]},
 12:{"t":"cmp","title":"RAID levels","a":["RAID 5/6","Parity, capacity-efficient","Slow writes, long rebuild"],"b":["RAID 10","Striped mirrors","Fast, 50% capacity"]},
 18:{"t":"cmp","title":"iSCSI vs FC","a":["iSCSI","TCP/IP Ethernet","Cheaper, needs design"],"b":["Fibre Channel","Dedicated fabric","Lossless, costly"]},
 22:{"t":"tiers","title":"Ceph components","rows":[["Clients (RBD, CephFS, RGW)"],["RADOS (CRUSH placement)"],["OSDs on disks + MONs + MGR"]],"lab":["","",""]},
 23:{"t":"flow","title":"Object to OSD placement","n":["Object","Hash to placement group","CRUSH + failure domains","OSD set"],"e":["","",""]},
 27:{"t":"tiers","title":"KVM stack","rows":[["Guest OS"],["QEMU process + virtio"],["KVM kernel module"],["Hardware VT-x / AMD-V"]],"lab":["","","",""]},
 28:{"t":"flow","title":"Pre-copy live migration","n":["Copy memory","Re-copy dirty pages","Short pause","Resume on target"],"e":["","loop",""]},
 36:{"t":"flow","title":"Dynamic provisioning","n":["PVC","StorageClass","CSI provisioner","PV bound to pod"],"e":["","",""]}
};
