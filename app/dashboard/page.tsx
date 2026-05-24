"use client";

import { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  useBounties,
  useSubmitDeliverable,
  useJudgeBounty,
  useCancelBounty,
} from "@/lib/hooks/useBountyEscrow";
import { useWallet } from "@/lib/genlayer/wallet";
import type { Bounty, BountyStatus } from "@/lib/contracts/types";

const GEN = 1e18;
const ZERO = "0x0000000000000000000000000000000000000000";

function formatGEN(wei: number) {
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

function SubmitModal({ bounty }: { bounty: Bounty }) {
  const [prUrl, setPrUrl] = useState("");
  const [open, setOpen] = useState(false);
  const { mutateAsync, isPending } = useSubmitDeliverable();

  const handleSubmit = async () => {
    await mutateAsync({ bountyId: bounty.id, prUrl });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Submit PR</Button>
      </DialogTrigger>
      <DialogContent className="brand-card border-2">
        <DialogHeader>
          <DialogTitle>Submit Deliverable</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label htmlFor="prUrl">GitHub PR URL</Label>
            <Input
              id="prUrl"
              placeholder="https://github.com/owner/repo/pull/123"
              value={prUrl}
              onChange={(e) => setPrUrl(e.target.value)}
            />
          </div>
          <Button
            variant="gradient"
            className="w-full"
            onClick={handleSubmit}
            disabled={isPending || !prUrl.startsWith("https://github.com/") || !prUrl.includes("/pull/")}
          >
            {isPending ? "Submitting..." : "Submit"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function JudgeButton({ bounty }: { bounty: Bounty }) {
  const { mutate, isPending } = useJudgeBounty();
  return (
    <Button
      variant="gradient"
      size="sm"
      disabled={isPending}
      onClick={() => mutate(bounty.id)}
    >
      {isPending ? "Judging… (consensus)" : "Trigger Judgment"}
    </Button>
  );
}

function CancelButton({ bounty }: { bounty: Bounty }) {
  const { mutate, isPending } = useCancelBounty();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={() => mutate(bounty.id)}
      className="text-destructive hover:text-destructive"
    >
      {isPending ? "Cancelling..." : "Cancel"}
    </Button>
  );
}

function BountyRow({ bounty, role }: { bounty: Bounty; role: "poster" | "worker" }) {
  const deadline = new Date(bounty.deadline * 1000).toLocaleDateString();

  return (
    <div className="brand-card p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-mono text-sm text-muted-foreground">{bounty.id}</span>
            {statusBadge(bounty.status)}
            {bounty.verdict && (
              <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                bounty.verdict === "PASS"
                  ? "bg-green-500/20 text-green-400 border-green-500/30"
                  : bounty.verdict === "FAIL"
                  ? "bg-red-500/20 text-red-400 border-red-500/30"
                  : "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
              }`}>
                {bounty.verdict} {bounty.verdict !== "FAIL" ? `(${bounty.payout_pct}%)` : ""}
              </span>
            )}
          </div>
          <p className="text-sm text-foreground/70 line-clamp-2">{bounty.spec}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-accent font-bold">{formatGEN(bounty.reward)}</p>
          <p className="text-xs text-muted-foreground">due {deadline}</p>
        </div>
      </div>

      {bounty.deliverable_url && (
        <p className="text-xs text-muted-foreground">
          PR:{" "}
          <a href={bounty.deliverable_url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
            {bounty.deliverable_url}
          </a>
        </p>
      )}

      {bounty.analysis && (
        <p className="text-xs text-muted-foreground border-t border-white/10 pt-2">{bounty.analysis}</p>
      )}

      <div className="flex justify-end gap-2">
        {role === "poster" && bounty.status === "OPEN" && <CancelButton bounty={bounty} />}
        {role === "worker" && bounty.status === "CLAIMED" && <SubmitModal bounty={bounty} />}
        {bounty.status === "SUBMITTED" && <JudgeButton bounty={bounty} />}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { address, isConnected } = useWallet();
  const { data: bounties = [], isLoading } = useBounties();

  const me = address?.toLowerCase() ?? "";
  const posted = bounties.filter((b) => b.poster.toLowerCase() === me);
  const claimed = bounties.filter(
    (b) => b.worker.toLowerCase() === me && b.worker.toLowerCase() !== ZERO
  );

  if (!isConnected) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow pt-24 pb-12 px-4 flex items-center justify-center">
          <div className="text-center space-y-4">
            <p className="text-lg text-muted-foreground">Connect your wallet to view your dashboard.</p>
            <Link href="/">
              <Button variant="outline">Browse Bounties</Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-grow pt-24 pb-12 px-4 md:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-10">
          <div>
            <h1 className="text-3xl font-bold mb-1">Dashboard</h1>
            <p className="text-muted-foreground font-mono text-sm">{address}</p>
          </div>

          {isLoading && (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          )}

          {/* Posted bounties */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">My Posted Bounties</h2>
              <Link href="/post">
                <Button variant="gradient" size="sm">+ Post New</Button>
              </Link>
            </div>
            {posted.length === 0 ? (
              <div className="brand-card p-6 text-center text-muted-foreground">
                You haven&apos;t posted any bounties yet.
              </div>
            ) : (
              <div className="space-y-3">
                {posted.map((b) => (
                  <BountyRow key={b.id} bounty={b} role="poster" />
                ))}
              </div>
            )}
          </section>

          {/* Claimed bounties */}
          <section>
            <h2 className="text-xl font-semibold mb-4">My Claimed Bounties</h2>
            {claimed.length === 0 ? (
              <div className="brand-card p-6 text-center text-muted-foreground">
                You haven&apos;t claimed any bounties yet.{" "}
                <Link href="/" className="text-accent hover:underline">Browse open ones.</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {claimed.map((b) => (
                  <BountyRow key={b.id} bounty={b} role="worker" />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
