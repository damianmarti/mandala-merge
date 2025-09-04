"use client";

import React from "react";
import Link from "next/link";
import { hardhat } from "viem/chains";
import { FaucetButton, RainbowKitCustomConnectButton } from "~~/components/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth";

/**
 * Enhanced mystical site header
 */
export const Header = () => {
  const { targetNetwork } = useTargetNetwork();
  const isLocalNetwork = targetNetwork.id === hardhat.id;

  return (
    <div className="sticky lg:static top-0 z-30 relative">
      <div className="relative navbar bg-transparent backdrop-blur-md min-h-0 shrink-0">
        {/* Left Side - Empty for balance */}
        <div className="navbar-start">{/* Empty space for balance */}</div>

        {/* Center - Enhanced Logo */}
        <div className="navbar-center">
          <Link href="/" passHref className="flex items-center group relative">
            {/* Glow effect behind title */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary via-secondary to-accent opacity-20 blur-lg rounded-full scale-110 group-hover:opacity-30 transition-opacity duration-500"></div>

            {/* Orbiting particles around title */}
            <div className="absolute inset-0 pointer-events-none">
              <div
                className="absolute top-1/2 left-1/2 w-1.5 h-1.5 bg-primary rounded-full animate-spin opacity-70"
                style={{
                  transformOrigin: "0 0",
                  transform: "translate(-50%, -50%) translateX(60px)",
                  animationDuration: "8s",
                }}
              ></div>
              <div
                className="absolute top-1/2 left-1/2 w-1 h-1 bg-secondary rounded-full animate-spin opacity-70"
                style={{
                  transformOrigin: "0 0",
                  transform: "translate(-50%, -50%) translateX(50px)",
                  animationDuration: "12s",
                  animationDirection: "reverse",
                }}
              ></div>
              <div
                className="absolute top-1/2 left-1/2 w-1 h-1 bg-accent rounded-full animate-spin opacity-70"
                style={{
                  transformOrigin: "0 0",
                  transform: "translate(-50%, -50%) translateX(70px)",
                  animationDuration: "15s",
                }}
              ></div>
            </div>

            <div className="relative z-10 flex items-center gap-6 lg:gap-8">
              {/* Sacred symbol */}
              <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-gradient-to-br from-primary via-secondary to-accent flex items-center justify-center group-hover:rotate-12 transition-transform duration-500 shadow-lg">
                <span className="text-white text-lg lg:text-xl font-bold">⚡</span>
              </div>

              <h1 className="text-xl lg:text-3xl xl:text-4xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent group-hover:scale-105 transition-all duration-500 relative">
                MANDALA MERGE
                {/* Decorative elements */}
                <div className="absolute -top-1 -left-2 text-primary/60 text-xs lg:text-sm">✧</div>
                <div className="absolute -top-1 -right-2 text-accent/60 text-xs lg:text-sm">✧</div>
                <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 text-secondary/60 text-xs">
                  ◦
                </div>
              </h1>

              {/* Sacred symbol */}
              <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-gradient-to-br from-accent via-primary to-secondary flex items-center justify-center group-hover:-rotate-12 transition-transform duration-500 shadow-lg">
                <span className="text-white text-lg lg:text-xl font-bold">🔮</span>
              </div>
            </div>

            {/* Subtle animation line */}
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-primary to-accent group-hover:w-full transition-all duration-700 rounded-full"></div>
          </Link>
        </div>

        {/* Right Side - Enhanced Buttons */}
        <div className="navbar-end space-x-3">
          <div className="flex items-center gap-3">
            {/* Network status indicator */}
            <div className="hidden lg:flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${isLocalNetwork ? "bg-warning animate-pulse" : "bg-success"}`}
              ></div>
              <span className="text-xs text-base-content/70 font-medium">{isLocalNetwork ? "Local" : "Mainnet"}</span>
            </div>

            {/* Enhanced Connect Button */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-secondary/20 to-accent/20 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative">
                <RainbowKitCustomConnectButton />
              </div>
            </div>

            {/* Enhanced Faucet Button */}
            {isLocalNetwork && (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative">
                  <FaucetButton />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
