import React, { useState } from 'react';
import { Award, Check, FileBadge, KeyRound, Landmark, Laptop, Lock, LockOpen, Server, ShieldCheck } from 'lucide-react';
import {
  Analogy,
  Arrow,
  Chip,
  CodeCard,
  CodeTabs,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Node,
  Quiz,
  SceneLabel,
  Segmented,
  Sequence,
  Takeaways,
  Term,
  Warning,
  type SeqActor,
  type SeqMessage,
  type Tone,
} from '../../../learn';

/* ------------------------------------------------------------------ */
/* Figure 1: what the café Wi-Fi sees                                  */
/* ------------------------------------------------------------------ */

type Scheme = 'http' | 'https';
type Seen = 'exposed' | 'hidden' | 'visible';

const SEEN: Record<Seen, Tone> = { exposed: 'bad', hidden: 'ok', visible: 'warn' };

const LEAKS: { what: string; http: [string, Seen]; https: [string, Seen] }[] = [
  { what: 'Server', http: ['203.0.113.10:80', 'visible'], https: ['203.0.113.10:443', 'visible'] },
  { what: 'Website', http: ['example.com', 'exposed'], https: ['example.com', 'visible'] },
  { what: 'Page', http: ['/login', 'exposed'], https: ['••••••', 'hidden'] },
  { what: 'Cookie', http: ['session=8f2a61c9e4', 'exposed'], https: ['••••••', 'hidden'] },
  { what: 'Password', http: ['hunter2', 'exposed'], https: ['••••••', 'hidden'] },
  { what: 'Size, time', http: ['~400 bytes, 21:04', 'visible'], https: ['~400 bytes, 21:04', 'visible'] },
];

const PLAIN = `POST /login HTTP/1.1
Host: example.com
Cookie: session=8f2a61c9e4
User-Agent: Mozilla/5.0 (…)

user=sam&password=hunter2`;

const CIPHER = `17 03 03 01 a4 8e 2b c9
51 f0 7a 3d 96 e4 1c 08
b7 5f a2 63 d1 9c 4e 70
2a e8 13 bf 66 c5 09 f2
c3 41 9d 0b 7e a8 35 d6
…`;

