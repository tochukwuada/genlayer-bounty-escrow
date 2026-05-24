import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import type { Bounty, TransactionReceipt } from "./types";

function mapToObject(value: any): any {
  if (value instanceof Map) {
    const obj: Record<string, any> = {};
    for (const [k, v] of value.entries()) {
      obj[k] = mapToObject(v);
    }
    return obj;
  }
  if (Array.isArray(value)) {
    return value.map(mapToObject);
  }
  return value;
}

function toBounty(raw: any): Bounty {
  const obj = mapToObject(raw);
  return {
    id: String(obj.id ?? ""),
    poster: String(obj.poster ?? ""),
    worker: String(obj.worker ?? ""),
    spec: String(obj.spec ?? ""),
    reward: Number(obj.reward ?? 0),
    worker_bond: Number(obj.worker_bond ?? 0),
    status: obj.status ?? "OPEN",
    deliverable_url: String(obj.deliverable_url ?? ""),
    verdict: obj.verdict ?? "",
    payout_pct: Number(obj.payout_pct ?? 0),
    analysis: String(obj.analysis ?? ""),
    created_at: Number(obj.created_at ?? 0),
    deadline: Number(obj.deadline ?? 0),
  };
}

class BountyEscrow {
  private contractAddress: `0x${string}`;
  private client: ReturnType<typeof createClient>;

  constructor(contractAddress: string, address?: string | null, studioUrl?: string) {
    this.contractAddress = contractAddress as `0x${string}`;
    const config: any = { chain: studionet };
    if (address) config.account = address as `0x${string}`;
    if (studioUrl) config.endpoint = studioUrl;
    this.client = createClient(config);
  }

  updateAccount(address: string): void {
    this.client = createClient({
      chain: studionet,
      account: address as `0x${string}`,
    });
  }

  async listBounties(): Promise<Bounty[]> {
    const raw: any = await this.client.readContract({
      address: this.contractAddress,
      functionName: "list_bounties",
      args: [],
    });
    if (Array.isArray(raw)) return raw.map(toBounty);
    if (raw instanceof Map) return Array.from(raw.values()).map(toBounty);
    return [];
  }

  async getBounty(bountyId: string): Promise<Bounty> {
    const raw: any = await this.client.readContract({
      address: this.contractAddress,
      functionName: "get_bounty",
      args: [bountyId],
    });
    return toBounty(raw);
  }

  async postBounty(
    bountyId: string,
    spec: string,
    deadline: number,
    rewardWei: bigint
  ): Promise<TransactionReceipt> {
    const txHash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "post_bounty",
      args: [bountyId, spec, deadline],
      value: rewardWei,
    });
    return this.client.waitForTransactionReceipt({
      hash: txHash,
      status: "ACCEPTED" as any,
      retries: 24,
      interval: 5000,
    }) as Promise<TransactionReceipt>;
  }

  async claimBounty(bountyId: string, bondWei: bigint): Promise<TransactionReceipt> {
    const txHash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "claim_bounty",
      args: [bountyId],
      value: bondWei,
    });
    return this.client.waitForTransactionReceipt({
      hash: txHash,
      status: "ACCEPTED" as any,
      retries: 24,
      interval: 5000,
    }) as Promise<TransactionReceipt>;
  }

  async submitDeliverable(bountyId: string, prUrl: string): Promise<TransactionReceipt> {
    const txHash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "submit_deliverable",
      args: [bountyId, prUrl],
      value: BigInt(0),
    });
    return this.client.waitForTransactionReceipt({
      hash: txHash,
      status: "ACCEPTED" as any,
      retries: 24,
      interval: 5000,
    }) as Promise<TransactionReceipt>;
  }

  async judge(bountyId: string): Promise<TransactionReceipt> {
    const txHash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "judge",
      args: [bountyId],
      value: BigInt(0),
    });
    return this.client.waitForTransactionReceipt({
      hash: txHash,
      status: "ACCEPTED" as any,
      retries: 24,
      interval: 5000,
    }) as Promise<TransactionReceipt>;
  }

  async cancelBounty(bountyId: string): Promise<TransactionReceipt> {
    const txHash = await this.client.writeContract({
      address: this.contractAddress,
      functionName: "cancel_bounty",
      args: [bountyId],
      value: BigInt(0),
    });
    return this.client.waitForTransactionReceipt({
      hash: txHash,
      status: "ACCEPTED" as any,
      retries: 24,
      interval: 5000,
    }) as Promise<TransactionReceipt>;
  }
}

export default BountyEscrow;
