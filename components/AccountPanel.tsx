"use client";

import { useState } from "react";
import { User, LogOut, AlertCircle } from "lucide-react";
import { useAccount, useDisconnect, useChainId } from "wagmi";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { AddressDisplay } from "./AddressDisplay";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { GENLAYER_CHAIN_ID } from "@/lib/genlayer/client";

export function AccountPanel() {
  const { address, isConnected, isConnecting } = useAccount();
  const { disconnect } = useDisconnect();
  const { openConnectModal } = useConnectModal();
  const chainId = useChainId();
  const isOnCorrectNetwork = chainId === GENLAYER_CHAIN_ID;
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!isConnected) {
    return (
      <Button
        variant="gradient"
        onClick={openConnectModal}
        disabled={isConnecting || !openConnectModal}
      >
        <User className="w-4 h-4 mr-2" />
        {isConnecting ? "Connecting..." : "Connect Wallet"}
      </Button>
    );
  }

  return (
    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
      <div className="flex items-center gap-4">
        <div className="brand-card px-4 py-2 flex items-center gap-2">
          <User className="w-4 h-4 text-accent" />
          <AddressDisplay address={address ?? null} maxLength={12} />
        </div>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <User className="w-4 h-4" />
          </Button>
        </DialogTrigger>
      </div>

      <DialogContent className="brand-card border-2">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Wallet Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div className="brand-card p-4 space-y-2">
            <p className="text-sm text-muted-foreground">Your Address</p>
            <code className="text-sm font-mono break-all">{address}</code>
          </div>

          <div className="brand-card p-4 space-y-2">
            <p className="text-sm text-muted-foreground">Network Status</p>
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  isOnCorrectNetwork
                    ? "bg-green-500"
                    : "bg-yellow-500 animate-pulse"
                }`}
              />
              <span className="text-sm">
                {isOnCorrectNetwork ? "Connected to GenLayer" : "Wrong Network"}
              </span>
            </div>
          </div>

          {!isOnCorrectNetwork && (
            <Alert variant="default" className="bg-yellow-500/10 border-yellow-500/20">
              <AlertCircle className="h-4 w-4 text-yellow-500" />
              <AlertTitle>Wrong Network</AlertTitle>
              <AlertDescription>
                Switch to GenLayer Studionet (chain ID {GENLAYER_CHAIN_ID}) in your
                wallet, or reconnect below to be prompted automatically.
              </AlertDescription>
            </Alert>
          )}

          <div className="mt-6 pt-4 border-t border-white/10 space-y-3">
            <Button
              onClick={() => {
                setIsModalOpen(false);
                openConnectModal?.();
              }}
              variant="outline"
              className="w-full"
            >
              <User className="w-4 h-4 mr-2" />
              Switch Wallet
            </Button>

            <Button
              onClick={() => {
                disconnect();
                setIsModalOpen(false);
              }}
              className="w-full text-destructive hover:text-destructive"
              variant="outline"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Disconnect
            </Button>
          </div>

          <div className="p-4 rounded-lg bg-muted/10 border border-muted/20">
            <p className="text-xs text-muted-foreground">
              Use &quot;Switch Wallet&quot; to connect a different wallet or account.
              Use &quot;Disconnect&quot; to sign out.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