function PanelLabel({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-3">{children}</div>;
}

function CafeLab() {
  const [scheme, setScheme] = useState<Scheme>('http');
  const secure = scheme === 'https';

  return (
    <Figure
      title="What a stranger on the café Wi-Fi sees"
      kind="play"
      controls={
        <Controls>
          <Segmented
            label="You log in at"
            value={scheme}
            onChange={setScheme}
            options={[
              { value: 'http', label: 'http://', icon: LockOpen },
              { value: 'https', label: 'https://', icon: Lock },
            ]}
          />
        </Controls>
      }
    >
      <div className="mx-auto grid max-w-[860px] gap-6 md:grid-cols-2 md:items-start">
        <div className="grid min-w-0 gap-2">
          <PanelLabel>Captured from the air</PanelLabel>
          <CodeCard
            title={secure ? 'one TLS record' : 'an HTTP request'}
            code={secure ? CIPHER : PLAIN}
            lang={secure ? 'text' : 'http'}
            highlight={secure ? [] : [3, 6]}
          />
        </div>
        <div className="grid min-w-0 gap-2">
          <PanelLabel>What they learn</PanelLabel>
          <div className="overflow-hidden rounded-xl border border-line-2 bg-surface">
            {LEAKS.map((row, i) => {
              const [value, seen] = secure ? row.https : row.http;
              return (
                <div key={row.what} className={`flex items-center gap-3 px-3 py-2 ${i > 0 ? 'border-t border-line' : ''}`}>
                  <span className="w-[68px] shrink-0 text-[12.5px] text-ink-3">{row.what}</span>
                  <span
                    className={`min-w-0 flex-1 truncate font-mono text-[12px] ${seen === 'hidden' ? 'text-ink-4' : 'text-ink'}`}
                  >
                    {value}
                  </span>
                  <Chip tone={SEEN[seen]}>{seen}</Chip>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <SceneLabel className="!mt-5 !text-[14px]">
        {secure ? (
          <>
            They see <b>where</b> you went, when, and roughly how much, but not <b>what</b>. Change a single byte and the
            browser notices and drops the connection.
          </>
        ) : (
          <>
            Everything is readable, password included. Anyone in the middle can also <b>change</b> what you receive,
            and you would never know.
          </>
        )}
      </SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: the TLS 1.3 handshake                                     */
/* ------------------------------------------------------------------ */

const TLS_ACTORS: SeqActor[] = [
  { key: 'b', label: 'Browser', sub: 'your laptop', icon: Laptop },
  { key: 's', label: 'Server', sub: 'example.com', icon: Server },
];

const TLS_MESSAGES: SeqMessage[] = [
  { from: 'b', to: 's', label: 'ClientHello', sub: 'ciphers, site name, key share' },
  { from: 's', to: 'b', label: 'ServerHello', sub: 'its key share', reply: true },
  { from: 's', to: 'b', label: 'Certificate', sub: 'encrypted', reply: true },
  { from: 's', to: 'b', label: 'Signature', sub: 'CertificateVerify, Finished', reply: true },
  { from: 'b', to: 's', label: 'Finished + GET /', sub: 'encrypted' },
];

const tlsSteps = [
  <>
    The browser sends <b>ClientHello</b>: the ciphers it supports, the site it wants, and a <b>key share</b>, its half
    of a key exchange.
  </>,
  <>
    The server replies with its own key share. Each side combines the two shares into the <b>same secret key</b>, which
    never crossed the wire.
  </>,
  <>
    Everything from here is encrypted. The server sends its <b>certificate</b>: “I am example.com”, vouched for by a
    certificate authority.
  </>,
  <>
    It then <b>signs</b> the whole conversation so far with the certificate’s private key. Only the real example.com
    could produce that signature.
  </>,
  <>
    The browser checks the certificate and the signature, sends <b>Finished</b>, and its <code>GET /</code> rides
    along. All in <b>one round trip</b>.
  </>,
];

const TLS_STATE: { tone: Tone; icon: typeof Lock; text: string }[] = [
  { tone: 'warn', icon: LockOpen, text: 'so far, everything travels in the clear' },
  { tone: 'ok', icon: KeyRound, text: 'both sides now hold the same key' },
  { tone: 'ok', icon: Lock, text: 'encrypted from here on' },
  { tone: 'ok', icon: Lock, text: 'encrypted from here on' },
  { tone: 'ok', icon: Lock, text: 'one round trip, and the request is on its way' },
];

function TlsHandshake() {
  return (
    <Figure title="The TLS 1.3 handshake" steps={tlsSteps}>
      {(step) => {
        const state = TLS_STATE[step];
        return (
          <div className="mx-auto max-w-[520px]">
            <Sequence actors={TLS_ACTORS} messages={TLS_MESSAGES} step={step} rowHeight={54} />
            <div className="mt-4 flex justify-center">
              <Chip tone={state.tone} icon={state.icon}>
                {state.text}
              </Chip>
            </div>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: the chain of trust                                        */
/* ------------------------------------------------------------------ */

const chainSteps = [
  <>
    The server sends its <b>certificate</b> for example.com, together with the certificate of <b>R11</b>, the Let’s
    Encrypt authority that signed it.
  </>,
  <>
    First check: is it for this site? The name inside must match the one in the address bar, <code>example.com</code>.
    Any other name is rejected.
  </>,
  <>
    Second: is it current? Certificates expire after a few months, on purpose. An expired one gets a full-page warning
    instead of the site.
  </>,
  <>
    Third: is the signature genuine? The browser checks it with the public key in <b>R11’s certificate</b>. Forging it
    would need R11’s private key.
  </>,
  <>
    R11’s certificate is in turn signed by <b>ISRG Root X1</b>, which is already in your device’s <b>trust store</b>.
    The chain ends somewhere trusted: accepted.
  </>,
];

function Tick({ on }: { on: boolean }) {
  return (
    <Check
      className={`ml-1.5 inline size-3.5 align-[-2px] text-ok transition-opacity duration-300 ${on ? '' : 'opacity-0'}`}
      strokeWidth={2.5}
      aria-hidden="true"
    />
  );
}

function ChainScene({ step }: { step: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[330px] flex-col items-center">
      <Node icon={FileBadge} label="example.com" sub="the site’s certificate" active={step === 0} className="w-full">
        <KV
          rows={[
            [
              'name',
              <>
                example.com
                <Tick on={step >= 1} />
              </>,
            ],
            [
              'expires',
              <>
                in 61 days
                <Tick on={step >= 2} />
              </>,
            ],
            [
              'signed by',
              <>
                R11
                <Tick on={step >= 3} />
              </>,
            ],
          ]}
          highlight={step >= 1 && step <= 3 ? [step - 1] : []}
        />
      </Node>
      <Arrow dir="down" label="signed by" length={40} active={step === 3} flow={step === 3} />
      <Node
        icon={Landmark}
        label="Let’s Encrypt R11"
        sub="intermediate authority"
        active={step === 3}
        className="w-full"
      />
      <Arrow dir="down" label="signed by" length={40} active={step === 4} flow={step === 4} />
      <Group
        label="Your device’s trust store"
        icon={ShieldCheck}
        active={step === 4}
        dashed={step !== 4}
        className="w-full"
      >
        <div className="flex flex-col items-center gap-2.5">
          <Node
            icon={Award}
            label="ISRG Root X1"
            sub="root authority"
            size="sm"
            active={step === 4}
            status={step === 4 ? 'ok' : undefined}
          />
          <div className="flex flex-wrap justify-center gap-1.5">
            <Chip>DigiCert Global Root G2</Chip>
            <Chip>GTS Root R1</Chip>
            <Chip>…and more</Chip>
          </div>
        </div>
      </Group>
    </div>
  );
}

function ChainOfTrust() {
  return (
    <Figure title="Checking a certificate" steps={chainSteps}>
      {(step) => <ChainScene step={step} />}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code                                                                */
/* ------------------------------------------------------------------ */

const OPENSSL_BRIEF = `$ openssl s_client -connect example.com:443 -brief </dev/null
CONNECTION ESTABLISHED
Protocol version: TLSv1.3
Ciphersuite: TLS_AES_256_GCM_SHA384
Peer certificate: CN = example.com
Hash used: SHA256
Signature type: RSA-PSS
Verification: OK
Server Temp Key: X25519, 253 bits`;

const OPENSSL_CERT = `$ openssl s_client -connect example.com:443 </dev/null 2>/dev/null \\
    | openssl x509 -noout -subject -issuer -enddate
subject=CN = example.com
issuer=C = US, O = Let's Encrypt, CN = R11
notAfter=Mar  1 08:21:44 2027 GMT`;

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

export default function Tls() {
  return (
    <>
      <Lead>
        Your packets cross Wi-Fi access points, routers and networks run by strangers, and any of them could read or
        change what passes through. TLS (Transport Layer Security, the S in HTTPS) makes that useless: it encrypts the
        conversation and proves you are talking to the real site, not an impostor. It does both in a single round trip.
      </Lead>

      <h2>What can a stranger on the Wi-Fi see?</h2>
      <p>
        Everyone on a café’s Wi-Fi shares the same network, and capturing other people’s packets takes nothing more than
        free software. Without encryption, what they capture is your traffic, word for word. Switch between the two and
        compare:
      </p>

      <CafeLab />

      <p>
        HTTPS hides <i>what</i> you send, but not <i>where</i>. The server’s address must stay visible so routers can
        deliver the packets, the site’s name usually travels in the clear at the start of the handshake, and the size and
        timing of the traffic are plain to see. Everything else, from the page you asked for to the password you typed,
        is unreadable. Almost all web traffic is encrypted today, and browsers mark plain HTTP pages “Not secure”.
      </p>

      <h2>Agreeing on a secret, in public</h2>
      <p>
        To encrypt, both sides need the same secret key. But your browser and the server have never met, and every
        message between them can be watched. The way out is a{' '}
        <Term def="A method for two parties to agree on a shared secret over a public channel. Each sends a public value; only they can combine the values into the secret.">
          key exchange
        </Term>
        : each side sends a public <i>key share</i>, and only the two of them can combine the shares into the secret.
      </p>

      <Analogy title="Mixing paint">
        You and a friend agree, in public, on a starting colour: yellow. Each of you mixes in a secret colour of your own,
        and you swap the results. Then each of you adds your own secret colour to the mix you received. You both end up
        with the same final colour, while an onlooker who saw both mixes can’t unmix the paint to get there.
      </Analogy>

      <p>TLS 1.3, the current version, fits the key exchange and the identity check into one round trip:</p>

      <TlsHandshake />

      <p>
        The older TLS 1.2 needed two round trips before the request could go, one reason the upgrade made sites feel
        faster. After the handshake, every record is encrypted and carries a tag that proves nobody altered it on the way.
      </p>

      <h2>How does the browser know it’s the real site?</h2>
      <p>
        Encryption alone isn’t enough. If someone on the Wi-Fi could pose as example.com, you would have a perfectly
        encrypted conversation with the attacker. So the server proves who it is with a{' '}
        <Term def="A small signed document that ties a public key to a domain name, valid for a limited time.">
          certificate
        </Term>
        , signed by a{' '}
        <Term def="An organisation trusted to confirm that whoever requests a certificate really controls the domain, and then to sign it. Let’s Encrypt, DigiCert and Google Trust Services are examples.">
          certificate authority
        </Term>{' '}
        (CA). Your browser checks it like this:
      </p>

      <ChainOfTrust />

      <p>
        The private key that matches the certificate never leaves the server. That is why the signature in the handshake
        matters: anyone can copy a certificate, but only the real server can sign with its key. You can inspect both
        halves yourself:
      </p>

      <CodeTabs
        tabs={[
          { label: 'The connection', code: OPENSSL_BRIEF, lang: 'bash' },
          { label: 'The certificate', code: OPENSSL_CERT, lang: 'bash' },
        ]}
      />

      <Warning title="Certificates expire, on purpose">
        Short lifetimes limit the damage if a key leaks, and they keep shrinking: the maximum is 200 days in 2026,
        falling to 47 days by 2029. An expired certificate takes a site down as surely as a crash, because browsers show
        a full-page warning instead. Automate renewal with an ACME client such as certbot or your cloud’s certificate
        service, and monitor expiry dates (OneUptime and similar tools can alert you weeks ahead) in case the automation
        quietly breaks.
      </Warning>

      <InProduction title="Where TLS usually ends">
        In most production systems, a load balancer or CDN holds the certificate. It decrypts incoming traffic, reads the
        HTTP request to decide where it should go, and forwards it to your servers, often re-encrypted inside the private
        network. Certificates live in one place, and the balancer can route by URL, as the next lesson shows.
      </InProduction>

      <Deeper title="Forward secrecy, quantum computers and the last visible name">
        <p>
          <b>Forward secrecy.</b> The key shares are thrown away after each connection, so even if a server’s private key
          is stolen years later, recorded conversations can’t be decrypted with it. TLS 1.3 works this way for every full
          handshake.
        </p>
        <p>
          <b>Post-quantum key exchange.</b> A large quantum computer could one day break today’s key exchanges, so traffic
          recorded now might be read later. Browsers and large sites already combine the classic X25519 exchange with
          ML-KEM, a post-quantum algorithm, in one hybrid key share.
        </p>
        <p>
          <b>Encrypted Client Hello (ECH).</b> ECH encrypts the ClientHello too, hiding the site name from the network.
          Support is growing, but most connections still reveal it.
        </p>
      </Deeper>

      <Quiz
        question="You log in to https://example.com on a café’s Wi-Fi. What can another person on the same Wi-Fi learn?"
        options={[
          'Your password, because the Wi-Fi is shared',
          'The site’s name and how much data moved, but not your password or the pages you opened',
          'Nothing at all: HTTPS hides everything',
          'The pages you opened, but not your password',
        ]}
        answer={1}
        explain="HTTPS encrypts the whole request and response, including the page path, cookies and form fields. The server’s address and, usually, the site name (sent in the ClientHello) stay visible, as do the size and timing of the traffic."
      />

      <Takeaways
        items={[
          <>
            HTTPS hides <b>what</b> you send (pages, cookies, passwords) but not <b>where</b>: the server address, usually
            the site name, and the size and timing of traffic stay visible.
          </>,
          <>
            A <b>key exchange</b> lets two strangers agree on a secret in public. TLS 1.3 does it, plus the identity
            check, in <b>one round trip</b>.
          </>,
          <>
            A <b>certificate</b> proves identity: the name must match, it must be in date, and its chain must end at a
            root in your device’s trust store.
          </>,
        ]}
      />
    </>
  );
}
