import { useEffect, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import type { ScenarioChoice, StoryScenario } from '../types/franchise';

interface ScenarioModalProps {
  scenario: StoryScenario | null;
  cash: number;
  onResolveChoice: (scenarioId: string, choice: ScenarioChoice) => void;
  onDismiss: () => void;
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function ScenarioModal({ scenario, cash, onResolveChoice, onDismiss }: ScenarioModalProps) {
  const [nodeId, setNodeId] = useState<string>('');

  useEffect(() => {
    if (scenario) {
      setNodeId(scenario.rootNodeId);
    }
  }, [scenario]);

  if (!scenario) return null;

  const node = scenario.nodes[nodeId] ?? scenario.nodes[scenario.rootNodeId];
  if (!node) return null;

  const handlePick = (choice: ScenarioChoice) => {
    if (choice.minCash && cash < choice.minCash) return;
    if (choice.nextNodeId && scenario.nodes[choice.nextNodeId]) {
      setNodeId(choice.nextNodeId);
      return;
    }
    onResolveChoice(scenario.id, choice);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/45">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={scenario.title}
        className="w-full max-w-[500px] rounded-xl border border-[#d4a34b]/40 p-4 sm:p-5 shadow-2xl"
        style={{ backgroundColor: 'rgba(11, 18, 32, 0.96)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#d4a34b]">
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
              <span>{scenario.chapterTag}</span>
            </div>
            <h3
              className="text-lg sm:text-xl font-bold leading-tight text-[#f3efe6] mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {scenario.title}
            </h3>
          </div>
          <button
            onClick={onDismiss}
            aria-label="Defer conversation"
            title="Handle later"
            className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Speaker & Dialogue */}
        <div className="mt-3 flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-slate-950"
            style={{ backgroundColor: node.accentColor }}
          >
            {getInitials(node.speaker)}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white">
              {node.speaker} <span className="font-normal text-slate-400">· {node.role}</span>
            </div>
            <p className="mt-1 text-sm text-slate-200 leading-relaxed">{node.text}</p>
          </div>
        </div>

        {/* Branching Decision Choices */}
        <div className="mt-4 space-y-2">
          {node.choices.map((c) => {
            const affordable = !c.minCash || cash >= c.minCash;
            return (
              <button
                key={c.id}
                disabled={!affordable}
                onClick={() => handlePick(c)}
                className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  affordable
                    ? 'border-white/14 bg-white/6 hover:border-[#d4a34b]/70 hover:bg-white/12 cursor-pointer'
                    : 'border-white/8 bg-white/3 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-white">{c.label}</span>
                  {!affordable && (
                    <span className="font-mono text-[10px] text-rose-300 shrink-0">
                      Need ${(c.minCash! / 1000).toFixed(0)}K
                    </span>
                  )}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-300">{c.hint}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
