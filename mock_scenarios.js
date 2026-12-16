/* Incident-simulation scenarios for Mock interview v2.
 * Each scenario unfolds in four stages (triage, diagnose, mitigate, prevent). `e` lists the key points a strong
 * answer usually touches; `m` is a model answer. These are practice scripts written for this tool, not real incidents.
 * sk = skill labels from the mock vocabulary (used for JD matching and skill-gap reporting). */
window.MOCK_SCENARIOS = [
  { id: 'latency-deploy', title: 'Checkout latency spike after a deploy', sk: ['Kubernetes', 'Prometheus', 'Deployment strategies', 'Incident management'],
    intro: 'It is 14:10. The on-call page says p99 latency on the checkout API went from 300 ms to 4 s about ten minutes after a deploy. Error rate is climbing slowly.',
    stages: [
      { p: 'You are on call and get this page. What do you do in the first five minutes?', e: ['severity', 'incident commander', 'dashboard', 'recent deploy', 'rollback', 'blast radius', 'status page', 'communicate'],
        m: 'First I acknowledge the page and judge severity from the blast radius: how many users and which journeys are affected. For a revenue path I declare an incident, take or assign the incident commander role and open a channel. I check the golden-signal dashboard and the recent deploy list, because a deploy ten minutes earlier is the top suspect. I post a first status update, and I keep rollback ready as the default mitigation.' },
      { p: 'Dashboards show latency up on only two of ten pods, CPU is normal and the database looks fine. How do you narrow it down?', e: ['pod', 'node', 'logs', 'trace', 'compare', 'canary', 'readiness', 'connection', 'dependency'],
        m: 'Two of ten pods says the problem is local, not systemic. I compare those pods with healthy ones: same node, same version, same config. I look at their logs and a distributed trace to see which span is slow, for example a downstream call or connection setup. I check readiness probes and the node they run on, then test whether it is a noisy node, a bad config on that version, or a dependency reached only from there.' },
      { p: 'You find the new version holds database connections longer. Customers are still affected. What is your mitigation and how do you decide?', e: ['rollback', 'known-good', 'feature flag', 'reversible', 'baseline', 'synthetic', 'status page', 'root cause'],
        m: 'I pick the smallest, safest, reversible change that restores service: roll back to the previous known-good version, or switch off the feature flag if the change is behind one. I do not debug live while customers are hurting. After rollback I watch latency, errors and connection counts until they are back to baseline, confirm with a synthetic checkout, and update the status page. The root cause fix waits for after recovery.' },
      { p: 'Service is restored. What goes into the postmortem and what do you change so this is caught earlier?', e: ['blameless', 'timeline', 'root cause', 'action items', 'canary', 'slo', 'load test', 'alert', 'owner'],
        m: 'A blameless postmortem with a timeline, impact in users and minutes, the root cause and the contributing factors, including why tests and canary did not catch it. Action items need an owner and a date: a canary stage with automated analysis on latency and error rate, a load test that holds connections, an alert on connection-pool saturation, and SLO-based burn-rate paging. I also review how fast we declared the incident.' }
    ] },
  { id: 'pods-pending', title: 'Pods stuck Pending and nodes NotReady', sk: ['Kubernetes', 'Autoscaling', 'Capacity planning', 'Linux'],
    intro: 'A Kubernetes cluster is scaling up for a traffic event. New pods stay Pending, two nodes show NotReady, and the autoscaler logs look quiet.',
    stages: [
      { p: 'Where do you start?', e: ['kubectl describe', 'events', 'pending', 'scheduler', 'resources', 'node', 'taint', 'autoscaler'],
        m: 'I run kubectl describe on a Pending pod and read the events: they say whether it is insufficient CPU or memory, a taint with no toleration, a node selector that matches nothing, or an unbound volume claim. Then kubectl get nodes and describe on the NotReady ones, and I check the cluster autoscaler status. That separates a capacity problem from a scheduling constraint from a node health problem.' },
      { p: 'The NotReady nodes show kubelet cannot talk to the container runtime and the disk is nearly full. How do you diagnose it?', e: ['disk', 'inode', 'kubelet', 'containerd', 'journalctl', 'image', 'log', 'eviction', 'pressure'],
        m: 'I get onto the node or use a debug pod and check df and inodes, then the biggest directories, usually container logs and unused images. journalctl for kubelet and containerd shows why the runtime is unreachable. Disk pressure triggers evictions and taints, which explains the Pending pods. I look for the source: a chatty container writing logs without rotation, or images piling up without garbage collection.' },
      { p: 'You need capacity back quickly without making things worse. What do you do?', e: ['cordon', 'drain', 'free space', 'prune', 'add nodes', 'pdb', 'replace', 'gradual'],
        m: 'Cordon the sick nodes so nothing new lands there, free space safely by pruning unused images and rotating or truncating the runaway logs, and then restore the runtime. If a node is not worth saving I drain it respecting PodDisruptionBudgets and replace it. Meanwhile I raise the autoscaler limits or add a node group, and I change things gradually so I do not trigger a thundering herd of rescheduling.' },
      { p: 'How do you stop this from recurring?', e: ['log rotation', 'ephemeral-storage', 'limits', 'alert', 'node-problem-detector', 'image garbage', 'capacity', 'runbook'],
        m: 'Set ephemeral-storage requests and limits and log rotation on every node, tune image garbage-collection thresholds, and alert on node disk and inode usage well before the eviction threshold. Add node-problem-detector, review the autoscaler headroom for known traffic events, and write a runbook so the next on-call person follows steps instead of improvising. I would also load test the scale-up path before the next big event.' }
    ] },
  { id: 'tf-state', title: 'Terraform apply fails and the state is locked', sk: ['Terraform', 'Infrastructure as Code', 'AWS', 'Git'],
    intro: 'A production Terraform apply died halfway through. The pipeline now reports a state lock error, and a teammate says someone changed a security group in the console earlier.',
    stages: [
      { p: 'What do you check before touching anything?', e: ['lock', 'who', 'pipeline', 'running', 'backend', 'dynamodb', 'do not force', 'plan', 'state'],
        m: 'I find out who holds the lock and whether that run is still alive. If the pipeline job is running or hung I check it, because forcing an unlock under a live apply can corrupt state. I look at the backend, for example the DynamoDB lock record or the blob lease, and read the failed apply log. Only when I am sure nothing is running do I consider unlocking.' },
      { p: 'The lock is stale from a killed job. How do you proceed and how do you handle the console change?', e: ['force-unlock', 'refresh', 'drift', 'plan', 'import', 'state backup', 'review', 'terraform plan'],
        m: 'Take a backup of the state file first, then force-unlock with the lock ID. Run a plan: the refresh will reveal the console change as drift. I decide whether the console change is wanted; if so I encode it in the code or import it, otherwise the plan reverts it, which I review carefully before applying. I never apply a plan I have not read, especially in production.' },
      { p: 'The partial apply left some resources created but missing from state. What now?', e: ['import', 'state list', 'orphan', 'duplicate', 'plan', 'idempotent', 'rerun', 'verify'],
        m: 'I compare the cloud resources with state: terraform state list and the provider console. Resources created but missing from state are imported so Terraform does not try to create duplicates. Then I re-run plan until it shows only the intended changes, apply, and verify the infrastructure works. If something is half-configured I prefer fixing forward through code rather than hand edits, so state stays the source of truth.' },
      { p: 'What guardrails would you add so this does not happen again?', e: ['remote state', 'locking', 'ci', 'least privilege', 'drift detection', 'policy', 'review', 'plan on pull request'],
        m: 'Remote state with locking and versioning, applies only from CI with a plan posted on every pull request and a human review for production, and least-privilege roles so people cannot change infrastructure from the console. Scheduled drift detection that alerts, policy as code to block risky changes, and timeouts so a killed job does not hold a lock forever. I would also split state by blast radius.' }
    ] },
  { id: 'db-pool', title: 'Database connections exhausted', sk: ['PostgreSQL', 'SQL / query tuning', 'Replication / backups', 'Monitoring & alerting'],
    intro: 'Several services report "too many connections" from the primary PostgreSQL database. A replica is also lagging by minutes.',
    stages: [
      { p: 'How do you triage this?', e: ['pg_stat_activity', 'connections', 'idle in transaction', 'max_connections', 'which service', 'long query', 'locks', 'replica lag'],
        m: 'I look at pg_stat_activity to see who holds the connections, grouped by service and state. Many idle-in-transaction sessions or one long-running query points to the cause. I check for blocking locks and compare against max_connections, and I look at replica lag separately, because a long transaction on the primary can hold back vacuum and replication. I need to know whether this is a leak, a spike, or one bad query.' },
      { p: 'You see hundreds of idle-in-transaction sessions from one service after its last release. What is your immediate action?', e: ['terminate', 'pg_terminate_backend', 'rollback', 'service', 'pool', 'restart', 'timeout', 'carefully'],
        m: 'Stop the bleeding without losing data: roll back or restart the offending service so it releases its sessions, and terminate the stuck backends with pg_terminate_backend if needed, starting with the oldest. I set idle_in_transaction_session_timeout so the database protects itself. I tell the service owners what I am doing, and I watch connection count and lag come back down before declaring recovery.' },
      { p: 'What is the underlying fix?', e: ['pgbouncer', 'pool size', 'transaction pooling', 'leak', 'timeout', 'code', 'limit', 'connection'],
        m: 'Fix the leak in the service, usually a code path that opens a transaction and does not commit or roll back on error. Add a pooler such as PgBouncer in transaction mode so hundreds of application connections share a few dozen database connections, size pools deliberately and cap them per service, and set statement and idle timeouts. Raising max_connections alone only moves the failure and costs memory.' },
      { p: 'How do you prevent a repeat and make it visible earlier?', e: ['alert', 'saturation', 'dashboard', 'load test', 'slo', 'review', 'replica', 'runbook'],
        m: 'Alert on connection saturation, idle-in-transaction count and replica lag with warnings before the limit. Add pool metrics per service to the dashboard, load test releases against a production-sized pool, and add the check to code review. I would write a runbook for this exact symptom and run a game day so the team has practised killing sessions and failing over safely.' }
    ] },
  { id: 'cert-expiry', title: 'Expired TLS certificate', sk: ['TLS / certificates', 'Load balancing', 'DNS', 'Automation'],
    intro: 'Mobile clients suddenly fail with TLS handshake errors for api.example.com. Browsers show a certificate warning. Nothing was deployed today.',
    stages: [
      { p: 'What is your first hypothesis and how do you confirm it?', e: ['certificate', 'expired', 'openssl s_client', 'chain', 'sni', 'date', 'not after', 'intermediate'],
        m: 'With nothing deployed and handshake errors, an expired or broken certificate is the top hypothesis. I confirm with openssl s_client against the host with SNI and read the notAfter date and the chain. I also check the intermediate certificate, because a missing or expired intermediate breaks some clients and not others. I confirm which endpoints and load balancers serve it.' },
      { p: 'Confirmed: the certificate expired an hour ago. How do you fix it right now?', e: ['renew', 'issue', 'acme', 'load balancer', 'install', 'rolling', 'verify', 'secret'],
        m: 'Issue or renew the certificate through the normal path, for example ACME or the internal CA, and install it on every terminating endpoint: load balancers, ingress, CDN. If automation is broken I do it manually but follow the same process. Then verify from the outside with openssl and a real client, make sure all nodes serve the new chain, and clear any caches. I communicate the ETA while doing it.' },
      { p: 'Why did the automated renewal not work, and how do you find out?', e: ['cert-manager', 'logs', 'dns challenge', 'permissions', 'rate limit', 'issuer', 'expiry', 'renewal'],
        m: 'I look at the renewal controller or job, for example cert-manager events and logs. Typical causes are a failed DNS or HTTP challenge, expired credentials for the DNS provider, a rate limit, or an issuer that was reconfigured. I also check whether the renewal succeeded but the new secret was never reloaded by the load balancer or pods, which looks identical from the outside.' },
      { p: 'What changes make sure certificate expiry never causes an outage again?', e: ['monitor', 'alert', '30 days', 'inventory', 'blackbox', 'automation', 'runbook', 'ownership'],
        m: 'Monitor expiry from the outside with a blackbox probe and alert at 30, 14 and 7 days so renewal failure is a ticket long before it is an incident. Keep an inventory of every certificate and owner, automate issuance and reload, and test renewal paths regularly. A short-lived certificate policy actually helps, because it forces the automation to be exercised constantly. Document a manual fallback runbook.' }
    ] },
  { id: 'disk-logs', title: 'Production host out of disk', sk: ['Linux', 'ELK / Splunk', 'Storage / LVM', 'L3 / production support'],
    intro: 'A critical Linux application server reports "no space left on device". The app is failing writes. df shows 100 percent on /var.',
    stages: [
      { p: 'What do you check first?', e: ['df', 'du', 'inode', 'df -i', 'deleted', 'lsof', '/var/log', 'rm -rf'],
        m: 'df -h to confirm which filesystem, df -i because inode exhaustion gives the same error with free space, then du to find the biggest directories, usually /var/log or application data. I also check for deleted files still held open by a process with lsof, which keeps space allocated until the process restarts. I avoid rm -rf under pressure and look before I delete.' },
      { p: 'A 60 GB application log file is the culprit and the process is still writing to it. What do you do?', e: ['truncate', 'rotate', 'deleting', 'open file', 'space', 'compress', 'diagnosis', 'evidence'],
        m: 'Deleting an open file does not free the space. I truncate it in place or rotate it so the process lets go, after copying out or compressing what we need for diagnosis. Then I confirm free space and that the application recovers. I keep the evidence of why it grew, because the cause matters more than the cleanup.' },
      { p: 'Why did it grow, and how do you find out?', e: ['debug', 'loop', 'error', 'rate', 'log level', 'recent change', 'timestamp', 'pattern'],
        m: 'I sample the log for the repeating line and its rate: a retry loop spamming errors, debug logging left on after a change, or a failing dependency. Timestamps show when growth began, and I match that to deploys and config changes. The repeating message usually points straight at the real fault, which may still be active and needs fixing, not only the disk.' },
      { p: 'What would you put in place so it does not recur?', e: ['log rotation', 'alert', 'own volume', 'retention', 'lvm', 'predictive', 'central', 'rate limiting'],
        m: 'Proper log rotation with size and retention limits, shipping logs to a central store, and keeping logs on their own volume so they cannot starve the application. Alert at 80 percent usage with a predictive growth alert, not only at 95 percent. I would also be able to extend the volume quickly with LVM or the cloud disk resize, and add rate limiting for repeated log lines.' }
    ] },
  { id: 'leaked-secret', title: 'Secret leaked from the CI pipeline', sk: ['Secrets / Vault', 'CI/CD', 'DevSecOps', 'IAM'],
    intro: 'A scanner flags that a cloud access key was printed in a CI job log that is visible to the whole engineering org. The key has production permissions.',
    stages: [
      { p: 'What is your immediate response?', e: ['revoke', 'compromised', 'disable', 'secret store', 'security incident', 'exposure window', 'rotation', 'replacement'],
        m: 'Treat the key as compromised from the moment it was exposed. Revoke or disable it immediately, issue a replacement through the proper secret store, and restrict who can read the log. Then open a security incident, because the exposure window matters. Rotation comes first; investigating usage comes right after, not instead.' },
      { p: 'How do you find out whether the key was misused?', e: ['audit logs', 'cloudtrail', 'access key', 'ips', 'unusual', 'new users', 'blast radius', 'evidence'],
        m: 'Pull the cloud audit logs, for example CloudTrail, for that access key from the first moment it could have been seen. Look for calls from unfamiliar IPs or regions, unusual API activity, new users, roles, keys or resources, data access and changes to logging. The key permissions define the blast radius. If anything looks off I escalate to the security team and preserve evidence.' },
      { p: 'How did the secret end up in the log, and what do you change in the pipeline?', e: ['masking', 'echo', 'debug', 'oidc', 'short-lived', 'vault', 'secret scanning', 'least privilege'],
        m: 'Usually a debug flag, an echoed environment variable or a failing command that prints its arguments. I fix the job, enable secret masking, and move away from long-lived keys entirely: the pipeline authenticates with OIDC federation and receives short-lived, least-privilege credentials, ideally from a secrets manager such as Vault. Pre-commit and CI secret scanning catch it before it spreads.' },
      { p: 'What does the follow-up look like for the wider organisation?', e: ['blameless', 'long-lived', 'inventory', 'rotate', 'detection', 'permission boundaries', 'guardrails', 'actions'],
        m: 'A blameless review focused on the system: why a long-lived production key existed in CI at all. I inventory other long-lived credentials and rotate them on a schedule, add detection for secrets in logs, restrict log visibility, and add guardrails such as permission boundaries. Share the lessons so other teams check their own pipelines, and track the actions to completion.' }
    ] },
  { id: 'ingress-502', title: '502 errors after an ingress controller upgrade', sk: ['Ingress / Gateway', 'Load balancing', 'Kubernetes', 'DNS'],
    intro: 'After upgrading the ingress controller, about 20 percent of requests return 502 Bad Gateway. Pods behind the services look healthy.',
    stages: [
      { p: 'How do you begin to isolate the problem?', e: ['ingress controller', 'upstream', '502', 'logs', 'routes', 'pre-upgrade', 'replicas', 'request id'],
        m: 'A 502 means the proxy could not get a valid response from the upstream. I check the ingress controller logs for the upstream error, see which hosts and routes are affected, and compare with the pre-upgrade behaviour. Only 20 percent failing suggests some backends or some controller replicas behave differently. I follow one failing request by its request ID from the edge through to the pod.' },
      { p: 'The errors correlate with one of three ingress replicas. What do you look at?', e: ['replica', 'config', 'reload', 'nginx', 'keepalive', 'timeout', 'version', 'node'],
        m: 'One replica differing points to config or node rather than the application. I compare its rendered configuration and version with the others, check for failed config reloads, connection reuse and keepalive timeout mismatches with the upstream, and the node it runs on, including conntrack and network plugin health. A stale connection to a pod that already terminated is a classic cause of intermittent 502s.' },
      { p: 'Customers are still seeing errors. What is your mitigation?', e: ['roll', 'helm', 'rotation', 'previous version', 'known good', 'error-rate', 'synthetic', 'diagnosis'],
        m: 'Remove the bad replica from rotation or roll the controller back to the previous version with Helm, depending on what the evidence supports, and verify with a quick error-rate check and a synthetic request. If I am unsure, rolling back is the safer default because it is known good. I keep the failing replica for diagnosis rather than deleting everything, and update stakeholders.' },
      { p: 'How should ingress upgrades be done in future?', e: ['staging', 'canary', 'progressive', 'synthetic', 'slo', 'rollback plan', 'pdb', 'release notes'],
        m: 'Read the release notes for breaking changes, test in staging with real traffic patterns, then roll out progressively: one replica or a canary ingress class first with automated error-rate checks and a defined rollback trigger. Use PodDisruptionBudgets and readiness gates so the upgrade drains connections gracefully, and have synthetic checks and SLO alerts running during the change window.' }
    ] },
{ id: 'k8s-upgrade', title: 'Kubernetes upgrade leaves nodes NotReady', sk: ['Kubernetes', 'Incident management', 'Reliability engineering', 'Deployment strategies'],
  intro: 'You are mid-way through a node pool upgrade of a production cluster. Three upgraded nodes are NotReady, pods are rescheduling and a PagerDuty alert reports elevated 5xx on the API.',
  stages: [
    { p: 'What is your first move?', e: ['pause', 'rollout', 'blast radius', 'incident', 'pdb', 'capacity', 'communicate', 'node'],
      m: 'I pause the rollout immediately so no more nodes are taken down, then declare an incident because customers are seeing 5xx. I assess the blast radius: how many nodes are NotReady, whether the remaining capacity can carry the load, and whether PodDisruptionBudgets are holding. I open a channel, assign roles and communicate status. If capacity is short I add healthy nodes from the old pool before investigating further.' },
    { p: 'The upgraded nodes all show kubelet errors after start. What do you check?', e: ['kubelet', 'journalctl', 'version skew', 'cni', 'certificate', 'config', 'release notes', 'runtime'],
      m: 'What the failing nodes have in common is the clue. I read kubelet logs with journalctl, check version skew against the control plane, and look at the container runtime, the CNI plugin and certificates. A flag or config removed in the new version is a common cause, so I compare against the release notes and the config of a healthy node.' },
    { p: 'You find a removed kubelet flag in your node image. How do you recover?', e: ['cordon', 'drain', 'replace', 'previous image', 'rollback', 'node pool', 'validate', 'gradual'],
      m: 'I cordon the broken nodes, drain them respecting budgets and replace them from the previous image, so the node pool is rolled back instead of patched in place. Then I fix the flag in the image, validate it on a single canary node, and resume the upgrade gradually, watching readiness and error rates between batches.' },
    { p: 'How do you make future upgrades safer?', e: ['staging', 'release notes', 'deprecation', 'canary node', 'surge', 'pdb', 'runbook', 'automated'],
      m: 'Upgrade a staging cluster that mirrors production add-ons first, read release notes and deprecations before each upgrade, use a canary node and a small surge, keep PodDisruptionBudgets accurate, automate validation checks between batches and keep a runbook with explicit rollback points.' }
  ] },
{ id: 'region-failover', title: 'Primary region degraded: decide whether to fail over', sk: ['Disaster recovery', 'Incident management', 'AWS', 'Load balancing'],
  intro: 'Your cloud provider reports degraded networking in the primary region. Error rates are 20 percent and rising. A warm standby exists in a second region with asynchronous database replication.',
  stages: [
    { p: 'How do you decide whether to fail over?', e: ['rto', 'rpo', 'replication lag', 'decision', 'criteria', 'impact', 'provider status', 'communicate'],
      m: 'I compare the impact with the criteria in the DR plan. The key inputs are the RTO and RPO, the replication lag, which tells me how much data I would lose, the provider status and expected recovery time, and the customer impact right now. The decision belongs to a named owner, and I communicate that we are evaluating failover and when the next decision point is.' },
    { p: 'Replication lag is 40 seconds. You decide to fail over. What are the steps?', e: ['fence', 'promote', 'dns', 'traffic', 'scale up', 'validate', 'runbook', 'read-only'],
      m: 'Follow the runbook. Fence or make the primary read-only so it cannot take writes, promote the replica in the second region, scale up the standby capacity, then shift traffic with DNS or the global load balancer. Validate with smoke tests and synthetic checks before sending full traffic, and record the lost-write window.' },
    { p: 'After failover some users report missing recent data. What do you do?', e: ['lost writes', 'binlog', 'reconcile', 'customers', 'audit', 'transparency', 'replay', 'owner'],
      m: 'The writes in the lag window are lost. I identify them from the old primary logs if accessible, reconcile or replay what can be safely replayed, tell affected customers with transparency, and assign an owner to track and fix data discrepancies.' },
    { p: 'When and how do you fail back?', e: ['stable', 'resync', 'reverse replication', 'window', 'validate', 'plan', 'standby', 'postmortem'],
      m: 'Only when the primary region is stable. I resync it with reverse replication, validate the data, and choose a planned maintenance window, or decide to keep the new region as primary and rebuild the old one as the standby. Then I hold a postmortem on detection, decision time and the achieved RTO and RPO.' }
  ] },
{ id: 'cost-spike', title: 'Cloud bill doubled overnight', sk: ['FinOps / cost', 'AWS', 'Automation', 'Capacity planning'],
  intro: 'Finance reports the daily cloud spend doubled over two days. Nobody remembers a major launch.',
  stages: [
    { p: 'Where do you start?', e: ['cost explorer', 'service', 'account', 'tags', 'region', 'anomaly', 'timeline', 'billing'],
      m: 'I open the billing and cost explorer view grouped by service, account, region and tags, and find what changed on which day. Anomaly detection and the timeline show whether it is compute, data transfer, storage or a managed service, and whether one team or account is responsible.' },
    { p: 'Data transfer and NAT gateway costs jumped. What could cause it?', e: ['nat', 'cross-az', 'egress', 'loop', 'vpc endpoint', 'flow logs', 'retry', 'misconfiguration'],
      m: 'Likely a new or misbehaving workload moving data through the NAT gateway or across zones: a retry loop, a job pulling large data from the internet, or traffic that should use a VPC endpoint. VPC flow logs show the top talkers, and I check recent deployments for misconfiguration or loops.' },
    { p: 'How do you stop the spend now without breaking production?', e: ['owner', 'throttle', 'scale down', 'pause', 'budget', 'approval', 'reversible', 'communicate'],
      m: 'Contact the owner first, then take the smallest reversible action: pause or throttle the offending job, or scale it down, and put a budget alert in place. Anything touching production needs approval, and I communicate the action and its reasons.' },
    { p: 'What controls prevent a repeat?', e: ['budget alerts', 'anomaly detection', 'tagging', 'quota', 'showback', 'review', 'vpc endpoint', 'guardrail'],
      m: 'Budget alerts and anomaly detection with owners, mandatory tagging, quotas and guardrails on risky resources, VPC endpoints for heavy AWS traffic, showback reports so teams see their spend, and a regular cost review.' }
  ] },
{ id: 'retry-storm', title: 'Retry storm after a dependency blip', sk: ['Microservices', 'Reliability engineering', 'Monitoring & alerting', 'Incident management'],
  intro: 'A downstream service had a thirty second blip and recovered, but your API remains overloaded and keeps failing even though the dependency is healthy.',
  stages: [
    { p: 'The dependency is healthy but you are still failing. What do you suspect?', e: ['retry', 'amplification', 'queue', 'saturation', 'thundering herd', 'backoff', 'timeouts', 'metrics'],
      m: 'A retry storm: clients and services retried during the blip, amplifying load, and queues and connection pools are saturated now. A thundering herd of requests keeps the system overloaded. I check retry rates, queue depth, timeouts and saturation metrics.' },
    { p: 'How do you stop the storm?', e: ['shed load', 'rate limit', 'circuit breaker', 'scale', 'disable retries', 'feature flag', 'drain', 'gradual'],
      m: 'Shed load and rate limit at the edge, open circuit breakers, temporarily disable or reduce retries through a flag, and scale if the bottleneck is capacity. Then let traffic return gradually, watching error rates, so the recovery itself does not trigger a second wave of load.' },
    { p: 'What is the root cause analysis?', e: ['timeout', 'retry budget', 'jitter', 'exponential backoff', 'idempotent', 'layers', 'deadline', 'bulkhead'],
      m: 'Retries at multiple layers multiplied the load, with no jitter, long timeouts and no retry budget. Fixes are exponential backoff with jitter, deadlines propagated across layers, retry budgets, idempotent operations and bulkheads.' },
    { p: 'How do you validate the fix?', e: ['load test', 'chaos', 'game day', 'fault injection', 'slo', 'alert', 'dashboard', 'runbook'],
      m: 'Load test with fault injection, run a game day that simulates the blip, confirm the SLO holds, add alerts on retry rates and a dashboard, and update the runbook so the next on-call engineer can handle the same kind of blip.' }
  ] },
{ id: 'bad-dns', title: 'A DNS change takes down a service', sk: ['DNS', 'Incident management', 'Terraform', 'Load balancing'],
  intro: 'Ten minutes after a planned DNS change for a service migration, customers cannot reach the application. Some users still can, which makes it confusing.',
  stages: [
    { p: 'What is your first hypothesis and action?', e: ['recent change', 'rollback', 'dns', 'ttl', 'cache', 'dig', 'resolver', 'incident'],
      m: 'The recent DNS change is the prime suspect, which explains why only some users are affected as resolver caches and TTL differ. I declare an incident, verify with dig against several resolvers, and prepare to roll back the record.' },
    { p: 'dig shows the new record points to a wrong address. Rollback has a long TTL. How do you handle it?', e: ['ttl', 'revert', 'both targets', 'redirect', 'health check', 'old endpoint', 'cache', 'time'],
      m: 'Revert the record immediately, knowing caches will take up to the TTL to expire. Meanwhile make both the old and wrong targets serve correctly, for example keep the old endpoint alive or add a redirect or proxy, and communicate expected recovery time.' },
    { p: 'How do you verify recovery?', e: ['synthetic', 'multiple resolvers', 'regions', 'monitoring', 'real user', 'error rate', 'dashboard', 'status page'],
      m: 'Use synthetic checks from multiple regions and resolvers, watch real user error rates on dashboards, and update the status page when recovery is confirmed, keeping the incident open until the TTL window has fully passed.' },
    { p: 'How do you prevent this?', e: ['lower ttl', 'review', 'terraform plan', 'staged', 'canary record', 'checklist', 'validation', 'rollback plan'],
      m: 'Lower the TTL days before a planned change, require review of the Terraform plan, stage with a canary record or weighted routing, validate the target before the switch, and include a rollback plan in the checklist.' }
  ] },
{ id: 'db-failover', title: 'Database primary fails and failover misbehaves', sk: ['PostgreSQL', 'Replication / backups', 'Incident management', 'Reliability engineering'],
  intro: 'The primary PostgreSQL node crashed. Automatic failover promoted a replica, but the application is throwing errors and the old primary has come back online.',
  stages: [
    { p: 'What is the immediate risk and your first action?', e: ['split-brain', 'fence', 'old primary', 'writes', 'read-only', 'incident', 'application', 'verify'],
      m: 'The risk is split-brain: two nodes accepting writes. I fence the old primary and make it read-only, verify which node is the real primary, and declare an incident while checking whether the application is connected to the right one.' },
    { p: 'The app still cannot connect after promotion. What do you check?', e: ['endpoint', 'dns', 'pooler', 'pgbouncer', 'connection', 'timeouts', 'credentials', 'replication lag'],
      m: 'Check the connection endpoint, DNS or virtual IP, the pooler such as PgBouncer holding stale connections, timeouts, credentials, and whether the new primary is fully caught up with minimal replication lag.' },
    { p: 'Some recent transactions exist only on the old primary. What now?', e: ['divergence', 'pg_rewind', 'lost transactions', 'reconcile', 'rebuild', 'wal', 'customers', 'decision'],
      m: 'Compare divergence using WAL positions, decide whether recovered transactions can be reconciled, use pg_rewind or rebuild the old primary as a replica, tell the business about any lost transactions, and document the decision.' },
    { p: 'How do you improve failover reliability?', e: ['fencing', 'quorum', 'drills', 'patroni', 'monitoring', 'timeouts', 'synchronous', 'runbook'],
      m: 'Proper fencing and quorum in the cluster manager such as Patroni, regular failover drills, monitoring lag, tuned timeouts, consider synchronous replication for critical data, and a runbook that covers fencing, promotion and rebuilding the old primary as a replica.' }
  ] },
{ id: 'kafka-lag', title: 'Kafka consumer lag grows during peak', sk: ['Kafka / queues', 'Incident management', 'Monitoring & alerting', 'Autoscaling'],
  intro: 'Order events are delayed by 40 minutes. The consumer group lag is climbing and customer emails are late.',
  stages: [
    { p: 'How do you triage?', e: ['lag', 'partition', 'consumer group', 'rebalance', 'producer rate', 'hot partition', 'dashboard', 'impact'],
      m: 'Check lag per partition and consumer group, producer rate against consumption, rebalance frequency and whether one hot partition is responsible, and assess business impact on the customers waiting for the delayed events, so I can communicate a realistic estimate.' },
    { p: 'One partition has most of the lag and its consumer is stuck. What is likely?', e: ['poison message', 'thread dump', 'dead letter', 'offset', 'skip', 'downstream', 'timeout', 'logs'],
      m: 'Likely a poison message or a handler blocked on a slow downstream. Check logs and a thread dump, send the message to a dead letter topic and move the offset after approval, and fix timeouts so one slow call cannot block a partition again.' },
    { p: 'How do you drain the backlog safely?', e: ['scale consumers', 'partition count', 'throttle', 'downstream capacity', 'idempotent', 'priority', 'monitor', 'batch'],
      m: 'Scale consumers up to the partition count, process in batches while throttling to protect downstream capacity, make sure handlers are idempotent, prioritise urgent events, and monitor lag until it clears.' },
    { p: 'What do you change afterwards?', e: ['alert', 'time lag', 'dead letter', 'autoscaling', 'keda', 'capacity', 'runbook', 'schema'],
      m: 'Alert on time lag, add a dead letter topic with retries, autoscale consumers with KEDA on lag, review capacity and key distribution, and update the runbook so on-call engineers know how to handle a stuck partition.' }
  ] },
{ id: 'ad-outage', title: 'Domain controllers unreachable: logons failing', sk: ['Active Directory / Entra ID', 'Windows Server', 'Incident management', 'DNS'],
  intro: 'Users cannot log on to domain-joined machines and several internal apps fail authentication. Cloud-only apps using Entra ID still work.',
  stages: [
    { p: 'What do you check first?', e: ['domain controller', 'dns', 'replication', 'time', 'network', 'dcdiag', 'event log', 'scope'],
      m: 'Define the scope: on-premises only. Check domain controller health and availability, DNS, time synchronisation, network connectivity, and run dcdiag and read the directory service event logs, since the first error usually points at the root cause.' },
    { p: 'dcdiag shows DNS failures and the DNS service on both DCs is stopped. Why and what next?', e: ['service', 'disk', 'update', 'restart', 'zone', 'forwarder', 'event log', 'change'],
      m: 'Look for a recent change or update, disk full or a crashed service. Restart the DNS service, verify zones and forwarders, read the event log for the cause, and confirm the SRV records are registered, so clients can locate the controllers again.' },
    { p: 'Service is restored. What validation and follow-up do you do?', e: ['replication', 'repadmin', 'sysvol', 'logon', 'sync', 'entra connect', 'monitoring', 'users'],
      m: 'Verify replication with repadmin, SYSVOL health, test logons, check that Entra Connect is syncing, and confirm users and applications recover. Then monitor closely for several hours, and tell users when logons are healthy again.' },
    { p: 'How do you make this more resilient?', e: ['redundant', 'sites', 'monitoring', 'backup', 'cloud', 'tiered', 'patch', 'runbook'],
      m: 'Redundant domain controllers across sites and failure domains, monitoring of DNS and replication, tested system state backups, staged patching, consider cloud-based authentication for more workloads, and a runbook.' }
  ] }
];
