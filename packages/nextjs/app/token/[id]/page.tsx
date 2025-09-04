import React from "react";
import Image from "next/image";
import { getContract } from "viem";
import { createPublicClient, http } from "viem";
import { mainnet } from "viem/chains";
import { Address } from "~~/components/scaffold-eth";
import deployedContracts from "~~/contracts/deployedContracts";
import scaffoldConfig from "~~/scaffold.config";

// Define interface for NFT data
interface NFTData {
  id: string;
  claimed: boolean;
  uri?: string;
  name?: string;
  image?: string;
  description?: string;
  owner?: string;
  status?: "waiting" | "missed" | "claimed";
}

async function getNftData(tokenId: string): Promise<NFTData | null> {
  try {
    // Get RPC URL from scaffold config
    const rpcUrl =
      scaffoldConfig.rpcOverrides?.[mainnet.id] ||
      `https://eth-mainnet.g.alchemy.com/v2/${scaffoldConfig.alchemyApiKey}`;

    // Create public client
    const publicClient = createPublicClient({
      chain: mainnet,
      transport: http(rpcUrl),
    });

    // Get contract
    const contract = getContract({
      address: deployedContracts[1].MandalaMerge.address as `0x${string}`,
      abi: deployedContracts[1].MandalaMerge.abi,
      client: publicClient,
    });

    // Check if token is claimed
    const claimed = await contract.read.claimed([BigInt(tokenId)]);

    // Always try to get metadata
    try {
      const tokenURI = await contract.read.tokenURI([BigInt(tokenId)]);

      // Parse the base64 encoded JSON metadata
      const jsonManifestString = atob(tokenURI.substring(29));
      const jsonManifest = JSON.parse(jsonManifestString);

      // Get owner (if claimed)
      let owner = "0x0000000000000000000000000000000000000000";
      if (claimed) {
        try {
          owner = await contract.read.ownerOf([BigInt(tokenId)]);
        } catch (e) {
          console.log("Error getting owner:", e);
        }
      }

      // Check claim status
      let status: "waiting" | "missed" | "claimed" = "waiting";
      if (claimed) {
        status = "claimed";
      } else {
        // Check if claim window was missed
        try {
          const blockNumber = await contract.read.blockNumbers([BigInt(tokenId)]);
          const currentBlock = await publicClient.getBlockNumber();
          const futureBlocks = 10;

          if (currentBlock >= blockNumber + BigInt(futureBlocks + 256)) {
            status = "missed";
          }
        } catch (e) {
          console.log("Error checking block numbers:", e);
        }
      }

      const nftObject: NFTData = {
        id: tokenId,
        claimed: claimed,
        uri: tokenURI,
        owner: owner as string,
        status: status,
        ...jsonManifest,
      };

      return nftObject;
    } catch (e) {
      console.log("Error fetching NFT metadata:", e);
      return null;
    }
  } catch (e) {
    console.log("Error fetching NFT:", e);
    return null;
  }
}

