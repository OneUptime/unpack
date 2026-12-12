import React from 'react';
import { Bot, CircleHelp, Crosshair, Database, RefreshCw, ServerCog, Siren, Users, Waypoints } from 'lucide-react';
import { Arrow, Chip, CodeCard, Col, Figure, Group, Node, Row, SceneNote } from '../../../learn';
import { Machine, Pod } from './parts';

const steps = [
  <>
    Running one container on one machine is easy: <code>docker run</code>, and you’re done.
  </>,
  <>
    Real apps run many copies on many machines. Which machine runs what? And who restarts things at 3 a.m. when a
    machine dies?
  </>,
  <>
    With Kubernetes you stop giving orders. You write down what you want, the <b>desired state</b>, in a YAML file: “keep
    3 copies of web running”.
  </>,
  <>
    <code>kubectl apply</code> sends it to the <b>API server</b>, the cluster’s front door, which saves it in{' '}
    <b>etcd</b>, the cluster’s memory.
  </>,
  <>
    <b>Controllers</b> see 3 pods wanted and 0 running, so they create them. The <b>scheduler</b> picks a node for
    each, and that node’s <b>kubelet</b> starts the containers.
  </>,
  <>
    Pods come and go, and every new one gets a new address. A <b>Service</b> gives them one stable name and spreads
    traffic across them.
  </>,
  <>
    When a pod or a whole machine fails, the controllers see the gap and replace it. <b>You describe; Kubernetes
    keeps it true.</b>
  </>,
];

const YAML = `kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
  # …and which image to run`;

/* Step 0: one container, one machine ---------------------------------- */

function OneMachine() {
  return (
    <Row gap={4}>
      <div className="w-full max-w-[250px]">
        <CodeCard title="terminal" lang="bash" code={'$ docker run -d web:1.0'} />
      </div>
      <Arrow label="start" flow active />
      <Machine name="one server" layoutId="ov-m1" className="w-full max-w-[200px] sm:w-[200px] sm:shrink-0">
        <Pod name="web" layoutId="ov-pod-a" />
      </Machine>
    </Row>
  );
}

/* Step 1: fifty machines (well, eight) -------------------------------- */

const FLEET = [
  { name: 'srv-1', apps: ['web', 'api'] },
  { name: 'srv-2', apps: ['web'] },
  { name: 'srv-3', apps: ['db'] },
  { name: 'srv-4', apps: ['api', 'cron'] },
  { name: 'srv-5', apps: ['auth'] },
  { name: 'srv-6', apps: ['web', 'mail'], down: true },
  { name: 'srv-7', apps: ['cart'] },
  { name: 'srv-8', apps: [] as string[] },
];

function Fleet() {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {FLEET.map((m, i) => (
          <Machine key={m.name} name={m.name} down={m.down} layoutId={i === 0 ? 'ov-m1' : undefined}>
            {m.apps.map((a, j) => (
              <Pod
                key={a}
                name={a}
                phase={m.down ? 'lost' : 'running'}
                layoutId={i === 0 && j === 0 ? 'ov-pod-a' : undefined}
              />
            ))}
          </Machine>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <SceneNote icon={CircleHelp}>Where should a new copy go?</SceneNote>
        <SceneNote icon={Siren} tone="bad">
          srv-6 died. Who moves its apps?
        </SceneNote>
      </div>
    </div>
  );
}

/* Steps 2–3: desired state goes to the API server and etcd ------------- */

function Declare({ step }: { step: number }) {
  const sent = step >= 3;
  return (
    <Row gap={3}>
      <div className="w-full max-w-[260px]">
        <CodeCard title="web.yaml" lang="yaml" code={YAML} highlight={sent ? [] : [5]} />
      </div>
      {sent && (
        <>
          <Arrow label="kubectl apply" flow active />
          <Node icon={ServerCog} label="API server" sub="front door" active layoutId="ov-api" />
          <Arrow label="save" flow active />
          <Node icon={Database} label="etcd" sub="memory" layoutId="ov-etcd" />
        </>
      )}
    </Row>
  );
}

/* Step 4: controllers, scheduler, kubelets ---------------------------- */

const PODS = ['web-a', 'web-b', 'web-c'];

function Reconcile() {
  return (
    <Col gap={3} align="stretch" className="w-full max-w-[680px]">
      <Group label="control plane" icon={ServerCog} className="w-full">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Node size="sm" icon={ServerCog} label="API server" layoutId="ov-api" />
          <Node size="sm" icon={Database} label="etcd" layoutId="ov-etcd" />
          <Node size="sm" icon={RefreshCw} label="controllers" active />
          <Node size="sm" icon={Crosshair} label="scheduler" active />
        </div>
      </Group>
      <Arrow dir="down" label="create pods, place them" flow className="self-center" />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {PODS.map((p, i) => (
          <Machine key={p} name={`node-${i + 1}`} layoutId={`ov-node-${i}`}>
            <Chip icon={Bot} className="self-start">
              kubelet
            </Chip>
            <Pod name={p} phase="new" layoutId={`ov-pod-${'abc'[i]}`} />
          </Machine>
        ))}
      </div>
    </Col>
  );
}

/* Steps 5–6: a Service in front, and self-healing ---------------------- */

function Serve({ healed }: { healed: boolean }) {
  return (
    <Row gap={3}>
      <Node icon={Users} label="users" stacked />
      <Arrow label="web:80" flow active />
      <Node icon={Waypoints} label="Service: web" sub="10.96.0.15 · stable" active={!healed} />
      <Arrow label="spread" flow active />
      <Col gap={5} align="stretch" className="w-full max-w-[210px]">
        <Machine name="node-1" layoutId="ov-node-0">
          <Pod name="web-a" meta="10.1.0.7" layoutId="ov-pod-a" />
          {healed && <Pod name="web-d" phase="new" meta="10.1.0.9" />}
        </Machine>
        <Machine name="node-2" layoutId="ov-node-1">
          <Pod name="web-b" meta="10.1.1.4" layoutId="ov-pod-b" />
        </Machine>
        <Machine name="node-3" down={healed} layoutId="ov-node-2">
          <Pod name="web-c" meta="10.1.2.3" phase={healed ? 'lost' : 'running'} layoutId="ov-pod-c" />
        </Machine>
      </Col>
    </Row>
  );
}

export function Overview() {
  return (
    <Figure title="Kubernetes in 60 seconds" steps={steps}>
      {(step) => (
        <div className="flex min-h-[340px] items-center justify-center">
          {step === 0 ? (
            <OneMachine />
          ) : step === 1 ? (
            <Fleet />
          ) : step <= 3 ? (
            <Declare step={step} />
          ) : step === 4 ? (
            <Reconcile />
          ) : (
            <Serve healed={step === 6} />
          )}
        </div>
      )}
    </Figure>
  );
}
