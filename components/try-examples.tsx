const examples = [
  "Send 0.001 ETH to 0x1111111111111111111111111111111111111111",
  "Transfer 0.02 ETH to 0x2222222222222222222222222222222222222222",
  "Send 0.005 ether to 0x3333333333333333333333333333333333333333",
];

type TryExamplesProps = {
  onPick: (value: string) => void;
};

export function TryExamples({ onPick }: TryExamplesProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {examples.map((example) => (
        <button
          key={example}
          type="button"
          onClick={() => onPick(example)}
          className="rounded-full border border-[rgba(0,240,255,0.14)] bg-[rgba(30,32,36,0.88)] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b9cacb] transition hover:border-[rgba(0,240,255,0.4)] hover:text-[#00f0ff]"
        >
          {example}
        </button>
      ))}
    </div>
  );
}
