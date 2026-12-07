import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  KeyPoints,
  QuickCheck,
} from '../../components/LearningBlocks';
import { SiteLayout } from '../../components/SiteLayout';
import { SITES, type ChapterMeta, type SiteSlug } from '../../data/sites';
import { ControlPlaneLab } from './ControlPlaneLab';
import { HeroClusterVisual } from './HeroClusterVisual';
import { HpaAutoscalerLab } from './HpaAutoscalerLab';
import { NetworkingPacketLab } from './NetworkingPacketLab';
import { RolloutProbesLab } from './RolloutProbesLab';
import { SchedulerBinPackLab } from './SchedulerBinPackLab';
import { TroubleshootingLab } from './TroubleshootingLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'control-plane',
    number: '01',
    title: 'Desired State & The Control Plane',
    difficulty: 'Beginner',
    readTime: '4 min read',
  },
  {
    id: 'pods-deployments',
    number: '02',
    title: 'Pods, Deployments & Health Probes',
    difficulty: 'Beginner',
    readTime: '4 min read',
  },
  {
    id: 'services-ingress',
    number: '03',
    title: 'Services, CoreDNS & Ingress',
    difficulty: 'Intermediate',
    readTime: '4 min read',
  },
  {
    id: 'scheduling-resources',
    number: '04',
    title: 'Scheduling, Limits & OOMKilled',
    difficulty: 'Intermediate',
    readTime: '4 min read',
  },
  {
    id: 'config-storage-hpa',
    number: '05',
    title: 'Config, Storage & Autoscaling (HPA)',
    difficulty: 'Intermediate',
    readTime: '4 min read',
  },
  {
    id: 'helm-gitops-security',
    number: '06',
    title: 'Helm, GitOps, RBAC & Security',
    difficulty: 'Advanced',
    readTime: '4 min read',
  },
  {
    id: 'production-troubleshooting',
    number: '07',
    title: 'Production Troubleshooting Mastery',
    difficulty: 'Advanced',
    readTime: '4 min read',
  },
];

