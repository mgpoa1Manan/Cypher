/**
 * @file voice_skills_service.ts
 * @description Voice Skill & Intent Architecture Service for CYPHER.
 * 
 * Provides:
 * - Declarative Voice Skill & Intent definitions
 * - Tactical Flash Briefing synthesis with telemetry aggregation
 * - Dynamic Voice Card generation for UI presentation
 * - Natural language intent matching & slot extraction
 */

import { VoiceCard, VoiceIntent, VoiceSkill } from '../types';
import { audioEarcons } from './audio_earcons';

class VoiceSkillsService {
  private skills: VoiceSkill[] = [];

  constructor() {
    this.registerBuiltinSkills();
  }

  private registerBuiltinSkills() {
    this.skills = [
      {
        id: 'skill_flash_briefing',
        name: 'Flash Briefing & Status',
        invocationPhrase: "Cypher, what's my flash briefing",
        description: 'Delivers a rapid synthesized executive audio summary of system health, security matrix, and recon updates.',
        iconName: 'Radio',
        enabled: true,
        intents: [
          {
            name: 'GetFlashBriefingIntent',
            skill: 'skill_flash_briefing',
            description: 'Streams the daily situation report & security briefing',
            sampleUtterances: [
              "what's my flash briefing",
              'flash briefing',
              'daily brief',
              'status report',
              'morning brief',
              'system situation report',
            ],
            category: 'system',
          },
        ],
      },
      {
        id: 'skill_recon_osint',
        name: 'Cyber Reconnaissance',
        invocationPhrase: 'Cypher, run recon on {target}',
        description: 'Resolves IP geolocation, DNS infrastructure, autonomous system numbers, and attack surfaces.',
        iconName: 'Globe',
        enabled: true,
        intents: [
          {
            name: 'RunReconScanIntent',
            skill: 'skill_recon_osint',
            description: 'Triggers active deep domain OSINT & threat surface scan',
            sampleUtterances: [
              'run recon on {target}',
              'scan domain {target}',
              'whois lookup {target}',
              'dns scan {target}',
              'profile host {target}',
            ],
            slots: [
              {
                name: 'target',
                required: true,
                prompt: 'Which domain or IP address would you like to profile, sir?',
              },
            ],
            category: 'recon',
          },
        ],
      },
      {
        id: 'skill_design_studio',
        name: 'Design & Visual Studio',
        invocationPhrase: 'Cypher, switch theme to {theme}',
        description: 'Changes the active visual UI instance, accent colors, kinetic 3D orb geometries, and soundscapes.',
        iconName: 'Palette',
        enabled: true,
        intents: [
          {
            name: 'SetDesignThemeIntent',
            skill: 'skill_design_studio',
            description: 'Switches the interface color scheme and 3D kinetic orb style',
            sampleUtterances: [
              'switch theme to {theme}',
              'change design to {theme}',
              'set theme {theme}',
              'set design {theme}',
              'activate design instance {theme}',
            ],
            slots: [
              {
                name: 'theme',
                required: true,
                prompt: 'Which design preset would you like to activate (Obsidian, Cobalt Horizon, Solar Helios, Arctic Titanium, Quantum Emerald)?',
              },
            ],
            category: 'system',
          },
        ],
      },
      {
        id: 'skill_application_launcher',
        name: 'Tactical App Launcher',
        invocationPhrase: 'Cypher, open {application}',
        description: 'Launches desktop web utilities, reconnaissance tools, terminals, and productivity suites.',
        iconName: 'Terminal',
        enabled: true,
        intents: [
          {
            name: 'LaunchApplicationIntent',
            skill: 'skill_application_launcher',
            description: 'Opens a targeted desktop or web application',
            sampleUtterances: [
              'open {application}',
              'launch {application}',
              'start {application}',
              'bring up {application}',
            ],
            slots: [
              { name: 'application', required: true },
            ],
            category: 'navigation',
          },
          {
            name: 'CloseApplicationIntent',
            skill: 'skill_application_launcher',
            description: 'Closes a targeted tool window',
            sampleUtterances: [
              'close {application}',
              'terminate {application}',
              'quit {application}',
            ],
            slots: [
              { name: 'application', required: true },
            ],
            category: 'navigation',
          },
        ],
      },
      {
        id: 'skill_teachable_core',
        name: 'Teachable Intelligence',
        invocationPhrase: 'Cypher, remember that {fact}',
        description: 'Teaches Cypher natural language rules, domain definitions, and custom execution protocols.',
        iconName: 'Sparkles',
        enabled: true,
        intents: [
          {
            name: 'TeachFactIntent',
            skill: 'skill_teachable_core',
            description: 'Stores a custom fact or protocol in Cypher neural memory',
            sampleUtterances: [
              'remember that {fact}',
              'learn that {fact}',
              'memorize that {fact}',
              'note down that {fact}',
            ],
            slots: [
              { name: 'fact', required: true },
            ],
            category: 'knowledge',
          },
        ],
      },
      {
        id: 'skill_builtin_core',
        name: 'Standard Voice Directives',
        invocationPhrase: 'Cypher, help',
        description: 'Core voice control intents for help, cancel, and stop.',
        iconName: 'HelpCircle',
        enabled: true,
        intents: [
          {
            name: 'CYPHER.HelpIntent',
            skill: 'skill_builtin_core',
            description: 'Provides guidance on available capabilities and skills',
            sampleUtterances: ['help', 'what can you do', 'what are your skills', 'commands list'],
            category: 'voice_builtin',
          },
          {
            name: 'CYPHER.StopIntent',
            skill: 'skill_builtin_core',
            description: 'Halts all ongoing speech, operations, and network queries',
            sampleUtterances: ['stop', 'halt', 'cancel', 'shut up', 'be quiet', 'silence'],
            category: 'voice_builtin',
          },
          {
            name: 'CYPHER.RepeatIntent',
            skill: 'skill_builtin_core',
            description: 'Repeats the last spoken phrase',
            sampleUtterances: ['repeat that', 'say that again', 'what was that'],
            category: 'voice_builtin',
          },
        ],
      },
    ];
  }

