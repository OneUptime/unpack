import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Globe, Signpost, Waypoints } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Chip,
  CodeBlock,
  CodeTabs,
  Col,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Note,
  Quiz,
  Row,
  SceneLabel,
  Segmented,
  Table,
  Takeaways,
  Term,
  Warning,
} from '../../../learn';
import { Pod, type PodPhase } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: pod IPs change, a Service doesn't                         */
/* ------------------------------------------------------------------ */

const ipSteps = [
  <>
    The <b>frontend</b> needs the <b>api</b>. It could call one api pod directly, at its address <code>10.1.2.7</code>.
    That works, for now.
  </>,
  <>
    A rollout replaces that pod. Its successor gets a <b>new IP</b>, <code>10.1.3.4</code>. The frontend still calls the
    old address, and nothing answers.
  </>,
  <>
    The fix is a <b>Service</b>: one stable virtual IP, <code>10.96.41.207</code>, and one DNS name, <code>api</code>.
    The frontend only ever calls that.
  </>,
  <>
    The Service keeps a live list of where to send traffic, its <b>endpoints</b>: every <b>ready</b> pod whose labels
    match its selector, <code>app: api</code>.
  </>,
  <>
    Pods keep coming and going, and the list follows within seconds. Traffic is spread over whatever is in it, and the
    frontend never notices.
  </>,
];

interface IpPod {
  key: string;
  ip: string;
  /** Phase at each step; undefined = not shown. */
  at: (PodPhase | undefined)[];
}

const IP_PODS: IpPod[] = [
  { key: 'a', ip: '10.1.0.4', at: ['running', 'running', 'running', 'running', 'running'] },
  { key: 'b', ip: '10.1.2.7', at: ['running', 'lost', undefined, undefined, undefined] },
  { key: 'b2', ip: '10.1.3.4', at: [undefined, 'new', 'running', 'running', 'running'] },
  { key: 'c', ip: '10.1.1.9', at: ['running', 'running', 'running', 'running', 'lost'] },
  { key: 'c2', ip: '10.1.2.15', at: [undefined, undefined, undefined, undefined, 'new'] },
];

