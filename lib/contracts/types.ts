export type BountyStatus = "OPEN" | "CLAIMED" | "SUBMITTED" | "JUDGED" | "CANCELLED";
export type Verdict = "" | "PASS" | "FAIL" | "PARTIAL";

export interface Bounty {
  id: string;
  poster: string;
  worker: string;
  spec: string;
  reward: number;
  worker_bond: number;
  status: BountyStatus;
  deliverable_url: string;
  verdict: Verdict;
  payout_pct: number;
  analysis: string;
  created_at: number;
  deadline: number;
}

// Legacy football types — kept for backward compatibility
export interface Bet {
  id: string;
  owner: string;
  game_date: string;
  team1: string;
  team2: string;
  predicted_winner: string;
  has_resolved: boolean;
  real_winner: string;
}

export interface LeaderboardEntry {
  address: string;
  points: number;
}

export interface TransactionReceipt {
  status: string;
  hash: string;
  blockNumber?: number;
  [key: string]: any;
}
