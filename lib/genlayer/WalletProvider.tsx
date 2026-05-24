"use client";

import React, { ReactNode } from "react";
import { useAccount, useDisconnect, useChainId } from "wagmi";
import { GENLAYER_CHAIN_ID } from "./client";

export interface WalletState {
  address: string | null;
  chainId: string | null;
  isConnected: boolean;
  isLoading: boolean;
  isMetaMaskInstalled: boolean;
  isOnCorrectNetwork: boolean;
}

interface WalletContextValue extends WalletState {
  connectWallet: () => Promise<string>;
  disconnectWallet: () => void;
  switchWalletAccount: () => Promise<string>;
}

// WalletProvider is now a passthrough.
// Actual wallet context is provided by WagmiProvider + RainbowKitProvider in providers.tsx.
export function WalletProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

// useWallet is a compatibility shim over wagmi hooks.
// Components that only need address/isConnected use this; AccountPanel uses wagmi/RainbowKit hooks directly.
export function useWallet(): WalletContextValue {
  const { address, isConnected, isConnecting } = useAccount();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();

  return {
    address: address ?? null,
    chainId: `0x${chainId.toString(16)}`,
    isConnected,
    isLoading: isConnecting,
    isMetaMaskInstalled: true, // RainbowKit surfaces available wallets; always true here
    isOnCorrectNetwork: chainId === GENLAYER_CHAIN_ID,
    connectWallet: async () => address ?? "",
    disconnectWallet: () => disconnect(),
    switchWalletAccount: async () => address ?? "",
  };
}
