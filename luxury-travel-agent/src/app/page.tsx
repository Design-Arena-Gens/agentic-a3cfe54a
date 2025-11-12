'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  CampaignPlan,
  CampaignInput,
  generateCampaign,
} from "@/lib/generator";

type AgentStepState = "waiting" | "running" | "complete";

interface AgentStepBlueprint {
  id: string;
  title: string;
  description: string;
  buildNote: (payload: { plan: CampaignPlan; input: CampaignInput }) => string;
}

interface AgentStep extends AgentStepBlueprint {
  state: AgentStepState;
  note: string;
}

const AGENT_BLUEPRINT: AgentStepBlueprint[] = [
  {
    id: "decode",
    title: "Decode the Brief",
    description: "Absorb the traveler’s persona, mood board, and itinerary cues.",
    buildNote: ({ input }) =>
      `Locked onto ${input.destination} for the ${input.travelerPersona.toLowerCase()} persona with a ${input.mood.toLowerCase()} tone.`,
  },
  {
    id: "angles",
    title: "Architect Story Angles",
    description: "Design core narratives that anchor the luxury travel fantasy.",
    buildNote: ({ plan }) =>
      `Selected ${plan.campaignAngles.length} hero narratives: ${plan.campaignAngles
        .map((angle) => angle.title)
        .join(", ")}.`,
  },
  {
    id: "moments",
    title: "Script Signature Moments",
    description: "Curate the indulgent touchpoints and concierge-only reveals.",
    buildNote: ({ plan }) =>
      `Crafted ${plan.signatureMoments.length} marquee moments, headlined by ${plan.signatureMoments[1]?.name}.`,
  },
  {
    id: "platforms",
    title: "Tailor Channel Playbook",
    description: "Translate the story into multi-platform social executions.",
    buildNote: ({ plan }) =>
      `Engineered ${plan.platformPlaybook.length} platform plays covering ${plan.platformPlaybook
        .map((play) => play.headline)
        .join(" · ")}.`,
  },
  {
    id: "finish",
    title: "Polish Finishing Touch",
    description: "Infuse final concierge details and savor-worthy CTA.",
    buildNote: ({ plan }) =>
      `Final concierge flourish locked: ${plan.finishingTouch}`,
  },
];

const PLATFORM_OPTIONS: { value: Platform; label: string; description: string }[] = [
  {
    value: "instagram-post",
    label: "Instagram Carousel",
    description: "Hero carousel + pinned reel follow-up.",
  },
  {
    value: "instagram-story",
    label: "Instagram Story Suite",
    description: "Six-panel narrative with interactive stickers.",
  },
  {
    value: "tiktok",
    label: "TikTok Spotlight",
    description: "Short-form cinematic reveal matched to trending audio.",
  },
  {
    value: "pinterest",
    label: "Pinterest Moodboard",
    description: "Save-worthy collage and itinerary pins.",
  },
  {
    value: "linkedin",
    label: "LinkedIn Executive Feature",
    description: "Thought-leadership angle for corporate tastemakers.",
  },
  {
    value: "newsletter",
    label: "Concierge Newsletter",
    description: "Sunday night inbox drop with curated itinerary.",
  },
];

