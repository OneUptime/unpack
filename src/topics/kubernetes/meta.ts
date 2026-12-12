import type { TopicMeta } from '../../content/types.ts';

export const kubernetes: TopicMeta = {
  slug: 'kubernetes',
  headline: 'Kubernetes, unpacked.',
  next: ['terraform', 'observability'],
  lessons: [
    {
      id: 'desired-state',
      title: 'What problem does Kubernetes actually solve?',
      short: 'Desired state',
      summary:
        'You tell Kubernetes what you want running; controllers compare that with what is actually running and fix the difference, forever.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['reconciliation loop', 'controller', 'self-healing', 'declarative', 'replicas'],
    },
    {
      id: 'control-plane',
      title: 'What happens when you run kubectl apply?',
      short: 'Control plane',
      summary:
        'Your YAML goes to the API server, is saved in etcd, gets a node from the scheduler and becomes a running container thanks to the kubelet.',
      level: 'Beginner',
      minutes: 8,
      keywords: ['api server', 'etcd', 'scheduler', 'kubelet', 'controller manager', 'kubectl'],
    },
    {
      id: 'deployments-and-probes',
      title: 'How do Deployments roll out a new version safely?',
      short: 'Rollouts & probes',
      summary:
        'A Deployment swaps pods a few at a time and only sends traffic to pods whose readiness probe says they are ready.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['rolling update', 'maxsurge', 'maxunavailable', 'readiness probe', 'liveness probe', 'rollback'],
    },
    {
      id: 'config-and-secrets',
      title: 'How do you configure an app without rebuilding its image?',
      short: 'Config & Secrets',
      summary:
        'Settings live in ConfigMaps and Secrets, outside the image, and reach your app as environment variables or files; a Secret is only base64-encoded, so lock down who can read it.',
      level: 'Intermediate',
      minutes: 8,
      keywords: [
        'configmap',
        'secret',
        'environment variables',
        'envfrom',
        'volume mount',
        'base64',
        'rollout restart',
        'encryption at rest',
        'external secrets',
      ],
    },
    {
      id: 'services-and-ingress',
      title: 'How does traffic find a pod that keeps moving?',
      short: 'Services & Ingress',
      summary:
        'A Service gives a changing set of pods one stable name and address, and an Ingress routes outside traffic to the right Service.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['clusterip', 'label selector', 'kube-proxy', 'coredns', 'ingress', 'gateway api'],
    },
    {
      id: 'scheduling-and-resources',
      title: 'How does Kubernetes decide where a pod runs?',
      short: 'Scheduling',
      summary:
        'The scheduler packs pods onto nodes using their resource requests; limits cap what they use, and going over a memory limit gets a container killed.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['requests', 'limits', 'pending', 'oomkilled', 'cpu throttling', 'qos'],
    },
    {
      id: 'autoscaling',
      title: 'How does Kubernetes scale with traffic?',
      short: 'Autoscaling',
      summary:
        'The Horizontal Pod Autoscaler adds or removes pods to keep a metric near its target, and the cluster autoscaler adds nodes when pods don’t fit.',
      level: 'Advanced',
      minutes: 7,
      keywords: ['hpa', 'cluster autoscaler', 'target utilization', 'replicas', 'scale out'],
    },
    {
      id: 'debugging',
      title: 'Why is my pod not running?',
      short: 'Debugging',
      summary:
        'Most broken pods are Pending, CrashLoopBackOff, ImagePullBackOff or OOMKilled — and each status points to a specific, fixable cause.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['crashloopbackoff', 'imagepullbackoff', 'pending', 'oomkilled', 'kubectl describe', 'events'],
    },
  ],
  outcomes: [
    'Explain how controllers keep a desired state true by observing, comparing and acting, and why a deleted pod comes straight back.',
    'Follow one `kubectl apply` through the API server, etcd, controllers, scheduler and kubelet, and tell which one to check when something stalls.',
    'Roll out new versions safely with `maxSurge`, `maxUnavailable` and readiness probes, and keep liveness probes from causing restart loops.',
    'Give pods a stable address with a Service and label selectors, and route outside traffic by host and path with an Ingress or Gateway.',
    'Set requests and limits that place pods sensibly and avoid OOM kills, and predict how autoscalers add pods and nodes during a traffic spike.',
    'Diagnose a pod that is Pending, crash-looping, failing to pull its image or OOMKilled, using `kubectl describe` and `kubectl logs --previous`.',
  ],
  glossary: [
    {
      term: 'Desired state',
      def: 'A description of what should be true, such as “three copies of web, running version 2”. Kubernetes stores it and treats every difference from reality as a problem to fix.',
      lesson: 'desired-state',
    },
    {
      term: 'Controller',
      def: 'A program inside Kubernetes that watches one kind of object and loops forever: observe what is running, compare it with the desired state, act on the difference. This is called reconciling.',
      lesson: 'desired-state',
    },
    {
      term: 'Node',
      def: 'One machine, physical or virtual, that runs your containers. A cluster is a group of nodes managed together.',
      lesson: 'desired-state',
    },
    {
      term: 'Pod',
      def: 'The smallest thing Kubernetes runs: one or more containers that share an IP address and always run together on one node. A lost pod is replaced by a new one, never repaired.',
      lesson: 'desired-state',
    },
    {
      term: 'Control plane',
      def: 'The programs that store what you asked for and decide what should happen: the API server, etcd, the scheduler and the controller manager. Your containers run elsewhere, on the worker nodes.',
      lesson: 'control-plane',
    },
    {
      term: 'etcd',
      def: 'The key-value database where the control plane keeps every object in the cluster. Only the API server talks to it, and it usually runs as 3 or 5 members, a majority of which must confirm every write.',
      lesson: 'control-plane',
    },
    {
      term: 'kubelet',
      def: 'The agent on every node. It watches for pods assigned to its node, starts their containers, runs their probes and restarts containers that crash.',
      lesson: 'control-plane',
    },
    {
      term: 'Deployment',
      def: 'An object that keeps a set number of identical pods running. When you change its pod template, it replaces them a few at a time — a rolling update — so the app keeps serving.',
      lesson: 'deployments-and-probes',
    },
    {
      term: 'Probe',
      def: 'A check the kubelet runs against a container every few seconds: an HTTP request, a TCP connection or a command. A failing readiness probe stops traffic to the pod; a failing liveness probe restarts the container.',
      lesson: 'deployments-and-probes',
    },
    {
      term: 'ConfigMap and Secret',
      def: 'Objects that keep settings and credentials out of the image, so the same image runs in every environment. Pods read them as environment variables or mounted files. A Secret is only base64-encoded: access rules and encryption at rest keep it private, not the encoding.',
      lesson: 'config-and-secrets',
    },
    {
      term: 'Service',
      def: 'A stable virtual IP address and DNS name in front of a changing set of pods. It spreads connections across every pod that matches its label selector and is ready.',
      lesson: 'services-and-ingress',
    },
    {
      term: 'Label',
      def: 'A key-value tag on any Kubernetes object, such as `app=web`. Services and Deployments find their pods by label, using a selector, never by name.',
      lesson: 'services-and-ingress',
    },
    {
      term: 'Ingress',
      def: 'HTTP routing rules, by host name and URL path, that an ingress controller applies to send outside traffic to the right Service. Its successor, the Gateway API, does the same job with more features.',
      lesson: 'services-and-ingress',
    },
    {
      term: 'Requests and limits',
      def: 'A request is the CPU and memory a container reserves, and the scheduler places pods by it. A limit is the most it may use: over its CPU limit it is throttled, over its memory limit it is OOMKilled.',
      lesson: 'scheduling-and-resources',
    },
    {
      term: 'Horizontal Pod Autoscaler',
      def: 'A controller that changes a Deployment’s replica count to keep a metric near a target, usually average CPU as a share of each pod’s request. Often shortened to HPA.',
      lesson: 'autoscaling',
    },
    {
      term: 'CrashLoopBackOff',
      def: 'A pod status meaning a container keeps exiting, and Kubernetes waits longer before each restart: 10 seconds, then 20, then 40, up to five minutes. `kubectl logs --previous` shows what it printed before it died.',
      lesson: 'debugging',
    },
  ],
  faq: [
    {
      q: 'Is Kubernetes the same as Docker?',
      a: 'No. Docker builds images and runs containers on one machine. Kubernetes runs containers across a cluster of machines and keeps them in the state you asked for: it replaces failed pods, rolls out new versions and scales with traffic. It usually doesn’t run containers through Docker at all, but through a runtime such as containerd, and it runs the same images Docker builds.',
    },
    {
      q: 'Do I need Kubernetes for a small app?',
      a: 'Often not. Kubernetes pays off when you run many services across several machines and need self-healing, rolling deploys and autoscaling. One app on one or two servers is usually simpler with Docker Compose or a managed container service. If you do choose Kubernetes, a managed cluster such as EKS, GKE or AKS runs the control plane for you.',
    },
    {
      q: 'What is the difference between a pod and a container?',
      a: 'A container is an isolated process started from an image. A pod is Kubernetes’ wrapper around one or more containers that always run together on the same node and share one IP address. Kubernetes schedules and scales whole pods, never single containers. Most pods hold one app container, sometimes with a helper beside it, such as a proxy or a log shipper.',
    },
    {
      q: 'Why does my pod come back after I delete it?',
      a: 'Because it belongs to a Deployment, or another controller, whose desired state still asks for the same number of replicas. The controller counts one pod short and creates a replacement within seconds, with a new name and IP address. To run fewer pods, change the desired state: lower `replicas` in the YAML, run `kubectl scale deploy/web --replicas=0`, or delete the Deployment.',
    },
    {
      q: 'What does CrashLoopBackOff mean, and how do I fix it?',
      a: 'It means a container keeps exiting and Kubernetes waits longer before each restart, up to five minutes. Run `kubectl logs --previous` on the pod to see what the crashed container printed, then `kubectl describe pod` for its exit code and events. Exit code 1 is usually the app’s own error; 137 with OOMKilled means it hit its memory limit; “Liveness probe failed” in the events means a failing probe keeps restarting it.',
    },
    {
      q: 'Why is my pod stuck in Pending?',
      a: 'Usually because no node has enough unreserved CPU or memory left for its requests. Run `kubectl describe pod` and read the events at the bottom: they say exactly what was missing, such as “Insufficient memory”. The scheduler counts requests, not real usage, so a quiet cluster can still be full. Lower the requests, free up room or add nodes, which a cluster autoscaler can do for you.',
    },
  ],
  cheatsheet: {
    title: 'kubectl, the useful parts',
    items: [
      { cmd: 'kubectl get pods -o wide', does: 'Pods, their status and which node they run on' },
      { cmd: 'kubectl describe pod web-7d9f', does: 'Everything about a pod, including recent events' },
      { cmd: 'kubectl logs web-7d9f --previous', does: 'Logs from the container’s last crash' },
      { cmd: 'kubectl apply -f app.yaml', does: 'Make the cluster match this file' },
      { cmd: 'kubectl rollout status deploy/web', does: 'Watch a rollout until it finishes' },
      { cmd: 'kubectl rollout undo deploy/web', does: 'Go back to the previous version' },
      { cmd: 'kubectl create configmap web-config --from-literal=LOG_LEVEL=info', does: 'Keep a setting outside the image' },
      { cmd: 'kubectl rollout restart deploy/web', does: 'Replace every pod so it picks up changed config' },
      { cmd: 'kubectl scale deploy/web --replicas=5', does: 'Run five copies' },
      { cmd: 'kubectl get events --sort-by=.lastTimestamp', does: 'What the cluster has been doing, newest last' },
      { cmd: 'kubectl exec -it web-7d9f -- sh', does: 'Open a shell inside a pod' },
      { cmd: 'kubectl port-forward svc/web 8080:80', does: 'Reach a Service from your laptop' },
      { cmd: 'kubectl top pods', does: 'CPU and memory use per pod' },
      { cmd: 'kubectl get hpa', does: 'Autoscalers, their targets and current replicas' },
    ],
  },
};
