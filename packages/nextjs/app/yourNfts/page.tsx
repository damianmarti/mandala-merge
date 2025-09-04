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
    <div className="flex items-center flex-col grow pt-10">
      {/* Header Section */}
      <div className="max-w-4xl mx-auto px-5 pb-6">
        <div className="text-center space-y-4">
          <p className="text-3xl font-bold">
            Only <strong>1,111 Mandala Merge</strong> available on a price curve <strong>increasing 0.0001 ETH</strong>{" "}
            with each new mint.
          </p>
          <p className="text-2xl">
            50% from sales goes to fund builders at{" "}
            <a
              href="https://buidlguidl.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary-focus underline"
            >
              BuidlGuidl
            </a>
            !
          </p>
        </div>
      </div>

      {/* Instructions Section */}
      <div className="max-w-4xl mx-auto px-5 pb-6">
        <div className="bg-base-200 rounded-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Mint Steps:</h2>
          <ol className="list-decimal list-inside space-y-4 text-lg">
            <li>
              <strong>Mint:</strong> you will create a new Mandala Merge NFT
            </li>
            <li>
              <strong>Claim:</strong> after minting, you have to wait 10 Ethereum blocks (about 2 minutes) and then you
              can claim your Mandala Merge NFT.
              <ul className="list-disc list-inside mt-2 ml-4 space-y-2 text-base">
                <li>
                  This is to ensure you get an unpredictable random Mandala using the new feature{" "}
                  <a
                    href="https://eips.ethereum.org/EIPS/eip-4399"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary-focus underline"
                  >
                    RANDAO
                  </a>{" "}
                  as randomness source (available post merge on Ethereum Proof of Stake).
                </li>
                <li>This is the first NFT to use a fully on-chain unpredictable random generator.</li>
                <li>You must claim your Mandala before the next 256 Ethereum blocks (about 50 minutes).</li>
                <li>If you fail to claim your Mandala in this time window, your Mandala will not look finished.</li>
              </ul>
            </li>
          </ol>
        </div>
      </div>

      {/* Mint Section */}
      <div className="text-center pb-8">
        {!connectedAddress ? (
          <div className="mb-6 scale-150 transform">
            <RainbowKitCustomConnectButton />
          </div>
        ) : (
          <button
            className="btn btn-primary text-xl px-12 py-6 mb-6 min-h-[4rem]"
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
            MINT for {priceToMint ? Number(formatEther(priceToMint)).toFixed(4) : "0.0000"} ETH
          </button>
        )}
        <p className="text-2xl font-bold">{mandalasLeft} left</p>
      </div>
      {/* Your NFTs Section */}
      <div className="w-full max-w-6xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-8">Your Mandala Merge NFTs</h2>

        {loadingNfts ? (
          <div className="flex justify-center items-center py-20">
            <div className="loading loading-spinner loading-lg"></div>
          </div>
        ) : yourNfts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-xl text-base-content/70">You don&apos;t own any Mandala Merge NFTs yet.</p>
            <p className="text-lg text-base-content/50 mt-2">Mint your first one above!</p>
          </div>
        ) : (
          <div className="space-y-8">
            {yourNfts.map(item => {
              const id = Number(item.id);
              const claimStatus = readyToClaim[id.toString()];

              return (
                <div key={`nft_${id}`} className="bg-base-100 rounded-lg shadow-lg overflow-hidden max-w-4xl mx-auto">
                  {item.claimed || (claimStatus && claimStatus.missed) ? (
                    // Claimed NFT Card
                    <Link href={`/token/${id}`}>
                      <div className="cursor-pointer hover:bg-base-200/50 transition-colors duration-300">
                        <div className="p-4 border-b border-base-200">
                          <h3 className="text-xl font-semibold">{item.name || `Mandala Merge #${id}`}</h3>
                        </div>
                        <div className="p-4 flex justify-center">
                          {item.image && (
                            <Image
                              src={item.image}
                              alt={item.name || `Mandala Merge #${id}`}
                              width={600}
                              height={600}
                              className="max-w-full h-auto rounded"
                              unoptimized
                            />
                          )}
                        </div>
                      </div>
                    </Link>
                  ) : (
                    // Unclaimed NFT Card
                    <div className="min-h-[600px] flex flex-col">
                      <div className="p-4 border-b border-base-200">
                        <h3 className="text-xl font-semibold">Mandala Merge #{id}</h3>
                      </div>
                      <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6">
                        <p className="text-2xl font-semibold text-base-content/70">NFT not claimed yet</p>

                        <button
                          className="btn btn-primary btn-lg"
                          onClick={() => claim(item.id)}
                          disabled={!claimStatus || !claimStatus.ready}
                        >
                          Claim
                        </button>

                        <div className="text-center">
                          {claimStatus && claimStatus.ready ? (
                            <p className="text-success font-semibold">✅ Ready to Claim!</p>
                          ) : claimStatus && claimStatus.missed ? (
                            <p className="text-error font-semibold">❌ Claim window missed</p>
                          ) : claimStatus && claimStatus.blocks ? (
                            <p className="text-warning">
                              ⏳ Not ready to claim. You have to wait <strong>{claimStatus.blocks}</strong> blocks
                            </p>
                          ) : (
                            <p className="text-base-content/50">Loading claim status...</p>
                          )}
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
  );
};

export default YourNfts;
