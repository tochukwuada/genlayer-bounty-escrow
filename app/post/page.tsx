"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { usePostBounty } from "@/lib/hooks/useBountyEscrow";
import { useWallet } from "@/lib/genlayer/wallet";

const GEN = 1e18;

export default function PostBountyPage() {
  const router = useRouter();
  const { isConnected } = useWallet();
  const { mutateAsync, isPending } = usePostBounty();

  const [bountyId, setBountyId] = useState("");
  const [spec, setSpec] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [rewardGEN, setRewardGEN] = useState("");
  const [formError, setFormError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!bountyId.trim()) return setFormError("Bounty ID is required.");
    if (!spec.trim()) return setFormError("Spec is required.");
    if (!deadlineDate) return setFormError("Deadline is required.");
    const rewardNum = parseFloat(rewardGEN);
    if (!rewardNum || rewardNum <= 0) return setFormError("Reward must be greater than 0.");

    const deadlineTs = Math.floor(new Date(deadlineDate).getTime() / 1000);
    const rewardWei = BigInt(Math.floor(rewardNum * GEN));

    try {
      await mutateAsync({ bountyId: bountyId.trim(), spec: spec.trim(), deadline: deadlineTs, rewardWei });
      router.push("/");
    } catch (err: any) {
      setFormError(err?.message || "Transaction failed.");
    }
  };

  const minDeadline = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-grow pt-24 pb-12 px-4 md:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Post a Bounty</h1>
            <p className="text-muted-foreground">
              Describe the task clearly. The AI will reject specs that are too vague.
            </p>
          </div>

          {!isConnected && (
            <Alert className="mb-6 border-yellow-500/30 bg-yellow-500/10">
              <AlertDescription className="text-yellow-400">
                Connect your wallet to post a bounty.
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="brand-card p-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="bountyId">Bounty ID</Label>
              <Input
                id="bountyId"
                placeholder="e.g. my-sort-bounty-1"
                value={bountyId}
                onChange={(e) => setBountyId(e.target.value)}
                disabled={isPending}
              />
              <p className="text-xs text-muted-foreground">
                A unique identifier for this bounty. Cannot be changed later.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="spec">Spec</Label>
              <textarea
                id="spec"
                rows={8}
                placeholder="Write a merge-sort implementation in Python 3.11+. Requirements:
- Accepts a list of integers
- Returns a new sorted list (does not sort in place)
- Includes docstring and type hints
- Has at least 5 unit tests using pytest covering edge cases"
                value={spec}
                onChange={(e) => setSpec(e.target.value)}
                disabled={isPending}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 resize-none font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Be specific. Include acceptance criteria, constraints, and what "done" looks like. Ambiguous specs will be rejected.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline</Label>
                <Input
                  id="deadline"
                  type="datetime-local"
                  min={minDeadline}
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reward">Reward (GEN)</Label>
                <Input
                  id="reward"
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  placeholder="1.0"
                  value={rewardGEN}
                  onChange={(e) => setRewardGEN(e.target.value)}
                  disabled={isPending}
                />
              </div>
            </div>

            {rewardGEN && parseFloat(rewardGEN) > 0 && (
              <div className="brand-card p-3 text-sm space-y-1">
                <p className="text-muted-foreground">Worker must bond</p>
                <p className="font-mono text-foreground">
                  {(parseFloat(rewardGEN) / 10).toFixed(4)} GEN (10% of reward)
                </p>
                <p className="text-xs text-muted-foreground">
                  Bond is returned to worker after judging, regardless of verdict.
                </p>
              </div>
            )}

            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              variant="gradient"
              className="w-full"
              disabled={isPending || !isConnected}
            >
              {isPending ? "Posting… (waiting for consensus)" : "Post Bounty"}
            </Button>
          </form>

          <div className="mt-6 brand-card p-4 space-y-3 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">How posting works</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>The AI checks your spec for ambiguity (score 0–6 passes, 7–10 is rejected).</li>
              <li>Your reward is locked in the contract escrow.</li>
              <li>Workers can claim the bounty by posting a 10% bond.</li>
              <li>After submission, the AI judges the PR and settles payment automatically.</li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}
