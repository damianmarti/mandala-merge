"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { NextPage } from "next";
import { Address } from "~~/components/scaffold-eth";
import { useScaffoldContract, useScaffoldReadContract } from "~~/hooks/scaffold-eth";

// Define interface for NFT data
interface NFTData {
  id: bigint;
  uri: string;
  name: string;
  image: string;
  owner: string;
  description?: string;
  claimed: boolean;
}

const Home: NextPage = () => {
  const [allNfts, setAllNfts] = useState<NFTData[]>([]);
  const [page, setPage] = useState(1);
  const [loadingNfts, setLoadingNfts] = useState(true);
  const perPage = 9;

  const { data: totalSupply } = useScaffoldReadContract({
    contractName: "MandalaMerge",
    functionName: "totalSupply",
  });

  const { data: mandalaMergeContract } = useScaffoldContract({
    contractName: "MandalaMerge",
  });

  useEffect(() => {
    const updateAllNfts = async () => {
      if (mandalaMergeContract && totalSupply && totalSupply > 0) {
        setLoadingNfts(true);
        const collectibleUpdate: NFTData[] = [];
        const startIndex = Number(totalSupply) - 1 - perPage * (page - 1);

        for (let tokenIndex = startIndex; tokenIndex >= startIndex - perPage + 1 && tokenIndex >= 0; tokenIndex--) {
          try {
            const tokenId = await mandalaMergeContract.read.tokenByIndex([BigInt(tokenIndex)]);
            const claimed = await mandalaMergeContract.read.claimed([tokenId]);
            const tokenURI = await mandalaMergeContract.read.tokenURI([tokenId]);
            const owner = await mandalaMergeContract.read.ownerOf([tokenId]);
            const jsonManifestString = atob(tokenURI.substring(29));

            try {
              const jsonManifest = JSON.parse(jsonManifestString);
              collectibleUpdate.push({
                id: tokenId,
                uri: tokenURI,
                owner: owner as string,
                claimed: claimed,
                ...jsonManifest,
              });
            } catch (e) {
              console.log("Error parsing JSON manifest:", e);
            }
          } catch (e) {
            console.log("Error fetching NFT data:", e);
          }
        }
        setAllNfts(collectibleUpdate);
        setLoadingNfts(false);
      }
    };
    updateAllNfts();
  }, [totalSupply, page]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen">
      {/* Extended Hero Section */}
      <div className="relative overflow-hidden" style={{ minHeight: "120vh" }}>
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20 opacity-30"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-accent/10 via-transparent to-primary/10 opacity-50 animate-pulse"></div>

        {/* Floating Orbs */}
        <div className="absolute top-20 left-10 w-32 h-32 bg-gradient-to-br from-primary/30 to-secondary/30 rounded-full blur-xl animate-float"></div>
        <div
          className="absolute top-40 right-20 w-24 h-24 bg-gradient-to-br from-secondary/30 to-accent/30 rounded-full blur-xl animate-float"
          style={{ animationDelay: "2s" }}
        ></div>
        <div
          className="absolute bottom-32 left-20 w-20 h-20 bg-gradient-to-br from-accent/30 to-primary/30 rounded-full blur-xl animate-float"
          style={{ animationDelay: "4s" }}
        ></div>
        <div
          className="absolute bottom-20 right-10 w-28 h-28 bg-gradient-to-br from-secondary/30 to-primary/30 rounded-full blur-xl animate-float"
          style={{ animationDelay: "1s" }}
        ></div>

        <div className="relative z-10 flex items-center justify-center min-h-screen px-4">
          <div className="text-center max-w-6xl mx-auto">
            <div className="mb-8 mt-4 relative">
              {/* Glow effect behind mandala */}
              <div className="absolute inset-0 bg-gradient-to-r from-primary via-secondary to-accent opacity-30 blur-3xl rounded-full animate-pulse"></div>

              <Image
                src="/mandala.svg"
                alt="Mandala Merge"
                title="Mandala Merge"
                width={448}
                height={448}
                className="relative z-10 w-80 h-80 lg:w-96 lg:h-96 xl:w-[28rem] xl:h-[28rem] mx-auto mb-8 filter drop-shadow-2xl hover:scale-105 transition-transform duration-500"
                style={{ animation: "spin 20s linear infinite" }}
                priority
              />

              {/* Orbiting particles */}
              <div className="absolute inset-0 pointer-events-none">
                <div
                  className="absolute top-1/2 left-1/2 w-2 h-2 bg-primary rounded-full animate-spin"
                  style={{
                    transformOrigin: "0 0",
                    transform: "translate(-50%, -50%) translateX(200px)",
                    animationDuration: "8s",
                  }}
                ></div>
                <div
                  className="absolute top-1/2 left-1/2 w-1.5 h-1.5 bg-secondary rounded-full animate-spin"
                  style={{
                    transformOrigin: "0 0",
                    transform: "translate(-50%, -50%) translateX(180px)",
                    animationDuration: "12s",
                    animationDirection: "reverse",
                  }}
                ></div>
                <div
                  className="absolute top-1/2 left-1/2 w-1 h-1 bg-accent rounded-full animate-spin"
                  style={{
                    transformOrigin: "0 0",
                    transform: "translate(-50%, -50%) translateX(220px)",
                    animationDuration: "15s",
                  }}
                ></div>
              </div>
            </div>

            <h1 className="text-5xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent animate-pulse">
              MANDALA MERGE
            </h1>

            <div className="flex justify-center mb-6">
              <div className="h-1 w-32 bg-gradient-to-r from-primary via-secondary to-accent rounded-full animate-pulse"></div>
            </div>

            <h2 className="text-2xl lg:text-4xl font-semibold mb-8 text-base-content/90 animate-fade-in">
              First Fully On-Chain Random NFT
            </h2>

            <div className="space-y-6 text-lg lg:text-xl text-base-content/80 max-w-4xl mx-auto backdrop-blur-sm bg-base-100/10 rounded-2xl p-8 border border-primary/20">
              <p className="leading-relaxed">
                Experience the <span className="text-primary font-semibold">first NFT</span> generated using future{" "}
                <a
                  href="https://eips.ethereum.org/EIPS/eip-4399"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-secondary hover:text-accent underline transition-colors"
                >
                  RANDAO
                </a>{" "}
                as randomness source, available post-merge on Ethereum Proof of Stake
              </p>

              <p className="leading-relaxed">
                Each Mandala Merge emerges from an{" "}
                <span className="text-accent font-semibold">unpredictable random</span> cosmic generator, creating
                unique spiritual geometries that resonate with the universe.
              </p>

              <p className="leading-relaxed">
                These commemorative NFTs are <span className="text-primary font-semibold">animated SVG mandalas</span>{" "}
                stored
                <span className="text-secondary font-semibold"> forever on-chain</span>, preserving their sacred essence
                eternally.
              </p>
            </div>

            <div className="mt-12 mb-8 flex flex-col sm:flex-row gap-6 justify-center">
              <Link
                href="/yourNfts"
                className="group relative overflow-hidden bg-gradient-to-r from-primary to-secondary hover:from-secondary hover:to-accent text-white font-bold py-5 px-10 rounded-full transition-all duration-500 transform hover:scale-110 shadow-2xl hover:shadow-primary/50 border border-white/20"
              >
                <span className="relative z-10 flex items-center gap-2">
                  ✨ Begin Your Journey
                  <span className="group-hover:translate-x-1 transition-transform duration-300">→</span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-accent to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute -inset-1 bg-gradient-to-r from-primary via-secondary to-accent rounded-full blur opacity-30 group-hover:opacity-60 transition-opacity duration-500"></div>
              </Link>

              <a
                href="#gallery"
                className="group relative border-2 border-primary hover:border-secondary text-primary hover:text-white font-bold py-5 px-10 rounded-full transition-all duration-500 transform hover:scale-110 backdrop-blur-sm bg-base-100/10 hover:bg-secondary/20"
              >
                <span className="flex items-center gap-2">
                  🎨 Explore Gallery
                  <span className="group-hover:translate-y-[-2px] transition-transform duration-300">↓</span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Gallery Section */}
      <div id="gallery" className="relative py-16 bg-gradient-to-b from-transparent via-base-200/30 to-transparent">
        <div className="max-w-7xl mx-auto px-4 pb-8">
          <div className="text-center mb-16">
            <div className="relative inline-block">
              <h2 className="text-4xl lg:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent relative z-10">
                Sacred Gallery
              </h2>
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-secondary/20 to-accent/20 blur-xl rounded-full"></div>
            </div>

            <div className="flex justify-center mb-6">
              <div className="flex gap-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                <div
                  className="w-2 h-2 bg-secondary rounded-full animate-pulse"
                  style={{ animationDelay: "0.5s" }}
                ></div>
                <div className="w-2 h-2 bg-accent rounded-full animate-pulse" style={{ animationDelay: "1s" }}></div>
              </div>
            </div>

            <p className="text-xl lg:text-2xl text-base-content/80 max-w-2xl mx-auto leading-relaxed">
              Discover the unique mandala NFTs created by cosmic randomness and sacred geometry
            </p>
          </div>

          {loadingNfts ? (
            <div className="flex justify-center items-center py-20">
              <div className="relative">
                <div className="loading loading-spinner loading-lg text-primary"></div>
                <p className="mt-4 text-base-content/70">Channeling cosmic energy...</p>
              </div>
            </div>
          ) : (
            <div>
              {/* NFT Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
                {allNfts.map(item => {
                  const id = Number(item.id);

                  return (
                    <Link href={`/token/${id}`} key={`${id}_${item.uri}_${item.owner}`}>
                      <div className="group relative bg-gradient-to-br from-base-200/50 to-base-300/50 backdrop-blur-sm rounded-2xl shadow-lg overflow-hidden border border-primary/20 hover:border-primary/40 transition-all duration-300 transform hover:scale-105 hover:shadow-2xl cursor-pointer">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                        {/* Status Badge for Unclaimed */}
                        {!item.claimed && (
                          <div className="absolute top-4 right-4 z-20">
                            <span className="px-3 py-1 bg-gradient-to-r from-base-content/20 to-base-content/30 text-base-content/70 text-xs font-semibold rounded-full shadow-lg border border-base-content/20">
                              ⧗ UNCLAIMED ⧗
                            </span>
                          </div>
                        )}

                        <div className="relative z-10">
                          <div className="p-6 border-b border-primary/20">
                            <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                              {item.name}
                            </h3>
                            <span className="text-sm text-base-content/60">Token #{id}</span>
                          </div>

                          <div className="p-6">
                            {item.image && (
                              <div className="relative mb-6 rounded-xl overflow-hidden bg-gradient-to-br from-primary/10 to-secondary/10">
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  width={400}
                                  height={400}
                                  className="w-full h-auto transition-transform duration-300 group-hover:scale-110"
                                  unoptimized
                                />
                              </div>
                            )}

                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-base-content/80">Sacred Owner:</span>
                              </div>
                              <div className="p-3 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg">
                                <Address address={item.owner} />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {totalSupply && totalSupply > perPage && (
                <div className="flex justify-center items-center space-x-6 mt-12">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page <= 1}
                    className="group relative bg-gradient-to-r from-primary/20 to-secondary/20 hover:from-primary hover:to-secondary text-base-content hover:text-white font-semibold py-3 px-6 rounded-full transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 disabled:hover:from-primary/20 disabled:hover:to-secondary/20 disabled:cursor-not-allowed hover:cursor-pointer border border-primary/30"
                  >
                    ← Previous
                  </button>

                  <div className="px-4 py-2 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-full border border-primary/20">
                    <span className="text-sm font-medium text-base-content/80">
                      {Math.min((page - 1) * perPage + 1, Number(totalSupply))}-
                      {Math.min(page * perPage, Number(totalSupply))} of {Number(totalSupply)} sacred items
                    </span>
                  </div>

                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page * perPage >= Number(totalSupply)}
                    className="group relative bg-gradient-to-r from-secondary/20 to-accent/20 hover:from-secondary hover:to-accent text-base-content hover:text-white font-semibold py-3 px-6 rounded-full transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 disabled:hover:from-secondary/20 disabled:hover:to-accent/20 disabled:cursor-not-allowed hover:cursor-pointer border border-secondary/30"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;
