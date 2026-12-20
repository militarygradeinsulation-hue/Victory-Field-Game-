export type CameraPresetId =
  | 'aerial'
  | 'mapspin'
  | 'homeplate'
  | 'field'
  | 'dugout3b'
  | 'dugout1b'
  | 'upperdeck'
  | 'lawn'
  | 'rowdie'
  | 'concessions'
  | 'teamstore'
  | 'frontgate'
  | 'parking'
  | 'traffic'
  | 'construction';

export type WeatherMode = 'clear' | 'partly' | 'overcast' | 'fog' | 'rain' | 'storm' | 'snow';

export type CameraFollowStyle = 'broadcast' | 'chase' | 'skyline' | 'bottlenecks' | 'tour' | 'off';

export type VenueDrawerTab = 'concessions' | 'store' | 'cart' | null;

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  description: string;
}

export interface GameSnapshot {
  inning: number;
  isTop: boolean;
  homeScore: number;
  awayScore: number;
  balls: number;
  strikes: number;
  outs: number;
  bases?: [boolean, boolean, boolean]; // [1st, 2nd, 3rd]
  lastCall: string;
  pitchCount: number;
  crowdMood: string;
  exitVeloMph?: number;
  launchDeg?: number;
  distanceFt?: number;
  windMph?: number;
}

export type DifficultyMode = 'easy' | 'allstar' | 'pro';
export type PlayableGameMode = 'practice' | 'derby' | 'match';
export type PitchKind = 'Fastball' | 'Curveball' | 'Changeup';
export type AimZone = 'lf' | 'cf' | 'rf';

export interface KidGameState {
  active: boolean;
  mode: PlayableGameMode;
  difficulty: DifficultyMode;
  aim: AimZone;
  phase: 'ready' | 'pitching' | 'result' | 'finished';
  score: number;
  bestScore: number;
  homeRuns: number;
  hits: number;
  streak: number;
  stars: number;
  pitchesLeft: number;
  totalPitches: number;
  // Play Ball 3-inning match fields
  inning: number;
  totalInnings: number;
  homeScore: number;
  awayScore: number;
  outs: number;
  strikes: number;
  balls: number;
  bases: [boolean, boolean, boolean];
  pitchKind: PitchKind;
  timingProgress: number; // 0 (released) -> 1 (crosses plate) -> 1.15 (past)
  sweetStart: number;
  sweetEnd: number;
  lastBanner: string;
  lastDistanceFt: number;
  lastExitVeloMph: number;
  lastPoints: number;
  hitTargetBonus: boolean;
  paused?: boolean;
  hintText?: string;
}

export interface ConcessionItem {
  id: string;
  stand: 'Indy Burger Kitchen' | 'Hot Corner Dogs' | 'Sun King Landing' | 'The Knot Hole';
  name: string;
  description: string;
  price: number;
  iconKey:
    | 'hotdog'
    | 'burger'
    | 'nachos'
    | 'pretzel'
    | 'tots'
    | 'beer'
    | 'lemonade'
    | 'icecream'
    | 'popcorn'
    | 'drink';
  tag: string;
}

export interface MerchItem {
  id: string;
  store: 'Hot Corner Gift Shop' | 'Authentic OT Team Store';
  name: string;
  description: string;
  price: number;
  sizes?: string[];
  colorways?: string[];
  iconKey:
    | 'jersey'
    | 'cap'
    | 'rowdie'
    | 'bat'
    | 'hoodie'
    | 'pennant'
    | 'ball'
    | 'jacket'
    | 'tshirt'
    | 'foamfinger'
    | 'bobblehead';
  category: 'Apparel' | 'Headwear' | 'Souvenirs';
}

export interface CartItem {
  id: string;
  name: string;
  source: string;
  price: number;
  quantity: number;
  kind: 'food' | 'merch';
  variant?: string;
}

export interface InteractiveHitEvent {
  type: 'concessions' | 'store' | 'rowdie' | 'dugout3b' | 'dugout1b' | 'field' | 'seat' | 'player';
  name: string;
}
