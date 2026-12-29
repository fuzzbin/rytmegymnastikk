/** Time unit: 12 ticks per quarter note. */
export type Tick = number;
export type MeterId = '4/4' | '3/4' | '2/4' | '2/2' | '6/8';
export type Family = 'simple' | 'compound';
export type NoteValue = '1' | '2' | '4' | '8' | '16';
export type Random = () => number;

export interface Meter {
  bar: Tick;
  beat: Tick;
  sub: Tick;
  top?: string;
  bottom?: string;
  cut?: boolean;
  compound?: boolean;
}

/** One written note or rest inside a pattern. */
export interface Item {
  d: Tick;
  base: NoteValue;
  dot: boolean;
  rest: boolean;
  tie: boolean;
  tup: boolean;
}

export interface Pattern {
  src: string;
  /** Length in beats. */
  span: number;
  lvl: number;
  items: readonly Item[];
  restOnly: boolean;
}

/** A pattern placed at a beat position in a bar. */
export interface Placement {
  src: string;
  pos: number;
  span: number;
}

export interface RhythmEvent extends Item {
  /** Position within the bar. */
  pos: Tick;
  /** Position from the start of the exercise. */
  tick: Tick;
  bar: number;
  /** Beat index in the bar, used for beaming. */
  group: number;
  tiedFrom: boolean;
  /** True if this event should be tapped. */
  onset: boolean;
  idx: number;
}

/** A rhythm to read. Generated and (later) imported rhythms share this type. */
export interface Exercise {
  meter: MeterId;
  events: RhythmEvent[];
  barEvents: RhythmEvent[][];
  totalTicks: Tick;
}

export interface GeneratedExercise extends Exercise {
  placements: Placement[][];
}