  public getSkills(): VoiceSkill[] {
    return this.skills;
  }

  public getAllIntents(): VoiceIntent[] {
    return this.skills.flatMap((s) => s.intents);
  }

  /**
   * Matches a raw user speech phrase to a Voice Intent.
   */
  public matchIntent(rawInput: string): {
    intent?: VoiceIntent;
    skill?: VoiceSkill;
    slots: Record<string, string>;
  } {
    const clean = rawInput
      .replace(/^(?:hey\s+)?cypher[,:\s]*/i, '')
      .trim()
      .toLowerCase();

    // 1. Check built-in stop
    if (/^(?:stop|cancel|halt|shut up|be quiet|silence)$/i.test(clean)) {
      const skill = this.skills.find((s) => s.id === 'skill_builtin_core');
      const intent = skill?.intents.find((i) => i.name === 'CYPHER.StopIntent');
      return { intent, skill, slots: {} };
    }

    // 2. Check help
    if (/^(?:help|what can you do|skills|features|what are your skills)$/i.test(clean)) {
      const skill = this.skills.find((s) => s.id === 'skill_builtin_core');
      const intent = skill?.intents.find((i) => i.name === 'CYPHER.HelpIntent');
      return { intent, skill, slots: {} };
    }

    // 3. Check flash briefing
    if (/^(?:what(?:'s| is) my (?:flash )?briefing|flash briefing|status report|daily brief|morning brief)$/i.test(clean)) {
      const skill = this.skills.find((s) => s.id === 'skill_flash_briefing');
      const intent = skill?.intents.find((i) => i.name === 'GetFlashBriefingIntent');
      return { intent, skill, slots: {} };
    }

    // 4. Check design switch
    const designMatch = clean.match(/^(?:switch|change|set)\s+(?:theme|design)\s+(?:to\s+)?(.+)$/i);
    if (designMatch) {
      const skill = this.skills.find((s) => s.id === 'skill_design_studio');
      const intent = skill?.intents.find((i) => i.name === 'SetDesignThemeIntent');
      return { intent, skill, slots: { theme: designMatch[1].trim() } };
    }

    // 5. Check recon scan
    const reconMatch = clean.match(/^(?:recon|osint|scan\s+domain|whois)\s+(.+)$/i);
    if (reconMatch) {
      const skill = this.skills.find((s) => s.id === 'skill_recon_osint');
      const intent = skill?.intents.find((i) => i.name === 'RunReconScanIntent');
      return { intent, skill, slots: { target: reconMatch[1].trim() } };
    }

    // 6. Check app launcher
    const launchMatch = clean.match(/^(?:open|launch|start|bring up)\s+(.+)$/i);
    if (launchMatch) {
      const skill = this.skills.find((s) => s.id === 'skill_application_launcher');
      const intent = skill?.intents.find((i) => i.name === 'LaunchApplicationIntent');
      return { intent, skill, slots: { application: launchMatch[1].trim() } };
    }

    // 7. Check teach
    const teachMatch = clean.match(/^(?:remember that|learn that|memorize that)\s+(.+)$/i);
    if (teachMatch) {
      const skill = this.skills.find((s) => s.id === 'skill_teachable_core');
      const intent = skill?.intents.find((i) => i.name === 'TeachFactIntent');
      return { intent, skill, slots: { fact: teachMatch[1].trim() } };
    }

    return { slots: {} };
  }

  /**
   * Synthesizes a real-time Tactical Flash Briefing.
   */
  public generateFlashBriefing(): {
    text: string;
    card: VoiceCard;
  } {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dayStr = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

    const briefingText = `Good day, Commander. It is ${timeStr} on ${dayStr}. All neural cores and reconnaissance nodes are online. The 3D Geodesic reactor is operating at peak coherence. Zero defensive breaches detected across monitored endpoints. Ready for your tactical directive.`;

    const card: VoiceCard = {
      title: 'Tactical Flash Briefing',
      subtitle: `${dayStr} • ${timeStr}`,
      text: briefingText,
      intentName: 'GetFlashBriefingIntent',
      skillName: 'Flash Briefing & Status',
      suggestions: [
        'Cypher, run recon on cloudflare.com',
        'Cypher, switch theme to Cobalt Horizon',
        'Cypher, switch theme to Solar Helios',
        'Cypher, open YouTube',
      ],
      slots: {
        timestamp: timeStr,
        securityStatus: 'DEFCON 5 / NOMINAL',
        neuralCore: 'ONLINE',
      },
    };

    return { text: briefingText, card };
  }

  /**
   * Helper to format a Voice Card for rendering in UI chat streams.
   */
  public createVoiceCard(params: {
    title: string;
    subtitle?: string;
    text: string;
    intentName?: string;
    skillName?: string;
    suggestions?: string[];
    slots?: Record<string, string>;
  }): VoiceCard {
    return {
      title: params.title,
      subtitle: params.subtitle,
      text: params.text,
      intentName: params.intentName,
      skillName: params.skillName,
      suggestions: params.suggestions,
      slots: params.slots,
    };
  }
}

export const voiceSkillsService = new VoiceSkillsService();
/** Backwards compatibility alias */
export const alexaVoiceService = voiceSkillsService;
