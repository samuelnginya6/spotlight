import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr, formatUSDC } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "feature", type: "function", stateMutability: "payable", inputs: [{ name: "name", type: "string" }, { name: "url", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "durationDays", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getActive", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "submitters", type: "address[]" }, { name: "names", type: "string[]" }, { name: "urls", type: "string[]" }, { name: "descriptions", type: "string[]" }, { name: "categories", type: "string[]" }, { name: "paids", type: "uint256[]" }, { name: "featuredUntils", type: "uint256[]" }] },
  { name: "feeFor", type: "function", stateMutability: "pure", inputs: [{ name: "days_", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "MIN_FEE", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fbbf24";
const CATEGORIES = ["dApp", "Protocol", "NFT", "Tool", "Game", "DAO", "Other"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"browse" | "submit">("browse");
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("dApp");
  const [days, setDays] = useState(3);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: active, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getActive", args: [BigInt(20)] });
  const { data: fee } = useReadContract({ address: ADDR, abi: ABI, functionName: "feeFor", args: [BigInt(days)] });

  useEffect(() => { if (isSuccess) { refetch(); setName(""); setUrl(""); setDescription(""); setTxHash(undefined); setTab("browse"); } }, [isSuccess]);

  function doFeature() {
    if (!fee) return;
    writeContract({ address: ADDR, abi: ABI, functionName: "feature", args: [name, url, description, category, BigInt(days)], value: fee }, { onSuccess: h => setTxHash(h) });
  }

  const submitters = (active as any)?.[0] ?? [];
  const names = (active as any)?.[1] ?? [];
  const urls = (active as any)?.[2] ?? [];
  const descriptions = (active as any)?.[3] ?? [];
  const categories = (active as any)?.[4] ?? [];
  const paids = (active as any)?.[5] ?? [];
  const untils = (active as any)?.[6] ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔆 SpotLight</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{submitters.length} active features • {totalData?.toString() ?? "0"} all time</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["browse", "submit"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#94a3b8", fontWeight: 600, fontSize: 13 }}>
              {t === "browse" ? "Featured Now" : "Get Featured"}
            </button>
          ))}
        </div>

        {tab === "browse" && (
          <div>
            {names.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No featured projects right now. Be the first!</div>
            ) : (
              names.map((_: any, i: number) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 12, padding: "16px 18px", marginBottom: 12, border: `1px solid ${ACCENT}33` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, color: "#e2e8f0", fontSize: 16 }}>{names[i]}</div>
                      <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: ACCENT + "22", color: ACCENT }}>{categories[i]}</span>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 12, color: "#64748b" }}>paid {formatUSDC(paids[i])}</div>
                      <div style={{ fontSize: 11, color: "#475569" }}>until {formatDistanceToNow(Number(untils[i]))}</div>
                    </div>
                  </div>
                  {descriptions[i] && <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 10 }}>{descriptions[i]}</div>}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <a href={urls[i]} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT, fontSize: 13, textDecoration: "none", fontWeight: 600 }}>🔗 Visit Project →</a>
                    <span style={{ fontSize: 11, color: "#475569" }}>by {shortAddr(submitters[i])}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "submit" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet to submit</div> : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Project name</div>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Your project name" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>URL</div>
                  <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Short description</div>
                  <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What does your project do?" rows={2} maxLength={200} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CATEGORIES.map(c => (
                      <button key={c} onClick={() => setCategory(c)} style={{ padding: "5px 12px", borderRadius: 16, border: "none", background: category === c ? ACCENT : "#334155", color: category === c ? "#000" : "#94a3b8", cursor: "pointer", fontSize: 12, fontWeight: category === c ? 700 : 400 }}>{c}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Duration: <span style={{ color: ACCENT }}>{days} day{days > 1 ? "s" : ""}</span> — Fee: <span style={{ color: ACCENT }}>{fee ? formatUSDC(fee) : "..."} USDC</span></div>
                  <input type="range" min={1} max={30} value={days} onChange={e => setDays(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                </div>
                <button onClick={doFeature} disabled={!name || !url || !fee || isPending} style={{ width: "100%", padding: 12, background: name && url ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: name && url ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Featuring..." : isSuccess ? "✅ Featured!" : `Get Featured — ${fee ? formatUSDC(fee) : "..."} USDC`}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