const DEFAULT_INPUT: CampaignInput = {
  destination: "Capri, Italy",
  travelWindow: "Late May – Early June",
  travelerPersona: "jet-set tastemaker",
  mood: "sun-drenched romance",
  signatureExperience: "private sunset yacht with Michelin tasting menu",
  highlights:
    "clifftop infinity suite, blue grotto champagne toast, beach club cabana with DJ, atelier-led bespoke shopping walk",
  callToAction: "Request your private itinerary",
  platforms: ["instagram-post", "instagram-story", "tiktok"],
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function Home() {
  const [formData, setFormData] = useState<CampaignInput>(() => ({
    ...DEFAULT_INPUT,
    platforms: [...DEFAULT_INPUT.platforms],
  }));
  const [platformError, setPlatformError] = useState<string | null>(null);
  const [agentSteps, setAgentSteps] = useState<AgentStep[]>(
    AGENT_BLUEPRINT.map((step) => ({ ...step, state: "waiting" as AgentStepState, note: "" })),
  );
  const [campaign, setCampaign] = useState<CampaignPlan | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const isMounted = useRef(true);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const activePlatforms = useMemo(() => formData.platforms, [formData.platforms]);

  const handlePlatformToggle = (platform: Platform) => {
    setFormData((prev) => {
      const exists = prev.platforms.includes(platform);
      const nextPlatforms = exists
        ? prev.platforms.filter((item) => item !== platform)
        : [...prev.platforms, platform];
      return {
        ...prev,
        platforms: nextPlatforms,
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!formData.platforms.length) {
      setPlatformError("Select at least one channel to activate the campaign.");
      return;
    }

    setPlatformError(null);
    setIsGenerating(true);
    setCampaign(null);

    const inputSnapshot: CampaignInput = {
      ...formData,
      platforms: [...formData.platforms],
    };

    const nextPlan = generateCampaign(inputSnapshot);

    setAgentSteps(
      AGENT_BLUEPRINT.map((step) => ({
        ...step,
        state: "waiting" as AgentStepState,
        note: "",
      })),
    );

    for (let i = 0; i < AGENT_BLUEPRINT.length; i += 1) {
      if (!isMounted.current) {
        return;
      }

      setAgentSteps((prev) =>
        prev.map((step, index) => {
          if (index === i) {
            return { ...step, state: "running", note: "" };
          }
          if (index < i && step.state !== "complete") {
            return { ...step, state: "complete" };
          }
          return step;
        }),
      );

      await sleep(420 + i * 80);
      if (!isMounted.current) {
        return;
      }

      setAgentSteps((prev) =>
        prev.map((step, index) =>
          index === i
            ? {
                ...step,
                state: "complete",
                note: step.buildNote({ plan: nextPlan, input: inputSnapshot }),
              }
            : step,
        ),
      );
    }

    if (!isMounted.current) {
      return;
    }

    setCampaign(nextPlan);
    setIsGenerating(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black text-slate-100">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-16 lg:px-12">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">
              Luminary Atelier
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-white lg:text-5xl">
              Luxury Travel Social Agent
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-slate-300">
              Orchestrate multi-channel storytelling for elite getaways. Input the brief,
              let the agent choreograph bespoke narratives, visual directions, and
              hashtags that whisper exclusivity.
            </p>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm uppercase tracking-[0.25em] text-slate-300">
            Concierge Mode
          </div>
        </header>

        <main className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <section className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.9)] backdrop-blur">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Brief the Agent</h2>
              <span className="text-xs uppercase tracking-[0.2em] text-slate-400">
                Input Suite
              </span>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    Destination
                  </label>
                  <input
                    className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
                    value={formData.destination}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, destination: event.target.value }))
                    }
                    placeholder="e.g. Aman Kyoto, Japan"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    Travel Window
                  </label>
                  <input
                    className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
                    value={formData.travelWindow}
                    onChange={(event) =>
                      setFormData((prev) => ({
                        ...prev,
                        travelWindow: event.target.value,
                      }))
                    }
                    placeholder="e.g. October Harvest Season"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    Traveler Persona
                  </label>
                  <select
                    className="appearance-none rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
                    value={formData.travelerPersona}
                    onChange={(event) =>
                      setFormData((prev) => ({
                        ...prev,
                        travelerPersona: event.target.value,
                      }))
                    }
                  >
                    <option value="jet-set tastemaker">Jet-set Tastemaker</option>
                    <option value="honeymoon sophisticate">Honeymoon Sophisticate</option>
                    <option value="design devotee">Design Devotee</option>
                    <option value="wellness connoisseur">Wellness Connoisseur</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    Mood Board Direction
                  </label>
                  <input
                    className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
                    value={formData.mood}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, mood: event.target.value }))
                    }
                    placeholder="e.g. velvet dusk glamour"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                  Signature Experience
                </label>
                <input
                  className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
                  value={formData.signatureExperience}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      signatureExperience: event.target.value,
                    }))
                  }
                  placeholder="e.g. private helicopter tasting tour"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                  Highlights & Amenities
                </label>
                <textarea
                  className="min-h-[110px] rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
                  value={formData.highlights}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, highlights: event.target.value }))
                  }
                  placeholder="Comma-separated: e.g. overwater spa bungalow, private sommelier lounge, midnight butler turndown"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                  Call to Action
                </label>
                <input
                  className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
                  value={formData.callToAction}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      callToAction: event.target.value,
                    }))
                  }
                  placeholder="e.g. Reserve your private consultation"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    Channel Suite
                  </label>
                  <button
                    type="button"
                    className="text-xs text-slate-400 underline underline-offset-4 transition hover:text-white"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        platforms: PLATFORM_OPTIONS.map((option) => option.value),
                      }))
                    }
                  >
                    Select all
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {PLATFORM_OPTIONS.map((option) => {
                    const active = activePlatforms.includes(option.value);
                    return (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer flex-col gap-2 rounded-2xl border px-4 py-4 transition ${
                          active
                            ? "border-white/40 bg-white/10 shadow-[0_20px_45px_-30px_rgba(148,163,184,0.9)]"
                            : "border-white/5 bg-black/20 hover:border-white/20 hover:bg-white/5"
                        }`}
                      >
                        <div className="flex items-center justify-between text-sm font-medium text-white">
                          {option.label}
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => handlePlatformToggle(option.value)}
                            className="h-4 w-4 cursor-pointer accent-white"
                          />
                        </div>
                        <p className="text-xs text-slate-400">{option.description}</p>
                      </label>
                    );
                  })}
                </div>
                {platformError ? (
                  <p className="text-xs text-rose-400">{platformError}</p>
                ) : null}
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-grow rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-indigo-500 px-6 py-3 text-sm font-semibold uppercase tracking-[0.3em] text-white transition hover:from-rose-400 hover:via-fuchsia-400 hover:to-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isGenerating}
                >
                  {isGenerating ? "Scripting..." : "Run Luxury Agent"}
                </button>
                <button
                  type="button"
                  className="rounded-full border border-white/10 px-6 py-3 text-xs uppercase tracking-[0.3em] text-slate-300 transition hover:border-white/30 hover:text-white"
                    onClick={() => {
                      setFormData({
                        ...DEFAULT_INPUT,
                        platforms: [...DEFAULT_INPUT.platforms],
                      });
                    setCampaign(null);
                    setAgentSteps(
                      AGENT_BLUEPRINT.map((step) => ({
                        ...step,
                        state: "waiting" as AgentStepState,
                        note: "",
                      })),
                    );
                  }}
                >
                  Reset
                </button>
              </div>
            </form>
          </section>

          <section className="flex flex-col gap-6">
            <div className="rounded-3xl border border-white/10 bg-black/30 p-6 backdrop-blur">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Agent Timeline</h2>
                <span className="text-xs uppercase tracking-[0.2em] text-slate-500">
                  {isGenerating ? "In Flight" : campaign ? "Complete" : "Idle"}
                </span>
              </div>
              <div className="mt-4 space-y-4">
                {agentSteps.map((step) => (
                  <div key={step.id} className="flex gap-4 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                    <div
                      className={`mt-1 flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold uppercase tracking-[0.2em] ${
                        step.state === "complete"
                          ? "bg-emerald-400/10 text-emerald-300"
                          : step.state === "running"
                          ? "bg-fuchsia-400/10 text-fuchsia-200"
                          : "bg-slate-700/40 text-slate-400"
                      }`}
                    >
                      {step.state === "complete" ? "✓" : step.state === "running" ? "••" : "—"}
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium text-white">{step.title}</p>
                      <p className="text-xs text-slate-400">{step.description}</p>
                      {step.note ? (
                        <p className="text-xs text-slate-300">{step.note}</p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex-1 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
              {campaign ? (
                <div className="flex h-full flex-col gap-6">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">
                      Campaign Codename
                    </p>
                    <h2 className="mt-2 text-3xl font-semibold text-white">
                      {campaign.campaignCodename}
                    </h2>
                    <p className="mt-3 text-sm text-slate-300">{campaign.executiveSummary}</p>
                  </div>

                  <div className="grid gap-4">
                    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                        Positioning Statements
                      </p>
                      <ul className="mt-3 space-y-2 text-sm text-slate-200">
                        {campaign.positioningStatements.map((statement, index) => (
                          <li key={index} className="leading-relaxed">
                            {statement}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                        Story Angles
                      </p>
                      <div className="mt-3 space-y-3">
                        {campaign.campaignAngles.map((angle) => (
                          <div key={angle.title} className="rounded-xl bg-white/5 p-3">
                            <p className="text-sm font-semibold text-white">{angle.title}</p>
                            <p className="mt-2 text-sm text-slate-300">{angle.elevatorPitch}</p>
                            <p className="mt-1 text-xs text-slate-400">{angle.sensoryHook}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                        Signature Moments
                      </p>
                      <div className="mt-3 space-y-3">
                        {campaign.signatureMoments.map((moment) => (
                          <div key={moment.name} className="rounded-xl bg-white/5 p-3">
                            <p className="text-sm font-semibold text-white">{moment.name}</p>
                            <p className="mt-2 text-sm text-slate-300">{moment.description}</p>
                            <ul className="mt-2 flex flex-wrap gap-2 text-xs text-slate-300">
                              {moment.indulgences.map((touch) => (
                                <li
                                  key={touch}
                                  className="rounded-full bg-white/10 px-3 py-1"
                                >
                                  {touch}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                        Platform Playbook
                      </p>
                      <div className="mt-3 space-y-3">
                        {campaign.platformPlaybook.map((play) => (
                          <div key={play.platform} className="space-y-3 rounded-xl bg-white/5 p-3">
                            <div className="flex items-center justify-between text-sm text-slate-200">
                              <span className="font-semibold">{play.headline}</span>
                              <span className="text-xs uppercase tracking-[0.2em] text-slate-400">
                                {play.postingWindow}
                              </span>
                            </div>
                            <div className="space-y-2 text-sm text-slate-300">
                              <p>
                                <span className="font-semibold text-emerald-200">Hook:</span>{" "}
                                {play.copy.hook}
                              </p>
                              <p>
                                <span className="font-semibold text-emerald-200">Body:</span>{" "}
                                {play.copy.body}
                              </p>
                              <p>
                                <span className="font-semibold text-emerald-200">CTA:</span>{" "}
                                {play.copy.cta}
                              </p>
                            </div>
                            <div className="space-y-2 text-xs text-slate-400">
                              <p className="font-semibold uppercase tracking-[0.3em]">
                                Visual Direction
                              </p>
                              <ul className="space-y-1 text-slate-300">
                                {play.creativeDirection.map((direction) => (
                                  <li key={direction}>• {direction}</li>
                                ))}
                              </ul>
                              <p className="font-semibold uppercase tracking-[0.3em]">
                                Hashtags
                              </p>
                              <p className="text-slate-300">{play.hashtags.join(" ")}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                        <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                          Visual Moodboard
                        </p>
                        <ul className="mt-3 space-y-2 text-sm text-slate-200">
                          {campaign.visualMoodboard.map((item) => (
                            <li key={item}>• {item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                        <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                          Story Beats
                        </p>
                        <ul className="mt-3 space-y-2 text-sm text-slate-200">
                          {campaign.storyBeats.map((beat) => (
                            <li key={beat}>• {beat}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                        <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                          Influencer Targets
                        </p>
                        <ul className="mt-3 space-y-2 text-sm text-slate-200">
                          {campaign.influencerTargets.map((profile) => (
                            <li key={profile}>• {profile}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                        <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                          Concierge Closing Touch
                        </p>
                        <p className="mt-3 text-sm text-slate-200">{campaign.finishingTouch}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-slate-400">
                  <p className="text-sm uppercase tracking-[0.25em]">Awaiting Brief</p>
                  <p className="max-w-sm text-sm text-slate-400">
                    Feed the agent with destination, persona, and signature moments. A luxury
                    campaign blueprint will bloom here.
                  </p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
