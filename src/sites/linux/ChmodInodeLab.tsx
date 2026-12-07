import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  HardDrive,
  Link2,
  Link2Off,
  Lock,
  PlusCircle,
  Terminal,
  Trash2,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface PermTriplet {
  r: boolean;
  w: boolean;
  x: boolean;
}

interface PermState {
  owner: PermTriplet;
  group: PermTriplet;
  other: PermTriplet;
}

const PRESETS: { label: string; octal: string; perms: PermState; filename: string }[] = [
  {
    label: '755 Script',
    octal: '755',
    filename: 'deploy.sh',
    perms: {
      owner: { r: true, w: true, x: true },
      group: { r: true, w: false, x: true },
      other: { r: true, w: false, x: true },
    },
  },
  {
    label: '644 Config',
    octal: '644',
    filename: 'nginx.conf',
    perms: {
      owner: { r: true, w: true, x: false },
      group: { r: true, w: false, x: false },
      other: { r: true, w: false, x: false },
    },
  },
  {
    label: '600 SSH Key',
    octal: '600',
    filename: 'id_ed25519',
    perms: {
      owner: { r: true, w: true, x: false },
      group: { r: false, w: false, x: false },
      other: { r: false, w: false, x: false },
    },
  },
  {
    label: '777 Danger',
    octal: '777',
    filename: 'app.sh',
    perms: {
      owner: { r: true, w: true, x: true },
      group: { r: true, w: true, x: true },
      other: { r: true, w: true, x: true },
    },
  },
];

function tripletToOctal(t: PermTriplet): number {
  return (t.r ? 4 : 0) + (t.w ? 2 : 0) + (t.x ? 1 : 0);
}

function tripletToSymbolic(t: PermTriplet): string {
  return `${t.r ? 'r' : '-'}${t.w ? 'w' : '-'}${t.x ? 'x' : '-'}`;
}

function tripletToEnglish(t: PermTriplet): string {
  const parts: string[] = [];
  if (t.r) parts.push('read');
  if (t.w) parts.push('write');
  if (t.x) parts.push('execute');
  if (parts.length === 0) return 'no access';
  return parts.join(', ');
}