export default function KubernetesSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  return (
    <SiteLayout
      site={SITES.kubernetes}
      chapters={CHAPTERS}
      heroVisual={<HeroClusterVisual />}
      onNavigateSite={onNavigateSite}
    >
      {/* ================================================================= */}
      {/* CHAPTER 01: Desired State & The Control Plane                     */}
      {/* ================================================================= */}
      <ChapterSection
        id="control-plane"
        number="01"
        title="Desired State & The Control Plane"
        subtitle="Declare the state you want, and Kubernetes continuously heals your fleet to match it."
        difficulty="Beginner"
        readTime="4 min read"
      >
        <KeyPoints
          title="How Kubernetes Thinks"
          points={[
            {
              lead: 'Declarative desired state.',
              text: 'Describe what should run instead of writing brittle scripts to restart servers.',
            },
            {
              lead: 'Infinite reconciliation.',
              text: 'Controllers constantly compare live cluster reality against desired state and repair drift.',
            },
            {
              lead: 'Brain vs muscle.',
              text: 'The Control Plane makes scheduling decisions while Worker Nodes run your containers.',
            },
            {
              lead: 'Single API gatekeeper.',
              text: 'Every component talks exclusively through kube-apiserver; nothing else touches etcd directly.',
            },
          ]}
        />

        <ControlPlaneLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'kube-apiserver',
              badge: 'Control Plane',
              description:
                'Validates every API request and acts as the sole reader and writer for etcd.',
            },
            {
              title: 'etcd',
              badge: 'Control Plane',
              description:
                'Strongly consistent key-value store holding every Pod, Deployment, and desired count.',
            },
            {
              title: 'Controller Manager',
              badge: 'Control Plane',
              description:
                'Runs continuous reconciliation loops that converge actual cluster state toward desired state.',
            },
            {
              title: 'kube-scheduler',
              badge: 'Control Plane',
              description:
                'Filters eligible Worker Nodes and scores free capacity to bind new Pods.',
            },
            {
              title: 'kubelet',
              badge: 'Worker Node',
              description:
                'Node agent that launches assigned containers via containerd and runs health probes.',
            },
            {
              title: 'kube-proxy / CNI',
              badge: 'Worker Node',
              description:
                'Programs iptables, IPVS, or eBPF rules routing Service traffic to healthy Pods.',
            },
          ]}
        />

        <Callout type="analogy" title="The Smart Thermostat Mental Model">
          You set a thermostat to 72°F once, and its sensor turns the heat on whenever room
          temperature drifts. Kubernetes Controllers work identically—keeping your container fleet
          matched to your YAML spec.
        </Callout>

        <CodeBlock
          filename="declarative-workflow.sh"
          language="bash"
          code={`# Apply desired state and watch reconciliation live
kubectl apply -f deployment.yaml
kubectl get pods -w
kubectl scale deployment/web --replicas=4
kubectl get events --sort-by=.lastTimestamp`}
        />

        <DeepDive title="Inside etcd & Raft Consensus (Why 3 or 5 Control Plane Nodes?)">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Raft quorum:</strong> Every write requires a strict majority (
              <code className="font-mono text-xs">floor(N / 2) + 1</code>) to prevent split-brain
              corruption.
            </li>
            <li>
              <strong>1 node (quorum 1):</strong> Zero fault tolerance—fine for local dev, unsafe
              in production.
            </li>
            <li>
              <strong>3 nodes (quorum 2):</strong> Survives 1 node outage; standard production
              baseline.
            </li>
            <li>
              <strong>4 nodes (quorum 3):</strong> Still survives only 1 failure while wasting
              resources and raising split-vote risk.
            </li>
            <li>
              <strong>5 nodes (quorum 3):</strong> Survives 2 simultaneous outages; always back etcd
              with low-latency SSDs.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="Which Control Plane component is the ONLY one permitted to read from and write directly to etcd?"
          options={[
            'kube-scheduler, so it can lock nodes before binding Pods',
            'kube-apiserver, acting as the central gatekeeper for auth, validation, and watch streams',
            'kube-controller-manager, because it runs the reconciliation loops',
            'kubelet on each worker node, to report Pod status as fast as possible',
          ]}
          correctIndex={1}
          explanation="kube-apiserver is the sole gateway to etcd. Every other component reads state, watches events, and submits updates exclusively through kube-apiserver."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 02: Pods, Deployments & Health Probes                     */}
      {/* ================================================================= */}
      <ChapterSection
        id="pods-deployments"
        number="02"
        title="Pods, Deployments & Health Probes"
        subtitle="Wrap containers in Pods, roll them safely with Deployments, and guard traffic with Probes."
        difficulty="Beginner"
        readTime="4 min read"
      >
        <KeyPoints
          title="Workloads & Health"
          points={[
            {
              lead: 'Pods wrap containers.',
              text: 'Containers inside one Pod share a single IP address, localhost, and mounted volumes.',
            },
            {
              lead: 'Deployments automate rollouts.',
              text: 'ReplicaSets hold pod counts while Deployments manage zero-downtime rolling updates and rollbacks.',
            },
            {
              lead: 'Readiness gates traffic.',
              text: 'Failing Readiness pulls a Pod from Service Endpoints without restarting the container.',
            },
            {
              lead: 'Liveness restarts deadlocks.',
              text: 'Repeated Liveness failures make kubelet kill and restart wedged containers automatically.',
            },
          ]}
        />

        <RolloutProbesLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Pod',
              badge: 'Atomic Unit',
              description:
                'Ephemeral logical host sharing one IP and storage across tightly coupled containers.',
            },
            {
              title: 'ReplicaSet',
              badge: 'Replica Guard',
              description:
                'Keeps an exact count of identical Pods matching a label selector running.',
            },
            {
              title: 'Deployment',
              badge: 'Rollout Engine',
              description:
                'Orchestrates zero-downtime rolling updates across ReplicaSets and keeps revisions for rollbacks.',
            },
          ]}
        />

        <CodeBlock
          filename="deployment-probes.yaml"
          language="yaml"
          code={`strategy:
  rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
containers:
  - name: api
    image: ghcr.io/acme/shop-api:v2.0.0
    startupProbe:   { httpGet: { path: /healthz, port: 8080 }, failureThreshold: 30 }
    readinessProbe: { httpGet: { path: /ready,   port: 8080 }, periodSeconds: 5 }
    livenessProbe:  { httpGet: { path: /healthz, port: 8080 }, periodSeconds: 10 }`}
        />

        <Callout type="warning" title="Never Ping Databases Inside Liveness Probes">
          If Postgres hiccups while Liveness checks it, kubelet restarts your entire API fleet
          simultaneously and triggers a thundering-herd outage. Check downstream dependencies only in{' '}
          <strong>Readiness</strong> probes, keeping <strong>Liveness</strong> strictly
          self-contained.
        </Callout>

        <DeepDive title="Startup vs Readiness vs Liveness Probes">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Startup Probe:</strong> Runs first on boot and pauses other probes so slow
              Java or ML apps aren’t killed mid-start.
            </li>
            <li>
              <strong>Readiness Probe:</strong> Answers whether a Pod can accept live traffic;
              failures drop its IP from Service Endpoints.
            </li>
            <li>
              <strong>Liveness Probe:</strong> Detects deadlocked processes; consecutive failures
              trigger restarts (or <code className="font-mono text-xs">CrashLoopBackOff</code>).
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="Your newly deployed Pod fails its Readiness probe (HTTP 503), while its Liveness probe still returns HTTP 200. What does Kubernetes do?"
          options={[
            'Immediately kills and restarts the container until it enters CrashLoopBackOff',
            'Removes the Pod IP from Service Endpoints so no live traffic hits it, pauses the rollout, and leaves the container running for inspection',
            'Deletes the entire Deployment and automatically rolls back to the previous Git commit',
            'Routes 50% of traffic to it anyway so users can verify the bug',
          ]}
          correctIndex={1}
          explanation="A failing Readiness probe removes the Pod from Service Endpoints without restarting it. With maxUnavailable at 0, the rollout pauses safely while healthy Pods serve traffic."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 03: Services, CoreDNS & Ingress                           */}
      {/* ================================================================= */}
      <ChapterSection
        id="services-ingress"
        number="03"
        title="Services, CoreDNS & Ingress"
        subtitle="Services, CoreDNS, and Ingress build stable load-balanced networking over ever-changing Pod IPs."
        difficulty="Intermediate"
        readTime="4 min read"
      >
        <KeyPoints
          title="Cluster Networking"
          points={[
            {
              lead: 'Ephemeral Pod IPs.',
              text: 'Every replacement Pod receives a fresh IP, so hardcoding addresses breaks immediately.',
            },
            {
              lead: 'Stable Service VIP.',
              text: 'A Service exposes one permanent virtual IP and CoreDNS name for matching Pods.',
            },
            {
              lead: 'Live EndpointSlices.',
              text: 'Kubernetes continuously syncs Ready Pod IPs so kube-proxy routes only to healthy backends.',
            },
            {
              lead: 'Single L7 gateway.',
              text: 'Ingress and Gateway API terminate TLS and route external HTTP paths to Services.',
            },
          ]}
        />

        <NetworkingPacketLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'ClusterIP (Default)',
              badge: 'Internal Only',
              description:
                'Stable private virtual IP and DNS reachable only inside the Kubernetes cluster.',
            },
            {
              title: 'NodePort',
              badge: 'Ports 30000–32767',
              description:
                'Exposes a static port on every Worker Node forwarding into a ClusterIP.',
            },
            {
              title: 'LoadBalancer',
              badge: 'L4 External',
              description:
                'Provisions a cloud load balancer with a public IP targeting your cluster nodes.',
            },
            {
              title: 'Ingress / Gateway API',
              badge: 'L7 HTTP/HTTPS',
              description:
                'Terminates TLS once and routes hostnames and URL paths across internal Services.',
            },
          ]}
        />

        <Callout type="takeaway" title="Automatic Internal Service Discovery">
          Every Service receives a predictable CoreDNS name:{' '}
          <code className="font-mono text-xs">
            &lt;service&gt;.&lt;namespace&gt;.svc.cluster.local
          </code>
          . Callers connect to that hostname while kube-proxy or eBPF balances connections across
          Ready Pods only.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'service.yaml',
              language: 'yaml',
              code: `apiVersion: v1
kind: Service
metadata: { name: api-svc }
spec:
  type: ClusterIP
  selector: { app: api } # Must match Pod labels
  ports:
    - port: 80           # Virtual Service port
      targetPort: 8080   # Container listening port`,
            },
            {
              label: 'ingress.yaml',
              language: 'yaml',
              code: `# Route https://shop.example.com/api -> api-svc:80
kind: Ingress
spec:
  ingressClassName: nginx
  tls: [{ hosts: [shop.example.com], secretName: shop-tls }]
  rules:
    - host: shop.example.com
      http:
        paths: [{ path: /api, pathType: Prefix, backend: { service: { name: api-svc, port: { number: 80 } } } }]`,
            },
          ]}
        />

        <DeepDive title="CNI Plugins (Cilium eBPF vs Calico) & Gateway API">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Flat Pod network:</strong> Every CNI plugin guarantees Pods reach any other
              Pod across nodes by IP without NAT.
            </li>
            <li>
              <strong>Calico:</strong> Uses native Linux BGP routing (or VXLAN) with battle-tested
              L3/L4 NetworkPolicies.
            </li>
            <li>
              <strong>Cilium (eBPF):</strong> Replaces <code className="font-mono text-xs">O(n)</code>{' '}
              <code className="font-mono text-xs">iptables</code> with{' '}
              <code className="font-mono text-xs">O(1)</code> kernel hash maps, L7 policies, and
              Hubble observability.
            </li>
            <li>
              <strong>Gateway API:</strong> Official successor to Ingress adding native canary
              weights, header routing, and role separation.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 04: Scheduling, Limits & OOMKilled                        */}
      {/* ================================================================= */}
      <ChapterSection
        id="scheduling-resources"
        number="04"
        title="Scheduling, Limits & OOMKilled"
        subtitle="See how kube-scheduler packs Pods, why CPU throttles, and why RAM triggers OOMKilled."
        difficulty="Intermediate"
        readTime="4 min read"
      >
        <KeyPoints
          title="Scheduling & Resource Limits"
          points={[
            {
              lead: 'Filter then score.',
              text: 'kube-scheduler drops nodes lacking capacity or matching taints, then scores remaining fits.',
            },
            {
              lead: 'Requests guide placement.',
              text: 'The scheduler reserves CPU and memory strictly from requests, never from limits.',
            },
            {
              lead: 'CPU throttles smoothly.',
              text: 'Exceeding a CPU limit slows your app via Linux CFS without killing it.',
            },
            {
              lead: 'Memory kills instantly.',
              text: 'Crossing a memory limit triggers the kernel OOM Killer with SIGKILL (Exit 137).',
            },
          ]}
        />

        <SchedulerBinPackLab />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Guaranteed QoS',
              badge: 'Evicted Last',
              description:
                'CPU and memory requests equal limits—highest eviction protection for critical workloads.',
            },
            {
              title: 'Burstable QoS',
              badge: 'Evicted Second',
              description:
                'Requests sit below limits, giving baseline capacity plus headroom on idle nodes.',
            },
            {
              title: 'BestEffort QoS',
              badge: 'Evicted First',
              description:
                'No requests or limits set; evicted first under node memory pressure.',
            },
          ]}
        />

        <CodeBlock
          filename="pod-resources-taints.yaml"
          language="yaml"
          code={`spec:
  tolerations:
    - { key: "gpu", operator: "Equal", value: "true", effect: "NoSchedule" }
  containers:
    - name: inference-api
      image: ghcr.io/acme/inference:v1.4
      resources:
        requests: { cpu: "1000m", memory: "2Gi" } # Scheduler bin-packing
        limits:   { cpu: "2000m", memory: "2Gi" } # Cgroup runtime ceiling`}
        />

        <Callout type="warning" title="Beware Over-Aggressive CPU Limits">
          Always set accurate CPU requests and memory limits, but watch out for tight CPU limits.
          Multi-threaded runtimes can burn a 100ms CFS quota early and freeze for the remaining
          window, spiking P99 latency.
        </Callout>

        <QuickCheck
          question="A container configured with requests.memory=1Gi and limits.memory=2Gi spikes to 2.1Gi of RAM during a traffic burst. What happens immediately?"
          options={[
            'Linux CFS throttles the container’s memory speed until usage drops below 2Gi',
            'kube-scheduler live-migrates the running container to a larger node',
            'The Linux kernel OOM Killer terminates the container with SIGKILL (OOMKilled, Exit Code 137)',
            'Kubernetes automatically doubles limits.memory to 4Gi',
          ]}
          correctIndex={2}
          explanation="Memory is incompressible. Crossing limits.memory triggers the cgroup OOM Killer, sending SIGKILL (Exit Code 137) before kubelet restarts the container."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 05: Config, Storage & Autoscaling (HPA)                   */}
      {/* ================================================================= */}
      <ChapterSection
        id="config-storage-hpa"
        number="05"
        title="Config, Storage & Autoscaling (HPA)"
        subtitle="Inject config at runtime, attach durable volumes, and autoscale Pods cleanly with traffic."
        difficulty="Intermediate"
        readTime="4 min read"
      >
        <KeyPoints
          title="Config, Storage & Scaling"
          points={[
            {
              lead: 'Immutable images.',
              text: 'Build one container image and inject environment config via ConfigMaps and Secrets.',
            },
            {
              lead: 'Durable block storage.',
              text: 'PersistentVolumeClaims attach cloud disks that outlive Pod crashes, restarts, and rescheduling.',
            },
            {
              lead: 'Stateful identities.',
              text: 'StatefulSets assign databases stable names (db-0, db-1), predictable DNS, and dedicated PVCs.',
            },
            {
              lead: 'Ratio-based autoscaling.',
              text: 'HPA scales replicas using ceil(current × metric / target) with a stabilization window.',
            },
          ]}
        />

        <HpaAutoscalerLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'ConfigMap',
              badge: 'Non-Sensitive',
              description:
                'Stores key-value pairs or config files mounted live as env vars or files.',
            },
            {
              title: 'Secret',
              badge: 'Credentials',
              description:
                'Mounts tokens, passwords, and TLS certs in RAM-backed tmpfs instead of node disks.',
            },
            {
              title: 'PV & PVC',
              badge: 'Durable Storage',
              description:
                'Claims persistent cloud block volumes (EBS/PD) that survive individual Pod termination.',
            },
            {
              title: 'StatefulSet',
              badge: 'Ordered Identity',
              description:
                'Gives each Pod a stable ordinal hostname and dedicated storage volume across restarts.',
            },
          ]}
        />

        <Callout type="warning" title="Secrets Are Base64, Not Encrypted by Default">
          Never commit raw <code className="font-mono text-xs">Secret</code> YAML to Git—base64
          decodes trivially. Enable etcd KMS encryption at rest and sync credentials via the
          External Secrets Operator.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'hpa.yaml',
              language: 'yaml',
              code: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: shop-api-hpa }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: shop-api }
  minReplicas: 2
  maxReplicas: 8
  metrics: [{ type: Resource, resource: { name: cpu, target: { type: Utilization, averageUtilization: 60 } } }]
  behavior: { scaleDown: { stabilizationWindowSeconds: 300 } }`,
            },
            {
              label: 'configmap-pvc.yaml',
              language: 'yaml',
              code: `kind: ConfigMap
