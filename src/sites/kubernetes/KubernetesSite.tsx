import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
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
    title: 'Why Kubernetes? Desired State & Control Plane',
    difficulty: 'Beginner',
    readTime: '7 min read',
  },
  {
    id: 'pods-deployments',
    number: '02',
    title: 'Pods, ReplicaSets, Deployments & Health Probes',
    difficulty: 'Beginner',
    readTime: '7 min read',
  },
  {
    id: 'services-ingress',
    number: '03',
    title: 'Services, CoreDNS & Ingress Networking',
    difficulty: 'Intermediate',
    readTime: '7 min read',
  },
  {
    id: 'scheduling-resources',
    number: '04',
    title: 'Scheduling, Requests/Limits & OOMKilled',
    difficulty: 'Intermediate',
    readTime: '7 min read',
  },
  {
    id: 'config-storage-hpa',
    number: '05',
    title: 'Config, Secrets, Storage & Autoscaling (HPA)',
    difficulty: 'Intermediate',
    readTime: '7 min read',
  },
  {
    id: 'helm-gitops-security',
    number: '06',
    title: 'Helm, GitOps, RBAC & Production Security',
    difficulty: 'Advanced',
    readTime: '6 min read',
  },
  {
    id: 'production-troubleshooting',
    number: '07',
    title: 'Production Troubleshooting & Debugging Mastery',
    difficulty: 'Advanced',
    readTime: '6 min read',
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
      {/* CHAPTER 01: Why Kubernetes? Desired State & The Control Plane     */}
      {/* ================================================================= */}
      <ChapterSection
        id="control-plane"
        number="01"
        title="Why Kubernetes? Desired State & The Control Plane"
        subtitle="Containers solved packaging an app on one laptop. Kubernetes solves keeping hundreds of containers alive, balanced, and self-healing across a fleet of machines."
        difficulty="Beginner"
        readTime="7 min read"
      >
        <p>
          Running a single Docker container on one server is easy—until that server dies at 3:00 AM,
          traffic spikes 10× during a launch, or you need to deploy a new version without dropping a
          single customer checkout. Writing fragile bash scripts to SSH into servers and restart
          containers does not scale.
        </p>

        <p>
          <strong>Kubernetes (K8s)</strong> flips the problem upside down. Instead of telling servers{' '}
          <em>step-by-step commands</em> (imperative), you hand Kubernetes a{' '}
          <strong>declarative description of what you want</strong>—for example: &ldquo;Keep 3
          copies of my API running at all times.&rdquo; From that moment on, Kubernetes runs an
          infinite <strong>reconciliation loop</strong> to make reality match your specification.
        </p>

        <Callout type="analogy" title="The Thermostat Analogy (Declarative Desired State)">
          Think of Kubernetes like a smart home thermostat. You don&apos;t walk over every five
          minutes to flick the furnace on and off—you simply set your <strong>Desired State</strong>{' '}
          to <strong>72°F</strong>. A sensor continuously measures the <strong>Actual State</strong>{' '}
          (say, 68°F when a window opens), detects the drift, and automatically turns on the heat
          until Actual equals Desired again. In Kubernetes, <strong>Controllers</strong> are that
          thermostat for your entire fleet of containers.
        </Callout>

        <p>
          A Kubernetes cluster splits cleanly into two halves: the{' '}
          <strong>Control Plane</strong> (the brain that makes decisions) and{' '}
          <strong>Worker Nodes</strong> (the muscle that actually runs your containers). Notice one
          crucial architectural rule: <strong>every single component talks exclusively to the API
          Server</strong>—nothing writes directly to <code className="font-mono text-sm">etcd</code>{' '}
          except <code className="font-mono text-sm">kube-apiserver</code>.
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'kube-apiserver',
              badge: 'Control Plane',
              description:
                'The central HTTPS front door. Authenticates users/components, validates YAML schemas, and is the ONLY component allowed to read or write etcd.',
            },
            {
              title: 'etcd',
              badge: 'Control Plane',
              description:
                'A strongly consistent distributed key-value database that stores every Pod, Deployment, Secret, and desired count in your cluster.',
            },
            {
              title: 'Controller Manager',
              badge: 'Control Plane',
              description:
                'Runs dozens of reconciliation loops (Deployment, ReplicaSet, Node controllers) comparing Desired state in etcd against Actual cluster reality.',
            },
            {
              title: 'kube-scheduler',
              badge: 'Control Plane',
              description:
                'Watches for newly created Pods without a node assigned, filters eligible Worker Nodes, scores them by free capacity, and binds the Pod.',
            },
            {
              title: 'kubelet',
              badge: 'Worker Node',
              description:
                'The node agent running on every Worker Node. Watches API Server for Pods bound to its host, starts containers via containerd, and runs health probes.',
            },
            {
              title: 'kube-proxy / CNI',
              badge: 'Worker Node',
              description:
                'Maintains virtual network rules (iptables, IPVS, or eBPF) so traffic sent to a Service virtual IP reaches healthy Pods anywhere in the cluster.',
            },
          ]}
        />

        <ControlPlaneLab />

        <CodeBlock
          filename="declarative-workflow.sh"
          language="bash"
          code={`# Apply declarative desired state (idempotent — safe to run repeatedly)
kubectl apply -f deployment.yaml

# Watch pods transition Pending -> ContainerCreating -> Running live
kubectl get pods -w

# Scale desired replicas cleanly through the API Server
kubectl scale deployment/web --replicas=4

# Inspect the exact sequence of control-plane decisions
kubectl get events --sort-by=.lastTimestamp`}
        />

        <DeepDive title="Inside etcd & Raft Consensus (Why 3 or 5 Control Plane Nodes?)">
          <p>
            <code className="font-mono text-xs">etcd</code> uses the <strong>Raft consensus
            algorithm</strong> to keep cluster state identical across multiple Control Plane
            machines without split-brain corruption. Every write must be acknowledged by a strict
            majority—called a <strong>quorum</strong>—calculated as{' '}
            <code className="font-mono text-xs">floor(N / 2) + 1</code>.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>1 node:</strong> Quorum is 1 (0 fault tolerance — fine for dev, dangerous in
              prod).
            </li>
            <li>
              <strong>3 nodes:</strong> Quorum is 2 (survives 1 node outage — the standard
              production sweet spot).
            </li>
            <li>
              <strong>4 nodes:</strong> Quorum is 3 (still only survives 1 failure, so even numbers
              waste resources and raise split-vote risk!).
            </li>
            <li>
              <strong>5 nodes:</strong> Quorum is 3 (survives 2 simultaneous node failures in
              large multi-AZ clusters).
            </li>
          </ul>
          <p>
            Because every cluster object lives in etcd, slow disk I/O (fsync latency) on etcd
            nodes slows down the entire cluster. Always back etcd with low-latency SSDs and
            automated snapshots.
          </p>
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
          explanation="kube-apiserver is the sole gateway to etcd. Every other component—kubectl, kube-scheduler, kube-controller-manager, and kubelet—reads state, subscribes to Watch events, and submits updates exclusively through kube-apiserver."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 02: Pods, ReplicaSets, Deployments & Health Probes        */}
      {/* ================================================================= */}
      <ChapterSection
        id="pods-deployments"
        number="02"
        title="Pods, ReplicaSets, Deployments & Health Probes"
        subtitle="Understand why Kubernetes schedules Pods instead of raw containers, how Deployments orchestrate zero-downtime rollouts, and how Probes shield users from broken builds."
        difficulty="Beginner"
        readTime="7 min read"
      >
        <p>
          In Kubernetes, you almost never run a naked container directly. The smallest deployable
          unit is a <strong>Pod</strong>. A Pod is a lightweight logical host around one (most
          common) or more tightly coupled containers—such as your main API container paired with a
          log-shipper or service-mesh sidecar proxy.
        </p>

        <Callout type="analogy" title="Why Wrap Containers in a Pod? (The Pea Pod Analogy)">
          Think of a Pod like a pea pod holding peas. Every container inside the same Pod shares the{' '}
          <strong>exact same IP address</strong> (they can call each other over{' '}
          <code className="font-mono text-xs">localhost</code>), the same network port space, and
          shared storage volumes. Meanwhile, two different Pods get separate IP addresses and
          isolated filesystems—just like separate virtual machines, without VM overhead.
        </Callout>

        <p>
          Individual Pods are mortal: if a Pod crashes or its node dies, a standalone Pod is gone
          forever. In production, you wrap Pods in two clean layers of automation:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Pod',
              badge: 'Atomic Unit',
              description:
                'Runs your container(s) with a shared IP and mounted volumes. Ephemeral by design—never patched in place, always replaced.',
            },
            {
              title: 'ReplicaSet',
              badge: 'Replica Guard',
              description:
                'Ensures an exact count of identical Pod replicas matching a label selector stay running at all times.',
            },
            {
              title: 'Deployment',
              badge: 'Rollout Engine',
              description:
                'Declaratively manages ReplicaSets across versions—performing zero-downtime rolling updates and keeping old revisions for instant rollbacks.',
            },
          ]}
        />

        <p>
          During a rolling update, how does Kubernetes know whether a newly started container is
          genuinely ready to serve paying customers—or stuck in a deadlock? Through three distinct{' '}
          <strong>Container Probes</strong> executed periodically by{' '}
          <code className="font-mono text-sm">kubelet</code>:
        </p>

        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>Startup Probe:</strong> Runs first when a container boots. Disables Readiness
            and Liveness checks until it succeeds—essential for slow-starting Java/ML apps so
            Liveness doesn&apos;t kill them mid-boot.
          </li>
          <li>
            <strong>Readiness Probe:</strong> Answers &ldquo;Can this Pod accept live traffic right
            now?&rdquo; If it fails, Kubernetes <strong>removes the Pod&apos;s IP from the Service
            Endpoints</strong> without restarting it—protecting users instantly.
          </li>
          <li>
            <strong>Liveness Probe:</strong> Answers &ldquo;Is this process still alive, or
            deadlocked?&rdquo; If it fails consecutively, <code className="font-mono text-sm">kubelet</code>{' '}
            <strong>kills and restarts the container</strong> (entering{' '}
            <code className="font-mono text-sm">CrashLoopBackOff</code> if crashes persist).
          </li>
        </ul>

        <RolloutProbesLab />

        <CodeBlock
          filename="deployment-production.yaml"
          language="yaml"
          code={`apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop-api
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1          # allow 1 temporary extra pod (5 total during rollout)
      maxUnavailable: 0    # never drop below 4 healthy pods
  selector:
    matchLabels:
      app: shop-api
  template:
    metadata:
      labels:
        app: shop-api
    spec:
      containers:
        - name: api
          image: ghcr.io/acme/shop-api:v2.0.0
          ports:
            - containerPort: 8080
          startupProbe:
            httpGet: { path: /healthz, port: 8080 }
            failureThreshold: 30
            periodSeconds: 5       # up to 150s boot window
          readinessProbe:
            httpGet: { path: /ready, port: 8080 }
            periodSeconds: 5       # fail -> stop sending traffic
          livenessProbe:
            httpGet: { path: /healthz, port: 8080 }
            periodSeconds: 10      # fail -> kill & restart container`}
        />

        <Callout type="warning" title="Never Check Downstream Databases in Your Liveness Probe!">
          A classic production outage happens when an app&apos;s{' '}
          <code className="font-mono text-xs">/healthz</code> Liveness probe pings PostgreSQL. If
          Postgres has a 5-second hiccup, Kubernetes thinks <em>every</em> API Pod is deadlocked and
          simultaneously restarts your entire fleet—creating a thundering-herd outage when the DB
          recovers! Check downstream dependencies only in <strong>Readiness</strong> probes (or
          circuit breakers), and keep <strong>Liveness</strong> strictly self-contained.
        </Callout>

        <QuickCheck
          question="Your newly deployed Pod fails its Readiness probe (HTTP 503), while its Liveness probe still returns HTTP 200. What does Kubernetes do?"
          options={[
            'Immediately kills and restarts the container until it enters CrashLoopBackOff',
            'Removes the Pod IP from Service Endpoints so no live traffic hits it, pauses the rollout, and leaves the container running for inspection',
            'Deletes the entire Deployment and automatically rolls back to the previous Git commit',
            'Routes 50% of traffic to it anyway so users can verify the bug',
          ]}
          correctIndex={1}
          explanation="A failing Readiness probe removes the Pod from Service Endpoints (stopping traffic) without killing the container. Because maxUnavailable is 0, the rollout pauses safely while existing healthy Pods keep serving 100% of users."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 03: Services, CoreDNS & Ingress Networking                */}
      {/* ================================================================= */}
      <ChapterSection
        id="services-ingress"
        number="03"
        title="Services, CoreDNS & Ingress Networking"
        subtitle="Pods come and go with constantly changing IP addresses. Learn how Services, CoreDNS, and Ingress build reliable load-balanced networking on top of ephemeral Pods."
        difficulty="Intermediate"
        readTime="7 min read"
      >
        <p>
          Every Pod receives its own cluster-internal IP address (like{' '}
          <code className="font-mono text-sm">10.244.1.14</code>). The catch? Pods are ephemeral.
          Whenever a Pod crashes, scales, or rolls to a new version, its replacement receives a
          brand-new IP. Hardcoding Pod IPs in your frontend or microservice config would break
          within minutes.
        </p>

        <Callout type="takeaway" title="Services = Stable Virtual IP + Automatic DNS + Load Balancing">
          A Kubernetes <strong>Service</strong> gives a group of matching Pods (selected by labels
          such as <code className="font-mono text-xs">app: api</code>) a permanent virtual IP
          address and an automatic internal DNS name managed by <strong>CoreDNS</strong>:{' '}
          <code className="font-mono text-xs">
            &lt;service-name&gt;.&lt;namespace&gt;.svc.cluster.local
          </code>
          . Behind the scenes, an <strong>EndpointSlice</strong> controller tracks every{' '}
          <em>Ready</em> Pod IP in real time, and <code className="font-mono text-xs">kube-proxy</code>{' '}
          (or eBPF) load-balances connections across only those healthy IPs.
        </Callout>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'ClusterIP (Default)',
              badge: 'Internal Only',
              description:
                'Allocates a stable private virtual IP reachable only from inside the cluster. Ideal for microservices, APIs, caches, and databases.',
            },
            {
              title: 'NodePort',
              badge: 'Ports 30000–32767',
              description:
                'Opens the same static TCP/UDP port on every Worker Node IP and forwards incoming traffic to the underlying ClusterIP Service.',
            },
            {
              title: 'LoadBalancer',
              badge: 'L4 External',
              description:
                'Asks your cloud provider (AWS/GCP/Azure) to provision an external Load Balancer with a public IP pointing at your cluster nodes.',
            },
            {
              title: 'Ingress / Gateway API',
              badge: 'L7 HTTP/HTTPS',
              description:
                'A single external entry point that terminates TLS and routes HTTP traffic to dozens of internal Services by hostname and URL path (/api vs /web).',
            },
          ]}
        />

        <NetworkingPacketLab />

        <CodeBlock
          tabs={[
            {
              label: 'service.yaml',
              language: 'yaml',
              code: `apiVersion: v1
kind: Service
metadata:
  name: api-svc
  namespace: default
spec:
  type: ClusterIP       # reachable internally at api-svc.default.svc.cluster.local
  selector:
    app: api            # MUST match Pod labels exactly!
  ports:
    - name: http
      port: 80          # virtual Service port callers connect to
      targetPort: 8080  # actual port your container listens on`,
            },
            {
              label: 'ingress.yaml',
              language: 'yaml',
              code: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-ingress
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  ingressClassName: nginx
  tls:
    - hosts: [shop.example.com]
      secretName: shop-tls-cert
  rules:
    - host: shop.example.com
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api-svc
                port: { number: 80 }
          - path: /web
            pathType: Prefix
            backend:
              service:
                name: web-svc
                port: { number: 80 }`,
            },
          ]}
        />

        <DeepDive title="CNI Plugins (Cilium eBPF vs Calico) & How Flat Pod Networking Works">
          <p>
            Kubernetes deliberately delegates packet plumbing to{' '}
            <strong>CNI (Container Network Interface)</strong> plugins. Every CNI plugin guarantees
            the core Kubernetes networking contract: <em>every Pod can reach every other Pod across
            nodes by its IP address without NAT</em>.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Calico:</strong> Often uses native Linux BGP routing (or VXLAN/IP-in-IP
              encapsulation) plus fine-grained L3/L4 NetworkPolicies. Battle-tested in enterprise
              and on-prem environments.
            </li>
            <li>
              <strong>Cilium (eBPF):</strong> Attaches compiled eBPF programs directly inside the
              Linux kernel socket &amp; XDP layers. Instead of walking thousands of sequential{' '}
              <code className="font-mono text-xs">O(n)</code>{' '}
              <code className="font-mono text-xs">iptables</code> rules via{' '}
              <code className="font-mono text-xs">kube-proxy</code>, Cilium uses{' '}
              <code className="font-mono text-xs">O(1)</code> kernel hash maps for service load
              balancing, L7 HTTP/gRPC-aware NetworkPolicies, and zero-instrumentation Hubble
              network observability.
            </li>
          </ul>
          <p>
            Note also that Kubernetes&apos;s newer <strong>Gateway API</strong> is the official
            successor to <code className="font-mono text-xs">Ingress</code>, adding native
            weighted canary traffic splitting, header matching, and role-separated routing without
            vendor-specific YAML annotations.
          </p>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 04: Scheduling, Requests/Limits & OOMKilled               */}
      {/* ================================================================= */}
      <ChapterSection
        id="scheduling-resources"
        number="04"
        title="Scheduling, Requests/Limits & OOMKilled"
        subtitle="Master how kube-scheduler packs Pods onto nodes, why CPU throttles while Memory kills (Exit Code 137), and how Taints, Tolerations, and QoS classes protect critical workloads."
        difficulty="Intermediate"
        readTime="7 min read"
      >
        <p>
          When you submit a Pod, <code className="font-mono text-sm">kube-scheduler</code> runs a
          two-stage pipeline: <strong>Filtering</strong> (eliminate nodes that lack free CPU/RAM or
          have untolerated Taints) followed by <strong>Scoring</strong> (rank surviving nodes, e.g.,{' '}
          <code className="font-mono text-sm">LeastAllocated</code>, to balance load evenly).
        </p>

        <p>
          The single most misunderstood concept in Kubernetes resource management is the difference
          between <strong>requests</strong> and <strong>limits</strong>—and why CPU and Memory behave
          totally differently when a container hits its limit:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'CPU = Compressible (Throttled)',
              badge: 'millicores (500m = 0.5 core)',
              description:
                'Requests reserve guaranteed CPU shares during contention (and govern scheduling). Hitting the CPU limit does NOT kill the Pod—Linux CFS throttles CPU time, causing higher request latency.',
            },
            {
              title: 'Memory = Incompressible (OOMKilled)',
              badge: 'MiB / GiB',
              description:
                'RAM cannot be paused or squeezed once allocated. If a container allocates even 1 byte past its memory limit, the Linux kernel OOM Killer sends SIGKILL immediately → OOMKilled (Exit Code 137).',
            },
          ]}
        />

        <p>
          Based on how you set <code className="font-mono text-sm">requests</code> and{' '}
          <code className="font-mono text-sm">limits</code>, Kubernetes automatically assigns every
          Pod a <strong>Quality of Service (QoS) class</strong>. If a Worker Node runs dangerously
          low on physical memory, kubelet evicts Pods strictly in QoS priority order:
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'Guaranteed',
              badge: 'Evicted Last',
              description:
                'Every container sets CPU & Memory requests EQUAL to limits. Highest protection—ideal for databases, payment APIs, and control-plane workloads.',
            },
            {
              title: 'Burstable',
              badge: 'Evicted Second',
              description:
                'Containers specify requests lower than limits (or only one resource). Gets guaranteed baseline capacity plus headroom to burst when the node is idle.',
            },
            {
              title: 'BestEffort',
              badge: 'Evicted First',
              description:
                'No CPU or Memory requests/limits defined at all. First in line to be evicted under node memory pressure—avoid in production!',
            },
          ]}
        />

        <SchedulerBinPackLab />

        <CodeBlock
          filename="pod-resources-taints.yaml"
          language="yaml"
          code={`spec:
  # Allow scheduling onto specialized GPU nodes tainted with gpu=true:NoSchedule
  tolerations:
    - key: "gpu"
      operator: "Equal"
      value: "true"
      effect: "NoSchedule"
  containers:
    - name: inference-api
      image: ghcr.io/acme/inference:v1.4
      resources:
        requests:           # Used by kube-scheduler for bin-packing
          cpu: "1000m"      # 1 full CPU core
          memory: "2Gi"
        limits:             # Enforced at runtime by Linux cgroups
          cpu: "2000m"      # >2 cores -> CFS CPU throttling (slower, stays alive)
          memory: "2Gi"     # >2Gi RAM -> SIGKILL / OOMKilled (Exit Code 137)`}
        />

        <Callout type="warning" title="Production Tip: Beware Over-Aggressive CPU Limits">
          Always set <strong>memory requests &amp; limits</strong> (often equal to avoid surprise
          node-level OOM evictions). For <strong>CPU</strong>, always set realistic{' '}
          <code className="font-mono text-xs">requests</code> so scheduling is accurate, but be
          careful with tiny CPU <code className="font-mono text-xs">limits</code>: multi-threaded
          runtimes (Go, Java, Node) can burn through a 100ms CFS quota in 15ms and sit artificially
          frozen for the remaining 85ms, causing painful P99 latency spikes even on an idle node!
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
          explanation="Memory is incompressible. Crossing limits.memory triggers the cgroup OOM Killer, which immediately sends SIGKILL (128 + 9 = Exit Code 137). Kubelet then restarts the container according to its restartPolicy."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 05: ConfigMaps, Secrets, Storage & Autoscaling (HPA)      */}
      {/* ================================================================= */}
      <ChapterSection
        id="config-storage-hpa"
        number="05"
        title="Configuration, Secrets, Storage & Autoscaling (HPA)"
        subtitle="Decouple config from container images, persist stateful data beyond Pod restarts, and let the Horizontal Pod Autoscaler react automatically to real traffic surges."
        difficulty="Intermediate"
        readTime="7 min read"
      >
        <p>
          A golden rule of cloud-native engineering is <strong>build once, deploy everywhere</strong>.
          You should run the exact same immutable container image in dev, staging, and production—and
          inject environment-specific settings, credentials, and storage at runtime:
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'ConfigMap',
              badge: 'Non-Sensitive Config',
              description:
                'Stores key-value pairs or full config files (nginx.conf, feature flags, log levels). Mounted as environment variables or live-updating files inside Pods.',
            },
            {
              title: 'Secret',
              badge: 'Credentials & Keys',
              description:
                'Holds API tokens, DB passwords, and TLS certificates. Mounted in tmpfs (RAM-backed) instead of writing plaintext to node disks.',
            },
            {
              title: 'PersistentVolume (PV) & PVC',
              badge: 'Durable Storage',
              description:
                'Container filesystems vanish when a Pod restarts. A PersistentVolumeClaim (PVC) requests durable cloud block storage (EBS/PD) that outlives individual Pods.',
            },
            {
              title: 'StatefulSet vs Deployment',
              badge: 'Stateful Workloads',
              description:
                'Deployments treat Pods as interchangeable cattle with random names. StatefulSets give each Pod a stable ordinal identity (db-0, db-1), stable DNS, and its own dedicated PVC.',
            },
          ]}
        />

        <Callout type="warning" title="Secrets Are Base64-Encoded, Not Encrypted by Default!">
          Do not commit raw Kubernetes <code className="font-mono text-xs">Secret</code> YAML files
          into Git! Base64 is trivial to decode (<code className="font-mono text-xs">base64 -d</code>
          ). In production, enable <strong>etcd Encryption at Rest</strong> (KMS) and sync secrets
          securely from AWS Secrets Manager, HashiCorp Vault, or 1Password via the{' '}
          <strong>External Secrets Operator</strong>.
        </Callout>

        <h3 className="text-xl font-bold text-slate-900 dark:text-white pt-2">
          Horizontal Pod Autoscaler (HPA)
        </h3>
        <p>
          Instead of provisioning for Black Friday traffic 365 days a year, a{' '}
          <strong>HorizontalPodAutoscaler</strong> watches live metrics (CPU, Memory, or custom
          Prometheus/OpenTelemetry queue depth &amp; RPS) every 15 seconds and adjusts your
          Deployment&apos;s replica count using a simple ratio formula:
        </p>

        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3 font-mono text-sm text-center font-bold text-indigo-950 dark:text-indigo-200">
          desiredReplicas = ceil( currentReplicas × ( currentMetricValue / desiredMetricValue ) )
        </div>

        <p>
          To prevent rapid &ldquo;flapping&rdquo; (constantly adding and killing Pods during noisy
          traffic), Kubernetes enforces a default{' '}
          <strong>scale-down stabilization window</strong> (300 seconds in production)—waiting to
          verify traffic truly stayed low before removing Pods. Try spiking and dropping traffic in
          the live simulator below:
        </p>

        <HpaAutoscalerLab />

        <CodeBlock
          tabs={[
            {
              label: 'hpa.yaml',
              language: 'yaml',
              code: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: shop-api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: shop-api
  minReplicas: 2
  maxReplicas: 8
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60   # requires resources.requests.cpu on Pods!
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300   # wait 5m before scaling back down`,
            },
            {
              label: 'configmap-pvc.yaml',
              language: 'yaml',
              code: `apiVersion: v1
kind: ConfigMap
metadata:
  name: api-config
data:
  LOG_LEVEL: "info"
  FEATURE_CHECKOUT_V2: "true"
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-data
spec:
  accessModes: [ReadWriteOnce]
  storageClassName: gp3
  resources:
    requests:
      storage: 100Gi`,
            },
          ]}
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 06: Helm, GitOps, RBAC & Production Security              */}
      {/* ================================================================= */}
      <ChapterSection
        id="helm-gitops-security"
        number="06"
        title="Helm, GitOps, RBAC & Production Security"
        subtitle="Scale cleanly across dev, staging, and production clusters using Helm templating, pull-based GitOps reconciliation, zero-trust NetworkPolicies, and Pod Disruption Budgets."
        difficulty="Advanced"
        readTime="6 min read"
      >
        <p>
          Managing one Deployment YAML file is pleasant. Managing 40 microservices across 3
          environments (120+ YAML files) by hand quickly turns into copy-paste drift. Production
          teams solve this with two complementary tools: <strong>Helm</strong> (packaging) and{' '}
          <strong>GitOps</strong> (continuous reconciliation).
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: 'Helm Charts',
              badge: 'Package Manager',
              description:
                'Bundles Deployments, Services, Ingresses, and HPAs into reusable Go-templated charts parameterized by a clean values.yaml per environment.',
            },
            {
              title: 'GitOps (ArgoCD / Flux)',
              badge: 'Pull Reconciliation',
              description:
                'An in-cluster agent continuously compares your Git repo against live cluster state. Manual console edits (drift) are detected and auto-reverted in seconds!',
            },
            {
              title: 'RBAC (Role & RoleBinding)',
              badge: 'Least Privilege',
              description:
                'Controls WHO (User/ServiceAccount) can perform WHICH verbs (get, list, delete) on WHICH resources—scoped to a Namespace (Role) or whole cluster (ClusterRole).',
            },
            {
              title: 'NetworkPolicies',
              badge: 'Pod Firewall',
              description:
                'By default, EVERY Pod in a cluster can talk to EVERY other Pod! NetworkPolicies enforce zero-trust allow-lists (e.g., only api-pods may reach postgres on TCP 5432).',
            },
          ]}
        />

        {/* Visual Push CI/CD vs Pull GitOps Comparison */}
        <div className="my-6 rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Architecture Comparison · Why Teams Choose Pull-Based GitOps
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
                External CI needs high-privilege cluster credentials, and once the job exits, CI has
                no idea if someone manually edited the cluster (configuration drift).
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/55 dark:bg-emerald-950/20 p-3.5 space-y-2">
              <div className="font-mono text-xs font-bold text-emerald-900 dark:text-emerald-300">
                GitOps Pull Loop (ArgoCD / Flux inside cluster)
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                <span className="rounded bg-white dark:bg-slate-900 border border-emerald-500/30 px-2 py-1 text-slate-800 dark:text-slate-200">
                  Git Repo (Source of Truth)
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
                Cluster credentials never leave the cluster, every change has a Git audit log &amp;
                PR review, and rolling back is literally <code className="font-mono">git revert</code>.
              </p>
            </div>
          </div>
        </div>

        <Callout type="takeaway" title="Kubernetes Itself Is GitOps-Shaped">
          Notice the beautiful symmetry: Kubernetes controllers reconcile{' '}
          <code className="font-mono text-xs">etcd → Cluster Nodes</code>, and GitOps agents like
          ArgoCD extend that exact same reconciliation loop one layer higher:{' '}
          <code className="font-mono text-xs">Git Repository → etcd</code>.
        </Callout>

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
  limits:   { memory: 2Gi }
