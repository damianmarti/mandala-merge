import React from "react";
import Link from "next/link";
import { hardhat } from "viem/chains";
import { CurrencyDollarIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { SwitchTheme } from "~~/components/SwitchTheme";
import { Faucet } from "~~/components/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";
import { useGlobalState } from "~~/services/store/store";

/**
 * Site footer
 */
export const Footer = () => {
  const nativeCurrencyPrice = useGlobalState(state => state.nativeCurrency.price);
  const { targetNetwork } = useTargetNetwork();
  const isLocalNetwork = targetNetwork.id === hardhat.id;

  return (
    <div className="relative min-h-0 py-8 px-1 mb-11 lg:mb-0">
      {/* Enhanced Floating Controls */}
      <div>
        <div className="fixed flex justify-between items-center w-full z-10 p-4 bottom-0 left-0 pointer-events-none">
          <div className="flex flex-col md:flex-row gap-3 pointer-events-auto">
            {nativeCurrencyPrice > 0 && (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-lg blur opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative btn btn-primary btn-sm font-normal gap-1 cursor-auto shadow-lg border border-primary/30">
                  <CurrencyDollarIcon className="h-4 w-4" />
                  <span>{nativeCurrencyPrice.toFixed(2)}</span>
                </div>
              </div>
            )}
            {isLocalNetwork && (
              <>
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-secondary/20 to-accent/20 rounded-lg blur opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative">
                    <Faucet />
                  </div>
                </div>
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-accent/20 to-primary/20 rounded-lg blur opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <Link
                    href="/blockexplorer"
                    passHref
                    className="relative btn btn-primary btn-sm font-normal gap-1 shadow-lg border border-primary/30"
                  >
                    <MagnifyingGlassIcon className="h-4 w-4" />
                    <span>Block Explorer</span>
                  </Link>
                </div>
              </>
            )}
          </div>
          <div className="relative group pointer-events-auto">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 rounded-lg blur opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <SwitchTheme className={`relative ${isLocalNetwork ? "self-end md:self-auto" : ""}`} />
          </div>
        </div>
      </div>

      {/* Clean Footer Content */}
      <div className="relative w-full">
        {/* Mystical Fade Separator */}
        <div className="mb-8">
          <div className="h-24 bg-gradient-to-b from-transparent via-primary/5 to-transparent relative overflow-hidden">
            {/* Subtle sparkle effect */}
            <div className="absolute top-8 left-1/3 w-1 h-1 bg-primary/40 rounded-full animate-pulse opacity-60"></div>
            <div
              className="absolute top-12 right-1/4 w-0.5 h-0.5 bg-secondary/40 rounded-full animate-pulse opacity-60"
              style={{ animationDelay: "1.5s" }}
            ></div>
            <div
              className="absolute top-16 left-2/3 w-0.5 h-0.5 bg-accent/40 rounded-full animate-pulse opacity-60"
              style={{ animationDelay: "3s" }}
            ></div>
          </div>
        </div>

        {/* Subtle floating orbs */}
        <div className="absolute top-12 left-1/4 w-3 h-3 bg-gradient-to-br from-primary/30 to-secondary/30 rounded-full blur-sm animate-float opacity-40"></div>
        <div
          className="absolute top-16 right-1/3 w-2 h-2 bg-gradient-to-br from-secondary/30 to-accent/30 rounded-full blur-sm animate-float opacity-40"
          style={{ animationDelay: "3s" }}
        ></div>

        <div className="flex flex-col justify-center items-center gap-8 py-4">
          {/* Clean Main Attribution */}
          <div className="flex justify-center items-center gap-3 text-base">
            <span className="text-base-content/70">Built by</span>
            <a href="https://x.com/damianmarti" target="_blank" rel="noreferrer" className="group relative">
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent font-bold text-lg group-hover:from-secondary group-hover:to-accent transition-all duration-300">
                damianmarti
              </span>
              <div className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-primary to-secondary group-hover:w-full transition-all duration-300"></div>
            </a>
            <span className="text-base-content/70">using</span>
            <span className="text-xl animate-pulse">🏗</span>
            <a href="https://scaffoldeth.io/" target="_blank" rel="noreferrer" className="group relative">
              <span className="bg-gradient-to-r from-secondary to-accent bg-clip-text text-transparent font-bold text-lg group-hover:from-accent group-hover:to-primary transition-all duration-300">
                Scaffold-ETH 2
              </span>
              <div className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-secondary to-accent group-hover:w-full transition-all duration-300"></div>
            </a>
          </div>

          {/* Clean Contract Verification */}
          <div className="text-center">
            <a
              href="https://etherscan.io/address/0x696b701eadcaa8cd35c719d766d0e98a203306d4#code"
              target="_blank"
              rel="noreferrer"
              className="group relative inline-flex items-center gap-2"
            >
              <span className="bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent font-semibold group-hover:from-primary group-hover:to-secondary transition-all duration-300">
                Verified Contract
              </span>
              <span className="text-accent/70 group-hover:text-primary transition-colors duration-300">🔗</span>
              <div className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-accent to-primary group-hover:w-full transition-all duration-300"></div>
            </a>
          </div>

          {/* Minimal decorative dots */}
          <div className="flex justify-center">
            <div className="flex gap-2">
              <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-pulse"></div>
              <div
                className="w-1.5 h-1.5 bg-secondary/60 rounded-full animate-pulse"
                style={{ animationDelay: "0.5s" }}
              ></div>
              <div
                className="w-1.5 h-1.5 bg-accent/60 rounded-full animate-pulse"
                style={{ animationDelay: "1s" }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