metadata: { name: api-config }
data: { LOG_LEVEL: "info", FEATURE_CHECKOUT_V2: "true" }
---
kind: PersistentVolumeClaim
metadata: { name: postgres-data }
spec:
  accessModes: [ReadWriteOnce]
  resources: { requests: { storage: 100Gi } }`,
            },
          ]}
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 06: Helm, GitOps, RBAC & Security                         */}
      {/* ================================================================= */}
      <ChapterSection
        id="helm-gitops-security"
        number="06"
        title="Helm, GitOps, RBAC & Security"
        subtitle="Package apps with Helm, auto-reconcile from Git, and lock down cluster access cleanly."
        difficulty="Advanced"
        readTime="4 min read"
      >
        <KeyPoints
          title="Fleet Delivery & Security"
          points={[
            {
              lead: 'Reusable Helm charts.',
              text: 'Template manifests once and vary dev, staging, and prod through values.yaml files.',
            },
            {
              lead: 'Pull-based GitOps.',
              text: 'In-cluster agents like ArgoCD continuously sync Git to etcd and auto-revert manual drift.',
            },
            {
              lead: 'Least-privilege RBAC.',
              text: 'Roles and RoleBindings restrict exactly who can run which actions on cluster resources.',
            },
            {
              lead: 'Zero-trust Pod firewalls.',
              text: 'NetworkPolicies replace allow-all Pod networking with explicit service-to-service allow-lists.',
            },
          ]}
        />

        {/* Visual Push CI/CD vs Pull GitOps Comparison */}
        <div className="my-6 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Architecture Comparison · Push CI/CD vs Pull GitOps
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 space-y-2">
              <div className="font-mono text-xs font-bold text-amber-900 dark:text-amber-300">
                Legacy Push CI/CD (kubectl apply from CI)
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                <span className="rounded bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 px-2 py-1 text-slate-800 dark:text-slate-200">
                  Git Push
                </span>
                <span className="text-amber-500">→</span>
                <span className="rounded bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 px-2 py-1 text-slate-800 dark:text-slate-200">
                  CI holds prod kubeconfig
                </span>
                <span className="text-amber-500">→</span>
                <span className="rounded bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 px-2 py-1 text-slate-800 dark:text-slate-200">
                  Cluster
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                External CI holds privileged credentials and cannot detect manual cluster drift.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/55 dark:bg-emerald-950/20 p-3.5 space-y-2">
              <div className="font-mono text-xs font-bold text-emerald-900 dark:text-emerald-300">
                GitOps Pull Loop (ArgoCD / Flux inside cluster)
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                <span className="rounded bg-white dark:bg-slate-900 border border-emerald-500/30 px-2 py-1 text-slate-800 dark:text-slate-200">
                  Git Repo
                </span>
                <span className="text-emerald-500">← pulls</span>
                <span className="rounded bg-emerald-600 px-2 py-1 font-bold text-white">
                  ArgoCD Agent
                </span>
                <span className="text-emerald-500">→</span>
                <span className="rounded bg-white dark:bg-slate-900 border border-emerald-500/30 px-2 py-1 text-slate-800 dark:text-slate-200">
                  Auto-Heal Drift
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Credentials stay inside the cluster, and rollbacks are a single{' '}
                <code className="font-mono">git revert</code>.
              </p>
            </div>
          </div>
        </div>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Helm Charts',
              badge: 'Packaging',
              description:
                'Bundles Kubernetes manifests into versioned charts parameterized per environment with values.yaml.',
            },
            {
              title: 'GitOps (ArgoCD / Flux)',
              badge: 'Reconciliation',
              description:
                'Pulls desired state from Git inside the cluster and self-heals manual drift automatically.',
            },
            {
              title: 'RBAC',
              badge: 'Least Privilege',
              description:
                'Binds users or ServiceAccounts to scoped Role verbs within namespaces or clusters.',
            },
            {
              title: 'NetworkPolicies',
              badge: 'Pod Firewall',
              description:
                'Blocks unrestricted Pod-to-Pod traffic so only authorized services can reach databases.',
            },
          ]}
        />

        <CodeBlock
          tabs={[
            {
              label: 'helm-values.yaml',
              language: 'yaml',
              code: `# helm upgrade --install shop ./charts/shop -f values-prod.yaml -n prod