autoscaling:
  enabled: true
  minReplicas: 4
  maxReplicas: 12`,
            },
            {
              label: 'networkpolicy.yaml',
              language: 'yaml',
              code: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-only-api-to-postgres
  namespace: prod
spec:
  podSelector:
    matchLabels:
      app: postgres          # applies to Postgres pods
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: shop-api  # ONLY shop-api pods can connect!
      ports:
        - protocol: TCP
          port: 5432`,
            },
            {
              label: 'pdb.yaml',
              language: 'yaml',
              code: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: shop-api-pdb
spec:
  minAvailable: 3      # refuse node drains that would leave <3 Pods ready
  selector:
    matchLabels:
      app: shop-api`,
            },
          ]}
        />

        <DeepDive title="Pod Disruption Budgets (PDBs) & Zero-Downtime Graceful Shutdown">
          <p>
            Even with 4 replicas, a routine cloud node upgrade (
            <code className="font-mono text-xs">kubectl drain</code>) can evict all of your Pods at
            once unless you define a <strong>PodDisruptionBudget (PDB)</strong>. Setting{' '}
            <code className="font-mono text-xs">minAvailable: 3</code> (or{' '}
            <code className="font-mono text-xs">maxUnavailable: 1</code>) forces the eviction API
            to drain nodes one Pod at a time—waiting for replacements to become Ready before
            touching the next Pod.
          </p>
          <p>
            Equally important is handling <strong>in-flight requests during termination</strong>.
            When a Pod starts terminating, two things happen in <em>parallel</em>: (1) kubelet sends{' '}
            <code className="font-mono text-xs">SIGTERM</code> to your container, and (2)
            EndpointSlice/kube-proxy asynchronously removes the Pod IP across every node. If your
            app exits in 50ms while a load balancer still routes requests for another 2 seconds,
            users see random 502 errors!
          </p>
          <p>
            <strong>The Battle-Tested Fix:</strong> Add a 5-second{' '}
            <code className="font-mono text-xs">lifecycle.preStop: [&quot;sleep&quot;, &quot;5&quot;]</code>{' '}
            hook so your app keeps draining final requests while Endpoint removal propagates, and
            handle <code className="font-mono text-xs">SIGTERM</code> gracefully within{' '}
            <code className="font-mono text-xs">terminationGracePeriodSeconds: 30</code>.
          </p>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 07: Production Troubleshooting & Debugging Mastery        */}
      {/* ================================================================= */}
      <ChapterSection
        id="production-troubleshooting"
        number="07"
        title="Production Troubleshooting & Debugging Mastery"
        subtitle="Stop guessing when pods break at 2 AM. Follow a crisp, repeatable diagnostic decision tree to isolate any Kubernetes failure in under 60 seconds."
        difficulty="Advanced"
        readTime="6 min read"
      >
        <p>
          Every Kubernetes outage looks intimidating at first glance—until you realize nearly 95%
          of production failures fall into just <strong>five signature states</strong>:{' '}
          <code className="font-mono text-sm">Pending</code>,{' '}
          <code className="font-mono text-sm">ImagePullBackOff</code>,{' '}
          <code className="font-mono text-sm">CrashLoopBackOff</code>,{' '}
          <code className="font-mono text-sm">OOMKilled (Exit 137)</code>, and{' '}
          <code className="font-mono text-sm">Running (but 502/Unreachable)</code>.
        </p>

        <Callout type="tip" title="The Golden 3-Command Debug Sequence">
          Whenever something breaks in Kubernetes, resist the urge to immediately restart Pods
          (which destroys forensic clues!). Always run these three commands in order:
          <br />
          <strong>1.</strong> <code className="font-mono text-xs">kubectl get pods -n &lt;ns&gt;</code>{' '}
          — spot the status &amp; restart count.
          <br />
          <strong>2.</strong>{' '}
          <code className="font-mono text-xs">kubectl describe pod &lt;pod&gt; -n &lt;ns&gt;</code>{' '}
          — read the bottom <strong>Events</strong> table &amp; <strong>Last State Exit Code</strong>.
          <br />
          <strong>3.</strong>{' '}
          <code className="font-mono text-xs">kubectl logs &lt;pod&gt; -n &lt;ns&gt; --previous</code>{' '}
          — inspect the stack trace from the container that just died (or{' '}
          <code className="font-mono text-xs">kubectl get endpoints</code> if the Pod is Running but
          unreachable).
        </Callout>

        <TroubleshootingLab />

        <CodeBlock
          filename="kubectl-incident-cheatsheet.sh"
          language="bash"
          code={`# 1. See pod phase, Ready count, restarts, and which node it landed on
kubectl get pods -n prod -o wide

# 2. Read Scheduler/Kubelet Events + Last State Exit Code (1 = app error, 137 = OOMKilled)
kubectl describe pod <pod-name> -n prod

# 3. Inspect logs from the PREVIOUS crashed container instance
kubectl logs <pod-name> -n prod --previous --tail=100

# 4. Verify a Service actually discovered Ready Pod IPs (watch out for <none>!)
kubectl get endpoints <service-name> -n prod

# 5. Live CPU/Memory usage per container (requires metrics-server)
kubectl top pods -n prod --containers

# 6. Drop an ephemeral debug sidecar into a distroless Pod with curl/dig/tcpdump
kubectl debug -it <pod-name> -n prod --image=nicolaka/netshoot --target=api`}
        />

        <Callout type="takeaway" title="You Just Unpacked Kubernetes End-to-End!">
          From the declarative thermostat loop of the Control Plane, to zero-downtime Rolling
          Updates and Probes, Service EndpointSlices and Ingress routing, Scheduler bin-packing and
          OOMKilled Exit 137, HPA autoscaling math, GitOps, and systematic incident debugging—you
          now have a complete mental model of how Kubernetes runs production infrastructure at
          scale. Pair that mastery with unified OpenTelemetry observability (metrics, logs, traces,
          and K8s events) so you catch issues before your users ever notice!
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}
