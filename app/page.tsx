"use client";

import { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useBounties, useClaimBounty } from "@/lib/hooks/useBountyEscrow";
import { useWallet } from "@/lib/genlayer/wallet";
import type { Bounty, BountyStatus } from "@/lib/contracts/types";

const GEN = 1e18;

function formatGEN(wei: number): string {
  return (wei / GEN).toFixed(4).replace(/\.?0+$/, "") + " GEN";
}

function statusBadge(status: BountyStatus) {
  const map: Record<BountyStatus, { label: string; className: string }> = {
    OPEN: { label: "Open", className: "bg-accent/20 text-accent border-accent/30" },
    CLAIMED: { label: "Claimed", className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
    SUBMITTED: { label: "Submitted", className: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
    JUDGED: { label: "Judged", className: "bg-green-500/20 text-green-400 border-green-500/30" },
    CANCELLED: { label: "Cancelled", className: "bg-muted/30 text-muted-foreground border-muted/30" },
  };
  const { label, className } = map[status];
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}

function verdictBadge(verdict: string) {
  if (!verdict) return null;
  const map: Record<string, string> = {
    PASS: "bg-green-500/20 text-green-400 border-green-500/30",
    FAIL: "bg-red-500/20 text-red-400 border-red-500/30",
    PARTIAL: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${map[verdict] ?? ""}`}>
      {verdict}
    </span>
  );
}

function ClaimModal({ bounty }: { bounty: Bounty }) {
  const [bondInput, setBondInput] = useState("");
  const [open, setOpen] = useState(false);
  const { mutateAsync, isPending } = useClaimBounty();
  const { isConnected } = useWallet();

  const minBond = bounty.reward / 10;
  const bondWei = Math.floor(parseFloat(bondInput || "0") * GEN);

  const handleClaim = async () => {
    await mutateAsync({ bountyId: bounty.id, bondWei: BigInt(bondWei) });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="gradient" size="sm" disabled={!isConnected}>
          Claim
        </Button>
      </DialogTrigger>
      <DialogContent className="brand-card border-2">
        <DialogHeader>
          <DialogTitle>Claim Bounty</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="brand-card p-3 text-sm space-y-1">
            <p className="text-muted-foreground">Reward</p>
            <p className="font-bold text-accent">{formatGEN(bounty.reward)}</p>
          </div>
          <div className="brand-card p-3 text-sm space-y-1">
            <p className="text-muted-foreground">Minimum bond (10%)</p>
            <p className="font-mono">{formatGEN(minBond)}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bond">Bond amount (GEN)</Label>
            <Input
              id="bond"
              type="number"
              min={(minBond / GEN).toFixed(4)}
              step="0.0001"
              placeholder={(minBond / GEN).toFixed(4)}
              value={bondInput}
              onChange={(e) => setBondInput(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Returned to you after judging, regardless of verdict.
            </p>
          </div>
          <Button
            variant="gradient"
            className="w-full"
            disabled={isPending || bondWei < minBond}
            onClick={handleClaim}
          >
            {isPending ? "Claiming..." : "Confirm Claim"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BountyCard({ bounty }: { bounty: Bounty }) {
  const [expanded, setExpanded] = useState(false);
  const deadline = new Date(bounty.deadline * 1000).toLocaleDateString();

  return (
    <div className="brand-card p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm text-muted-foreground">{bounty.id}</span>
            {statusBadge(bounty.status)}
            {verdictBadge(bounty.verdict)}
          </div>
          <p
            className={`mt-1 text-sm text-foreground/80 ${expanded ? "" : "line-clamp-2"} cursor-pointer`}
            onClick={() => setExpanded(!expanded)}
          >
            {bounty.spec}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-accent font-bold">{formatGEN(bounty.reward)}</p>
          <p className="text-xs text-muted-foreground">due {deadline}</p>
        </div>
      </div>

      {expanded && (
        <div className="space-y-2 pt-2 border-t border-white/10 text-xs text-muted-foreground">
          <p><span className="text-foreground/60">Poster:</span> <code className="font-mono">{bounty.poster}</code></p>
          {bounty.worker && bounty.worker !== "0x0000000000000000000000000000000000000000" && (
            <p><span className="text-foreground/60">Worker:</span> <code className="font-mono">{bounty.worker}</code></p>
          )}
          {bounty.deliverable_url && (
            <p>
              <span className="text-foreground/60">PR:</span>{" "}
              <a href={bounty.deliverable_url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline truncate">
                {bounty.deliverable_url}
              </a>
            </p>
          )}
          {bounty.analysis && (
            <p><span className="text-foreground/60">Analysis:</span> {bounty.analysis}</p>
          )}
          {bounty.status === "JUDGED" && (
            <p><span className="text-foreground/60">Payout:</span> {bounty.payout_pct}%</p>
          )}
        </div>
      )}

      {bounty.status === "OPEN" && (
        <div className="flex justify-end">
          <ClaimModal bounty={bounty} />
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const { data: bounties = [], isLoading, error } = useBounties();
  const [filter, setFilter] = useState<BountyStatus | "ALL">("ALL");

  const filtered = filter === "ALL" ? bounties : bounties.filter((b) => b.status === filter);
  const statuses: Array<BountyStatus | "ALL"> = ["ALL", "OPEN", "CLAIMED", "SUBMITTED", "JUDGED", "CANCELLED"];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-grow pt-20 pb-12 px-4 md:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8 animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-bold mb-3">Bounty Escrow</h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              AI-judged code bounties on GenLayer. Post a task, claim it, ship code, get paid.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link href="/post">
                <Button variant="gradient">Post a Bounty</Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="outline">My Dashboard</Button>
              </Link>
            </div>
          </div>

          {/* Filter tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            {statuses.map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  filter === s
                    ? "bg-accent text-black border-accent"
                    : "border-white/10 text-muted-foreground hover:border-accent/50 hover:text-foreground"
                }`}
              >
                {s === "ALL" ? `All (${bounties.length})` : `${s} (${bounties.filter((b) => b.status === s).length})`}
              </button>
            ))}
          </div>

          {isLoading && (
            <div className="text-center py-12 text-muted-foreground">Loading bounties...</div>
          )}
          {error && (
            <div className="text-center py-12 text-destructive">Failed to load bounties.</div>
          )}
          {!isLoading && !error && filtered.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No bounties found.{" "}
              <Link href="/post" className="text-accent hover:underline">
                Post the first one.
              </Link>
            </div>
          )}

          <div className="space-y-4">
            {filtered.map((b) => (
              <BountyCard key={b.id} bounty={b} />
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-white/10 py-2">
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <a href="https://genlayer.com" target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">
              Powered by GenLayer
            </a>
            <a href="https://docs.genlayer.com" target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">
              Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
