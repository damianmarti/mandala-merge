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
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20 opacity-30"></div>
        <div className="relative z-10 flex items-center justify-center min-h-screen px-4">
          <div className="text-center max-w-6xl mx-auto">
            <div className="mb-8 mt-4">
              <Image
                src="/mandala.svg"
                alt="Mandala Merge"
                title="Mandala Merge"
                width={448}
                height={448}
                className="w-80 h-80 lg:w-96 lg:h-96 xl:w-[28rem] xl:h-[28rem] mx-auto mb-8 animate-spin-slow filter drop-shadow-2xl"
                style={{ animation: "spin 20s linear infinite" }}
                priority
              />
            </div>

            <h1 className="text-5xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              MANDALA MERGE
            </h1>

            <h2 className="text-2xl lg:text-4xl font-semibold mb-8 text-base-content/90">
              First Fully On-Chain Random NFT
            </h2>

            <div className="space-y-6 text-lg lg:text-xl text-base-content/80 max-w-4xl mx-auto">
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

            <div className="mt-12 mb-8 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/yourNfts"
                className="group relative overflow-hidden bg-gradient-to-r from-primary to-secondary hover:from-secondary hover:to-accent text-white font-bold py-4 px-8 rounded-full transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-2xl"
              >
                <span className="relative z-10">Begin Your Journey</span>
                <div className="absolute inset-0 bg-gradient-to-r from-accent to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>

              <a
                href="#gallery"
                className="group border-2 border-primary hover:border-secondary text-primary hover:text-secondary font-bold py-4 px-8 rounded-full transition-all duration-300 transform hover:scale-105"
              >
                Explore Gallery
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Gallery Section */}
      <div id="gallery" className="relative py-16">
        <div className="max-w-7xl mx-auto px-4 pb-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl lg:text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              Sacred Gallery
            </h2>
            <p className="text-xl text-base-content/80">
              Discover the unique mandala NFTs created by cosmic randomness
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
                    className="group relative bg-gradient-to-r from-primary/20 to-secondary/20 hover:from-primary hover:to-secondary text-base-content hover:text-white font-semibold py-3 px-6 rounded-full transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 disabled:hover:from-primary/20 disabled:hover:to-secondary/20 border border-primary/30"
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
                    className="group relative bg-gradient-to-r from-secondary/20 to-accent/20 hover:from-secondary hover:to-accent text-base-content hover:text-white font-semibold py-3 px-6 rounded-full transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 disabled:hover:from-secondary/20 disabled:hover:to-accent/20 border border-secondary/30"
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
