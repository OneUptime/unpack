// Everything a lesson needs, from one import:
//   import { Figure, Node, Arrow, Quiz, ... } from '../../../learn';

export { Figure, useFigure, type FigureProps, type FigureKind } from '../figures/Figure';
export { useSteps, readingInterval } from '../figures/useSteps';
export {
  Row,
  Col,
  Node,
  Group,
  Arrow,
  Token,
  Chip,
  Note as SceneNote,
  Stat,
  Meter,
  Layers,
  Brick,
  KV,
  CodeCard,
  Cells,
  StatusDot,
  ArrowHead,
  SceneLabel,
  TONES,
  type Tone,
  type LayerItem,
  type BrickState,
} from '../figures/scene';
export {
  Sequence,
  Waterfall,
  type SeqActor,
  type SeqMessage,
  type WaterfallSpan,
} from '../figures/diagrams';
export { Controls, Slider, Segmented, Toggle, Button } from '../figures/controls';
export { LineChart, BarChart, Sparkline, formatTick, yAxisGutter, type Series } from '../figures/charts';
export {
  Lead,
  Callout,
  Analogy,
  Note,
  Warning,
  InProduction,
  Insight,
  Deeper,
  Term,
  Quiz,
  Takeaways,
  Table,
  Steps,
  Kbd,
} from './blocks';
export { CodeBlock, CodeTabs, CopyButton, Terminal, type TermCommand } from './code';