export default async function Token({ params }: { params: Promise<{ id: string }> }) {
  const { id: selectedTokenId } = await params;

  // Fetch NFT data on the server
  const nft = await getNftData(selectedTokenId);

  return (
    <div className="min-h-screen">
      {/* Enhanced Hero Background */}
      <div className="relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-secondary/15 to-accent/15 opacity-40"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-accent/10 via-transparent to-primary/10 opacity-30 animate-pulse"></div>

        {/* Floating Orbs */}
        <div className="absolute top-20 left-10 w-28 h-28 bg-gradient-to-br from-primary/30 to-secondary/30 rounded-full blur-xl animate-float"></div>
        <div
          className="absolute top-32 right-16 w-24 h-24 bg-gradient-to-br from-secondary/30 to-accent/30 rounded-full blur-xl animate-float"
          style={{ animationDelay: "2s" }}
        ></div>
        <div
          className="absolute bottom-32 left-16 w-20 h-20 bg-gradient-to-br from-accent/30 to-primary/30 rounded-full blur-xl animate-float"
          style={{ animationDelay: "4s" }}
        ></div>
        <div
          className="absolute bottom-20 right-10 w-32 h-32 bg-gradient-to-br from-secondary/30 to-primary/30 rounded-full blur-xl animate-float"
          style={{ animationDelay: "1s" }}
        ></div>

        <div className="relative z-10 flex items-center flex-col pt-16 pb-8">
          <div className="w-full max-w-7xl mx-auto px-4 min-h-[800px]">
            <div className="flex justify-center">
              {nft ? (
                <div className="bg-gradient-to-br from-base-200/80 to-base-300/60 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden border border-primary/30 max-w-7xl w-full">
                  {/* Enhanced Header */}
                  <div className="relative p-8 border-b border-primary/30">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-accent/5"></div>
                    <div className="relative z-10 text-center">
                      <div className="relative inline-block mb-4">
                        <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                          {nft.name || `Mandala Merge #${nft.id}`}
                        </h1>
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-secondary/20 to-accent/20 blur-xl rounded-full"></div>
                      </div>

                      <div className="flex justify-center mb-4">
                        <div className="flex gap-2">
                          <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                          <div
                            className="w-2 h-2 bg-secondary rounded-full animate-pulse"
                            style={{ animationDelay: "0.5s" }}
                          ></div>
                          <div
                            className="w-2 h-2 bg-accent rounded-full animate-pulse"
                            style={{ animationDelay: "1s" }}
                          ></div>
                        </div>
                      </div>

                      <p className="text-lg text-base-content/70">Sacred Token ID: {nft.id}</p>
                      <p className="text-sm text-base-content/60 mt-1">
                        A unique cosmic mandala from the ethereal realm
                      </p>
                    </div>
                  </div>

                  {/* Enhanced Content */}
                  <div className="p-8">
                    {/* Enhanced NFT Image */}
                    {nft.image && (
                      <div className="mb-12 flex justify-center w-full">
                        <div className="relative group">
                          {/* Glow effect behind mandala */}
                          <div className="absolute inset-0 bg-gradient-to-r from-primary via-secondary to-accent opacity-30 blur-3xl rounded-full animate-pulse transform scale-110"></div>

                          {/* Orbiting particles */}
                          <div className="absolute inset-0 pointer-events-none">
                            <div
                              className="absolute top-1/2 left-1/2 w-3 h-3 bg-primary rounded-full animate-spin"
                              style={{
                                transformOrigin: "0 0",
                                transform: "translate(-50%, -50%) translateX(250px)",
                                animationDuration: "10s",
                              }}
                            ></div>
                            <div
                              className="absolute top-1/2 left-1/2 w-2 h-2 bg-secondary rounded-full animate-spin"
                              style={{
                                transformOrigin: "0 0",
                                transform: "translate(-50%, -50%) translateX(220px)",
                                animationDuration: "15s",
                                animationDirection: "reverse",
                              }}
                            ></div>
                            <div
                              className="absolute top-1/2 left-1/2 w-2 h-2 bg-accent rounded-full animate-spin"
                              style={{
                                transformOrigin: "0 0",
                                transform: "translate(-50%, -50%) translateX(280px)",
                                animationDuration: "20s",
                              }}
                            ></div>
                          </div>

                          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-primary/15 to-secondary/15 p-6 backdrop-blur-sm border border-primary/30 shadow-2xl group-hover:scale-[1.02] transition-transform duration-700">
                            <Image
                              src={nft.image}
                              alt={nft.name || `Mandala Merge #${nft.id}`}
                              width={1000}
                              height={1000}
                              className="w-full h-auto rounded-2xl shadow-lg"
                              style={{ minWidth: "800px", maxWidth: "100vw", animation: "spin 30s linear infinite" }}
                              unoptimized
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Enhanced Information Grid */}
                    <div className="grid lg:grid-cols-2 gap-8 mb-8">
                      {/* Enhanced Description */}
                      {nft.description && (
                        <div className="bg-gradient-to-br from-primary/10 to-secondary/10 backdrop-blur-sm rounded-3xl p-8 border border-primary/20 shadow-xl">
                          <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center">
                              <span className="text-white text-xl">📜</span>
                            </div>
                            <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                              Sacred Essence
                            </h3>
                          </div>
                          <p className="text-base-content/80 leading-relaxed text-lg">{nft.description}</p>
                        </div>
                      )}

                      {/* Enhanced Owner Information */}
                      {nft.owner && (
                        <div className="bg-gradient-to-br from-secondary/10 to-accent/10 backdrop-blur-sm rounded-3xl p-8 border border-secondary/20 shadow-xl">
                          <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 bg-gradient-to-r from-secondary to-accent rounded-full flex items-center justify-center">
                              <span className="text-white text-xl">👑</span>
                            </div>
                            <h3 className="text-2xl font-bold bg-gradient-to-r from-secondary to-accent bg-clip-text text-transparent">
                              Sacred Guardian
                            </h3>
                          </div>
                          <div className="bg-base-100/20 rounded-2xl p-4 backdrop-blur-sm">
                            <Address address={nft.owner} />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Enhanced Status Section */}
                    <div className="bg-gradient-to-br from-accent/10 to-primary/10 backdrop-blur-sm rounded-3xl p-10 border border-accent/20 shadow-xl text-center">
                      <div className="flex items-center justify-center gap-3 mb-8">
                        <div className="w-12 h-12 bg-gradient-to-r from-accent to-primary rounded-full flex items-center justify-center">
                          <span className="text-white text-xl">⚡</span>
                        </div>
                        <h3 className="text-3xl font-bold bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
                          Manifestation Status
                        </h3>
                      </div>

                      <div className="flex justify-center mb-8">
                        {nft.status === "claimed" ? (
                          <div className="relative group">
                            <div className="absolute inset-0 bg-gradient-to-r from-secondary to-accent blur-lg opacity-50 group-hover:opacity-70 transition-opacity duration-300"></div>
                            <span className="relative px-8 py-4 bg-gradient-to-r from-secondary to-accent text-white font-bold text-xl rounded-full shadow-2xl border border-white/20">
                              ✧ MANIFESTED ✧
                            </span>
                          </div>
                        ) : nft.status === "missed" ? (
                          <div className="relative group">
                            <div className="absolute inset-0 bg-gradient-to-r from-error/80 to-error blur-lg opacity-50 group-hover:opacity-70 transition-opacity duration-300"></div>
                            <span className="relative px-8 py-4 bg-gradient-to-r from-error/80 to-error text-white font-bold text-xl rounded-full shadow-2xl border border-white/20">
                              ⚠️ CLAIM WINDOW MISSED ⚠️
                            </span>
                          </div>
                        ) : (
                          <div className="relative group">
                            <div className="absolute inset-0 bg-gradient-to-r from-primary/60 to-secondary/60 blur-lg opacity-50 group-hover:opacity-70 transition-opacity duration-300"></div>
                            <span className="relative px-8 py-4 bg-gradient-to-r from-primary/60 to-secondary/60 text-white font-bold text-xl rounded-full shadow-2xl border border-white/20">
                              ⧗ AWAITING CLAIM ⧗
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Enhanced Status Description */}
                      <div className="bg-base-100/20 backdrop-blur-sm rounded-2xl p-6 border border-base-content/10">
                        {nft.status === "claimed" ? (
                          <div>
                            <p className="text-lg font-semibold text-secondary mb-2">
                              ✨ Cosmic Manifestation Complete
                            </p>
                            <p className="text-base-content/80 leading-relaxed">
                              This sacred mandala has transcended the ethereal realm and manifested into physical
                              reality. Its cosmic geometry now resonates permanently within our dimension, claimed by
                              its chosen guardian.
                            </p>
                          </div>
                        ) : nft.status === "missed" ? (
                          <div>
                            <p className="text-lg font-semibold text-error mb-2">⏰ The Sacred Window Has Closed</p>
                            <p className="text-base-content/80 leading-relaxed">
                              The cosmic timing for this mandala&apos;s manifestation has passed beyond the celestial
                              threshold. It remains forever visible in the ethereal realm, a beautiful reminder that
                              sacred geometry honors the universal law of divine timing.
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="text-lg font-semibold text-primary mb-2">🔮 Awaiting Cosmic Alignment</p>
                            <p className="text-base-content/80 leading-relaxed">
                              This mandala exists in the liminal space between dimensions, its sacred geometry complete
                              yet awaiting the cosmic ritual of claiming. The universe has woven its patterns, and now
                              it awaits the touch of consciousness to bring it fully into manifestation.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-br from-base-200/80 to-base-300/60 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden border border-primary/30 max-w-4xl w-full">
                  <div className="relative p-8 border-b border-primary/30">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-accent/5"></div>
                    <div className="relative z-10 text-center">
                      <div className="relative inline-block mb-4">
                        <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-primary via-accent to-error bg-clip-text text-transparent">
                          Sacred Mystery
                        </h1>
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-accent/20 to-error/20 blur-xl rounded-full"></div>
                      </div>

                      <div className="flex justify-center mb-4">
                        <div className="flex gap-2">
                          <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                          <div
                            className="w-2 h-2 bg-accent rounded-full animate-pulse"
                            style={{ animationDelay: "0.5s" }}
                          ></div>
                          <div
                            className="w-2 h-2 bg-error rounded-full animate-pulse"
                            style={{ animationDelay: "1s" }}
                          ></div>
                        </div>
                      </div>

                      <p className="text-lg text-base-content/70">Mandala #{selectedTokenId}</p>
                    </div>
                  </div>

                  <div className="p-12 text-center">
                    <div className="mb-8">
                      <div className="relative group">
                        {/* Glow effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-primary via-secondary to-accent opacity-20 blur-2xl rounded-full animate-pulse transform scale-150"></div>

                        <div className="relative w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary/30 to-secondary/30 flex items-center justify-center backdrop-blur-sm border border-primary/30 shadow-2xl">
                          <span className="text-6xl">🌌</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-base-100/20 to-base-300/20 backdrop-blur-sm rounded-3xl p-8 border border-base-content/10">
                      <p className="text-2xl font-bold text-base-content/80 mb-4">Hidden in the Cosmic Veil</p>
                      <p className="text-lg text-base-content/70 mb-6 leading-relaxed">
                        This sacred mandala exists beyond the current threshold of manifestation.
                      </p>
                      <div className="space-y-4 text-base-content/60">
                        <p className="flex items-center justify-center gap-2">
                          ✦ <span>It may await the cosmic moment of creation</span>
                        </p>
                        <p className="flex items-center justify-center gap-2">
                          ✦ <span>Or perhaps it dwells in dimensions yet unrevealed</span>
                        </p>
                        <p className="flex items-center justify-center gap-2">
                          ✦ <span>The universe reveals its sacred geometry in divine timing</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
