import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  metaMaskWallet,
  coinbaseWallet,
  walletConnectWallet,
  injectedWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http } from "wagmi";
import { defineChain } from "viem";

export const studionet = defineChain({
  id: parseInt(process.env.NEXT_PUBLIC_GENLAYER_CHAIN_ID || "61999", 10),
  name:
    process.env.NEXT_PUBLIC_GENLAYER_CHAIN_NAME || "GenLayer Studionet",
  nativeCurrency: {
    name: process.env.NEXT_PUBLIC_GENLAYER_SYMBOL || "GEN",
    symbol: process.env.NEXT_PUBLIC_GENLAYER_SYMBOL || "GEN",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [
        process.env.NEXT_PUBLIC_GENLAYER_RPC_URL ||
          "https://studio.genlayer.com/api",
      ],
    },
  },
  blockExplorers: {
    default: {
      name: "GenLayer Explorer",
      url: "https://explorer-studio.genlayer.com",
    },
  },
  testnet: true,
});

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "";

const wallets = [
  {
    groupName: "Wallets",
    wallets: [
      metaMaskWallet,
      coinbaseWallet,
      injectedWallet,
      // WalletConnect requires a valid project ID — omitted until one is set.
      // Get a free project ID at https://cloud.walletconnect.com and add it to
      // frontend/.env as NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID.
      ...(projectId ? [walletConnectWallet] : []),
    ],
  },
];

const connectors = connectorsForWallets(wallets, {
  appName: "GenLayer Bounty Escrow",
  projectId: projectId || "placeholder",
});

export const wagmiConfig = createConfig({
  connectors,
  // Cast needed: defineChain's return type differs from RainbowKit's
  // bundled viem version in ChainFees generic parameter.
  chains: [studionet] as any,
  transports: {
    [studionet.id]: http(),
  },
  ssr: true,
});
