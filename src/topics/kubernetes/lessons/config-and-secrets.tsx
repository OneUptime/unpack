import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Box,
  Database,
  FileCog,
  GitBranch,
  KeyRound,
  Layers,
  Package,
  ServerCog,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import {
  Analogy,
  Arrow,
  Chip,
  CodeBlock,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Table,
  Takeaways,
  Term,
  Terminal,
  Toggle,
  Warning,
  type TermCommand,
} from '../../../learn';
import { Pod } from '../figures/parts';

/* ------------------------------------------------------------------ */
/* Figure 1: one image, two environments                               */
/* ------------------------------------------------------------------ */

interface Env {
  ns: string;
  log: string;
  db: string;
}

const ENVS: Env[] = [
  { ns: 'staging', log: 'debug', db: 'db.staging' },
  { ns: 'production', log: 'info', db: 'db.prod' },
];

const imageSteps = [
  <>
    The <b>image</b> holds your code and its libraries, and nothing about where it will run. It is built once, tested
    once, and has one digest.
  </>,
  <>
    Each environment has its own <b>ConfigMap</b> with the same name, <code>web-config</code>. Staging logs at debug and
    talks to the staging database.
  </>,
  <>
    The password goes in a <b>Secret</b>, <code>db-creds</code>: shaped like a ConfigMap, but a separate kind of object,
    so access to it can be locked down on its own.
  </>,
  <>
    The Deployment is identical in both namespaces. As each pod starts, the <b>kubelet</b> looks up{' '}
    <code>web-config</code> and <code>db-creds</code> in the pod’s namespace and hands the values to the container.
  </>,
  <>
    <b>Same image, different settings.</b> Promoting a release from staging to production changes nothing in the image,
    only where it runs.
  </>,
];

type CardState = 'dim' | 'normal' | 'active';

