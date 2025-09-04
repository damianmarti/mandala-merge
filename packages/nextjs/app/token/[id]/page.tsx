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
    <div className="flex items-center flex-col grow pt-10">
      <div className="w-full max-w-7xl mx-auto px-4 pb-8 min-h-[800px]">
        <div className="flex justify-center">
          {nft ? (
            <div className="bg-gradient-to-br from-base-200/50 to-base-300/50 backdrop-blur-sm rounded-2xl shadow-lg overflow-hidden border border-primary/20 max-w-7xl w-full">
              {/* Header */}
              <div className="p-6 border-b border-primary/20">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  {nft.name || `Mandala Merge #${nft.id}`}
                </h1>
                <p className="text-base-content/70 mt-1">Sacred Token ID: {nft.id}</p>
              </div>

              {/* Content */}
              <div className="p-6">
                {/* NFT Image */}
                {nft.image && (
                  <div className="mb-8 flex justify-center w-full">
                    <div className="relative rounded-xl overflow-hidden bg-gradient-to-br from-primary/10 to-secondary/10 w-full max-w-none">
                      <Image
                        src={nft.image}
                        alt={nft.name || `Mandala Merge #${nft.id}`}
                        width={1000}
                        height={1000}
                        className="w-full h-auto"
                        style={{ minWidth: "800px", maxWidth: "100vw" }}
                        unoptimized
                      />
                    </div>
                  </div>
                )}

                {/* Description */}
                {nft.description && (
                  <div className="mb-8 p-6 bg-gradient-to-r from-primary/5 to-secondary/5 rounded-xl border border-primary/10">
                    <h3 className="text-xl font-bold mb-3 text-primary">Sacred Description</h3>
                    <p className="text-base-content/80 leading-relaxed">{nft.description}</p>
                  </div>
                )}

                {/* Owner Information */}
                {nft.owner && (
                  <div className="mb-8 p-6 bg-gradient-to-r from-secondary/5 to-accent/5 rounded-xl border border-secondary/10">
                    <h3 className="text-xl font-bold mb-4 text-secondary">Sacred Guardian</h3>
                    <Address address={nft.owner} />
                  </div>
                )}

                {/* Status */}
                <div className="mb-6 text-center">
                  <h3 className="text-xl font-bold mb-4 text-accent">Manifestation Status</h3>
                  <div className="flex justify-center">
                    {nft.status === "claimed" ? (
                      <span className="px-6 py-3 bg-gradient-to-r from-secondary to-accent text-white font-semibold rounded-full shadow-lg">
                        ✧ MANIFESTED ✧
                      </span>
                    ) : nft.status === "missed" ? (
                      <span className="px-6 py-3 bg-gradient-to-r from-error/80 to-error text-white font-semibold rounded-full shadow-lg">
                        ⚠️ CLAIM WINDOW MISSED ⚠️
                      </span>
                    ) : (
                      <span className="px-6 py-3 bg-gradient-to-r from-primary/60 to-secondary/60 text-white font-semibold rounded-full shadow-lg">
                        ⧗ AWAITING CLAIM ⧗
                      </span>
                    )}
                  </div>

                  {/* Status Description */}
                  <div className="mt-4 p-4 bg-gradient-to-r from-base-content/5 to-base-content/10 rounded-lg">
                    {nft.status === "claimed" ? (
                      <p className="text-sm text-base-content/80">
                        This sacred mandala has been successfully claimed and manifested into the physical realm.
                      </p>
                    ) : nft.status === "missed" ? (
                      <p className="text-sm text-base-content/80">
                        The cosmic window for claiming this mandala has passed. It remains forever in the ethereal
                        realm, visible but untouchable - a reminder of timing&apos;s sacred importance.
                      </p>
                    ) : (
                      <p className="text-sm text-base-content/80">
                        This mandala exists in the cosmic realm, waiting for the right moment to be claimed. The sacred
                        geometry is ready, but the claiming ritual must be performed.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-base-200/50 to-base-300/50 backdrop-blur-sm rounded-2xl shadow-lg overflow-hidden border border-primary/20 max-w-2xl w-full">
              <div className="p-6 border-b border-primary/20">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-error bg-clip-text text-transparent">
                  Sacred Mystery
                </h1>
              </div>
              <div className="p-8 text-center">
                <div className="mb-6">
                  <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                    <span className="text-4xl">🔮</span>
                  </div>
                </div>
                <p className="text-base-content/70 mb-4 text-lg">
                  Mandala #{selectedTokenId} remains hidden in the cosmic veil.
                </p>
                <p className="text-sm text-base-content/50 leading-relaxed">
                  This sacred geometry may not yet exist in our realm, or it awaits the right moment for manifestation.
                  The universe reveals its patterns when the time is aligned.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
