"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import BountyEscrow from "../contracts/BountyEscrow";
import { getContractAddress, getStudioUrl } from "../genlayer/client";
import { useWallet } from "../genlayer/wallet";
import { success, error } from "../utils/toast";
import type { Bounty } from "../contracts/types";

export function useBountyEscrowContract(): BountyEscrow | null {
  const { address } = useWallet();
  const contractAddress = getContractAddress();
  const studioUrl = getStudioUrl();

  return useMemo(() => {
    if (!contractAddress) return null;
    return new BountyEscrow(contractAddress, address, studioUrl);
  }, [contractAddress, address, studioUrl]);
}

export function useBounties() {
  const contract = useBountyEscrowContract();

  return useQuery<Bounty[], Error>({
    queryKey: ["bounties"],
    queryFn: () => (contract ? contract.listBounties() : Promise.resolve([])),
    refetchOnWindowFocus: true,
    staleTime: 3000,
    enabled: !!contract,
  });
}

export function useBounty(bountyId: string | null) {
  const contract = useBountyEscrowContract();

  return useQuery<Bounty, Error>({
    queryKey: ["bounty", bountyId],
    queryFn: () => contract!.getBounty(bountyId!),
    enabled: !!contract && !!bountyId,
    staleTime: 3000,
  });
}

export function usePostBounty() {
  const contract = useBountyEscrowContract();
  const { address } = useWallet();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      bountyId,
      spec,
      deadline,
      rewardWei,
    }: {
      bountyId: string;
      spec: string;
      deadline: number;
      rewardWei: bigint;
    }) => {
      if (!contract) throw new Error("Contract not configured");
      if (!address) throw new Error("Wallet not connected");
      return contract.postBounty(bountyId, spec, deadline, rewardWei);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bounties"] });
      success("Bounty posted!", { description: "Your bounty is now open for claims." });
    },
    onError: (err: any) => {
      error("Failed to post bounty", { description: err?.message || "Please try again." });
    },
  });
}

export function useClaimBounty() {
  const contract = useBountyEscrowContract();
  const { address } = useWallet();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bountyId, bondWei }: { bountyId: string; bondWei: bigint }) => {
      if (!contract) throw new Error("Contract not configured");
      if (!address) throw new Error("Wallet not connected");
      return contract.claimBounty(bountyId, bondWei);
    },
    onSuccess: (_data, { bountyId }) => {
      queryClient.invalidateQueries({ queryKey: ["bounties"] });
      queryClient.invalidateQueries({ queryKey: ["bounty", bountyId] });
      success("Bounty claimed!", { description: "Submit your work before the deadline." });
    },
    onError: (err: any) => {
      error("Failed to claim bounty", { description: err?.message || "Please try again." });
    },
  });
}

export function useSubmitDeliverable() {
  const contract = useBountyEscrowContract();
  const { address } = useWallet();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bountyId, prUrl }: { bountyId: string; prUrl: string }) => {
      if (!contract) throw new Error("Contract not configured");
      if (!address) throw new Error("Wallet not connected");
      return contract.submitDeliverable(bountyId, prUrl);
    },
    onSuccess: (_data, { bountyId }) => {
      queryClient.invalidateQueries({ queryKey: ["bounties"] });
      queryClient.invalidateQueries({ queryKey: ["bounty", bountyId] });
      success("Deliverable submitted!", { description: "Waiting for AI judgment." });
    },
    onError: (err: any) => {
      error("Failed to submit deliverable", { description: err?.message || "Please try again." });
    },
  });
}

export function useJudgeBounty() {
  const contract = useBountyEscrowContract();
  const { address } = useWallet();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (bountyId: string) => {
      if (!contract) throw new Error("Contract not configured");
      if (!address) throw new Error("Wallet not connected");
      return contract.judge(bountyId);
    },
    onSuccess: (_data, bountyId) => {
      queryClient.invalidateQueries({ queryKey: ["bounties"] });
      queryClient.invalidateQueries({ queryKey: ["bounty", bountyId] });
      success("Judgment complete!", { description: "Funds have been settled." });
    },
    onError: (err: any) => {
      error("Failed to judge bounty", { description: err?.message || "Please try again." });
    },
  });
}

export function useCancelBounty() {
  const contract = useBountyEscrowContract();
  const { address } = useWallet();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (bountyId: string) => {
      if (!contract) throw new Error("Contract not configured");
      if (!address) throw new Error("Wallet not connected");
      return contract.cancelBounty(bountyId);
    },
    onSuccess: (_data, bountyId) => {
      queryClient.invalidateQueries({ queryKey: ["bounties"] });
      queryClient.invalidateQueries({ queryKey: ["bounty", bountyId] });
      success("Bounty cancelled", { description: "Reward has been refunded." });
    },
    onError: (err: any) => {
      error("Failed to cancel bounty", { description: err?.message || "Please try again." });
    },
  });
}