function StableAddress() {
  return (
    <Figure title="Pod addresses change. A Service’s doesn’t." steps={ipSteps}>
      {(step) => {
        const hasSvc = step >= 2;
        const pods = IP_PODS.filter((p) => p.at[step] !== undefined);
        const endpoints = pods.filter((p) => p.at[step] === 'running' || p.at[step] === 'new');
        return (
          <Row gap={3}>
            <Node icon={Box} label="frontend" sub="a pod" layoutId="ip-frontend" />
            {hasSvc ? (
              <>
                <Arrow label="http://api" flow active />
                <Node
                  icon={Waypoints}
                  label="Service: api"
                  sub="10.96.41.207"
                  active={step === 2 || step === 3}
                  className="sm:max-w-[230px]"
                >
                  {step >= 3 && (
                    <span className="flex max-w-[200px] flex-wrap gap-1">
                      {endpoints.map((p) => (
                        <motion.span key={p.key} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
                          <Chip tone={p.at[step] === 'new' ? 'accent' : 'neutral'}>{p.ip}</Chip>
                        </motion.span>
                      ))}
                    </span>
                  )}
                </Node>
                <Arrow label="spread" flow active />
              </>
            ) : (
              <Arrow
                label={step === 0 ? 'calls 10.1.2.7' : '10.1.2.7: no answer'}
                flow={step === 0}
                active={step === 0}
                tone={step === 1 ? 'bad' : undefined}
                dashed={step === 1}
              />
            )}
            <Group label="api pods" dashed className="w-full max-w-[190px]">
              <Col gap={2} align="stretch">
                {pods.map((p) => (
                  <Pod key={p.key} layoutId={`ip-${p.key}`} name={p.ip} phase={p.at[step]} meta="app: api" />
                ))}
              </Col>
            </Group>
          </Row>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: labels decide who gets traffic                            */
/* ------------------------------------------------------------------ */

type LabelKey = 'app' | 'version';
interface LPod {
  name: string;
  ip: string;
  labels: Record<LabelKey, string>;
  has: Record<LabelKey, boolean>;
  ready: boolean;
}

const START_PODS: LPod[] = [
  { name: 'web-1', ip: '10.1.0.5', labels: { app: 'web', version: 'v1' }, has: { app: true, version: true }, ready: true },
  { name: 'web-2', ip: '10.1.1.7', labels: { app: 'web', version: 'v1' }, has: { app: true, version: true }, ready: true },
  { name: 'web-3', ip: '10.1.2.3', labels: { app: 'web', version: 'v2' }, has: { app: true, version: true }, ready: true },
  { name: 'web-4', ip: '10.1.0.9', labels: { app: 'web', version: 'v2' }, has: { app: true, version: true }, ready: false },
  { name: 'api-1', ip: '10.1.1.2', labels: { app: 'api', version: 'v1' }, has: { app: true, version: true }, ready: true },
];

type SelKey = 'web' | 'v2' | 'typo';
const SELECTORS: Record<SelKey, Partial<Record<LabelKey, string>>> = {
  web: { app: 'web' },
  v2: { app: 'web', version: 'v2' },
  typo: { app: 'wbe' },
};

function matches(p: LPod, sel: Partial<Record<LabelKey, string>>) {
  return (Object.keys(sel) as LabelKey[]).every((k) => p.has[k] && p.labels[k] === sel[k]);
}

function SelectorLab() {
  const [sel, setSel] = useState<SelKey>('web');
  const [pods, setPods] = useState<LPod[]>(START_PODS);
  const selector = SELECTORS[sel];
  const receiving = pods.filter((p) => matches(p, selector) && p.ready);

  const toggleLabel = (name: string, k: LabelKey) =>
    setPods((ps) => ps.map((p) => (p.name === name ? { ...p, has: { ...p.has, [k]: !p.has[k] } } : p)));
  const toggleReady = (name: string) => setPods((ps) => ps.map((p) => (p.name === name ? { ...p, ready: !p.ready } : p)));

  return (
    <Figure
      title="Labels decide who gets traffic"
      kind="play"
      onReset={() => {
        setSel('web');
        setPods(START_PODS);
      }}
      controls={
        <Controls>
          <Segmented
            label="The Service’s selector"
            value={sel}
            onChange={setSel}
            size="sm"
            options={[
              { value: 'web', label: 'app=web' },
              { value: 'v2', label: 'app=web, version=v2' },
              { value: 'typo', label: 'app=wbe (a typo)' },
            ]}
          />
          <span className="max-w-[300px] pb-1 text-[12.5px] leading-snug text-ink-3">
            Click a pod’s labels to remove or restore them, and its status to make it ready or not ready.
          </span>
        </Controls>
      }
    >
      <div className="mx-auto grid w-full max-w-[940px] gap-1">
        <div className="flex justify-center">
          <Node
            icon={Waypoints}
            label="Service: web"
            sub={`selector: ${Object.entries(selector)
              .map(([k, v]) => `${k}=${v}`)
              .join(', ')}`}
            active={receiving.length > 0}
            tone={receiving.length === 0 ? 'bad' : 'neutral'}
          />
        </div>

        <div className="grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
          {pods.map((p) => {
            const match = matches(p, selector);
            const gets = match && p.ready;
            return (
              <div key={p.name} className="flex min-w-0 flex-col items-center">
                <Arrow
                  dir="down"
                  length={30}
                  flow={gets}
                  dashed={!gets}
                  tone={gets ? undefined : match ? 'warn' : 'muted'}
                  label={gets ? undefined : match ? 'not ready' : undefined}
                />
                <motion.div
                  layout
                  animate={{ opacity: match ? 1 : 0.55 }}
                  className={[
                    'w-full rounded-2xl border p-2.5 transition-[border-color,box-shadow,background-color] duration-300',
                    gets
                      ? 'border-accent-line bg-surface shadow-[0_0_0_4px_var(--accent-soft)]'
                      : match
                        ? 'border-warn-line bg-warn-soft'
                        : 'border-line-2 bg-surface',
                  ].join(' ')}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono text-[12px] font-semibold text-ink">{p.name}</span>
                    <button
                      type="button"
                      onClick={() => toggleReady(p.name)}
                      title="Toggle readiness"
                      className={[
                        'inline-flex items-center gap-1 rounded-full border px-1.5 py-[2px] font-mono text-[10px] transition',
                        p.ready
                          ? 'border-ok-line bg-ok-soft text-ok hover:border-warn-line'
                          : 'border-warn-line bg-warn-soft text-warn hover:border-ok-line',
                      ].join(' ')}
                    >
                      <span className={`size-1.5 rounded-full ${p.ready ? 'bg-ok' : 'bg-warn'}`} />
                      {p.ready ? 'ready' : 'not ready'}
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(['app', 'version'] as LabelKey[]).map((k) => {
                      const on = p.has[k];
                      const selected = selector[k] !== undefined;
                      const hit = on && selected && p.labels[k] === selector[k];
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => toggleLabel(p.name, k)}
                          title={on ? 'Remove this label' : 'Restore this label'}
                          className={[
                            'rounded-md border px-1.5 py-[2px] font-mono text-[10.5px] transition',
                            !on
                              ? 'border-dashed border-line-3 text-ink-4 line-through'
                              : hit
                                ? 'border-accent-line bg-accent-soft text-accent-ink'
                                : selected
                                  ? 'border-bad-line bg-bad-soft text-bad'
                                  : 'border-line-2 bg-surface-2 text-ink-2',
                          ].join(' ')}
                        >
                          {k}={p.labels[k]}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 font-mono text-[10.5px] text-ink-3">{p.ip}</div>
                </motion.div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-line-2 bg-surface px-3.5 py-3">
          <div className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">
            Endpoints of Service web
          </div>
          {receiving.length === 0 ? (
            <div className="text-[13px] text-bad">
              <b>None.</b> The Service exists and has an IP, but every connection to it fails.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {receiving.map((p) => (
                <Chip key={p.name} tone="accent">
                  {p.ip}:8080
                </Chip>
              ))}
            </div>
          )}
        </div>
        <SceneLabel>
          A pod gets traffic only if it has <b>every label</b> in the selector <b>and</b> is ready.
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: an Ingress routes by host and path                        */
/* ------------------------------------------------------------------ */

const RULES = [
  { host: 'shop.example.com', path: '/api', svc: 'api' },
  { host: 'shop.example.com', path: '/', svc: 'web' },
  { host: 'blog.example.com', path: '/', svc: 'blog' },
];
const HOSTS = ['shop.example.com', 'blog.example.com', 'example.com'];
const PATHS = ['/', '/api/orders', '/apiary', '/posts/42'];

/** pathType: Prefix compares whole path segments: /api matches /api and /api/orders, not /apiary. */
function prefixMatch(rulePath: string, reqPath: string) {
  const r = rulePath.split('/').filter(Boolean);
  const q = reqPath.split('/').filter(Boolean);
  return r.every((seg, i) => q[i] === seg);
}

function route(host: string, path: string) {
  const forHost = RULES.map((r, idx) => ({ ...r, idx })).filter((r) => r.host === host);
  const hit = forHost.filter((r) => prefixMatch(r.path, path)).sort((a, b) => b.path.length - a.path.length)[0];
  const nearMiss = forHost.find((r) => r.path !== '/' && path.startsWith(r.path) && !prefixMatch(r.path, path));
  return { hit: hit ?? null, hostKnown: forHost.length > 0, nearMiss: nearMiss ?? null };
}

function IngressLab() {
  const [host, setHost] = useState(HOSTS[0]);
  const [path, setPath] = useState('/api/orders');
  const { hit, hostKnown, nearMiss } = route(host, path);

  const why: React.ReactNode = !hit ? (
    <>
      {hostKnown ? 'No rule matches this path' : 'No rule mentions this host'}, so the request goes to the controller’s{' '}
      <b>default backend</b>, which usually answers 404.
    </>
  ) : hit.path !== '/' ? (
    <>
      Both <code>{hit.path}</code> and <code>/</code> match. The <b>longest</b> matching path wins, so it goes to{' '}
      <b>{hit.svc}</b>.
    </>
  ) : nearMiss ? (
    <>
      <code>{nearMiss.path}</code> does <b>not</b> match <code>{path}</code>: prefixes compare whole path segments. Only{' '}
      <code>/</code> matches, so it goes to <b>{hit.svc}</b>.
    </>
  ) : (
    <>
      Only <code>/</code> matches on this host, so it goes to <b>{hit.svc}</b>.
    </>
  );

  return (
    <Figure
      title="One front door, many Services"
      kind="play"
      onReset={() => {
        setHost(HOSTS[0]);
        setPath('/api/orders');
      }}
      controls={
        <Controls>
          <Segmented
            label="Host"
            value={host}
            onChange={setHost}
            size="sm"
            options={HOSTS.map((h) => ({ value: h, label: h }))}
          />
          <Segmented
            label="Path"
            value={path}
            onChange={setPath}
            size="sm"
            options={PATHS.map((x) => ({ value: x, label: x }))}
          />
        </Controls>
      }
    >
      <div className="mx-auto flex w-full max-w-[600px] flex-col items-center">
        <Node icon={Globe} label={host} sub={`GET ${path}`} />
        <Arrow dir="down" label="HTTPS" flow active length={34} />
        <Group label="Ingress controller" icon={Signpost} dashed={false} active className="w-full">
          <div className="grid gap-1.5 font-mono text-[11.5px]">
            <div className="grid grid-cols-[minmax(0,1fr)_52px_40px] gap-2 px-2.5 text-[10px] uppercase tracking-[0.06em] text-ink-4">
              <span>host</span>
              <span>path</span>
              <span>to</span>
            </div>
            {RULES.map((r, i) => {
              const on = hit?.idx === i;
              return (
                <div
                  key={i}
                  className={[
                    'grid grid-cols-[minmax(0,1fr)_52px_40px] items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors duration-300',
                    on ? 'border-accent-line bg-accent-soft text-ink' : 'border-line-2 bg-surface text-ink-3',
                  ].join(' ')}
                >
                  <span className="truncate">{r.host}</span>
                  <span>{r.path}</span>
                  <span className={on ? 'font-semibold text-accent-ink' : ''}>{r.svc}</span>
                </div>
              );
            })}
          </div>
        </Group>
        <Arrow
          dir="down"
          label={hit ? `to Service ${hit.svc}` : 'no rule matched'}
          flow={!!hit}
          active
          tone={hit ? undefined : 'bad'}
          length={34}
        />
        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
          {['web', 'api', 'blog'].map((svc) => (
            <Node
              key={svc}
              size="sm"
              icon={Waypoints}
              label={svc}
              sub="Service"
              active={hit?.svc === svc}
              dim={hit?.svc !== svc}
              className="w-full"
            />
          ))}
          <Node size="sm" label="404" sub="default backend" tone="bad" active={!hit} dim={!!hit} className="w-full" />
        </div>
        <SceneLabel className="min-h-[2.8em] !text-[13.5px]">{why}</SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const SERVICE_YAML = `apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector:
    app: api             # ready pods with this label get the traffic
  ports:
    - port: 80           # the port clients call
      targetPort: 8080   # the port the container listens on`;

const SERVICE_SESSION = `$ kubectl get service api
NAME   TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE
api    ClusterIP   10.96.41.207   <none>        80/TCP    3d

$ kubectl get endpointslices -l kubernetes.io/service-name=api
NAME        ADDRESSTYPE   PORTS   ENDPOINTS                    AGE
api-x8f2k   IPv4          8080    10.1.0.4,10.1.3.4,10.1.1.9   3d`;

const INGRESS_YAML = `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  rules:
    - host: shop.example.com
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api
                port:
                  number: 80
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web
                port:
                  number: 80`;

const ROUTE_YAML = `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: shop
spec:
  parentRefs:
    - name: public-gateway     # the Gateway that owns the load balancer
  hostnames:
    - shop.example.com
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /api
      backendRefs:
        - name: api
          port: 80
    - backendRefs:             # no match given: everything else
        - name: web
          port: 80`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ServicesAndIngress() {
  return (
    <>
      <Lead>
        Pods come and go all day: rollouts replace them, scaling adds and removes them, failed nodes take them down.
        Every new pod gets a new IP address. So how does anything find them? Through a Service: one stable name in front
        of whichever pods are ready right now.
      </Lead>

      <h2>Pod addresses don’t last</h2>
      <p>
        Every pod gets its own IP address inside the cluster, and any pod can reach any other at that address. That’s
        convenient, but the address belongs to the pod, and pods don’t live long. Hard-code one and your app breaks at
        the next deploy.
      </p>

      <StableAddress />

      <p>
        A{' '}
        <Term def="A stable virtual IP address and DNS name that spreads connections across a changing set of pods, picked by labels.">
          Service
        </Term>{' '}
        gives a group of pods one address that never changes for as long as the Service exists. Behind it, Kubernetes
        keeps an up-to-date list of the pods that should receive traffic and spreads connections across them.
      </p>

      <Analogy title="A company’s phone number">
        You call a company’s main number, not the desk phone of whoever handled your last call. Staff come and go,
        switch desks and take breaks; the receptionist forwards you to someone available. The number on the website never
        changes. A Service is that number.
      </Analogy>

      <h2>Labels decide who gets traffic</h2>
      <p>
        How does a Service know which pods are “its” pods? Not by name: by{' '}
        <Term def="Key-value tags you attach to any Kubernetes object, like app=web or version=v2. Selectors find objects by their labels.">
          labels
        </Term>
        . Each pod carries a few tags, like <code>app=web</code>, and the Service has a <b>selector</b> listing the tags
        a pod must have. Every pod that has all of them, and is ready, becomes an{' '}
        <Term def="One address (pod IP and port) that a Service currently sends traffic to. Kubernetes keeps the list in EndpointSlice objects.">
          endpoint
        </Term>
        . Try it:
      </p>

      <SelectorLab />

      <p>
        Two things fall out of this. Switching the selector to <code>version=v2</code> moves all traffic at once, which is
        how simple blue-green switches work. And a selector with a typo isn’t an error: the Service is created happily,
        it just matches nothing.
      </p>

      <Note title="Quarantine a pod by removing a label">
        If a pod misbehaves, remove the label its Service and ReplicaSet select on, for example with{' '}
        <code>kubectl label pod web-1 app-</code> (the trailing dash removes a label). It stops getting traffic but
        keeps running, so you can inspect it at leisure. Its ReplicaSet no longer counts it and starts a replacement
        right away.
      </Note>

      <h2>Calling a Service</h2>
      <p>Here is the Service in front of the api pods. Note the two ports: the one clients call, and the one the container listens on.</p>

      <CodeBlock title="api-service.yaml" lang="yaml" code={SERVICE_YAML} highlight={[6, 7]} />

      <CodeBlock title="Terminal" lang="text" code={SERVICE_SESSION} />

      <p>
        Inside the cluster, a DNS server (CoreDNS) gives every Service a name. From a pod in the same namespace, plain{' '}
        <code>http://api</code> works. From another namespace, use <code>api.default</code>. The fully qualified name is{' '}
        <code>api.default.svc.cluster.local</code>.
      </p>

      <Warning title="A selector typo fails silently">
        A Service whose selector matches no ready pod has no endpoints. Connections to it are refused or time out, and
        nothing tells you why. When a Service “doesn’t work”, check its endpoints first, with{' '}
        <code>kubectl get endpointslices</code>. If no pod addresses are listed, the problem is labels, the selector or
        readiness, not the network.
      </Warning>

      <h2>Getting traffic in from outside</h2>
      <p>
        The default Service type, <code>ClusterIP</code>, is only reachable from inside the cluster. Two other types let
        the outside world in, each building on the one before:
      </p>

      <Table
        head={['Type', 'Reachable from', 'Typical use']}
        rows={[
          ['ClusterIP', 'Inside the cluster only', 'Services calling each other (the default)'],
          ['NodePort', 'Every node’s IP, on a port from 30000–32767', 'Tests, or behind your own load balancer'],
          ['LoadBalancer', 'A cloud load balancer with its own public IP', 'Exposing one Service to the internet'],
        ]}
      />

      <p>
        A LoadBalancer per Service gets expensive fast, and it knows nothing about HTTP. So most clusters run one shared
        front door instead: an{' '}
        <Term def="A set of HTTP routing rules (by host name and URL path) that an ingress controller, such as Traefik or HAProxy, applies in front of your Services.">
          Ingress
        </Term>
        . One load balancer sends everything to an <i>ingress controller</i>, a proxy running in the cluster, which reads
        your rules and forwards each request to the right Service by host name and path.
      </p>

      <IngressLab />

      <p>
        Ingress rules are plain YAML. Its successor, the{' '}
        <Term def="The newer, more expressive Kubernetes API for routing traffic into a cluster: Gateways (the entry points) and Routes (the rules).">
          Gateway API
        </Term>
        , splits the job in two: a <b>Gateway</b> that owns the entry point, usually set up by the platform team, and{' '}
        <b>HTTPRoutes</b> that app teams write for their own Services. The Ingress API is stable but frozen, so new
        features land in the Gateway API.
      </p>

      <CodeTabs
        tabs={[
          { label: 'Ingress', lang: 'yaml', code: INGRESS_YAML },
          { label: 'Gateway API (HTTPRoute)', lang: 'yaml', code: ROUTE_YAML },
        ]}
      />

      <Deeper title="How can an IP work if no machine has it?">
        <p>
          The Service IP <code>10.96.41.207</code> isn’t assigned to any machine. Instead, a component on every node,{' '}
          <b>kube-proxy</b>, watches Services and their endpoints and programs the node’s kernel (with iptables, IPVS or
          nftables rules) to rewrite packets. When a pod connects to <code>10.96.41.207:80</code>, the kernel quietly
          changes the destination to one of the endpoints, say <code>10.1.3.4:8080</code>, before the packet leaves the
          node.
        </p>
        <p>
          So there is no Service “box” in the traffic path and no extra hop: each connection goes straight from pod to
          pod. In the default iptables mode the endpoint is picked at random per connection, not round-robin. Some
          network plugins, such as Cilium, replace kube-proxy entirely with eBPF programs that do the same job.
        </p>
      </Deeper>

      <InProduction title="TLS at the front door">
        Ingress controllers and Gateways usually terminate HTTPS too. A controller called cert-manager watches your
        Ingresses and Gateways, gets certificates from Let’s Encrypt (or your own authority) and renews them before they
        expire, so nobody has to remember.
      </InProduction>

      <Quiz
        question="A Service selects app=web. A pod has the labels app=web and version=v2, but its readiness probe is failing. Does it get traffic?"
        options={[
          'Yes: its labels match the selector',
          'No: only ready pods become endpoints',
          'Only if the selector also mentions version',
          'Only through a NodePort',
        ]}
        answer={1}
        explain="Matching labels make a pod a candidate; readiness decides whether it is an endpoint right now. As soon as its probe passes, it starts receiving traffic, with no change to the Service."
      />

      <Takeaways
        items={[
          <>
            Pod IPs change all the time. A <b>Service</b> gives a set of pods one stable IP and DNS name.
          </>,
          <>
            The set is chosen by <b>labels</b>: every ready pod matching the selector is an endpoint. No match means no
            endpoints, and no error.
          </>,
          <>
            <b>ClusterIP</b> is for inside traffic. From outside, an <b>Ingress</b> or <b>Gateway</b> routes by host and
            path to many Services through one load balancer.
          </>,
        ]}
      />
    </>
  );
}
