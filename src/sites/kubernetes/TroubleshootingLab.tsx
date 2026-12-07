import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Play,
  Search,
  Stethoscope,
  Terminal,
  Wrench,
  XCircle,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type SymptomId = 'pending' | 'imagepull' | 'crashloop' | 'oom' | '502';

interface DiagnosticStep {
  title: string;
  question: string;
  command: string;
  outputLines: { text: string; highlight?: 'error' | 'warn' | 'ok' | 'dim' }[];
  branchChecks: { label: string; matched: boolean }[];
  insight: string;
}

interface FailureScenario {
  id: SymptomId;
  badge: string;
  podRow: string;
  severity: 'amber' | 'rose';
  summary: string;
  steps: DiagnosticStep[];
  rootCause: string;
  fixTitle: string;
  fixCode: string;
}

const SCENARIOS: FailureScenario[] = [
  {
    id: 'pending',
    badge: 'Pending',
    podRow: 'api-7f8d9c   0/1   Pending   0   4m12s',
    severity: 'amber',
    summary: 'Pod was accepted by API Server and saved in etcd, but kube-scheduler cannot place it on any worker node.',
    steps: [
      {
        title: '1. Confirm Pod Status',
        question: 'Is the Pod stuck before even starting a container?',
        command: 'kubectl get pods -n prod',
        outputLines: [
          { text: 'NAME         READY   STATUS    RESTARTS   AGE', highlight: 'dim' },
          { text: 'api-7f8d9c   0/1     Pending   0          4m12s', highlight: 'warn' },
        ],
        branchChecks: [
          { label: 'Node assigned?', matched: false },
          { label: 'Stuck in Scheduler?', matched: true },
        ],
        insight: 'Pending with 0 restarts almost always means scheduling failed or a PersistentVolumeClaim is unbound.',
      },
      {
        title: '2. Read Scheduler Events',
        question: 'Why did kube-scheduler reject every worker node?',
        command: 'kubectl describe pod api-7f8d9c -n prod | tail -n 8',
        outputLines: [
          { text: 'Events:', highlight: 'dim' },
          { text: '  Type     Reason            From               Message', highlight: 'dim' },
          { text: '  ----     ------            ----               -------', highlight: 'dim' },
          {
            text: '  Warning  FailedScheduling  default-scheduler  0/3 nodes are available: 2 Insufficient memory, 1 node(s) had untolerated taint {gpu: true}.',
            highlight: 'error',
          },
        ],
        branchChecks: [
          { label: 'PVC unbound?', matched: false },
          { label: 'Insufficient CPU/RAM or Taint?', matched: true },
        ],
        insight: 'Bingo! The Events table spells out the exact rejection counts across every node in the cluster.',
      },
      {
        title: '3. Compare Requests vs Node Free Capacity',
        question: 'Is the Pod requesting more RAM than any node has left?',
        command: 'kubectl describe nodes | grep -A 5 "Allocated resources"',
        outputLines: [
          { text: 'node-1: memory requests 6.5Gi / 8Gi (1.5Gi free)', highlight: 'warn' },
          { text: 'node-2: memory requests 6.0Gi / 8Gi (2.0Gi free)', highlight: 'warn' },
          { text: 'Pod api-7f8d9c requests: memory: 4Gi  <-- does not fit!', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Request exceeds free RAM (4Gi > 2Gi)', matched: true },
          { label: 'Quota limit hit?', matched: false },
        ],
        insight: 'Remember: the scheduler checks resource REQUESTS, not actual live usage. A single oversized request blocks placement.',
      },
      {
        title: '4. Apply Verified Fix',
        question: 'Right-size requests or scale up the node group.',
        command: 'kubectl apply -f deploy-api.yaml',
        outputLines: [
          { text: 'deployment.apps/api configured', highlight: 'ok' },
          { text: 'api-9c2d1e   1/1     Running   0          6s', highlight: 'ok' },
        ],
        branchChecks: [
          { label: 'Right-size memory request (1Gi) OR add node', matched: true },
        ],
        insight: 'Once memory request fits (or Cluster Autoscaler adds a node), kube-scheduler immediately binds the Pod.',
      },
    ],
    rootCause: 'Pod requested 4Gi RAM, but general nodes only had ≤2Gi unallocated and node-3 carried an untolerated GPU taint.',
    fixTitle: 'Right-size requests (or enable Cluster Autoscaler)',
    fixCode: `resources:
  requests:
    cpu: "500m"
    memory: "1Gi"   # lowered from 4Gi to match real footprint
  limits:
    memory: "2Gi"`,
  },
  {
    id: 'imagepull',
    badge: 'ImagePullBackOff',
    podRow: 'worker-5b2e1   0/1   ImagePullBackOff   0   2m05s',
    severity: 'rose',
    summary: 'Pod was scheduled onto a node, but containerd/kubelet failed to pull the container image from the registry.',
    steps: [
      {
        title: '1. Spot Pull Failure',
        question: 'Is kubelet retrying an image download with backoff?',
        command: 'kubectl get pods -n prod',
        outputLines: [
          { text: 'NAME           READY   STATUS             RESTARTS   AGE', highlight: 'dim' },
          { text: 'worker-5b2e1   0/1     ImagePullBackOff   0          2m05s', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Container started?', matched: false },
          { label: 'Failed during image pull?', matched: true },
        ],
        insight: 'ImagePullBackOff happens BEFORE your app code ever runs — the issue is the image tag, registry URL, or pull credentials.',
      },
      {
        title: '2. Inspect Registry Error in Describe',
        question: 'Did the registry return 404 Not Found or 401 Unauthorized?',
        command: 'kubectl describe pod worker-5b2e1 -n prod | tail -n 7',
        outputLines: [
          { text: '  Normal   Pulling   kubelet  Pulling image "ghcr.io/acme/worker:v2.4.1"', highlight: 'dim' },
          {
            text: '  Warning  Failed    kubelet  Failed to pull image "ghcr.io/acme/worker:v2.4.1": unauthorized: authentication required',
            highlight: 'error',
          },
          { text: '  Warning  Failed    kubelet  Error: ErrImagePull → Back-off pulling image', highlight: 'warn' },
        ],
        branchChecks: [
          { label: 'Tag typo (manifest unknown)?', matched: false },
          { label: '401 Unauthorized (missing imagePullSecret)?', matched: true },
        ],
        insight: 'The message "unauthorized: authentication required" proves the tag exists in a private registry, but the Pod lacks credentials.',
      },
      {
        title: '3. Verify imagePullSecrets on Pod / ServiceAccount',
        question: 'Does the namespace have the registry secret attached?',
        command: 'kubectl get secret regcred -n prod',
        outputLines: [
          { text: 'Error from server (NotFound): secrets "regcred" not found', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Secret exists in namespace prod?', matched: false },
          { label: 'Missing docker-registry Secret', matched: true },
        ],
        insight: 'Kubernetes Secrets are namespace-scoped! Creating regcred in "default" does NOT make it visible in "prod".',
      },
      {
        title: '4. Create Registry Secret & Attach',
        question: 'Provide docker-registry credentials in the same namespace.',
        command: 'kubectl create secret docker-registry regcred -n prod ...',
        outputLines: [
          { text: 'secret/regcred created', highlight: 'ok' },
          { text: 'worker-5b2e1   1/1     Running   0          11s', highlight: 'ok' },
        ],
        branchChecks: [{ label: 'Image pulled & container started', matched: true }],
        insight: 'Kubelet automatically retries pulling on its next backoff tick and transitions straight to Running.',
      },
    ],
    rootCause: 'Private registry returned 401 Unauthorized because the docker-registry imagePullSecret was missing in the prod namespace.',
    fixTitle: 'Create the pull secret in the target namespace & reference it',
    fixCode: `kubectl create secret docker-registry regcred \\
  --namespace=prod \\
  --docker-server=ghcr.io \\
  --docker-username=ci-bot \\
  --docker-password="$GHCR_TOKEN"

# In Deployment spec.template.spec:
imagePullSecrets:
  - name: regcred`,
  },
  {
    id: 'crashloop',
    badge: 'CrashLoopBackOff',
    podRow: 'billing-9c4a2   0/1   CrashLoopBackOff   6 (2m ago)   9m',
    severity: 'rose',
    summary: 'Container starts, crashes repeatedly, and kubelet enforces an exponential restart delay (10s → 20s → 40s → 5m).',
    steps: [
      {
        title: '1. Identify Restart Loop',
        question: 'Is the container starting and immediately dying?',
        command: 'kubectl get pods -n prod',
        outputLines: [
          { text: 'NAME            READY   STATUS             RESTARTS      AGE', highlight: 'dim' },
          { text: 'billing-9c4a2   0/1     CrashLoopBackOff   6 (2m ago)    9m', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Image pulled OK?', matched: true },
          { label: 'Process crashing on startup?', matched: true },
        ],
        insight: 'CrashLoopBackOff is NOT a root cause — it is a symptom meaning "your process keeps exiting non-zero."',
      },
      {
        title: '2. Check Last Termination Exit Code',
        question: 'Was it killed by the OS (137/139) or an app error (1)?',
        command: 'kubectl describe pod billing-9c4a2 -n prod | grep -A 6 "Last State"',
        outputLines: [
          { text: '    Last State:     Terminated', highlight: 'warn' },
          { text: '      Reason:       Error', highlight: 'error' },
          { text: '      Exit Code:    1', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Exit Code 137 (OOMKilled)?', matched: false },
          { label: 'Exit Code 1 (App Exception)?', matched: true },
        ],
        insight: 'Exit Code 1 means your application exited voluntarily with an uncaught error — time to read the PREVIOUS container logs!',
      },
      {
        title: '3. Read Logs from the Crashed Instance (--previous)',
        question: 'What did the app print right before dying?',
        command: 'kubectl logs billing-9c4a2 -n prod --previous --tail=6',
        outputLines: [
          { text: 'INFO  Starting billing-service v3.1.0...', highlight: 'dim' },
          { text: 'INFO  Loading configuration from environment...', highlight: 'dim' },
          {
            text: 'FATAL Missing required env var: STRIPE_WEBHOOK_SECRET',
            highlight: 'error',
          },
          { text: 'Process exited with status 1', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Missing ConfigMap/Secret env var', matched: true },
          { label: 'Port conflict / bad CMD?', matched: false },
        ],
        insight: 'Always pass --previous (or -p) when debugging CrashLoopBackOff so you read the dead container’s final stack trace!',
      },
      {
        title: '4. Inject Missing Secret & Roll Out',
        question: 'Add the missing key to the Kubernetes Secret and restart.',
        command: 'kubectl rollout restart deploy/billing -n prod',
        outputLines: [
          { text: 'deployment.apps/billing restarted', highlight: 'ok' },
          { text: 'billing-4e1a8   1/1     Running   0   9s', highlight: 'ok' },
        ],
        branchChecks: [{ label: 'App boots cleanly & passes probes', matched: true }],
        insight: 'With STRIPE_WEBHOOK_SECRET present, the process stays up and transitions cleanly to 1/1 Running.',
      },
    ],
    rootCause: 'Application exited with Exit Code 1 on boot due to missing required environment variable STRIPE_WEBHOOK_SECRET.',
    fixTitle: 'Add the missing key to Secret & trigger rollout',
    fixCode: `kubectl patch secret billing-secrets -n prod \\
  -p '{"stringData":{"STRIPE_WEBHOOK_SECRET":"whsec_live_..."}}'

kubectl rollout restart deployment/billing -n prod`,
  },
  {
    id: 'oom',
    badge: 'OOMKilled (137)',
    podRow: 'analytics-3d1f0   0/1   OOMKilled   4   15m',
    severity: 'rose',
    summary: 'Container exceeded its cgroup memory limit, so the Linux kernel OOM Killer terminated it immediately with SIGKILL (128 + 9 = 137).',
    steps: [
      {
        title: '1. Observe OOMKilled Status',
        question: 'Is the pod dying mid-traffic without an app stack trace?',
        command: 'kubectl get pods -n prod',
        outputLines: [
          { text: 'NAME              READY   STATUS      RESTARTS   AGE', highlight: 'dim' },
          { text: 'analytics-3d1f0   0/1     OOMKilled   4          15m', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Graceful shutdown?', matched: false },
          { label: 'Hard kernel kill (OOM)?', matched: true },
        ],
        insight: 'Because SIGKILL cannot be caught, app logs often just stop mid-sentence right before the pod restarts!',
      },
      {
        title: '2. Confirm Exit Code 137 & Memory Limit',
        question: 'Did the container hit its configured limits.memory ceiling?',
        command: 'kubectl describe pod analytics-3d1f0 -n prod | grep -A 6 "Last State"',
        outputLines: [
          { text: '    Limits:         memory: 512Mi', highlight: 'warn' },
          { text: '    Last State:     Terminated', highlight: 'warn' },
          { text: '      Reason:       OOMKilled', highlight: 'error' },
          { text: '      Exit Code:    137', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Exit Code 137 confirmed', matched: true },
          { label: 'Liveness probe timeout?', matched: false },
        ],
        insight: 'Exit Code 137 = 128 + 9 (SIGKILL). The container tried to allocate >512Mi of RAM inside its cgroup.',
      },
      {
        title: '3. Check Peak Memory vs Leak Trend',
        question: 'Is 512Mi simply too tight, or is memory leaking monotonically?',
        command: 'kubectl top pod analytics-3d1f0 -n prod --containers',
        outputLines: [
          { text: 'POD               NAME        CPU(cores)   MEMORY(bytes)', highlight: 'dim' },
          { text: 'analytics-3d1f0   analytics   180m         498Mi  (97% of 512Mi limit!)', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'JVM/Node heap exceeds 512Mi ceiling', matched: true },
          { label: 'Fix: Raise limit + set runtime heap cap', matched: true },
        ],
        insight: 'Pro tip: For Node.js (--max-old-space-size) or JVM (-XX:MaxRAMPercentage), cap heap at ~75% of the container limit so GC runs before Linux OOM Killer strikes.',
      },
      {
        title: '4. Raise Memory Limit & Cap Runtime Heap',
        question: 'Give the workload realistic headroom and verify stability.',
        command: 'kubectl apply -f deploy-analytics.yaml',
        outputLines: [
          { text: 'deployment.apps/analytics configured', highlight: 'ok' },
          { text: 'analytics-8f2c9   1/1     Running   0   14m  (MEM: 640Mi / 1Gi)', highlight: 'ok' },
        ],
        branchChecks: [{ label: 'Zero OOMKills under peak load', matched: true }],
        insight: 'Pairing a 1Gi memory limit with an explicit runtime heap cap prevents sudden SIGKILL crashes.',
      },
    ],
    rootCause: 'Container hit its 512Mi cgroup memory limit during batch aggregation, causing Linux OOM Killer to send SIGKILL (Exit Code 137).',
    fixTitle: 'Increase memory limit and configure runtime heap cap',
    fixCode: `env:
  - name: NODE_OPTIONS
    value: "--max-old-space-size=768"
resources:
  requests:
    memory: "768Mi"
  limits:
    memory: "1Gi"`,
  },
  {
    id: '502',
    badge: '502 / Unreachable',
    podRow: 'frontend-2a7b8   1/1   Running   0   32m  (HTTP 502!)',
    severity: 'amber',
    summary: 'Pods look 1/1 Running, yet Ingress or internal callers get 502 Bad Gateway / 503 Service Unavailable!',
    steps: [
      {
        title: '1. Confirm Pods Are Actually Running & Ready',
        question: 'Are the Pods healthy, meaning the break is in the networking layer?',
        command: 'kubectl get pods -n prod --show-labels',
        outputLines: [
          { text: 'NAME             READY   STATUS    LABELS', highlight: 'dim' },
          { text: 'frontend-2a7b8   1/1     Running   app=frontend,tier=ui', highlight: 'ok' },
        ],
        branchChecks: [
          { label: 'Pod 1/1 Ready?', matched: true },
          { label: 'Networking / Service mismatch?', matched: true },
        ],
        insight: 'When Pods are 1/1 Running and curl fails with 502/503, inspect the Service Endpoints immediately!',
      },
      {
        title: '2. Inspect Service Endpoints',
        question: 'Did the Service discover your Pod IPs?',
        command: 'kubectl get endpoints frontend-svc -n prod',
        outputLines: [
          { text: 'NAME           ENDPOINTS   AGE', highlight: 'dim' },
          { text: 'frontend-svc   <none>      32m', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Endpoints populated?', matched: false },
          { label: 'Endpoints is <none>!', matched: true },
        ],
        insight: 'ENDPOINTS: <none> is the #1 smoking gun in Kubernetes networking. The Service cannot find ANY matching Ready pods!',
      },
      {
        title: '3. Diff Service Selector vs Pod Labels & targetPort',
        question: 'Does spec.selector match the Pod labels, and is targetPort right?',
        command: 'kubectl describe svc frontend-svc -n prod',
        outputLines: [
          { text: 'Selector:          app=web   <-- MISMATCH! Pods have app=frontend', highlight: 'error' },
          { text: 'Port:              http  80/TCP', highlight: 'dim' },
          { text: 'TargetPort:        3000/TCP  (Container listens on 3000)', highlight: 'ok' },
          { text: 'Endpoints:         <none>', highlight: 'error' },
        ],
        branchChecks: [
          { label: 'Selector label typo (app=web vs app=frontend)', matched: true },
          { label: 'NetworkPolicy blocking ingress?', matched: false },
        ],
        insight: 'Services link to Pods purely by label selectors. One character difference leaves Endpoints empty.',
      },
      {
        title: '4. Fix Selector Label & Verify Endpoints Populate',
        question: 'Update Service selector to match Pod labels.',
        command: 'kubectl apply -f svc-frontend.yaml && kubectl get ep frontend-svc -n prod',
        outputLines: [
          { text: 'service/frontend-svc configured', highlight: 'ok' },
          { text: 'frontend-svc   10.244.1.22:3000,10.244.2.15:3000   33m', highlight: 'ok' },
        ],
        branchChecks: [{ label: 'Endpoints populated → HTTP 200 OK', matched: true }],
        insight: 'The moment selectors match, EndpointSlice updates within milliseconds and Ingress returns 200 OK.',
      },
    ],
    rootCause: 'Service selector targeted "app: web", while the Deployment Pods carried label "app: frontend", leaving Service Endpoints empty (<none>).',
    fixTitle: 'Align Service spec.selector with Pod template labels',
    fixCode: `apiVersion: v1
kind: Service
metadata:
  name: frontend-svc
spec:
  selector:
    app: frontend    # fixed from "app: web"
  ports:
    - port: 80
      targetPort: 3000`,
  },
];

export function TroubleshootingLab() {
  const [scenarioId, setScenarioId] = useState<SymptomId>('crashloop');
  const [stepIndex, setStepIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const currentStep = scenario.steps[stepIndex];
  const isFinalStep = stepIndex === scenario.steps.length - 1;

  const selectScenario = (id: SymptomId) => {
    clearTimers();
    setAutoRunning(false);
    setScenarioId(id);
    setStepIndex(0);
    setCopied(false);
  };

  const handleAutoDiagnose = () => {
    clearTimers();
    setAutoRunning(true);
    setStepIndex(0);
    scenario.steps.forEach((_, idx) => {
      if (idx === 0) return;
      const t = window.setTimeout(() => {
        setStepIndex(idx);
        if (idx === scenario.steps.length - 1) {
          setAutoRunning(false);
        }
      }, idx * 950);
      timersRef.current.push(t);
    });
  };

  const handleCopyFix = async () => {
    try {
      await navigator.clipboard.writeText(scenario.fixCode);
      setCopied(true);
      const t = window.setTimeout(() => setCopied(false), 1800);
      timersRef.current.push(t);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleReset = () => {
    clearTimers();
    setAutoRunning(false);
    setStepIndex(0);
    setCopied(false);
  };

  return (
    <InteractiveLab
      title="Interactive K8s Production Troubleshooting Decision Tree"
      subtitle="Pick a broken cluster symptom and step through the exact diagnostic tree from kubectl get → describe → logs → verified fix."
      badge="Lab 06 · Debug Decision Tree"
      onReset={handleReset}
      controls={
        <button
          type="button"
          onClick={handleAutoDiagnose}
          disabled={autoRunning}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          {autoRunning ? 'Diagnosing...' : 'Auto-Diagnose'}
        </button>
      }
    >
      <div className="space-y-4">
        {/* Symptom Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {SCENARIOS.map((sc) => {
            const active = sc.id === scenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => selectScenario(sc.id)}
                className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                  active
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                    : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[11px] font-bold truncate">{sc.badge}</span>
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      active
                        ? 'bg-white'
                        : sc.severity === 'rose'
                          ? 'bg-rose-500'
                          : 'bg-amber-500'
                    }`}
                  />
                </div>
                <div
                  className={`mt-0.5 font-mono text-[9.5px] truncate ${
                    active ? 'text-indigo-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {sc.podRow.split(' ')[0]}
                </div>
              </button>
            );
          })}
        </div>

        {/* Scenario Alert Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Stethoscope className="h-4 w-4 text-indigo-500 shrink-0" />
            <span className="text-xs text-slate-700 dark:text-slate-300">{scenario.summary}</span>
          </div>
          <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
            Step {stepIndex + 1} / {scenario.steps.length}
          </span>
        </div>

        {/* Main Split: Visual Decision Tree (Left) + Live Terminal & Fix (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Interactive Visual Flowchart */}
          <div className="lg:col-span-5 space-y-2">
            {scenario.steps.map((step, idx) => {
              const isCurrent = idx === stepIndex;
              const isDone = idx < stepIndex;
              const isLocked = idx > stepIndex;

              return (
                <div key={step.title} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      setAutoRunning(false);
                      setStepIndex(idx);
                    }}
                    className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                      isCurrent
                        ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40 ring-2 ring-indigo-500/25 shadow-xs'
                        : isDone
                          ? 'border-emerald-500/35 bg-emerald-50/40 dark:bg-emerald-950/15 hover:border-emerald-500/60'
                          : 'border-zinc-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {step.title}
                      </span>
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : isCurrent ? (
                        <Search className="h-4 w-4 text-indigo-500 shrink-0 animate-pulse" />
                      ) : (
                        <span className="font-mono text-[10px] text-slate-400">click</span>
                      )}
                    </div>
                    <p className="mt-1 text-[11.5px] text-slate-600 dark:text-slate-400">
                      {step.question}
                    </p>

                    {/* Decision Branches */}
                    {!isLocked && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {step.branchChecks.map((branch) => (
                          <span
                            key={branch.label}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                              branch.matched
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                : 'bg-zinc-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 line-through'
                            }`}
                          >
                            {branch.matched ? (
                              <CheckCircle2 className="h-2.5 w-2.5" />
                            ) : (
                              <XCircle className="h-2.5 w-2.5" />
                            )}
                            {branch.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>

                  {idx < scenario.steps.length - 1 && (
                    <div className="flex justify-center py-0.5">
                      <div
                        className={`h-3 w-0.5 transition-colors ${
                          idx < stepIndex
                            ? 'bg-emerald-500'
                            : 'bg-zinc-300 dark:bg-slate-700'
                        }`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: Live Terminal Clue + Insight + Root Cause Fix */}
          <div className="lg:col-span-7 space-y-3.5">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${scenarioId}-${stepIndex}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-3.5"
              >
                {/* Live kubectl Terminal */}
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100 shadow-md">
                  <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
                    <div className="flex items-center gap-2 font-mono text-xs text-indigo-300 truncate">
                      <Terminal className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">$ {currentStep.command}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">prod-cluster</span>
                  </div>
                  <div className="p-3.5 font-mono text-[12px] leading-6 overflow-x-auto space-y-0.5">
                    {currentStep.outputLines.map((line, i) => (
                      <div
                        key={i}
                        className={
                          line.highlight === 'error'
                            ? 'rounded bg-rose-500/18 px-1.5 text-rose-300 font-bold'
                            : line.highlight === 'warn'
                              ? 'rounded bg-amber-500/15 px-1.5 text-amber-300 font-semibold'
                              : line.highlight === 'ok'
                                ? 'rounded bg-emerald-500/15 px-1.5 text-emerald-300 font-semibold'
                                : 'text-slate-400'
                        }
                      >
                        {line.text}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Diagnostic Insight */}
                <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 text-xs leading-relaxed text-indigo-950 dark:text-indigo-200">
                  <strong className="font-bold mr-1">SRE Clue:</strong>
                  {currentStep.insight}
                </div>

                {/* Next Step Button or Final Root Cause + Copyable Fix */}
                {!isFinalStep ? (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.min(scenario.steps.length - 1, i + 1))}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
                  >
                    Continue to {scenario.steps[stepIndex + 1].title}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/25 p-3.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200 mb-1">
                        <AlertTriangle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        Verified Root Cause
                      </div>
                      <p className="text-xs leading-relaxed text-emerald-950 dark:text-emerald-200/90">
                        {scenario.rootCause}
                      </p>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300">
                          <Wrench className="h-3.5 w-3.5" />
                          Fix: {scenario.fixTitle}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyFix}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                        >
                          {copied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copied ? 'Copied' : 'Copy Fix'}
                        </button>
                      </div>
                      <pre className="overflow-x-auto p-3.5 font-mono text-[12px] leading-6 text-slate-200">
                        <code>{scenario.fixCode}</code>
                      </pre>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