replicaCount: 4
image:
  repository: ghcr.io/acme/shop-api
  tag: "v2.4.0"
resources:
  requests: { cpu: 500m, memory: 1Gi }
  limits:   { memory: 2Gi }`,
            },
            {
              label: 'networkpolicy.yaml',
              language: 'yaml',
              code: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-api-to-postgres, namespace: prod }
spec:
  podSelector: { matchLabels: { app: postgres } }
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: shop-api } } }]
      ports: [{ protocol: TCP, port: 5432 }]`,
            },
            {
              label: 'pdb.yaml',
              language: 'yaml',
              code: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata: { name: shop-api-pdb }
spec:
  minAvailable: 3 # Block node drains leaving <3 Pods ready
  selector:
    matchLabels: { app: shop-api }`,
            },
          ]}
        />

        <Callout type="takeaway" title="Kubernetes Itself Is GitOps-Shaped">
          Kubernetes controllers reconcile <code className="font-mono text-xs">etcd → Nodes</code>,
          while ArgoCD extends that exact loop one layer up:{' '}
          <code className="font-mono text-xs">Git → etcd</code>. Every deployment gains PR review
          and instant auditability.
        </Callout>

        <DeepDive title="Pod Disruption Budgets & Zero-Downtime Graceful Shutdown">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>PodDisruptionBudget (PDB):</strong> Setting{' '}
              <code className="font-mono text-xs">minAvailable</code> forces{' '}
              <code className="font-mono text-xs">kubectl drain</code> to replace Pods one by one
              instead of evicting all replicas at once.
            </li>
            <li>
              <strong>Termination race:</strong> Kubelet sends{' '}
              <code className="font-mono text-xs">SIGTERM</code> in parallel while EndpointSlice
              asynchronously removes the Pod IP across nodes.
            </li>
            <li>
              <strong>Zero-502 drain:</strong> Add a 5-second{' '}
              <code className="font-mono text-xs">lifecycle.preStop: [&quot;sleep&quot;, &quot;5&quot;]</code>{' '}
              hook so load balancers stop routing before the process closes.
            </li>
            <li>
              <strong>Grace window:</strong> Handle{' '}
              <code className="font-mono text-xs">SIGTERM</code> cleanly within{' '}
              <code className="font-mono text-xs">terminationGracePeriodSeconds: 30</code> to avoid
              abrupt <code className="font-mono text-xs">SIGKILL</code>.
            </li>
          </ul>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 07: Production Troubleshooting Mastery                    */}
      {/* ================================================================= */}
      <ChapterSection
        id="production-troubleshooting"
        number="07"
        title="Production Troubleshooting Mastery"
        subtitle="Diagnose 95% of Kubernetes outages in under 60 seconds using one repeatable triage flow."
        difficulty="Advanced"
        readTime="4 min read"
      >
        <KeyPoints
          title="Rapid Incident Triage"
          points={[
            {
              lead: 'Five signature states.',
              text: 'Nearly every outage shows as Pending, ImagePullBackOff, CrashLoopBackOff, OOMKilled, or unreachable.',
            },
            {
              lead: 'Inspect before restarting.',
              text: 'Resist deleting broken Pods first so you preserve exit codes and crash logs.',
            },
            {
              lead: 'Read Events first.',
              text: 'kubectl describe exposes scheduling blocks, probe failures, and the exact Last State exit code.',
            },
            {
              lead: 'Check Endpoints for 502s.',
              text: 'Running Pods returning 502 usually suffer from selector mismatches or failing Readiness probes.',
            },
          ]}
        />

        <TroubleshootingLab />

        <Callout type="tip" title="The Golden 3-Command Debug Sequence">
          Run <code className="font-mono text-xs">kubectl get pods</code> for status,{' '}
          <code className="font-mono text-xs">kubectl describe pod</code> for Events and Exit Codes,
          then <code className="font-mono text-xs">kubectl logs --previous</code> for the crash
          stack trace. If the Pod is Running but unreachable, inspect{' '}
          <code className="font-mono text-xs">kubectl get endpoints</code>.
        </Callout>

        <CodeBlock
          filename="kubectl-incident-cheatsheet.sh"
          language="bash"
          code={`kubectl get pods -n prod -o wide
kubectl describe pod <pod-name> -n prod
kubectl logs <pod-name> -n prod --previous --tail=100
kubectl get endpoints <service-name> -n prod
kubectl top pods -n prod --containers
kubectl debug -it <pod-name> -n prod --image=nicolaka/netshoot --target=api`}
        />

        <Callout type="takeaway" title="You Unpacked Kubernetes End-to-End">
          You now own the full mental model—from Control Plane loops and Probes to Services,
          OOMKilled, HPA math, GitOps, and incident triage. Pair it with OpenTelemetry observability
          to catch regressions before users notice.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