export function ChmodInodeLab() {
  // Part A: chmod state
  const [perms, setPerms] = useState<PermState>(PRESETS[0].perms);
  const [filename, setFilename] = useState<string>('deploy.sh');

  // Part B: Inode / Links state
  const [appLogMode, setAppLogMode] = useState<'original' | 'deleted' | 'recreated'>('original');
  const [hardLinkExists, setHardLinkExists] = useState<boolean>(true);
  const [catOutput, setCatOutput] = useState<{ cmd: string; ok: boolean; text: string }>({
    cmd: 'ls -li app*',
    ok: true,
    text: '4821 -rw-r--r-- 2 root app.log  |  4821 -rw-r--r-- 2 root app-hard.log  |  4822 lrwxrwxrwx 1 root app-sym.log -> app.log',
  });

  const ownerOct = tripletToOctal(perms.owner);
  const groupOct = tripletToOctal(perms.group);
  const otherOct = tripletToOctal(perms.other);
  const octalStr = `${ownerOct}${groupOct}${otherOct}`;

  const toggleBit = (who: keyof PermState, bit: keyof PermTriplet) => {
    setPerms((prev) => ({
      ...prev,
      [who]: { ...prev[who], [bit]: !prev[who][bit] },
    }));
  };

  // Inode #4821 refcount calculation
  const inode4821RefCount =
    (appLogMode === 'original' ? 1 : 0) + (hardLinkExists ? 1 : 0);
  const inode4821Alive = inode4821RefCount > 0;
  const symlinkBroken = appLogMode === 'deleted';
  const symlinkPointsToNew = appLogMode === 'recreated';

  const handleRmAppLog = () => {
    if (appLogMode === 'deleted') return;
    setAppLogMode('deleted');
    setCatOutput({
      cmd: 'rm app.log',
      ok: true,
      text: hardLinkExists
        ? 'Removed directory entry "app.log". Inode #4821 refcount dropped 2 -> 1 (data SAFE via app-hard.log!), but app-sym.log is now BROKEN (ENOENT)!'
        : 'Removed last link to Inode #4821 (refcount 1 -> 0). Kernel freed Data Block #901!',
    });
  };

  const handleRmHardLink = () => {
    if (!hardLinkExists) return;
    setHardLinkExists(false);
    const remaining = appLogMode === 'original' ? 1 : 0;
    setCatOutput({
      cmd: 'rm app-hard.log',
      ok: true,
      text:
        remaining === 0
          ? 'Inode #4821 refcount dropped 1 -> 0! With zero links left, the kernel finally reclaims Data Block #901.'
          : 'Removed app-hard.log. Inode #4821 refcount dropped 2 -> 1 (still kept alive by app.log).',
    });
  };

  const handleRecreateAppLog = () => {
    setAppLogMode('recreated');
    setCatOutput({
      cmd: 'echo "v2 fresh log" > app.log',
      ok: true,
      text: 'Created NEW Inode #4905 for "app.log". app-sym.log automatically resolves to the new v2 file, while app-hard.log still points to old Inode #4821!',
    });
  };

  const handleCat = (target: 'hard' | 'sym') => {
    if (target === 'hard') {
      if (!hardLinkExists) {
        setCatOutput({
          cmd: 'cat app-hard.log',
          ok: false,
          text: 'cat: app-hard.log: No such file or directory (ENOENT)',
        });
      } else {
        setCatOutput({
          cmd: 'cat app-hard.log',
          ok: true,
          text: '[Inode #4821 · Block #901] 2026-12-07 INFO server ready (data completely intact!)',
        });
      }
    } else {
      if (symlinkBroken) {
        setCatOutput({
          cmd: 'cat app-sym.log',
          ok: false,
          text: 'cat: app-sym.log: No such file or directory (ENOENT) — dangling symlink to missing path "app.log"',
        });
      } else if (symlinkPointsToNew) {
        setCatOutput({
          cmd: 'cat app-sym.log',
          ok: true,
          text: '[Followed "app.log" -> Inode #4905] v2 fresh log',
        });
      } else {
        setCatOutput({
          cmd: 'cat app-sym.log',
          ok: true,
          text: '[Followed "app.log" -> Inode #4821] 2026-12-07 INFO server ready',
        });
      }
    }
  };

  const handleReset = () => {
    setPerms(PRESETS[0].perms);
    setFilename('deploy.sh');
    setAppLogMode('original');
    setHardLinkExists(true);
    setCatOutput({
      cmd: 'ls -li app*',
      ok: true,
      text: '4821 -rw-r--r-- 2 root app.log  |  4821 -rw-r--r-- 2 root app-hard.log  |  4822 lrwxrwxrwx 1 root app-sym.log -> app.log',
    });
  };

  const roles: {
    key: keyof PermState;
    label: string;
    flag: string;
    octal: number;
    color: string;
    badgeBg: string;
  }[] = [
    {
      key: 'owner',
      label: 'Owner (User)',
      flag: 'u',
      octal: ownerOct,
      color: 'text-amber-700 dark:text-amber-300',
      badgeBg: 'bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-300',
    },
    {
      key: 'group',
      label: 'Group',
      flag: 'g',
      octal: groupOct,
      color: 'text-sky-700 dark:text-sky-300',
      badgeBg: 'bg-sky-500/15 border-sky-500/30 text-sky-800 dark:text-sky-300',
    },
    {
      key: 'other',
      label: 'Other (World)',
      flag: 'o',
      octal: otherOct,
      color: 'text-violet-700 dark:text-violet-300',
      badgeBg: 'bg-violet-500/15 border-violet-500/30 text-violet-800 dark:text-violet-300',
    },
  ];

  return (
    <InteractiveLab
      title="Interactive chmod Bit Calculator & Inode Link Visualizer"
      subtitle="Panel A decodes octal & symbolic permission bits; Panel B reveals why hard links survive rm while symlinks break."
      badge="Lab 03 · Permissions & Inodes"
      onReset={handleReset}
    >
      <div className="space-y-6">
        {/* ================= PANEL A: CHMOD CALCULATOR ================= */}
        <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                Panel A · Interactive `chmod` Bit Calculator
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.octal}
                  type="button"
                  onClick={() => {
                    setPerms(preset.perms);
                    setFilename(preset.filename);
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition cursor-pointer ${
                    octalStr === preset.octal
                      ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      : 'border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-500/40'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Role Columns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            {roles.map((role) => {
              const t = perms[role.key];
              return (
                <div
                  key={role.key}
                  className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 p-3.5"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-extrabold ${role.color}`}>
                      {role.label} ({role.flag})
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-xs font-extrabold ${role.badgeBg}`}
                    >
                      {role.octal}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { bit: 'r' as const, label: 'Read', val: 4 },
                        { bit: 'w' as const, label: 'Write', val: 2 },
                        { bit: 'x' as const, label: 'Exec', val: 1 },
                      ] as const
                    ).map((b) => {
                      const on = t[b.bit];
                      return (
                        <button
                          key={b.bit}
                          type="button"
                          onClick={() => toggleBit(role.key, b.bit)}
                          className={`rounded-lg border py-2 text-center transition cursor-pointer ${
                            on
                              ? 'border-amber-500 bg-amber-500 text-slate-950 font-extrabold shadow-xs'
                              : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 hover:border-zinc-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <div className="font-mono text-xs leading-none">{b.bit}</div>
                          <div className="font-mono text-[9.5px] mt-1 opacity-80">
                            {on ? `+${b.val}` : '0'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                    <span>
                      bits: {t.r ? '1' : '0'}
                      {t.w ? '1' : '0'}
                      {t.x ? '1' : '0'}
                    </span>
                    <span>
                      {t.r ? '4' : '0'}+{t.w ? '2' : '0'}+{t.x ? '1' : '0'}={role.octal}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Symbolic & Octal Command Bar */}
          <div className="rounded-xl border border-slate-800 bg-[#0d1117] p-3.5 text-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-mono text-sm sm:text-base font-extrabold tracking-wide">
                <span className="text-slate-500">$ </span>
                <span className="text-emerald-400">chmod </span>
                <span className="text-amber-300">{ownerOct}</span>
                <span className="text-sky-300">{groupOct}</span>
                <span className="text-violet-300">{otherOct}</span>
                <span className="text-slate-300"> {filename}</span>
              </div>
              <div className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1 font-mono text-sm font-bold">
                <span className="text-slate-500">-</span>
                <span className="text-amber-300">{tripletToSymbolic(perms.owner)}</span>
                <span className="text-sky-300">{tripletToSymbolic(perms.group)}</span>
                <span className="text-violet-300">{tripletToSymbolic(perms.other)}</span>
              </div>
            </div>
            <div className="mt-2.5 pt-2.5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11.5px] text-slate-300">
              <div>
                <span className="font-mono font-bold text-amber-300">Owner: </span>
                {tripletToEnglish(perms.owner)}
              </div>
              <div>
                <span className="font-mono font-bold text-sky-300">Group: </span>
                {tripletToEnglish(perms.group)}
              </div>
              <div>
                <span className="font-mono font-bold text-violet-300">Other: </span>
                {tripletToEnglish(perms.other)}
              </div>
            </div>
            {perms.other.w && (
              <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-rose-500/15 border border-rose-500/35 px-3 py-1.5 text-xs text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>
                  <strong>Security warning:</strong> World-writable (<code>o+w</code>) lets any
                  local user overwrite this file! Never run <code>chmod 777</code> in production.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ================= PANEL B: INODES, HARD LINKS VS SYMLINKS ================= */}
        <div className="rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                Panel B · Hard Link vs Symlink & Inode Visualizer
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRmAppLog}
                disabled={appLogMode === 'deleted'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 font-mono text-xs font-bold text-white shadow-xs transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                rm app.log
              </button>
              <button
                type="button"
                onClick={handleRmHardLink}
                disabled={!hardLinkExists}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 font-mono text-xs font-bold text-rose-700 dark:text-rose-300 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                rm app-hard.log
              </button>
              {appLogMode === 'deleted' && (
                <button
                  type="button"
                  onClick={handleRecreateAppLog}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 font-mono text-xs font-bold text-white shadow-xs transition cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  echo &quot;v2&quot; &gt; app.log
                </button>
              )}
            </div>
          </div>

          {/* 3-Column Inode Architecture Diagram */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {/* Column 1: Directory Entries */}
            <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 p-3.5 space-y-2.5">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                1. Directory Entries (Names)
              </div>

              {/* app.log */}
              <motion.div
                layout
                className={`rounded-lg border p-2.5 transition ${
                  appLogMode === 'deleted'
                    ? 'border-dashed border-zinc-300 dark:border-slate-700 opacity-45'
                    : appLogMode === 'recreated'
                      ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/30'
                      : 'border-emerald-500/40 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-amber-500" />
                    <span className={appLogMode === 'deleted' ? 'line-through' : ''}>app.log</span>
                  </span>
                  <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {appLogMode === 'deleted'
                      ? 'unlinked'
                      : appLogMode === 'recreated'
                        ? '→ #4905'
                        : '→ #4821'}
                  </span>
                </div>
                <div className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                  {appLogMode === 'deleted'
                    ? 'Removed from directory table'
                    : appLogMode === 'recreated'
                      ? 'New file created at path "app.log"'
                      : 'Original directory entry'}
                </div>
              </motion.div>

              {/* app-hard.log */}
              <motion.div
                layout
                className={`rounded-lg border p-2.5 transition ${
                  !hardLinkExists
                    ? 'border-dashed border-zinc-300 dark:border-slate-700 opacity-45'
                    : 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5 text-emerald-500" />
                    <span className={!hardLinkExists ? 'line-through' : ''}>app-hard.log</span>
                  </span>
                  <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {hardLinkExists ? '→ #4821' : 'unlinked'}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-slate-600 dark:text-slate-300">
                    Hard Link (direct inode ptr)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCat('hard')}
                    className="rounded bg-emerald-600/15 hover:bg-emerald-600/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                  >
                    cat
                  </button>
                </div>
              </motion.div>

              {/* app-sym.log */}
              <motion.div
                layout
                className={`rounded-lg border p-2.5 transition ${
                  symlinkBroken
                    ? 'border-rose-500 bg-rose-50/90 dark:bg-rose-950/35'
                    : 'border-sky-500/50 bg-sky-50/60 dark:bg-sky-950/20'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {symlinkBroken ? (
                      <Link2Off className="h-3.5 w-3.5 text-rose-500" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5 text-sky-500" />
                    )}
                    app-sym.log
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      symlinkBroken
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-sky-700 dark:text-sky-300'
                    }`}
                  >
                    {symlinkBroken ? 'ENOENT!' : '→ "app.log"'}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-slate-600 dark:text-slate-300">
                    Symlink (stores path string)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCat('sym')}
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold cursor-pointer ${
                      symlinkBroken
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    }`}
                  >
                    cat
                  </button>
                </div>
              </motion.div>
            </div>

            {/* Column 2: Kernel Inodes */}
            <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 p-3.5 space-y-2.5">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Kernel Inode Table
              </div>

              {/* Inode #4821 */}
              <motion.div
                layout
                className={`rounded-lg border p-3 transition ${
                  inode4821Alive
                    ? 'border-amber-500/60 bg-amber-50/80 dark:bg-amber-950/25'
                    : 'border-dashed border-zinc-300 dark:border-slate-700 bg-zinc-100/60 dark:bg-slate-900/40 opacity-55'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                    Inode #4821
                  </span>
                  <motion.span
                    key={inode4821RefCount}
                    initial={{ scale: 1.3 }}
                    animate={{ scale: 1 }}
                    className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-extrabold ${
                      inode4821RefCount === 0
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        : 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    refcount = {inode4821RefCount}
                  </motion.span>
                </div>
                <div className="space-y-0.5 font-mono text-[10.5px] text-slate-600 dark:text-slate-300">
                  <div>mode: -rw-r--r-- · uid: 0</div>
                  <div>size: 4,218 bytes</div>
                  <div>ptr: Data Block #901</div>
                </div>
              </motion.div>

              {/* Inode #4822 (Symlink) */}
              <div
                className={`rounded-lg border p-2.5 transition ${
                  symlinkBroken
                    ? 'border-rose-500/60 bg-rose-50/70 dark:bg-rose-950/25'
                    : 'border-sky-500/40 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white">
                    Inode #4822 (symlink)
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      symlinkBroken
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {symlinkBroken ? 'BROKEN' : 'VALID'}
                  </span>
                </div>
                <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                  target string: <code className="text-sky-600 dark:text-sky-300">&quot;app.log&quot;</code>
                </div>
              </div>

              {/* Optional Inode #4905 if recreated */}
              {symlinkPointsToNew && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border border-sky-500 bg-sky-50/80 dark:bg-sky-950/30 p-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-sky-900 dark:text-sky-200">
                      Inode #4905 (NEW)
                    </span>
                    <span className="rounded-full bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                      refcount = 1
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-slate-600 dark:text-slate-300 mt-1">
                    ptr: Data Block #944 (&quot;v2 fresh log&quot;)
                  </div>
                </motion.div>
              )}
            </div>

            {/* Column 3: Physical Disk Data Blocks */}
            <div className="rounded-xl border border-zinc-200/90 dark:border-slate-800 bg-zinc-50/70 dark:bg-slate-950/60 p-3.5 space-y-2.5">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                3. Disk Data Blocks
              </div>

              <div
                className={`rounded-lg border p-3 transition ${
                  inode4821Alive
                    ? 'border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-950/25'
                    : 'border-dashed border-rose-400/50 bg-rose-50/40 dark:bg-rose-950/15'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <HardDrive className="h-3.5 w-3.5 text-emerald-500" />
                    Block #901
                  </span>
                  {inode4821Alive ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      INTACT
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-rose-600 dark:text-rose-400">
                      FREED BY KERNEL
                    </span>
                  )}
                </div>
                <div className="rounded bg-white/90 dark:bg-slate-900/90 border border-zinc-200 dark:border-slate-800 p-2 font-mono text-[10.5px] text-slate-700 dark:text-slate-300">
                  {inode4821Alive
                    ? '"2026-12-07 INFO server ready"'
                    : '<unallocated free disk sectors>'}
                </div>
                <p className="mt-2 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                  Linux only frees disk blocks when <strong>refcount === 0</strong> AND no running
                  process holds an open file descriptor to the inode.
                </p>
              </div>

              {symlinkPointsToNew && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border border-sky-500/50 bg-sky-50/70 dark:bg-sky-950/25 p-2.5"
                >
                  <div className="font-mono text-[11px] font-bold text-sky-800 dark:text-sky-300 mb-1">
                    Block #944 (New)
                  </div>
                  <div className="rounded bg-white/90 dark:bg-slate-900/90 border border-zinc-200 dark:border-slate-800 p-1.5 font-mono text-[10.5px] text-slate-700 dark:text-slate-300">
                    &quot;v2 fresh log&quot;
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          {/* Terminal Result Box */}
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#0d1117] px-3.5 py-2.5 font-mono text-xs">
            <div className="flex items-center gap-1.5 text-slate-400 mb-1">
              <Terminal className="h-3.5 w-3.5 text-amber-400" />
              <span>$ {catOutput.cmd}</span>
            </div>
            <div className={catOutput.ok ? 'text-emerald-300' : 'text-rose-400 font-semibold'}>
              {catOutput.text}
            </div>
          </div>
        </div>
      </div>
    </InteractiveLab>
  );
}