function ObjectCard({
  icon: Icon,
  kind,
  name,
  rows,
  state,
}: {
  icon: LucideIcon;
  kind: string;
  name: string;
  rows: [string, string][];
  state: CardState;
}) {
  const active = state === 'active';
  return (
    <motion.div
      initial={false}
      animate={{ opacity: state === 'dim' ? 0.35 : 1 }}
      transition={{ duration: 0.3 }}
      className={[
        'min-w-0 rounded-xl border px-2.5 py-2 transition-[border-color,background-color,box-shadow] duration-300',
        active ? 'border-accent-line bg-accent-soft shadow-[0_0_0_3px_var(--accent-soft)]' : 'border-line-2 bg-surface shadow-xs',
      ].join(' ')}
    >
      <div className="mb-1 flex min-w-0 items-center gap-1.5 text-[11.5px]">
        <Icon className={`size-3.5 shrink-0 ${active ? 'text-accent-ink' : 'text-ink-3'}`} aria-hidden />
        <span className="shrink-0 text-ink-3">{kind}</span>
        <span className="truncate font-mono font-semibold text-ink">{name}</span>
      </div>
      <div className="grid gap-0.5 font-mono text-[11.5px] leading-snug">
        {rows.map(([k, v]) => (
          <div key={k} className="flex min-w-0 justify-between gap-2">
            <span className="shrink-0 text-ink-3">{k}</span>
            <span className="truncate text-ink">{v}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function PodEnv({ env, step }: { env: Env; step: number }) {
  const started = step >= 3;
  const lines: [string, string][] = [
    ['LOG_LEVEL', env.log],
    ['DB_HOST', env.db],
    ['DB_PASSWORD', '••••••••'],
  ];
  return (
    <div
      className={[
        'relative rounded-xl border-[1.5px] px-2.5 pb-2 pt-4 transition-[border-color,background-color,box-shadow] duration-300',
        started ? 'border-accent-line bg-surface shadow-[0_0_0_3px_var(--accent-soft)]' : 'border-dashed border-line-3',
      ].join(' ')}
    >
      <span
        className={[
          'absolute -top-[10px] left-2.5 inline-flex items-center gap-1 rounded-full border bg-surface px-2 py-[2px] font-mono text-[10px] font-medium uppercase tracking-[0.05em] transition-colors duration-300',
          started ? 'border-accent-line text-accent-ink' : 'border-line-2 text-ink-3',
        ].join(' ')}
      >
        <Box className="size-3" aria-hidden /> pod web · env
      </span>
      <div className="grid gap-0.5 font-mono text-[11.5px] leading-snug">
        {lines.map(([k, v], i) => (
          <div key={k} className="flex min-w-0">
            <span className="shrink-0 text-ink-3">{k}=</span>
            <motion.span
              key={started ? 'set' : 'unset'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: started ? 0.2 + i * 0.12 : 0, duration: 0.25 }}
              className={`truncate ${started ? 'text-ink' : 'text-ink-4'}`}
            >
              {started ? v : '…'}
            </motion.span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EnvColumn({ env, step }: { env: Env; step: number }) {
  const configMap: CardState = step === 1 ? 'active' : step === 0 ? 'dim' : 'normal';
  const secret: CardState = step === 2 ? 'active' : step < 2 ? 'dim' : 'normal';
  return (
    <Group label={`namespace: ${env.ns}`} dashed={false} className="w-full min-w-0 !p-3 !pt-6 sm:!p-4 sm:!pt-7">
      <div className="grid gap-2">
        <ObjectCard
          icon={FileCog}
          kind="ConfigMap"
          name="web-config"
          rows={[
            ['LOG_LEVEL', env.log],
            ['DB_HOST', env.db],
          ]}
          state={configMap}
        />
        <ObjectCard icon={KeyRound} kind="Secret" name="db-creds" rows={[['DB_PASSWORD', '••••••••']]} state={secret} />
      </div>
      <div className="flex justify-center py-2">
        <Arrow
          dir="down"
          length={30}
          flow={step === 3}
          active={step >= 3}
          dashed={step < 3}
          label={step === 3 ? 'kubelet' : undefined}
        />
      </div>
      <PodEnv env={env} step={step} />
    </Group>
  );
}

function OneImageFigure() {
  return (
    <Figure title="One image, two environments" steps={imageSteps}>
      {(step) => {
        const imageFocus = step === 0 || step === 4;
        return (
          <div className="mx-auto grid max-w-[720px] justify-items-center gap-1">
            <Node icon={Package} label="example/web:2.0" sub="sha256:4f1c…9e2a" size="sm" active={imageFocus} />
            <Arrow dir="down" length={28} active={imageFocus} label="same image" />
            <div className="grid w-full gap-6 sm:grid-cols-2 sm:gap-4">
              {ENVS.map((env) => (
                <EnvColumn key={env.ns} env={env} step={step} />
              ))}
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: change a ConfigMap under running pods                     */
/* ------------------------------------------------------------------ */

type LiveView =
  | 'start'
  | 'cm'
  | 'env'
  | 'file'
  | 'patched'
  | 'nochange'
  | 'notyet'
  | 'synced'
  | 'idle'
  | 'restarted'
  | 'pods'
  | 'status';

interface Live {
  /** LOG_LEVEL in the ConfigMap, as the API server stores it. */
  cm: string;
  /** LOG_LEVEL in the running containers’ environment. */
  env: string;
  /** What /etc/config/LOG_LEVEL contains inside the running pods. */
  file: string;
  /** Seconds since the last change, while the file is waiting for the kubelet. */
  since: number | null;
  /** How many times the pods have been replaced. */
  gen: number;
  view: LiveView;
}

const LIVE_START: Live = { cm: 'info', env: 'info', file: 'info', since: null, gen: 0, view: 'start' };

/** In this simulation the kubelet’s next sync comes 40 seconds after a change (in a real cluster: usually within a minute). */
const SYNC_AFTER = 40;

const GENERATIONS = [
  { hash: '7d9f8c6b5', pods: ['hx2lm', 'wq8tn', 'x2kq9'] },
  { hash: '5f6d8c7b9', pods: ['2xqkm', 'k4m7p', 'z8n2t'] },
  { hash: '6c8d9f7b4', pods: ['b6v9r', 'm2xq8', 't7lp4'] },
  { hash: '84b7c6d9f', pods: ['c9d2k', 'f5r8w', 'q4n6j'] },
];

const podNames = (gen: number) => {
  const g = GENERATIONS[gen % GENERATIONS.length];
  return g.pods.map((p) => `web-${g.hash}-${p}`);
};

const ago = (s: number) => (s === 0 ? 'just now' : s < 120 ? `${s} s ago` : `${Math.round(s / 60)} min ago`);

/** kubectl quotes YAML strings that would otherwise read as booleans or numbers. */
const yamlValue = (v: string) => (/^(true|false|yes|no|on|off|null|~|[\d.]+)$/i.test(v) ? `"${v}"` : v);

const DEPLOY = String.raw`(?:deploy|deployment|deployments)/web`;
const execRe = (tail: string) => new RegExp(`^kubectl exec (?:-it |-ti |-i -t )?${DEPLOY} -- ${tail}$`);
const PRINTENV = execRe('printenv LOG_LEVEL');
const CAT = execRe('cat /etc/config/LOG_LEVEL');
/** Matched against the command with all whitespace removed. */
const PATCH = /^kubectlpatch(?:configmaps?|cm)\/?web-config.*?'?\{"data":\{"LOG_LEVEL":"([\w.-]{1,16})"\}\}'?$/;
const isPatch = (t: string) => PATCH.test(t.replace(/\s+/g, ''));

function runPatch(s: Live, t: string): { out: string; state: Live } {
  const value = t.replace(/\s+/g, '').match(PATCH)?.[1] ?? 'debug';
  if (value === s.cm) return { out: 'configmap/web-config patched (no change)', state: { ...s, view: 'nochange' } };
  return { out: 'configmap/web-config patched', state: { ...s, cm: value, since: 0, view: 'patched' } };
}

function runSleep(s: Live, t: string): { state: Live } {
  const seconds = Number(t.match(/\d+/)?.[0] ?? 0);
  if (s.since === null) return { state: { ...s, view: 'idle' } };
  const since = s.since + seconds;
  if (s.file === s.cm) return { state: { ...s, since, view: 'idle' } };
  const synced = since >= SYNC_AFTER;
  return { state: { ...s, since, file: synced ? s.cm : s.file, view: synced ? 'synced' : 'notyet' } };
}

const settled = (s: Live) => s.env === s.cm && s.file === s.cm;

const liveCommands: TermCommand<Live>[] = [
  {
    cmd: 'kubectl exec deploy/web -- printenv LOG_LEVEL',
    match: (t) => PRINTENV.test(t),
    run: (s) => ({ out: s.env, state: { ...s, view: 'env' } }),
  },
  {
    cmd: 'kubectl exec deploy/web -- cat /etc/config/LOG_LEVEL',
    match: (t) => CAT.test(t),
    run: (s) => ({ out: s.file, state: { ...s, view: 'file' } }),
  },
  {
    cmd: `kubectl patch configmap web-config -p '{"data":{"LOG_LEVEL":"debug"}}'`,
    match: isPatch,
    when: (s) => s.cm === 'info' && settled(s),
    run: runPatch,
  },
  {
    cmd: `kubectl patch configmap web-config -p '{"data":{"LOG_LEVEL":"info"}}'`,
    match: isPatch,
    when: (s) => s.cm !== 'info' && settled(s),
    run: runPatch,
  },
  {
    cmd: 'sleep 60',
    match: (t) => /^sleep \d{1,5}s?$/.test(t),
    when: (s) => s.since !== null && s.file !== s.cm,
    run: runSleep,
  },
  {
    cmd: 'kubectl rollout restart deployment/web',
    match: (t) => new RegExp(`^kubectl rollout restart (?:${DEPLOY}|(?:deploy|deployment|deployments) web)$`).test(t),
    when: (s) => s.env !== s.cm,
    run: (s) => ({
      out: 'deployment.apps/web restarted',
      state: { ...s, env: s.cm, file: s.cm, since: null, gen: s.gen + 1, view: 'restarted' },
    }),
  },
  {
    cmd: 'kubectl get pods',
    match: (t) => /^kubectl get (?:pods?|po)$/.test(t),
    when: (s) => s.view === 'restarted',
    run: (s) => {
      const age = s.gen === 0 ? ['2d', '2d', '2d'] : ['19s', '13s', '7s'];
      return {
        out: [
          'NAME                  READY   STATUS    RESTARTS   AGE',
          ...podNames(s.gen).map((n, i) => `${n}   1/1     Running   0          ${age[i]}`),
        ],
        state: { ...s, view: 'pods' },
      };
    },
  },
  // Other things a learner might type.
  {
    cmd: 'kubectl get configmap web-config -o yaml',
    hidden: true,
    match: (t) => /^kubectl get (?:configmaps?|cm) web-config -o ?yaml$/.test(t) || /^kubectl get (?:configmaps?|cm)\/web-config -o ?yaml$/.test(t),
    run: (s) => ({
      out: [
        'apiVersion: v1',
        'data:',
        '  DB_HOST: db.prod',
        `  LOG_LEVEL: ${yamlValue(s.cm)}`,
        'kind: ConfigMap',
        'metadata:',
        '  name: web-config',
        '  namespace: default',
      ],
      state: { ...s, view: 'cm' },
    }),
  },
  {
    cmd: 'kubectl rollout status deployment/web',
    hidden: true,
    match: (t) => new RegExp(`^kubectl rollout status (?:${DEPLOY}|(?:deploy|deployment|deployments) web)$`).test(t),
    run: (s) => ({ out: 'deployment "web" successfully rolled out', state: { ...s, view: 'status' } }),
  },
  {
    cmd: 'kubectl edit configmap web-config',
    hidden: true,
    match: (t) => /^kubectl edit /.test(t),
    run: () => ({ error: true, out: '# This practice terminal has no editor. Use kubectl patch, as in the suggestions below.' }),
  },
];

function liveText(s: Live): React.ReactNode {
  switch (s.view) {
    case 'start':
      return (
        <>
          Check the <b>variable</b> and the <b>file</b>, then change the ConfigMap and check them again.
        </>
      );
    case 'cm':
      return (
        <>
          The API server holds the ConfigMap: <code>LOG_LEVEL</code> is <b>{s.cm}</b>.
        </>
      );
    case 'env':
      if (s.env !== s.cm)
        return (
          <>
            Still <b>{s.env}</b>. An environment variable is copied in when the container starts, and nothing updates it
            afterwards.
          </>
        );
      return s.gen > 0 ? (
        <>
          <b>{s.env}</b>: these containers are new, so they read the current value as they started.
        </>
      ) : (
        <>
          The variable says <b>{s.env}</b>, the value <code>web-config</code> had when the container started.
        </>
      );
    case 'file':
      if (s.file !== s.cm)
        return (
          <>
            The file still says <b>{s.file}</b>. The kubelet only refreshes mounted files on its periodic sync, about once
            a minute.
          </>
        );
      return s.since !== null ? (
        <>
          The file says <b>{s.file}</b> now, with no restart. The app only notices if it reads the file again.
        </>
      ) : (
        <>
          The file says <b>{s.file}</b> as well.
        </>
      );
    case 'patched':
      return (
        <>
          The ConfigMap now says <b>{s.cm}</b>. Nothing else has happened: running containers are not told about the
          change.
        </>
      );
    case 'nochange':
      return (
        <>
          <code>web-config</code> already says <b>{s.cm}</b>, so nothing changed.
        </>
      );
    case 'notyet':
      return (
        <>
          Not yet: the kubelet hasn’t synced since the change. Mounted files usually catch up within about a minute.
        </>
      );
    case 'synced':
      return (
        <>
          The kubelet’s sync has rewritten <b>/etc/config/LOG_LEVEL</b> in every pod. The variable hasn’t moved.
        </>
      );
    case 'idle':
      return <>Time passes. With no change waiting, there is nothing to sync.</>;
    case 'restarted':
      return (
        <>
          A rolling update replaces every pod. New containers read <code>web-config</code> as they start, so the variable
          says <b>{s.cm}</b> too.
        </>
      );
    case 'pods':
      return s.gen > 0 ? (
        <>
          New names: the restart changed the pod template, so the Deployment made a <b>new ReplicaSet</b> and new pods.
        </>
      ) : (
        <>Three pods, running for two days.</>
      );
    case 'status':
      return <>The rollout has finished: all three pods run with the current settings.</>;
  }
}

function Val({ v }: { v: string }) {
  return (
    <motion.span
      key={v}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="inline-block font-semibold text-ink"
    >
      {v}
    </motion.span>
  );
}

function ValueRow({
  kind,
  path,
  hint,
  value,
  current,
  focus,
}: {
  kind: string;
  path: string;
  hint: string;
  value: string;
  current: string;
  focus: boolean;
}) {
  const stale = value !== current;
  return (
    <div
      className={[
        'flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl border px-3 py-2 transition-colors duration-300',
        focus ? 'border-accent-line bg-accent-soft' : 'border-line-2 bg-surface',
      ].join(' ')}
    >
      <div className="min-w-0">
        <div className="break-all font-mono text-[12px] text-ink">
          <span className="text-ink-3">{kind} · </span>
          {path}
        </div>
        <div className="mt-0.5 text-[11.5px] leading-snug text-ink-3">{hint}</div>
      </div>
      <div className="flex shrink-0 items-center gap-2 font-mono text-[13px]">
        <Val v={value} />
        <Chip tone={stale ? 'warn' : 'ok'}>{stale ? 'old value' : 'current'}</Chip>
      </div>
    </div>
  );
}

function LiveScene({ s }: { s: Live }) {
  const fresh = s.gen > 0 && (s.view === 'restarted' || s.view === 'pods');
  return (
    <div className="flex h-full min-w-0 flex-col gap-2">
      <Group
        label="API server"
        icon={ServerCog}
        dashed={false}
        active={s.view === 'patched' || s.view === 'cm'}
        className="!p-3 !pt-6 sm:!p-4 sm:!pt-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-3">
            <FileCog className="size-4 shrink-0" aria-hidden /> ConfigMap{' '}
            <span className="font-mono font-semibold text-ink">web-config</span>
          </span>
          <span className="font-mono text-[12.5px]">
            <span className="text-ink-3">LOG_LEVEL: </span>
            <Val v={s.cm} />
          </span>
        </div>
        {s.since !== null && (
          <div className="mt-2">
            <Chip tone="accent">changed {ago(s.since)}</Chip>
          </div>
        )}
      </Group>
      <div className="flex justify-center">
        <Arrow
          dir="down"
          length={30}
          label="kubelet, on each node"
          flow={s.view === 'synced' || s.view === 'restarted'}
          active
        />
      </div>
      <Group label="Deployment web · 3 pods" icon={Layers} dashed={false} className="!p-3 !pt-6 sm:!p-4 sm:!pt-7">
        <div className="flex flex-wrap justify-center gap-1.5">
          {podNames(s.gen).map((n) => (
            <Pod key={n} name={n} phase={fresh ? 'new' : 'running'} />
          ))}
        </div>
        <div className="mt-3 grid gap-2">
          <ValueRow
            kind="env"
            path="LOG_LEVEL"
            hint="set when the container started"
            value={s.env}
            current={s.cm}
            focus={s.view === 'env' || s.view === 'restarted'}
          />
          <ValueRow
            kind="file"
            path="/etc/config/LOG_LEVEL"
            hint="refreshed by the kubelet’s sync"
            value={s.file}
            current={s.cm}
            focus={s.view === 'file' || s.view === 'synced'}
          />
        </div>
      </Group>
      <SceneLabel className="!mt-1 min-h-[3.2em]">{liveText(s)}</SceneLabel>
    </div>
  );
}

function ChangeConfigLab() {
  const [s, setS] = useState<Live>(LIVE_START);
  const [session, setSession] = useState(0);
  return (
    <Figure
      title="Change a setting under running pods"
      kind="live"
      onReset={() => {
        setS(LIVE_START);
        setSession((n) => n + 1);
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Terminal
          key={session}
          title="bash"
          commands={liveCommands}
          state={s}
          onState={setS}
          height={300}
          intro={[
            '# web runs 3 pods. They read the ConfigMap web-config twice:',
            '# as environment variables (envFrom), and as files in /etc/config.',
          ]}
        />
        <LiveScene s={s} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: who can read a Secret?                                    */
/* ------------------------------------------------------------------ */

type Guard = 'git' | 'etcd' | 'rbac';

interface Reader {
  key: string;
  icon: LucideIcon;
  who: string;
  /** The protection that closes this door; null for the pod, which needs the value. */
  guard: Guard | null;
  open: { how: React.ReactNode; sees: React.ReactNode };
  closed?: { how: React.ReactNode; sees: React.ReactNode };
}

const DECODED = (
  <>
    <span className="text-ink-3">czNjcjN0LWh1bnRlcjI=</span> <span className="text-ink-4">→</span>{' '}
    <b className="text-bad">s3cr3t-hunter2</b>
  </>
);

const READERS: Reader[] = [
  {
    key: 'git',
    icon: GitBranch,
    who: 'Anyone who can read the repo',
    guard: 'git',
    open: { how: <>db-creds.yaml was committed with the app</>, sees: DECODED },
    closed: {
      how: <>The repo holds a reference; the value lives in a secret manager</>,
      sees: <span className="text-ink-3">remoteRef: {'{ key: prod/db-creds }'}</span>,
    },
  },
  {
    key: 'etcd',
    icon: Database,
    who: 'Whoever gets an etcd backup',
    guard: 'etcd',
    open: {
      how: <>Secrets are stored in etcd unencrypted by default</>,
      sees: (
        <>
          <span className="text-ink-3">…db-creds…DB_PASSWORD…</span>
          <b className="text-bad">s3cr3t-hunter2</b>
          <span className="text-ink-3">…</span>
        </>
      ),
    },
    closed: {
      how: <>Encrypted before it is written, with a key held in a KMS</>,
      sees: <span className="text-ink-3">k8s:enc:kms:v2:…x9Fq2Lr7Tz0…</span>,
    },
  },
  {
    key: 'rbac',
    icon: UserRound,
    who: 'A teammate with namespace access',
    guard: 'rbac',
    open: { how: <>kubectl get secret db-creds -o yaml</>, sees: DECODED },
    closed: {
      how: <>No role gives them get or list on secrets</>,
      sees: <span className="text-ink-3">Error from server (Forbidden)</span>,
    },
  },
  {
    key: 'pod',
    icon: Box,
    who: 'The web pod',
    guard: null,
    open: {
      how: <>Reads /etc/secrets/DB_PASSWORD, as it must</>,
      sees: <b className="text-info">s3cr3t-hunter2</b>,
    },
  },
];

function ReaderCard({ r, blocked }: { r: Reader; blocked: boolean }) {
  const state = r.guard === null ? 'needs' : blocked ? 'blocked' : 'open';
  const info = state === 'blocked' && r.closed ? r.closed : r.open;
  const Icon = r.icon;
  return (
    <div
      className={[
        'min-w-0 rounded-xl border px-3 py-2.5 transition-colors duration-300',
        state === 'open' ? 'border-bad-line bg-bad-soft' : state === 'needs' ? 'border-info-line bg-info-soft' : 'border-line-2 bg-surface',
      ].join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-2 text-[13px] font-semibold text-ink">
          <Icon className="size-4 shrink-0 text-ink-3" aria-hidden />
          {r.who}
        </span>
        <Chip tone={state === 'open' ? 'bad' : state === 'needs' ? 'info' : 'ok'} solid={state === 'open'}>
          {state === 'open' ? 'can read it' : state === 'needs' ? 'needs it' : 'blocked'}
        </Chip>
      </div>
      <motion.div key={state} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <div className="mt-1 text-[12px] leading-snug text-ink-3">{info.how}</div>
        <div className="mt-1 break-all font-mono text-[11.5px] leading-snug">{info.sees}</div>
      </motion.div>
    </div>
  );
}

const NO_GUARDS: Record<Guard, boolean> = { git: false, etcd: false, rbac: false };

function SecretDoors() {
  const [g, setG] = useState<Record<Guard, boolean>>(NO_GUARDS);
  const open = READERS.filter((r) => r.guard !== null && !g[r.guard]).length;
  const set = (k: Guard) => (v: boolean) => setG((x) => ({ ...x, [k]: v }));
  return (
    <Figure
      title="Who can read the database password?"
      kind="play"
      onReset={() => setG(NO_GUARDS)}
      controls={
        <Controls>
          <Toggle label="Keep it out of Git" checked={g.git} onChange={set('git')} />
          <Toggle label="Encrypt etcd at rest" checked={g.etcd} onChange={set('etcd')} />
          <Toggle label="Least-privilege RBAC" checked={g.rbac} onChange={set('rbac')} />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[760px] gap-4">
        <div className="grid gap-2.5 md:grid-cols-2">
          {READERS.map((r) => (
            <ReaderCard key={r.key} r={r} blocked={r.guard !== null && g[r.guard]} />
          ))}
        </div>
        <SceneLabel className="!mt-0 min-h-[3em] !text-[13.5px]">
          {open === 3 ? (
            <>
              Three readers who should never see the password can read it in seconds. Base64 doesn’t slow anyone down.
            </>
          ) : open > 0 ? (
            <>
              Each protection closes a <b>different door</b>. {open === 1 ? 'One is' : `${open} are`} still open.
            </>
          ) : (
            <>
              All three doors are closed. The pod still reads the password, by design, so also limit who can{' '}
              <b>exec into pods or create them</b> in this namespace.
            </>
          )}
        </SceneLabel>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const CONFIGMAP_YAML = `apiVersion: v1
kind: ConfigMap
metadata:
  name: web-config
data:
  LOG_LEVEL: info
  DB_HOST: db.prod`;

const SECRET_YAML = `apiVersion: v1
kind: Secret
metadata:
  name: db-creds
type: Opaque
data:
  DB_PASSWORD: czNjcjN0LWh1bnRlcjI=   # base64-encoded, not encrypted`;

const CREATE_CMDS = `kubectl create configmap web-config \\
  --from-literal=LOG_LEVEL=info \\
  --from-literal=DB_HOST=db.prod

kubectl create secret generic db-creds \\
  --from-file=DB_PASSWORD=./db-password.txt`;

const POD_YAML = `spec:
  containers:
    - name: web
      image: example/web:2.0
      envFrom:
        - configMapRef:
            name: web-config        # every key becomes a variable
      volumeMounts:
        - name: config
          mountPath: /etc/config    # every key becomes a file
        - name: creds
          mountPath: /etc/secrets   # here too
  volumes:
    - name: config
      configMap:
        name: web-config
    - name: creds
      secret:
        secretName: db-creds        # secretName, not name`;

const DECODE_SESSION = `$ kubectl get secret db-creds -o jsonpath='{.data.DB_PASSWORD}'
czNjcjN0LWh1bnRlcjI=

$ echo czNjcjN0LWh1bnRlcjI= | base64 --decode
s3cr3t-hunter2`;

const SYMLINKS = `$ kubectl exec deploy/web -- ls -la /etc/config
drwxr-xr-x  ..2026_12_12_09_41_07.3527582451
lrwxrwxrwx  ..data -> ..2026_12_12_09_41_07.3527582451
lrwxrwxrwx  DB_HOST -> ..data/DB_HOST
lrwxrwxrwx  LOG_LEVEL -> ..data/LOG_LEVEL`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function ConfigAndSecrets() {
  return (
    <>
      <Lead>
        The image you tested in staging should be the exact image that runs in production. What differs between the two
        is configuration: log levels, hostnames, feature flags, passwords. Kubernetes keeps all of that outside the image
        and hands it to your container when it starts.
      </Lead>

      <h2>One image, every environment</h2>
      <p>
        It is tempting to bake settings into the image: copy a config file in, add an <code>ENV</code> line to the
        Dockerfile. Then every environment needs its own build, and the image you tested is no longer the image you ship.
        A password inside an image is worse: anyone who can pull the image can read it, from any layer, for as long as the
        image exists, and changing it means a rebuild.
      </p>
      <p>Kubernetes splits the two. The image holds code. Settings live in two kinds of objects beside your app:</p>
      <ul>
        <li>
          A{' '}
          <Term def="A Kubernetes object that holds plain settings as key–value pairs, such as LOG_LEVEL=info, for pods to use as environment variables or files.">
            ConfigMap
          </Term>{' '}
          for ordinary settings.
        </li>
        <li>
          A{' '}
          <Term def="Like a ConfigMap, but for sensitive values: passwords, tokens, keys and certificates. It is a separate kind of object, so access to it can be controlled separately.">
            Secret
          </Term>{' '}
          for the sensitive ones.
        </li>
      </ul>

      <OneImageFigure />

      <p>
        The trick depends on one rule: a pod can only use ConfigMaps and Secrets from its own{' '}
        <Term def="A named section of a cluster. Most objects live in exactly one namespace, and names only have to be unique inside it.">
          namespace
        </Term>
        . Each environment has its own <code>web-config</code>, and the same Deployment picks up whichever one sits
        beside it. The Twelve-Factor App calls this “store config in the environment”.
      </p>

      <h2>Two ways in: variables or files</h2>
      <p>
        Both objects are small maps of keys to values, up to 1 MiB each. Write them as YAML, or create them from the
        command line:
      </p>

      <CodeTabs
        tabs={[
          { label: 'web-config.yaml', code: CONFIGMAP_YAML, lang: 'yaml' },
          { label: 'db-creds.yaml', code: SECRET_YAML, lang: 'yaml' },
          { label: 'or with kubectl', code: CREATE_CMDS, lang: 'bash' },
        ]}
      />

      <p>
        A pod can take those values in two ways. As <b>environment variables</b>: <code>envFrom</code> turns every key
        into a variable, and <code>env</code> with <code>valueFrom</code> picks single keys. Or as <b>files</b>: mount the
        object as a volume, and each key becomes a file whose contents are the value. Here <code>web</code> takes{' '}
        <code>web-config</code> both ways, which will make a difference in a moment, and its password as a file:
      </p>

      <CodeBlock title="web.yaml (pod template)" lang="yaml" code={POD_YAML} highlight={[7, 10, 12]} />

      <p>
        If a referenced object doesn’t exist, the pod won’t start. A missing source for variables shows up as{' '}
        <code>CreateContainerConfigError</code>; a missing volume leaves the pod in <code>ContainerCreating</code>. Either
        way, <code>kubectl describe pod</code> names the missing object. Mark a reference <code>optional: true</code> if
        the app can run without it.
      </p>

      <h2>Change a value: who notices?</h2>
      <p>
        Settings change. You turn on debug logging during an incident, or point the app at a new database. Edit the
        ConfigMap and the API server stores the new value at once, but your containers are already running. Try it: check
        both copies of <code>LOG_LEVEL</code>, change the ConfigMap, and check again.
      </p>

      <ChangeConfigLab />

      <p>The same object, two different behaviours:</p>
      <ul>
        <li>
          <b>Environment variables are copied in when a container starts.</b> Nothing can change a running process’s
          environment from outside, so only a new container sees a new value.
        </li>
        <li>
          <b>Mounted files are refreshed.</b> The kubelet rewrites changed files on its periodic sync, usually within a
          minute or so. But many apps read their config once at startup, so a fresh file only helps if the app reads it
          again.
        </li>
      </ul>
      <p>
        To apply a change everywhere, restart the pods. <code>kubectl rollout restart deployment/web</code> stamps the
        pod template with the current time, so the Deployment rolls out new pods exactly as it would a new version: a few
        at a time, behind the readiness probes from the previous lesson.
      </p>

      <Analogy title="A handout and a noticeboard">
        An environment variable is a printed handout given to the app as it starts: update the master copy and nobody’s
        handout changes. A mounted file is a noticeboard in the corridor. Someone keeps it up to date, but it only helps
        if the app walks past and reads it again.
      </Analogy>

      <Table
        head={['', 'Environment variables', 'Mounted files']}
        rows={[
          ['The app sees', 'Variables in its environment', 'Files it can read at any time'],
          [
            'After a change',
            'Never updated; only new containers get the new value',
            <>Rewritten by the kubelet, usually within a minute (not with <code>subPath</code>)</>,
          ],
          ['Good for', 'Single values: flags, hostnames, ports', 'Whole config files, certificates, secrets'],
        ]}
      />

      <Warning title="subPath mounts never update">
        To drop one file into a folder that already has others, such as just <code>nginx.conf</code> into{' '}
        <code>/etc/nginx</code>, people mount it with <code>subPath</code>. That file is fixed when the container starts
        and never refreshed, exactly like an environment variable. If you need updates to arrive, mount the ConfigMap as
        a folder of its own.
      </Warning>

      <Deeper title="How does a file change under a running app?">
        <p>Look inside the mount and every key turns out to be a symbolic link:</p>
        <CodeBlock title="Terminal (trimmed)" lang="text" code={SYMLINKS} />
        <p>
          On a change, the kubelet writes the new files into a fresh timestamped folder, then repoints the{' '}
          <code>..data</code> link in one atomic rename, so an app never reads half-written config. This explains two
          quirks: a file watcher should watch the folder, because the file itself is never edited in place; and a{' '}
          <code>subPath</code> mount, bound to one file when the container started, never sees the switch.
        </p>
      </Deeper>

      <InProduction title="Roll out config like code">
        Editing a ConfigMap in place leaves a gap between “changed” and “in use”, and no record of which pods saw what. Many
        teams make every config change a rollout instead. Kustomize’s <code>configMapGenerator</code> adds a hash of the
        contents to the name (<code>web-config-8m9b2tdk5f</code>), and Helm charts often put a checksum of the config in a
        pod annotation. A new value then changes the pod template, so the Deployment rolls it out gradually, and{' '}
        <code>kubectl rollout undo</code> can bring the old settings back. ConfigMaps that are never edited can also be
        marked <code>immutable: true</code>: kubelets then stop watching them, which takes load off the API server.
      </InProduction>

      <h2>A Secret is not a safe</h2>
      <p>
        The name suggests a vault. A Secret is not one. Its values are stored{' '}
        <Term def="A way of writing any bytes using only 64 safe text characters. Anyone can reverse it: it is an encoding, not encryption.">
          base64
        </Term>
        -encoded, so that binary data such as certificates fits in YAML. Anyone who can read the object can read the
        password:
      </p>

      <CodeBlock title="Terminal" lang="text" code={DECODE_SESSION} highlight={[5]} />

      <p>
        Kubernetes does treat Secrets with a little extra care. A node only receives the Secrets its own pods use, and
        Secret volumes live in memory (a{' '}
        <Term def="A filesystem kept in RAM. Its files disappear when it is unmounted and are never written to the node’s disk.">
          tmpfs
        </Term>
        ), never on the node’s disk. The real protection is three things you add yourself, and each one closes a
        different door. Turn them on one at a time:
      </p>

      <SecretDoors />

      <ul>
        <li>
          <b>Least-privilege RBAC.</b>{' '}
          <Term def="Role-based access control: rules that say which users and service accounts may use which verbs, such as get, list or create, on which kinds of objects.">
            RBAC
          </Term>{' '}
          decides who may <code>get</code> or <code>list</code> Secrets, and <code>list</code> alone is enough to read
          them all. Mind the side door: anyone who can create a pod in a namespace can mount any Secret in it, so that
          permission is read access too.
        </li>
        <li>
          <b>Encryption at rest.</b> By default the API server writes Secrets to etcd unencrypted, so every etcd backup
          holds every password. An encryption configuration, ideally with its key in your cloud’s KMS, fixes that.
          Managed clusters usually encrypt etcd’s disks for you and offer KMS encryption of Secrets on top.
        </li>
        <li>
          <b>Values kept out of Git.</b> A Secret manifest in a repository is a password in a repository. Teams keep the
          real value in a secret manager, such as AWS Secrets Manager, Google Secret Manager, Azure Key Vault or
          HashiCorp Vault, and let the External Secrets Operator copy it into a Secret. Others commit only an encrypted
          copy, with Sealed Secrets or SOPS.
        </li>
      </ul>
      <p>
        One more habit: mount Secrets as files rather than variables where you can. Every child process inherits the
        environment, and environments have a way of ending up in crash reports and debug output.
      </p>

      <Quiz
        question="A Deployment reads LOG_LEVEL from a ConfigMap through envFrom. You change the ConfigMap to debug. Ten minutes later, what do the running pods see?"
        options={[
          'debug: Kubernetes updates environment variables within a minute',
          'info: variables are set when a container starts, so the pods need a restart',
          'debug, but only in pods that were idle when you made the change',
          'Nothing: Kubernetes refuses to change a ConfigMap that pods are using',
        ]}
        answer={1}
        explain="An environment variable is copied into the container when it starts and never updated after that, unlike a mounted file. Run kubectl rollout restart deployment/web and the new pods start with debug."
      />

      <Takeaways
        items={[
          <>
            Build <b>one image</b> and keep settings outside it: ConfigMaps for plain values, Secrets for sensitive ones,
            delivered as environment variables or files.
          </>,
          <>
            Variables are <b>copied at container start</b> and never change; mounted files are refreshed by the kubelet
            (not with <code>subPath</code>). To apply a change everywhere, <code>kubectl rollout restart</code>.
          </>,
          <>
            A Secret is <b>base64, not encryption</b>. Protect it with RBAC (including who can create pods), encryption at
            rest, and a secret manager, and never put it in Git or an image.
          </>,
        ]}
      />
    </>
  );
}
