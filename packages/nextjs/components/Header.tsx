"use client";

import React from "react";
import Link from "next/link";
import { hardhat } from "viem/chains";
import { FaucetButton, RainbowKitCustomConnectButton } from "~~/components/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth";

/**
 * Site header
 */
export const Header = () => {
  const { targetNetwork } = useTargetNetwork();
  const isLocalNetwork = targetNetwork.id === hardhat.id;

  return (
    <div className="sticky lg:static top-0 navbar bg-base-100/80 backdrop-blur-md min-h-0 shrink-0 z-20 border-b border-primary/20">
      <div className="navbar-start">{/* Empty space for balance */}</div>
      <div className="navbar-center">
        <Link href="/" passHref className="flex items-center group">
          <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent group-hover:scale-105 transition-transform duration-300">
            ✧ MANDALA MERGE ✧
          </h1>
        </Link>
      </div>
      <div className="navbar-end space-x-2">
        <RainbowKitCustomConnectButton />
        {isLocalNetwork && <FaucetButton />}
      </div>
    </div>
  );
};
