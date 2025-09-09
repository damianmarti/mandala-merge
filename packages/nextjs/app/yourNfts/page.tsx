"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { NextPage } from "next";
import { formatEther, keccak256, toHex, toRlp } from "viem";
import { useAccount, usePublicClient } from "wagmi";
import { RainbowKitCustomConnectButton } from "~~/components/scaffold-eth";
import { useScaffoldContract, useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

// Define interfaces for type safety
interface NFTData {
  id: bigint;
  claimed: boolean;
  owner: string;
  blockNumber?: bigint;
  uri?: string;
  name?: string;
  image?: string;
  description?: string;
}

interface ClaimStatus {
  ready: boolean;
  missed: boolean;
  blocks?: string;
}

const YourNfts: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const publicClient = usePublicClient();
  const [yourNftBalance, setYourNftBalance] = useState(0);
  const [yourNfts, setYourNfts] = useState<NFTData[]>([]);
  const [loadingNfts, setLoadingNfts] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [readyToClaim, setReadyToClaim] = useState<Record<string, ClaimStatus>>({});

  // Use Scaffold-ETH hooks for contract reading
  const { data: priceToMint } = useScaffoldReadContract({
    contractName: "MandalaMerge",
    functionName: "price",
  });

  const { data: totalSupply } = useScaffoldReadContract({
    contractName: "MandalaMerge",
    functionName: "totalSupply",
  });

  // Get contract instances for direct calls
  const { data: mandalaMergeContract } = useScaffoldContract({
    contractName: "MandalaMerge",
  });

  const { writeContractAsync: writeMandalaContract } = useScaffoldWriteContract({
    contractName: "MandalaMerge",
  });

  const mandalasLeft = totalSupply ? 1111 - Number(totalSupply) : 1111;

  const futureBlocks = 10;

  useEffect(() => {
    const updateBalances = async () => {
      console.log("Updating balances...");
      if (mandalaMergeContract && connectedAddress) {
        try {
          const nftNewBalance = await mandalaMergeContract.read.balanceOf([connectedAddress]);
          const yourNftNewBalance = Number(nftNewBalance);
          console.log("NFT: Mandala - Balance: ", nftNewBalance);
          setYourNftBalance(yourNftNewBalance);
        } catch (error) {
          console.log("Error updating balances:", error);
        }
      } else {
        console.log("Contract or address not defined yet.");
      }
    };
    updateBalances();
  }, [connectedAddress, mandalaMergeContract]);

  // Separate effect to handle refreshing after mint/claim
  useEffect(() => {
    if (refreshTrigger > 0) {
      console.log("Refresh triggered, updating balances...");
      const updateBalances = async () => {
        if (mandalaMergeContract && connectedAddress) {
          try {
            const nftNewBalance = await mandalaMergeContract.read.balanceOf([connectedAddress]);
            const yourNftNewBalance = Number(nftNewBalance);
            console.log("NFT: Mandala - Balance after action: ", nftNewBalance);
            setYourNftBalance(yourNftNewBalance);
          } catch (error) {
            console.log("Error updating balances after action:", error);
          }
        }
      };
      updateBalances();
    }
  }, [refreshTrigger, mandalaMergeContract, connectedAddress]);

  // Store refs to prevent stale closures
  const contractRef = useRef(mandalaMergeContract);
  const addressRef = useRef(connectedAddress);
  const publicClientRef = useRef(publicClient);
  const lastBalanceRef = useRef<number>(-1);

  // Update refs when values change
  contractRef.current = mandalaMergeContract;
  addressRef.current = connectedAddress;
  publicClientRef.current = publicClient;

  useEffect(() => {
    // Only update if balance actually changed
    if (lastBalanceRef.current === yourNftBalance) {
      return;
    }

    lastBalanceRef.current = yourNftBalance;

    const updateYourCollectibles = async () => {
      const contract = contractRef.current;
      const address = addressRef.current;
      const client = publicClientRef.current;
      const blocks = futureBlocks;

      if (!contract || !address) {
        setLoadingNfts(false);
        return;
      }

      if (yourNftBalance === 0) {
        setYourNfts([]);
        setReadyToClaim({});
        setLoadingNfts(false);
        return;
      }

      console.log(`Updating NFT collection for balance: ${yourNftBalance}`);
      setLoadingNfts(true);
      const nftUpdate: NFTData[] = [];
      const claims: Record<string, ClaimStatus> = {};

      try {
        // Get current block number
        const currentBlock = await client?.getBlockNumber();

        for (let tokenIndex = 0; tokenIndex < yourNftBalance; tokenIndex++) {
          try {
            const tokenId = await contract.read.tokenOfOwnerByIndex([address, BigInt(tokenIndex)]);
            console.log("Getting Mandala tokenId: ", tokenId);

            const claimed = await contract.read.claimed([tokenId]);
            console.log("claimed: ", claimed);

            let nftObject: NFTData = {
              id: tokenId,
              claimed: claimed,
              owner: address,
            };

            if (!claimed && currentBlock) {
              const blockNumber = await contract.read.blockNumbers([tokenId]);
              nftObject = { ...nftObject, blockNumber: blockNumber };

              const targetBlock = blockNumber + BigInt(blocks);
              const maxClaimBlock = blockNumber + BigInt(blocks + 256);

              const ready = currentBlock >= targetBlock && currentBlock < maxClaimBlock;
              const readyData: ClaimStatus = { ready: ready, missed: false };

              if (!ready && currentBlock < targetBlock) {
                readyData["blocks"] = (targetBlock - currentBlock).toString();
              }

              if (currentBlock >= maxClaimBlock) {
                readyData["missed"] = true;
              }

              claims[tokenId.toString()] = readyData;
            }

            if (claimed || (claims[tokenId.toString()] && claims[tokenId.toString()].missed)) {
              console.log("Getting tokenURI for tokenId: ", tokenId);
              const tokenURI = await contract.read.tokenURI([tokenId]);
              console.log("tokenURI: ", tokenURI);

              // Parse the base64 encoded JSON metadata
              const jsonManifestString = atob(tokenURI.substring(29));

              try {
                const jsonManifest = JSON.parse(jsonManifestString);
                nftObject = { ...nftObject, uri: tokenURI, ...jsonManifest };
              } catch (e) {
                console.log("Error parsing JSON manifest:", e);
              }
            }

            nftUpdate.push(nftObject);
          } catch (e) {
            console.log("Error fetching NFT:", e);
          }
        }

        console.log("nftUpdate: ", nftUpdate);
        setYourNfts(nftUpdate.reverse());
        console.log("claims: ", claims);
        setReadyToClaim(claims);
      } catch (error) {
        console.log("Error updating collectibles:", error);
      }

      setLoadingNfts(false);
    };

    // Add delay to prevent rapid calls
    const timeoutId = setTimeout(updateYourCollectibles, 500);
    return () => clearTimeout(timeoutId);
  }, [yourNftBalance]); // Only depend on yourNftBalance

  const claim = async (tokenId: bigint) => {
    console.log("Claiming...");

    if (!mandalaMergeContract || !publicClient) {
      console.log("Contract or public client not available");
      return;
    }

    try {
      const blockNumberFromToken = await mandalaMergeContract.read.blockNumbers([tokenId]);
      console.log("blockNumberFromToken: ", blockNumberFromToken);

      const futureBlocksFromContract = await mandalaMergeContract.read.futureBlocks();
      console.log("futureBlocks: ", futureBlocksFromContract);

      const futureBlockNumber = blockNumberFromToken + futureBlocksFromContract;
      console.log("futureBlockNumber: ", futureBlockNumber);

      // Get block data using viem
      const blockData = await publicClient.getBlock({
        blockNumber: futureBlockNumber,
        includeTransactions: true,
      });
      console.log("blockData: ", blockData);

      // Prepare values for RLP encoding (similar to original logic)
      const values: `0x${string}`[] = [];
      values.push(blockData.parentHash);
      values.push(blockData.sha3Uncles);
      values.push(blockData.miner as `0x${string}`);
      values.push(blockData.stateRoot);
      values.push(blockData.transactionsRoot);
      values.push(blockData.receiptsRoot);
      values.push(blockData.logsBloom);
      values.push(toHex(blockData.difficulty));
      values.push(toHex(blockData.number));
      values.push(toHex(blockData.gasLimit));
      values.push(toHex(blockData.gasUsed));
      values.push(toHex(blockData.timestamp));
      values.push(blockData.extraData);
      values.push(blockData.mixHash);
      values.push(blockData.nonce);
      if ("baseFeePerGas" in blockData && blockData.baseFeePerGas !== null) {
        values.push(toHex(blockData.baseFeePerGas));
      }
      if ("withdrawalsRoot" in blockData && blockData.withdrawalsRoot !== undefined) {
        values.push(blockData.withdrawalsRoot);
      } else {
        values.push("0x");
      }
      if ("blobGasUsed" in blockData && blockData.blobGasUsed !== undefined && blockData.blobGasUsed !== null) {
        values.push(toHex(blockData.blobGasUsed));
      }
      if ("excessBlobGas" in blockData && blockData.excessBlobGas !== undefined && blockData.excessBlobGas !== null) {
        values.push(toHex(blockData.excessBlobGas));
      }
      if (
        "parentBeaconBlockRoot" in blockData &&
        blockData.parentBeaconBlockRoot !== undefined &&
        blockData.parentBeaconBlockRoot !== null
      ) {
        values.push(blockData.parentBeaconBlockRoot as `0x${string}`);
      }

      if ("requestsHash" in blockData && blockData.requestsHash !== undefined && blockData.requestsHash !== null) {
        values.push(blockData.requestsHash as `0x${string}`);
      }

      // Normalize hex values
      for (let i = 0; i < values.length; i++) {
        if (values[i] === "0x0") {
          values[i] = "0x";
        }
        if (values[i].length % 2 === 1) {
          values[i] = ("0x0" + values[i].substring(2)) as `0x${string}`;
        }
      }

      console.log("blockData values: ", values);

      const rlpEncodedValues = toRlp(values);
      const blockHash = keccak256(rlpEncodedValues);

      if (blockHash !== blockData.hash) {
        console.error("Block hash mismatch");
        return;
      }

      // Call the claim function
      await writeMandalaContract({
        functionName: "claim",
        args: [tokenId, rlpEncodedValues],
        gas: 110000n,
      });

      setRefreshTrigger(prev => prev + 1);
    } catch (e) {
      console.log("Failed to claim", e);
    }
  };

  // Watch for block updates to update claim readiness
  useEffect(() => {
    if (!publicClient || yourNfts.length === 0) return;

    // Only update if there are unclaimed NFTs
    const hasUnclaimedNfts = yourNfts.some(nft => !nft.claimed);
    if (!hasUnclaimedNfts) return;

    const updateClaimStatus = async () => {
      try {
        const currentBlock = await publicClient.getBlockNumber();
        console.log(`Updating ready to claim: ${currentBlock}`);

        const claims: Record<string, ClaimStatus> = {};

        for (let i = 0; i < yourNfts.length; i++) {
          if (!yourNfts[i].claimed && yourNfts[i].blockNumber) {
            const blockNumber = yourNfts[i].blockNumber!;
            console.log("blockNumber: ", blockNumber);

            const targetBlock = blockNumber + BigInt(futureBlocks);
            const maxClaimBlock = blockNumber + BigInt(futureBlocks + 256);

            const ready = currentBlock >= targetBlock && currentBlock < maxClaimBlock;
            const readyData: ClaimStatus = { ready: ready, missed: false };

            if (!ready && currentBlock < targetBlock) {
              readyData["blocks"] = (targetBlock - currentBlock).toString();
            }

            if (currentBlock >= maxClaimBlock) {
              readyData["missed"] = true;
            }

            claims[yourNfts[i].id.toString()] = readyData;
          }
        }

        console.log("claims: ", claims);
        setReadyToClaim(claims);
      } catch (error) {
        console.log("Error updating claim status:", error);
      }
    };

    // Update immediately
    updateClaimStatus();

    // Set up interval to check every 30 seconds (reduced frequency)
    const interval = setInterval(updateClaimStatus, 30000);

    return () => clearInterval(interval);
  }, [yourNfts, publicClient]);

  return (
    <div className="min-h-screen">
      {/* Enhanced Hero Section */}
      <div className="relative overflow-hidden pt-10 pb-16">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-secondary/15 to-accent/15 opacity-40"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-accent/10 via-transparent to-primary/10 opacity-30 animate-pulse"></div>

        {/* Floating Orbs */}
        <div className="absolute top-20 left-10 w-24 h-24 bg-gradient-to-br from-primary/30 to-secondary/30 rounded-full blur-xl animate-float"></div>
        <div
          className="absolute top-32 right-16 w-20 h-20 bg-gradient-to-br from-secondary/30 to-accent/30 rounded-full blur-xl animate-float"
          style={{ animationDelay: "2s" }}
        ></div>
        <div
          className="absolute bottom-20 left-16 w-16 h-16 bg-gradient-to-br from-accent/30 to-primary/30 rounded-full blur-xl animate-float"
          style={{ animationDelay: "4s" }}
        ></div>

        <div className="relative z-10 flex items-center flex-col">
          {/* Enhanced Header Section */}
          <div className="max-w-5xl mx-auto px-5 pb-8">
            <div className="text-center space-y-6 backdrop-blur-sm bg-base-100/10 rounded-3xl p-8 border border-primary/20">
              <div className="relative inline-block mb-4">
                <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                  Sacred Minting Portal
                </h1>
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

              <p className="text-2xl lg:text-3xl font-bold leading-relaxed">
                Only <span className="text-primary">1,111 Mandala Merge</span> available on a price curve{" "}
                <span className="text-secondary">increasing 0.0001 ETH</span> with each new mint.
              </p>
              <p className="text-xl lg:text-2xl text-base-content/80">
                50% from sales goes to fund builders at{" "}
                <a
                  href="https://buidlguidl.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:text-primary underline transition-colors duration-300"
                >
                  BuidlGuidl
                </a>
                ! ✨
              </p>
            </div>
          </div>

          {/* Enhanced Instructions Section */}
          <div className="max-w-5xl mx-auto px-5 pb-8">
            <div className="bg-gradient-to-br from-base-200/80 to-base-300/50 backdrop-blur-sm rounded-3xl p-8 border border-secondary/20 shadow-2xl">
              <div className="text-center mb-6">
                <h2 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-secondary to-accent bg-clip-text text-transparent mb-2">
                  Sacred Ritual Steps
                </h2>
                <div className="flex justify-center">
                  <div className="h-1 w-20 bg-gradient-to-r from-secondary to-accent rounded-full"></div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-primary/10 to-secondary/10 rounded-2xl p-6 border border-primary/20">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-primary to-secondary text-white rounded-full font-bold">
                      1
                    </span>
                    <h3 className="text-xl font-bold text-primary">Mint</h3>
                  </div>
                  <p className="text-base-content/80 leading-relaxed">
                    Create a new Mandala Merge NFT and initiate the cosmic generation process. This begins your journey
                    into sacred geometry.
                  </p>
                </div>

                <div className="bg-gradient-to-br from-secondary/10 to-accent/10 rounded-2xl p-6 border border-secondary/20">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-secondary to-accent text-white rounded-full font-bold">
                      2
                    </span>
                    <h3 className="text-xl font-bold text-secondary">Claim</h3>
                  </div>
                  <p className="text-base-content/80 leading-relaxed mb-4">
                    After 10 Ethereum blocks (~2 minutes), claim your unique Mandala using cosmic randomness.
                  </p>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-2">
                      <span className="text-accent">✦</span>
                      <span>
                        Uses{" "}
                        <a
                          href="https://eips.ethereum.org/EIPS/eip-4399"
                          target="_blank"
                          className="text-accent hover:text-primary underline transition-colors"
                        >
                          RANDAO
                        </a>{" "}
                        for true randomness
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-accent">✦</span>
                      <span>First fully on-chain unpredictable generator</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-accent">✦</span>
                      <span>Claim within 256 blocks (~50 minutes) or lose completion</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Mint Section */}
      <div className="relative py-16 bg-gradient-to-b from-transparent via-base-200/20 to-transparent">
        <div className="max-w-4xl mx-auto px-5">
          <div className="text-center backdrop-blur-sm bg-base-100/10 rounded-3xl p-10 border border-primary/20 shadow-2xl">
            <div className="mb-8">
              <h2 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent mb-4">
                Cosmic Minting Chamber
              </h2>
              <div className="flex justify-center mb-6">
                <div className="h-1 w-24 bg-gradient-to-r from-primary to-accent rounded-full animate-pulse"></div>
              </div>
              <p className="text-xl lg:text-2xl font-bold text-primary mb-2">
                {mandalasLeft} Sacred Geometries Remaining
              </p>
              <p className="text-base-content/70">Each one unique, each one eternal</p>
            </div>

            {!connectedAddress ? (
              <div className="mb-8">
                <div className="mb-4">
                  <p className="text-lg text-base-content/80 mb-6">Connect your wallet to begin the sacred ritual</p>
                </div>
                <div className="scale-125 transform">
                  <RainbowKitCustomConnectButton />
                </div>
              </div>
            ) : (
              <div className="mb-8">
                <button
                  className="group relative overflow-hidden bg-gradient-to-r from-primary to-secondary hover:from-secondary hover:to-accent text-white font-bold text-xl px-16 py-6 rounded-full transition-all duration-500 transform hover:scale-110 shadow-2xl hover:shadow-primary/50 border border-white/20 min-h-[5rem] cursor-pointer"
                  onClick={async () => {
                    if (!mandalaMergeContract) {
                      console.log("Contract not available");
                      return;
                    }

                    try {
                      const priceRightNow = await mandalaMergeContract.read.price();
                      await writeMandalaContract({
                        functionName: "mintItem",
                        value: priceRightNow,
                        gas: 2500000n,
                      });
                      setRefreshTrigger(prev => prev + 1);
                    } catch (e) {
                      console.log("mint failed", e);
                    }
                  }}
                  disabled={!mandalaMergeContract}
                >
                  <span className="relative z-10 flex items-center gap-3">
                    ✨ MINT SACRED MANDALA
                    <span className="text-lg">
                      {priceToMint ? Number(formatEther(priceToMint)).toFixed(4) : "0.0000"} ETH
                    </span>
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-accent to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary via-secondary to-accent rounded-full blur opacity-30 group-hover:opacity-60 transition-opacity duration-500"></div>
                </button>

                <p className="text-sm text-base-content/60 mt-4">
                  Price increases with each mint • Forever on-chain • Cosmic randomness
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Enhanced Your NFTs Section */}
      <div className="relative py-16">
        <div className="w-full max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="relative inline-block">
              <h2 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent mb-4">
                Your Sacred Collection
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

            <p className="text-lg text-base-content/80">Your personal gallery of cosmic mandala artworks</p>
          </div>

          {loadingNfts ? (
            <div className="flex justify-center items-center py-20">
              <div className="relative">
                <div className="loading loading-spinner loading-lg text-primary"></div>
                <p className="mt-4 text-base-content/70">Discovering your sacred collection...</p>
              </div>
            </div>
          ) : yourNfts.length === 0 ? (
            <div className="text-center py-20">
              <div className="mb-6">
                <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                  <span className="text-4xl">🔮</span>
                </div>
              </div>
              <p className="text-2xl font-bold text-base-content/70 mb-2">Your cosmic journey awaits</p>
              <p className="text-lg text-base-content/50">
                Mint your first sacred mandala above to begin your collection!
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {yourNfts.map(item => {
                const id = Number(item.id);
                const claimStatus = readyToClaim[id.toString()];

                return (
                  <div
                    key={`nft_${id}`}
                    className="group bg-gradient-to-br from-base-200/50 to-base-300/50 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden max-w-5xl mx-auto border border-primary/20 hover:border-primary/40 transition-all duration-500 hover:shadow-primary/20"
                  >
                    {item.claimed || (claimStatus && claimStatus.missed) ? (
                      // Enhanced Claimed NFT Card
                      <Link href={`/token/${id}`}>
                        <div className="cursor-pointer hover:bg-primary/5 transition-all duration-500 relative">
                          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                          <div className="relative z-10">
                            <div className="p-6 border-b border-primary/20">
                              <div className="flex items-center justify-between">
                                <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                                  {item.name || `Mandala Merge #${id}`}
                                </h3>
                                <span className="px-3 py-1 bg-gradient-to-r from-secondary to-accent text-white text-sm font-semibold rounded-full">
                                  ✧ MANIFESTED ✧
                                </span>
                              </div>
                              <p className="text-sm text-base-content/60 mt-1">Sacred Token #{id}</p>
                            </div>

                            <div className="p-6 flex justify-center">
                              {item.image && (
                                <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-primary/10 to-secondary/10 p-4 group-hover:scale-[1.02] transition-transform duration-500">
                                  <Image
                                    src={item.image}
                                    alt={item.name || `Mandala Merge #${id}`}
                                    width={600}
                                    height={600}
                                    className="max-w-full h-auto rounded-xl shadow-lg"
                                    unoptimized
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </Link>
                    ) : (
                      // Enhanced Unclaimed NFT Card
                      <div className="min-h-[600px] flex flex-col relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 opacity-50"></div>

                        <div className="relative z-10">
                          <div className="p-6 border-b border-primary/20">
                            <div className="flex items-center justify-between">
                              <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                                Mandala Merge #{id}
                              </h3>
                              <span className="px-3 py-1 bg-gradient-to-r from-base-content/20 to-base-content/30 text-base-content/70 text-sm font-semibold rounded-full border border-base-content/20">
                                ⧗ AWAITING CLAIM ⧗
                              </span>
                            </div>
                            <p className="text-sm text-base-content/60 mt-1">Sacred Token #{id}</p>
                          </div>

                          <div className="flex-1 flex flex-col items-center justify-center p-10 space-y-8">
                            <div className="text-center">
                              <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                                <span className="text-6xl">🔮</span>
                              </div>
                              <p className="text-3xl font-bold text-base-content/70 mb-2">Sacred Geometry Awaits</p>
                              <p className="text-lg text-base-content/60">Your mandala is ready for manifestation</p>
                            </div>

                            <button
                              className="group relative overflow-hidden bg-gradient-to-r from-primary to-secondary hover:from-secondary hover:to-accent text-white font-bold text-lg px-12 py-4 rounded-full transition-all duration-500 transform hover:scale-110 shadow-2xl hover:shadow-primary/50 border border-white/20 disabled:opacity-50 disabled:hover:scale-100 cursor-pointer"
                              onClick={() => claim(item.id)}
                              disabled={!claimStatus || !claimStatus.ready}
                            >
                              <span className="relative z-10 flex items-center gap-2">✨ CLAIM YOUR MANDALA</span>
                              <div className="absolute inset-0 bg-gradient-to-r from-accent to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                            </button>

                            <div className="text-center">
                              {claimStatus && claimStatus.ready ? (
                                <div className="p-4 bg-gradient-to-r from-secondary/20 to-accent/20 rounded-2xl border border-secondary/30">
                                  <p className="text-secondary font-bold text-lg flex items-center justify-center gap-2">
                                    ✅ Ready to Claim!
                                  </p>
                                  <p className="text-sm text-base-content/70 mt-1">The cosmic window is open</p>
                                </div>
                              ) : claimStatus && claimStatus.missed ? (
                                <div className="p-4 bg-gradient-to-r from-error/20 to-error/30 rounded-2xl border border-error/30">
                                  <p className="text-error font-bold text-lg flex items-center justify-center gap-2">
                                    ⚠️ Claim Window Missed
                                  </p>
                                  <p className="text-sm text-base-content/70 mt-1">The cosmic timing has passed</p>
                                </div>
                              ) : claimStatus && claimStatus.blocks ? (
                                <div className="p-4 bg-gradient-to-r from-warning/20 to-warning/30 rounded-2xl border border-warning/30">
                                  <p className="text-warning font-bold text-lg flex items-center justify-center gap-2">
                                    ⏳ Cosmic Preparation
                                  </p>
                                  <p className="text-sm text-base-content/70 mt-1">
                                    Wait <strong>{claimStatus.blocks}</strong> more blocks for manifestation
                                  </p>
                                </div>
                              ) : (
                                <div className="p-4 bg-gradient-to-r from-base-content/10 to-base-content/20 rounded-2xl border border-base-content/20">
                                  <p className="text-base-content/50 font-medium">Checking cosmic alignment...</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default YourNfts;
