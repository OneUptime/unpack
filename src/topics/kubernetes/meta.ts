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
  cheatsheet: {
    title: 'kubectl, the useful parts',
    items: [
      { cmd: 'kubectl get pods -o wide', does: 'Pods, their status and which node they run on' },
      { cmd: 'kubectl describe pod web-7d9f', does: 'Everything about a pod, including recent events' },
      { cmd: 'kubectl logs web-7d9f --previous', does: 'Logs from the container’s last crash' },
      { cmd: 'kubectl apply -f app.yaml', does: 'Make the cluster match this file' },
      { cmd: 'kubectl rollout status deploy/web', does: 'Watch a rollout until it finishes' },
      { cmd: 'kubectl rollout undo deploy/web', does: 'Go back to the previous version' },
      { cmd: 'kubectl scale deploy/web --replicas=5', does: 'Run five copies' },
      { cmd: 'kubectl get events --sort-by=.lastTimestamp', does: 'What the cluster has been doing, newest last' },
      { cmd: 'kubectl exec -it web-7d9f -- sh', does: 'Open a shell inside a pod' },
      { cmd: 'kubectl port-forward svc/web 8080:80', does: 'Reach a Service from your laptop' },
      { cmd: 'kubectl top pods', does: 'CPU and memory use per pod' },
      { cmd: 'kubectl get hpa', does: 'Autoscalers, their targets and current replicas' },
    ],
  },
};
