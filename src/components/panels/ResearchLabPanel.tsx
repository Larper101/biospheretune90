"use client";

import { useState } from "react";
import { HelpCircle, Microscope, Sparkles, Volume2 } from "lucide-react";
import {
  answerLocalScientistQuestion,
  buildLocalEcologicalAnalysis,
  SCIENTIST_QUESTION_OPTIONS,
  type LocalAnalysisResult,
  type ScientistQuestionOption,
} from "@/lib/simulation/localScientist";
import type { ScientistMessage, SimulationState } from "@/types/ecosystem";

interface ResearchLabPanelProps {
  simState: SimulationState;
  spokenResponses: boolean;
  voice: {
    ttsSupported: boolean;
    speakText: (text: string) => void;
  };
}

let messageCounter = 0;

function createMessage(
  role: "user" | "assistant",
  content: string,
  extra?: Partial<ScientistMessage>
): ScientistMessage {
  messageCounter += 1;
  return {
    id: `${role}-${messageCounter}`,
    role,
    content,
    timestamp: new Date().toISOString(),
    ...extra,
  };
}

export function ResearchLabPanel({
  simState,
  spokenResponses,
  voice,
}: ResearchLabPanelProps) {
  const [messages, setMessages] = useState<ScientistMessage[]>(() => [
    {
      id: "welcome-msg",
      role: "assistant",
      content:
        "Welcome to the Ecosystem Research Lab. Choose any diagnostic question below to inspect live species populations, food-chain interactions, or active experiment impacts from the simulation telemetry.",
      timestamp: "2026-01-01T00:00:00.000Z",
      source: "local-engine",
    },
  ]);

  const [analysis, setAnalysis] = useState<LocalAnalysisResult | null>(null);

  const handleSelectQuestion = (opt: ScientistQuestionOption) => {
    const userMsg = createMessage("user", opt.prompt, {
      contextDay: simState.day,
    });
    const reply = answerLocalScientistQuestion(opt.id, simState);
    const scientistMsg = createMessage("assistant", reply, {
      source: "local-engine",
      contextDay: simState.day,
    });
    setMessages((prev) => [...prev, userMsg, scientistMsg]);

    if (spokenResponses && voice.ttsSupported) {
      voice.speakText(reply.replace(/\*\*/g, ""));
    }
  };

  const handleRunAnalysis = () => {
    setAnalysis(buildLocalEcologicalAnalysis(simState));
  };

  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden p-4 sm:p-5">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/75">
            Deterministic Telemetry Lab
          </span>
          <h1 className="text-xl font-bold text-emerald-50">
            Ecosystem Research Lab
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRunAnalysis}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-50 transition-colors hover:bg-emerald-500/30"
        >
          <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
          <span>Analyze Live Results</span>
        </button>
      </div>

      {/* Live Snapshot Context Strip */}
      <div className="grid shrink-0 grid-cols-4 gap-2 rounded-xl border border-emerald-400/15 bg-emerald-950/55 p-2.5 text-center text-xs">
        <div>
          <span className="block text-[10px] uppercase text-emerald-300/70">
            Day
          </span>
          <span className="font-mono-tabular font-semibold text-emerald-50">
            {simState.day}
          </span>
        </div>
        <div>
          <span className="block text-[10px] uppercase text-emerald-300/70">
            Biodiversity
          </span>
          <span className="font-mono-tabular font-semibold text-emerald-300">
            {simState.metrics.biodiversityIndex}
          </span>
        </div>
        <div>
          <span className="block text-[10px] uppercase text-emerald-300/70">
            Pollinators
          </span>
          <span className="font-mono-tabular font-semibold text-sky-300">
            {simState.metrics.pollinatorPopulation}
          </span>
        </div>
        <div>
          <span className="block text-[10px] uppercase text-emerald-300/70">
            Water
          </span>
          <span className="font-mono-tabular font-semibold text-teal-200">
            {simState.metrics.waterAvailability}%
          </span>
        </div>
      </div>

      {analysis && (
        <section className="bio-scroll max-h-56 shrink-0 space-y-2 rounded-2xl border border-emerald-400/30 bg-emerald-950/65 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-emerald-100">
              {analysis.headline}
            </h2>
            <button
              type="button"
              onClick={() => setAnalysis(null)}
              className="text-[11px] text-emerald-300 hover:underline"
            >
              Hide
            </button>
          </div>
          <p className="leading-relaxed text-emerald-100/85">
            {analysis.whyChangesHappened}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <span className="font-semibold text-emerald-300">Increased: </span>
              <span className="text-emerald-100/80">
                {analysis.increasedSpecies.length > 0
                  ? analysis.increasedSpecies.join(", ")
                  : "None"}
              </span>
            </div>
            <div>
              <span className="font-semibold text-rose-300">Decreased: </span>
              <span className="text-emerald-100/80">
                {analysis.decreasedSpecies.length > 0
                  ? analysis.decreasedSpecies.join(", ")
                  : "None"}
              </span>
            </div>
          </div>
          <p className="text-emerald-200/85">
            <strong>Next Outlook:</strong> {analysis.projectedNext}
          </p>
          <p className="italic text-emerald-300/70">{analysis.educationalNote}</p>
        </section>
      )}

      {/* Telemetry Q&A Transcript */}
      <div className="bio-scroll flex-1 space-y-3 rounded-2xl border border-emerald-400/15 bg-[#08100d]/80 p-3.5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col gap-1 ${
              msg.role === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === "user"
                  ? "border border-emerald-400/35 bg-emerald-500/25 text-emerald-50"
                  : "border border-emerald-400/15 bg-emerald-950/70 text-emerald-100/90"
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-3 text-[10px] uppercase tracking-wider text-emerald-300/75">
                <span className="inline-flex items-center gap-1">
                  {msg.role === "assistant" && (
                    <Microscope className="h-3 w-3" aria-hidden="true" />
                  )}
                  {msg.role === "user" ? "Question Selected" : "Ecosystem Telemetry"}
                </span>
                {msg.contextDay && (
                  <span className="font-mono-tabular">Day {msg.contextDay}</span>
                )}
              </div>
              <p className="whitespace-pre-wrap">{msg.content}</p>
              {msg.role === "assistant" && voice.ttsSupported && (
                <button
                  type="button"
                  onClick={() => voice.speakText(msg.content.replace(/\*\*/g, ""))}
                  className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-emerald-300/80 hover:text-emerald-200"
                >
                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                  <span>Read aloud</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Particular Selectable Question Options */}
      <section className="shrink-0 space-y-2 rounded-2xl border border-emerald-400/20 bg-emerald-950/55 p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300/80">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Choose a Question to Inspect</span>
        </div>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {SCIENTIST_QUESTION_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectQuestion(opt)}
              className="rounded-xl border border-emerald-400/20 bg-[#08130f] px-3 py-2 text-left text-xs text-emerald-100 transition-colors hover:border-emerald-400/45 hover:bg-emerald-900/40"
            >
              <span className="block font-semibold text-emerald-200">
                {opt.label}
              </span>
              <span className="block truncate text-[11px] text-emerald-100/70">
                {opt.prompt}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
