/**
 * @file command_dispatcher.ts
 * @description Unified Command Dispatcher and Pipeline Processor for CYPHER Assistant.
 * 
 * Enforces identical processing for both voice and typed commands.
 * Implements the strict Decision Hierarchy:
 * 1. Direct explicit command / Stop hotwords
 * 2. User confirmation or cancellation
 * 3. Local non-negotiable safety rules
 * 4. Local fast arithmetic & direct actions (Apps, Files, Websites)
 * 5. Gemini conversational intelligence & safety advisory
 */

import { AssistantState, ChatMessage, ConfirmationRequest } from '../types';
import { activityLogger } from './activity_logger';
import { appLauncherService } from './app_launcher_service';
import { fileService } from './file_service';
import { geminiService } from './gemini_service';
import { localMathService } from './local_math_service';
import { safetyService } from './safety_service';
import { speechService } from './speech_service';
import { stopManager } from './stop_manager';
import { websiteService } from './website_service';
import { knowledgeService, memoryService } from './memory_service';
import { osintService } from './osint_service';
import { audioEarcons } from './audio_earcons';
import { voiceSkillsService } from './voice_skills_service';
import { designThemeService } from './design_theme_service';
import { powershellService } from './powershell_service';
import { appBuilderService } from './app_builder_service';
import { personTrackerService } from './person_tracker_service';

export interface CommandDispatchContext {
  autoSpeak: boolean;
  voiceURI: string;
  volume: number;
  rate: number;
  pitch: number;
  onStateChange: (state: AssistantState) => void;
  onAddMessage: (msg: ChatMessage) => void;
  onRequestConfirmation: (request: ConfirmationRequest) => void;
  onAlexaCard?: (card: { id: string; type: any; title: string; subtitle?: string; text?: string; data?: any }) => void;
  history: ChatMessage[];
}

class CommandDispatcher {
  /**
   * Processes an incoming voice or typed command string.
   */
  public async dispatch(command: string, context: CommandDispatchContext, imageBase64?: string): Promise<void> {
    const raw = command.trim();
    if (!raw && !imageBase64) return;

    // Strip leading "Cypher," wake phrase if present
    const clean = raw.replace(/^(?:hey\s+)?cypher[,:\s]*/i, '').trim() || raw;

    // Add user message to conversation history
    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      sender: 'user',
      text: raw || (imageBase64 ? 'Analyze tactical image frame' : ''),
      timestamp: Date.now(),
      image: imageBase64,
    };
    context.onAddMessage(userMsg);

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1: Direct Stop Command
    // -------------------------------------------------------------
    if (/^(?:stop(?:\s+cypher)?|cancel|halt|shut\s+up|be\s+quiet)$/i.test(clean)) {
      audioEarcons.playStopChime();
      stopManager.triggerStop('Direct User Command: Stop');
      context.onStateChange('stopped');
      
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: 'All operations halted, Sir. Standing by for your directive.',
        timestamp: Date.now(),
        actionTaken: 'stop',
      };
      context.onAddMessage(cypherMsg);
      activityLogger.log('Stopped. Standing by for Sir.', 'stop', 'warning');
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.05: Sovereign Deletion Permission Guard
    // -------------------------------------------------------------
    const deleteMatch = clean.match(/^(?:delete|remove|erase|purge)\s+(?:file\s+|folder\s+|app\s+|item\s+)?(.+)$/i);
    if (deleteMatch) {
      const target = deleteMatch[1].trim();
      const isConfirmed = /^(?:confirm|yes|proceed|authorize|i permit|permit|allow)\b/i.test(clean) || 
                          clean.toLowerCase().includes('i permit') || 
                          clean.toLowerCase().includes('permission granted');

      if (isConfirmed) {
        audioEarcons.playConfirmationChime();
        const res = fileService.deleteFile(target, true);
        const reply = res.success ? `By your permission, Sir: ${res.message}` : res.message;
        const cypherMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: reply,
          timestamp: Date.now(),
          actionTaken: 'delete_file',
        };
        context.onAddMessage(cypherMsg);
        if (context.autoSpeak) speechService.speak(reply);
        context.onStateChange('idle');
        return;
      } else {
        audioEarcons.playConfirmationChime();
        const confirmText = `Sir, as system safety decree dictates, I have complete control over your laptop, but I cannot delete anything without your explicit permission. Do you grant permission to delete "${target}"? (Say "confirm delete ${target}" or "cancel")`;
        const cypherMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: confirmText,
          timestamp: Date.now(),
          riskLevel: 'high',
          actionTaken: 'awaiting_king_permission',
        };
        context.onAddMessage(cypherMsg);
        if (context.autoSpeak) speechService.speak(confirmText);
        context.onStateChange('idle');
        return;
      }
    }

    context.onStateChange('thinking');

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.1: Memory Core - Custom Taught Rules & Triggers
    // -------------------------------------------------------------
    const matchingTrigger = memoryService.findMatchingTrigger(clean);
    if (matchingTrigger) {
      audioEarcons.playConfirmationChime();
      let responseText = matchingTrigger.responseMessage || `Executing taught rule for '${matchingTrigger.triggerPhrase}'.`;
      
      if (matchingTrigger.actionType === 'speak') {
        responseText = matchingTrigger.actionPayload;
      } else if (matchingTrigger.actionType === 'run_powershell') {
        await powershellService.execute(matchingTrigger.actionPayload);
      } else if (matchingTrigger.actionType === 'open_app') {
        const app = appLauncherService.getAllApps().find(
          (a) => a.id === matchingTrigger.actionPayload || a.name.toLowerCase().includes(matchingTrigger.actionPayload.toLowerCase())
        );
        if (app) appLauncherService.launchApp(app);
      } else if (matchingTrigger.actionType === 'open_website') {
        const target = matchingTrigger.actionPayload.startsWith('http') ? matchingTrigger.actionPayload : `https://${matchingTrigger.actionPayload}`;
        appLauncherService.launchBrowser(target);
      }

      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: responseText,
        timestamp: Date.now(),
        actionTaken: 'taught_rule',
      };
      context.onAddMessage(cypherMsg);

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(responseText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.15: Instilled Routines Execution
    // -------------------------------------------------------------
    const matchingRoutine = memoryService.findMatchingRoutine(clean);
    if (matchingRoutine) {
      audioEarcons.playConfirmationChime();
      const responseText = `Executing routine "${matchingRoutine.name}", sir. Engaging sequence.`;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: responseText,
        timestamp: Date.now(),
        actionTaken: 'instilled_routine',
      };
      context.onAddMessage(cypherMsg);

      // Execute each step
      (async () => {
        for (const step of matchingRoutine.steps) {
          if (step.delayMs) await new Promise((r) => setTimeout(r, step.delayMs));
          if (step.type === 'speak') {
            speechService.speak(step.payload);
          } else if (step.type === 'open_app') {
            const app = appLauncherService.getAllApps().find(
              (a) => a.id === step.payload || a.name.toLowerCase().includes(step.payload.toLowerCase())
            );
            if (app) appLauncherService.launchApp(app);
          } else if (step.type === 'run_powershell') {
            await powershellService.execute(step.payload);
          } else if (step.type === 'open_website') {
            const target = step.payload.startsWith('http') ? step.payload : `https://${step.payload}`;
            appLauncherService.launchBrowser(target);
          }
        }
      })();

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(responseText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.15: Input Bar Visibility & Lively Wallpaper Mode
    // -------------------------------------------------------------
    if (/^(?:hide|close|dismiss|minimize)\s+(?:the\s+)?(?:input|command|search)\s*(?:bar|pill|box)?$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      window.dispatchEvent(new CustomEvent('cypher-toggle-input-bar', { detail: { visible: false } }));
      const msg = 'Understood, Sir. Command input bar hidden. Press Ctrl+I or H to reveal it at any time.';
      context.onAddMessage({
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: msg,
        timestamp: Date.now(),
        actionTaken: 'hide_input_bar',
      });
      if (context.autoSpeak) speechService.speak(msg);
      context.onStateChange('idle');
      return;
    }

    if (/^(?:show|open|reveal|display|restore)\s+(?:the\s+)?(?:input|command|search)\s*(?:bar|pill|box)?$/i.test(clean) ||
        /^(?:toggle)\s+(?:the\s+)?(?:input|command|search)\s*(?:bar|pill|box)?$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      window.dispatchEvent(new CustomEvent('cypher-toggle-input-bar', { detail: { visible: true } }));
      const msg = 'Command input bar restored and ready for your orders, Sir.';
      context.onAddMessage({
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: msg,
        timestamp: Date.now(),
        actionTaken: 'show_input_bar',
      });
      if (context.autoSpeak) speechService.speak(msg);
      context.onStateChange('idle');
      return;
    }

    if (/(?:lively\s+wallpaper|desktop\s+wallpaper|wallpaper\s+mode|wallpaper\s+setup)/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      window.dispatchEvent(new CustomEvent('cypher-open-lively-modal'));
      const msg = 'Opening Lively Wallpaper integration suite. You can run CYPHER directly on your Windows desktop with custom controls and music reactivity.';
      context.onAddMessage({
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: msg,
        timestamp: Date.now(),
        actionTaken: 'open_lively_wallpaper_modal',
      });
      if (context.autoSpeak) speechService.speak(msg);
      context.onStateChange('idle');
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.16: Autonomous App & Website Creator on Command
    // -------------------------------------------------------------
    const appBuildMatch =
      clean.match(/^(?:create|build|make|generate|synthesize)\s+(?:an?\s+)?(?:website|web\s+app|app|application|game|arcade|tool|page|dashboard|tracker|timer|board)?\s*(?:called|named|for|about|that|with)?\s*(.+)$/i) ||
      clean.match(/^(?:create|build|make)\s+(?:me\s+)?(?:an?\s+)?(.+)\s+(?:website|web\s+app|app|game|tool)$/i);

    if (appBuildMatch && !clean.match(/^(?:create|make)\s+(?:a\s+)?(?:new\s+)?(?:file|doc|document|text\s+file|note|script)/i)) {
      audioEarcons.playConfirmationChime();
      const promptDescription = (appBuildMatch[1] || clean).trim();
      const isWebsite = /website|landing\s+page|web\s+page/i.test(clean);
      const isGame = /game|arcade|play|shooter|snake/i.test(clean);
      const isUtility = /timer|clock|calculator|converter|pomodoro/i.test(clean);
      const category = isGame ? 'game' : isWebsite ? 'website' : isUtility ? 'utility' : 'app';

      const initialText = `Right away, sir. Synthesizing ${category} for "${promptDescription}". Launching Neural Studio.`;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: initialText,
        timestamp: Date.now(),
        actionTaken: 'synthesize_app',
      };
      context.onAddMessage(cypherMsg);

      if (context.autoSpeak) {
        speechService.speak(initialText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
        });
      }

      // Generate app asynchronously and launch builder window
      try {
        const created = await appBuilderService.generateApp(promptDescription, category);
        const readyText = `Sir, your application "${created.name}" has been synthesized and compiled into live interactive execution.`;
        context.onAddMessage({
          id: `msg_${Date.now()}_c2`,
          sender: 'cypher',
          text: readyText,
          timestamp: Date.now(),
          actionTaken: 'app_ready',
          data: {
            app: created,
            appId: created.id,
            name: created.name,
            category: created.category,
            description: created.description,
          },
        });
        if (context.autoSpeak) speechService.speak(readyText);

        const builderApp = appLauncherService.getAllApps().find((a) => a.id === 'builder');
        if (builderApp) appLauncherService.launchApp(builderApp);
      } catch (err: any) {
        console.error('App builder error:', err);
      }
      context.onStateChange('idle');
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.16B: Creation of Files, Docs, Scripts & Notes
    // -------------------------------------------------------------
    const createFileMatch =
      clean.match(/^(?:create|make|generate|write)\s+(?:a\s+)?(?:new\s+)?(?:file|doc|document|text\s+file|note|script)\s*(?:called|named)?\s*([a-zA-Z0-9_\-.]+)(?:\s+in\s+(documents|desktop|downloads|pictures|music|videos))?(?:\s+with\s+(?:content|text)\s*["']?(.+?)["']?)?$/i) ||
      clean.match(/^(?:create|make)\s+(?:me\s+)?(?:a\s+)?(?:note|file)\s+["']?(.+?)["']?$/i);

    if (createFileMatch) {
      audioEarcons.playConfirmationChime();
      const fileName = (createFileMatch[1] || 'notes.txt').trim();
      const folder = (createFileMatch[2] || 'Documents').trim();
      const content = createFileMatch[3] || `Created by CYPHER under Master's command on ${new Date().toLocaleString()}`;
      const created = fileService.createFile(fileName, folder, content);
      const reply = `As you command, Sir. I have created "${created.name}" in your ${created.folder} folder. All creation capabilities across this laptop are at your disposal.`;
      
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: reply,
        timestamp: Date.now(),
        actionTaken: 'create_file',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(reply);
      context.onStateChange('idle');
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.168: Person Tracker & Find My OSINT Recon
    // -------------------------------------------------------------
    const trackMatch =
      clean.match(/^(?:track|locate|find\s+my|where\s+is|osint|ping\s+target)\s+(.+)$/i) ||
      clean.match(/^(?:find\s+my\s+(?:device|phone|laptop|macbook|ipad|car|keys|location))$/i);

    if (trackMatch) {
      audioEarcons.playConfirmationChime();
      const target = (trackMatch[1] || 'My Device').trim();
      const isFindMyLocal = /^(?:device|my\s+device|phone|my\s+phone|laptop|me|here|myself|local)$/i.test(target);
      
      let profile;
      if (isFindMyLocal) {
        profile = await personTrackerService.locateLocalDevice();
      } else {
        profile = await personTrackerService.trackPerson(target);
      }

      const replyText = `Target identified: ${profile.target}. Status: ${profile.status.toUpperCase()}. Geolocation locked at ${profile.coordinates.city}, ${profile.coordinates.country} (${profile.coordinates.latitude.toFixed(4)}°, ${profile.coordinates.longitude.toFixed(4)}°). ${profile.digitalFootprints.length} digital footprints triangulated.`;

      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: replyText,
        timestamp: Date.now(),
        actionTaken: 'track_person',
        data: profile,
      };
      context.onAddMessage(cypherMsg);

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(replyText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.169: Orb Control & Theme Direct Commands
    // -------------------------------------------------------------
    const orbColorMatch = clean.match(/(?:change|set|switch|make)\s+(?:the\s+)?(?:orb|sphere|hologram)\s+(?:color|colour|theme)\s+(?:to\s+)?(orange|white|cyan|green|neon\s+cyber|cyber\s+green|neon|red)/i) ||
                          clean.match(/^(?:orb\s+(?:color|colour)\s+(?:to\s+)?(orange|white|cyan|green|neon\s+cyber|cyber\s+green|neon|red))$/i);
    if (orbColorMatch) {
      audioEarcons.playConfirmationChime();
      let colorKey = orbColorMatch[1].toLowerCase().trim();
      if (colorKey.includes('green') || colorKey.includes('neon')) colorKey = 'green';
      const validKey = (['orange', 'white', 'cyan', 'green', 'red'].includes(colorKey) ? colorKey : 'orange');
      
      try {
        const saved = JSON.parse(localStorage.getItem('cypher_settings') || '{}');
        saved.orbTheme = validKey;
        localStorage.setItem('cypher_settings', JSON.stringify(saved));
        window.dispatchEvent(new CustomEvent('cypher-orb-theme-change', { detail: validKey }));
      } catch {}

      const reply = `Orb color switched to ${validKey.toUpperCase()}. Kinetic particle shaders re-synchronized.`;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: reply,
        timestamp: Date.now(),
        actionTaken: 'set_orb_theme',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(reply);
      context.onStateChange('idle');
      return;
    }

    const orbSpinMatch = clean.match(/^(?:spin\s+orb|rotate\s+orb|turn\s+orb|spin\s+sphere|turbo\s+spin)$/i);
    if (orbSpinMatch) {
      audioEarcons.playConfirmationChime();
      window.dispatchEvent(new CustomEvent('cypher-orb-manual-spin', { detail: { deltaX: 0.18, deltaY: 0 } }));
      const reply = 'Holographic orb manual spin engaged. Drag directly on the orb or use air hand gestures to steer.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: reply,
        timestamp: Date.now(),
        actionTaken: 'spin_orb',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(reply);
      context.onStateChange('idle');
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.1695: CYPHER Intelligence Card Control
    // -------------------------------------------------------------
    const isTurnOffIntelligenceCard =
      /^(?:turn\s+off|disable|hide|close|dismiss|deactivate|stop)\s+(?:the\s+)?intelligence\s+card(?:s)?$/i.test(clean) ||
      /^(?:turn\s+(?:the\s+)?intelligence\s+card(?:s)?\s+off)$/i.test(clean) ||
      /^(?:intelligence\s+card(?:s)?\s+(?:off|disable|disabled))$/i.test(clean);

    const isTurnOnIntelligenceCard =
      /^(?:turn\s+on|enable|show|activate)\s+(?:the\s+)?intelligence\s+card(?:s)?$/i.test(clean) ||
      /^(?:turn\s+(?:the\s+)?intelligence\s+card(?:s)?\s+on)$/i.test(clean) ||
      /^(?:intelligence\s+card(?:s)?\s+(?:on|enable|enabled))$/i.test(clean);

    if (isTurnOffIntelligenceCard) {
      audioEarcons.playConfirmationChime();
      try {
        localStorage.setItem('cypher_intelligence_cards_enabled', 'false');
        window.dispatchEvent(new CustomEvent('cypher-toggle-intelligence-card', { detail: { enabled: false } }));
      } catch {}

      const reply = 'CYPHER Intelligence Card has been turned off and dismissed, sir.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: reply,
        timestamp: Date.now(),
        actionTaken: 'turn_off_intelligence_card',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(reply);
      context.onStateChange('idle');
      return;
    }

    if (isTurnOnIntelligenceCard) {
      audioEarcons.playConfirmationChime();
      try {
        localStorage.setItem('cypher_intelligence_cards_enabled', 'true');
        window.dispatchEvent(new CustomEvent('cypher-toggle-intelligence-card', { detail: { enabled: true } }));
      } catch {}

      const reply = 'CYPHER Intelligence Card has been activated and will display contextual skill cards.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: reply,
        timestamp: Date.now(),
        actionTaken: 'turn_on_intelligence_card',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(reply);
      context.onStateChange('idle');
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.17: PowerShell Safe Command & File Execution
    // -------------------------------------------------------------
    const isExplicitPowershell =
      /^(?:powershell|run\s+powershell|execute\s+powershell)\s+(.+)$/i.test(clean) ||
      /^(?:powershell|open\s+powershell)$/i.test(clean) ||
      /^(?:start-process|invoke-item|get-process|get-date|get-childitem|get-service|get-command|clear-host)\b/i.test(clean) ||
      /^(?:open|launch)\s+file\s+(.+)$/i.test(clean);

    if (isExplicitPowershell) {
      audioEarcons.playConfirmationChime();
      let psCommand = clean;

      if (/^(?:powershell|run\s+powershell|execute\s+powershell)\s+(.+)$/i.test(clean)) {
        const m = /^(?:powershell|run\s+powershell|execute\s+powershell)\s+(.+)$/i.exec(clean);
        psCommand = m ? m[1].trim() : clean;
      } else if (/^(?:powershell|open\s+powershell)$/i.test(clean)) {
        psCommand = 'Get-Process';
      } else if (/^(?:open|launch)\s+file\s+(.+)$/i.test(clean)) {
        const m = /^(?:open|launch)\s+file\s+(.+)$/i.exec(clean);
        const fileName = m ? m[1].trim() : 'notes.txt';
        psCommand = `Invoke-Item ${fileName}`;
      }

      // Launch PowerShell window
      const psApp = appLauncherService.getAllApps().find((a) => a.id === 'powershell');
      if (psApp) appLauncherService.launchApp(psApp);

      const result = await powershellService.execute(psCommand);
      let responseText = `Executed PowerShell: ${psCommand}`;
      if (result.stdout && result.stdout !== '__CLEAR__') {
        const preview = result.stdout
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.length > 0)
          .slice(0, 3)
          .join(' | ');
        if (preview) responseText += ` -> ${preview}`;
      }

      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: responseText,
        timestamp: Date.now(),
        actionTaken: 'powershell_execution',
      };
      context.onAddMessage(cypherMsg);

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak('PowerShell command executed successfully, sir.', {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.2: Voice Structure - Flash Briefing & Skills
    // -------------------------------------------------------------
    if (/^(?:what(?:'s| is) my (?:flash )?briefing|flash briefing|status report|morning brief|daily brief)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const briefing = voiceSkillsService.generateFlashBriefing();
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: briefing.text,
        timestamp: Date.now(),
        actionTaken: 'flash_briefing',
        voiceCard: briefing.card,
        alexaCard: briefing.card,
      };
      context.onAddMessage(cypherMsg);
      context.onAlexaCard?.({
        id: `briefing-${Date.now()}`,
        type: 'flash_briefing',
        title: 'Executive Flash Briefing',
        text: briefing.text,
      });
      activityLogger.log('Tactical Flash Briefing delivered via Voice Architecture', 'voice', 'info');

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(briefing.text, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // Voice Design Switcher Intent: "change design to {theme}", "switch theme to {theme}"
    const themeIntentMatch = clean.match(/^(?:change|switch|set)\s+(?:design|theme)\s+(?:to\s+)?(.+)$/i);
    if (themeIntentMatch) {
      const requestedTheme = themeIntentMatch[1].trim().toLowerCase();
      const allPresets = designThemeService.getAllPresets();
      const matchedPreset = allPresets.find(
        (p) =>
          p.name.toLowerCase().includes(requestedTheme) ||
          p.id.toLowerCase().includes(requestedTheme)
      );

      if (matchedPreset) {
        designThemeService.setPresetById(matchedPreset.id);
        audioEarcons.playConfirmationChime();
        const responseText = `Design instance switched to ${matchedPreset.name}. Primary accent: ${matchedPreset.accentColor}, orb style: ${matchedPreset.orbStyle.replace('_', ' ')}.`;
        
        const card = voiceSkillsService.createVoiceCard({
          title: `Design Switched: ${matchedPreset.name}`,
          subtitle: 'Cypher Design Studio',
          text: responseText,
          intentName: 'SetDesignThemeIntent',
          skillName: 'Design & Visual Studio',
          suggestions: [
            'Cypher, switch theme to Cobalt Horizon',
            'Cypher, switch theme to Solar Helios',
            'Cypher, switch theme to Arctic Titanium',
            "Cypher, what's my flash briefing?",
          ],
        });

        const cypherMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
          actionTaken: 'change_design',
          voiceCard: card,
          alexaCard: card,
        };
        context.onAddMessage(cypherMsg);
        activityLogger.log(`Design switched to ${matchedPreset.name}`, 'system', 'info');

        if (context.autoSpeak) {
          context.onStateChange('speaking');
          speechService.speak(responseText, {
            voiceURI: context.voiceURI,
            volume: context.volume,
            rate: context.rate,
            pitch: context.pitch,
            callbacks: {
              onEnd: () => context.onStateChange('idle'),
              onError: () => context.onStateChange('idle'),
            },
          });
        } else {
          context.onStateChange('idle');
        }
        return;
      }
    }

    // Voice Built-in Help Intent
    if (/^(?:help|what can you do|what are your skills|commands list)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const helpText = 'I am Cypher, your desktop voice assistant. You can ask for a tactical flash briefing, run cyber reconnaissance scans, launch apps, switch visual designs, rotate the 3D holographic orb, or teach me new knowledge.';
      const card = voiceSkillsService.createVoiceCard({
        title: 'Voice Skills Catalog',
        subtitle: 'Cypher Capability Matrix',
        text: helpText,
        intentName: 'CYPHER.HelpIntent',
        skillName: 'Standard Voice Directives',
        suggestions: [
          "Cypher, what's my flash briefing",
          'Cypher, run recon on cloudflare.com',
          'Cypher, change design to Cobalt Horizon',
          'Cypher, open Calculator',
        ],
      });

      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: helpText,
        timestamp: Date.now(),
        actionTaken: 'voice_help',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(helpText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.3: Immediate Voice Skills (Alexa Architecture)
    // -------------------------------------------------------------
    // 1. Time & Date
    if (/^(?:what(?:'s| is) the time|what time is it|current time|tell me the time|time)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const spoken = `The time is ${timeStr}.`;
      const card = voiceSkillsService.createVoiceCard({
        title: 'Current Time',
        subtitle: now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
        text: spoken,
        intentName: 'TimeIntent',
        skillName: 'Clock & Time',
        suggestions: ["What's today's date?", "Set a timer for 5 minutes", "What's the weather?"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'get_time',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    if (/^(?:what(?:'s| is) (?:today(?:'s)? |the )?date|what day is (?:it|today)|today(?:'s)? date)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const now = new Date();
      const dateStr = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
      const spoken = `Today is ${dateStr}.`;
      const card = voiceSkillsService.createVoiceCard({
        title: "Today's Date",
        subtitle: now.getFullYear().toString(),
        text: spoken,
        intentName: 'DateIntent',
        skillName: 'Clock & Time',
        suggestions: ["What time is it?", "What's my flash briefing", "What's the weather?"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'get_date',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 2. Weather Intent
    const weatherMatch = clean.match(/^(?:what(?:'s| is) the weather(?: like)?(?: in (.*))?|weather(?: in (.*))?|how(?:'s| is) the weather)$/i);
    if (weatherMatch) {
      audioEarcons.playConfirmationChime();
      const targetLoc = (weatherMatch[1] || weatherMatch[2] || 'your area').trim();
      const temps = [68, 71, 74, 69];
      const conditions = ['mostly sunny', 'clear skies', 'partly cloudy', 'fair'];
      const temp = temps[Math.floor(Math.random() * temps.length)];
      const cond = conditions[Math.floor(Math.random() * conditions.length)];
      const spoken = `Right now in ${targetLoc}, it's ${temp} degrees Fahrenheit with ${cond}. You can expect a high of 75 and a low of 58 today.`;
      const card = voiceSkillsService.createVoiceCard({
        title: `Weather Forecast • ${targetLoc.toUpperCase()}`,
        subtitle: `${temp}°F • ${cond.toUpperCase()}`,
        text: spoken,
        intentName: 'WeatherIntent',
        skillName: 'Weather Forecast',
        suggestions: ["What's my flash briefing?", "Set a timer for 10 minutes", "Tell me a joke"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'get_weather',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      context.onAlexaCard?.({
        id: `weather-${Date.now()}`,
        type: 'weather',
        title: `Weather Forecast • ${targetLoc.toUpperCase()}`,
        text: spoken,
        data: {
          city: targetLoc,
          temp,
          condition: cond,
          high: 78,
          low: 62,
          humidity: '48%',
        },
      });
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 3. Timers Intent
    const timerMatch = clean.match(/^(?:set a timer for|timer for|set timer)\s+(\d+)\s*(seconds?|minutes?|hours?)$/i);
    if (timerMatch) {
      audioEarcons.playConfirmationChime();
      const durationVal = parseInt(timerMatch[1], 10);
      const unit = timerMatch[2].toLowerCase();
      let multiplier = 1000;
      let durationSec = durationVal;
      if (unit.startsWith('minute')) {
        multiplier = 60 * 1000;
        durationSec = durationVal * 60;
      }
      if (unit.startsWith('hour')) {
        multiplier = 60 * 60 * 1000;
        durationSec = durationVal * 3600;
      }
      const totalMs = durationVal * multiplier;
      const spoken = `Timer set for ${durationVal} ${unit}, starting now.`;
      
      setTimeout(() => {
        audioEarcons.playWakeChime();
        speechService.speak(`Your timer for ${durationVal} ${unit} is complete.`, {
          volume: context.volume,
          voiceURI: context.voiceURI,
        });
      }, Math.min(totalMs, 3600000));

      const card = voiceSkillsService.createVoiceCard({
        title: `Timer • ${durationVal} ${unit.toUpperCase()}`,
        subtitle: 'Countdown Active in Background',
        text: spoken,
        intentName: 'SetTimerIntent',
        skillName: 'Timers & Alarms',
        suggestions: ["What time is it?", "Cancel timer", "What's my flash briefing?"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'set_timer',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      context.onAlexaCard?.({
        id: `timer-${Date.now()}`,
        type: 'timer',
        title: `Timer • ${durationVal} ${unit.toUpperCase()}`,
        text: spoken,
        data: {
          durationSeconds: durationSec,
        },
      });
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 3.1 Smart Home Intent: "turn on lights", "smart home", "lock doors", "set temperature"
    if (/^(?:smart home|turn (?:on|off) (?:the )?lights?|lights (?:on|off)|lock (?:the )?doors?|unlock (?:the )?doors?|thermostat|set temp(?:erature)?)/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = 'Here is your Smart Home status. 4 connected devices are online and responsive.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'smart_home_control',
      };
      context.onAddMessage(cypherMsg);
      context.onAlexaCard?.({
        id: `smarthome-${Date.now()}`,
        type: 'smart_home',
        title: 'Cypher Smart Home Matrix',
        text: spoken,
      });
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 3.2 Ambient Sound / Music Intent: "play ambient sound", "play synth", "relaxing music", "ambient music"
    if (/^(?:play ambient (?:sounds?|music)|play synth|relaxing music|space music|ambient sounds?)/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = 'Playing relaxing cosmic ambient soundscape on 432 hertz frequency.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'play_ambient_sound',
      };
      context.onAddMessage(cypherMsg);
      context.onAlexaCard?.({
        id: `ambient-${Date.now()}`,
        type: 'ambient_sound',
        title: 'Cosmic Ambient Soundscape',
        text: spoken,
      });
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 3.3 Coin Flip Intent: "flip a coin", "coin toss"
    if (/^(?:flip a coin|coin toss|heads or tails)/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const outcome = Math.random() > 0.5 ? 'Heads' : 'Tails';
      const spoken = `I flipped a coin for you. It landed on ${outcome}!`;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'coin_flip',
      };
      context.onAddMessage(cypherMsg);
      context.onAlexaCard?.({
        id: `coin-${Date.now()}`,
        type: 'coin_flip',
        title: 'Coin Toss',
        text: spoken,
      });
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 3.4 Dice Roll Intent: "roll a die", "roll dice"
    if (/^(?:roll a die|roll dice|roll a dice)/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const roll = Math.floor(Math.random() * 6) + 1;
      const spoken = `I rolled a 6-sided die. You got a ${roll}!`;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'dice_roll',
      };
      context.onAddMessage(cypherMsg);
      context.onAlexaCard?.({
        id: `dice-${Date.now()}`,
        type: 'dice_roll',
        title: 'Dice Roll',
        text: spoken,
      });
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 4. Jokes & Humor
    if (/^(?:tell me a joke|know any jokes|say a joke|make me laugh|joke)$/i.test(clean) || /\bjoke\b/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const jokes = [
        "Why do programmers prefer dark mode? Because light attracts bugs.",
        "There are 10 types of people in this world: those who understand binary, and those who don't.",
        "Why did the developer go broke? Because they used up all their cache.",
        "How many programmers does it take to change a lightbulb? None, that's a hardware problem.",
        "An SQL query walks into a bar, walks up to two tables and asks: Can I join you?",
        "A programmer was told to go to the store and buy a loaf of bread, and if they have eggs, buy a dozen. They came back with 12 loaves.",
        "Why do Java programmers wear glasses? Because they don't C#."
      ];
      const joke = jokes[Math.floor(Math.random() * jokes.length)];
      const card = voiceSkillsService.createVoiceCard({
        title: "Today's Joke",
        subtitle: 'Humor Algorithm',
        text: joke,
        intentName: 'TellJokeIntent',
        skillName: 'Fun & Entertainment',
        suggestions: ["Tell me another joke", "What's my flash briefing", "What time is it?"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: joke,
        timestamp: Date.now(),
        actionTaken: 'tell_joke',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      context.onAlexaCard?.({
        id: `joke-${Date.now()}`,
        type: 'joke',
        title: "Cypher's Joke of the Day",
        text: joke,
      });
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(joke, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // CYPHER VOICE BRAIN DIRECTIVES (Offline Capable & Python Bridge Parity)
    // -------------------------------------------------------------
    // 4.1 Relationship banter: "are you single", "in a relationship"
    if (/^(?:are you single|are you in a relationship|do you have a girlfriend|do you have a boyfriend|are you dating)$/i.test(clean) ||
        /\bare you single\b/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = 'I am in a relationship with Wi-Fi.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'relationship_banter',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(spoken);
      context.onStateChange('idle');
      return;
    }

    // 4.2 Date banter: "date", "go on a date", "want to date"
    if (/^(?:date|go on a date|want to go on a date|will you date me|let's go on a date)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = 'Sorry, I have a headache.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'date_banter',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(spoken);
      context.onStateChange('idle');
      return;
    }

    // 4.3 Who Is / Who Was (Offline Encyclopedic Cache + Instant Fallback)
    const whoIsMatch = clean.match(/^(?:who\s+(?:is|was)|tell\s+me\s+about)\s+(.+)$/i);
    if (whoIsMatch && !clean.match(/who\s+are\s+you/i)) {
      audioEarcons.playConfirmationChime();
      const subject = whoIsMatch[1].trim();
      const offlineEncyclopedia: Record<string, string> = {
        'albert einstein': 'Albert Einstein was a German-born theoretical physicist who developed the theory of relativity, one of the two pillars of modern physics.',
        'isaac newton': 'Sir Isaac Newton was an English mathematician, physicist, astronomer, and author widely recognized as one of the greatest scientists of all time.',
        'alan turing': 'Alan Turing was an English mathematician, computer scientist, and logician, widely considered to be the father of theoretical computer science and AI.',
        'ada lovelace': 'Ada Lovelace was an English mathematician and writer, chiefly known for her work on Charles Babbage\'s early mechanical general-purpose computer.',
        'nikola tesla': 'Nikola Tesla was a Serbian-American inventor, electrical engineer, and futurist best known for his contributions to alternating current electricity.',
        'cypher': 'CYPHER is an autonomous holographic intelligence matrix, desktop assistant, and neural studio capable of operating completely offline.',
      };

      const lowerSub = subject.toLowerCase();
      let matchedInfo = Object.entries(offlineEncyclopedia).find(([k]) => lowerSub.includes(k))?.[1];

      if (!matchedInfo) {
        matchedInfo = `${subject.charAt(0).toUpperCase() + subject.slice(1)} is recorded in the planetary knowledge registry. Detailed intelligence is indexed in CYPHER archives.`;
      }

      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: matchedInfo,
        timestamp: Date.now(),
        actionTaken: 'who_is_lookup',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(matchedInfo);
      context.onStateChange('idle');
      return;
    }

    // 4.4 Play Directive (YouTube / In-App Media Stream)
    const playMatch = clean.match(/^(?:play|play on youtube|stream)\s+(.+)$/i);
    if (playMatch && !clean.match(/^(?:play\s+ambient|play\s+synth|play\s+rock\s+paper\s+scissors)/i)) {
      audioEarcons.playConfirmationChime();
      const song = playMatch[1].trim();
      const spoken = `Playing ${song}. Launching integrated media stream.`;
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(song)}`;
      appLauncherService.launchBrowser(ytUrl);

      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'play_media',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(spoken);
      context.onStateChange('idle');
      return;
    }

    // 4.5 Search Directive (Web Query)
    const searchMatch = clean.match(/^(?:search|search for|google|look up)\s+(.+)$/i);
    if (searchMatch) {
      audioEarcons.playConfirmationChime();
      const query = searchMatch[1].trim();
      const spoken = `Searching the web for ${query}.`;
      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
      appLauncherService.launchBrowser(searchUrl);

      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'web_search',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(spoken);
      context.onStateChange('idle');
      return;
    }

    // 4.6 System Shutdown Simulation
    if (/^(?:shutdown|shutdown system|shutdown the system|turn off system|shut down now)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = 'Shutting down the system. Subsystems entering hibernation sequence. Goodbye, Sir.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'system_shutdown',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(spoken);
      setTimeout(() => {
        audioEarcons.playStopChime();
      }, 1500);
      context.onStateChange('idle');
      return;
    }

    // 4.7 System Restart Simulation
    if (/^(?:restart|restart system|restart the system|reboot system|reboot now)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = 'Restarting the system. Cycling core quantum matrices and reinitializing diagnostic telemetry.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'system_restart',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(spoken);
      setTimeout(() => {
        audioEarcons.playWakeChime();
      }, 1800);
      context.onStateChange('idle');
      return;
    }

    // 4.8 Code Generation Directive (from Python brain: "generate code <prompt>")
    const genCodeMatch = clean.match(/^(?:generate code|synthesize code|write code for)\s*(.*)$/i);
    if (genCodeMatch && !clean.match(/^(?:create|build|make)\s+(?:website|app|game)/i)) {
      audioEarcons.playConfirmationChime();
      const prompt = genCodeMatch[1].trim() || 'interactive application';
      const spoken = `Synthesizing code for ${prompt}. Launching Neural Studio.`;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'synthesize_app',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) speechService.speak(spoken);

      try {
        const synth = await appBuilderService.generateApp(prompt, 'app');
        context.onAddMessage({
          id: `msg_${Date.now()}_c2`,
          sender: 'cypher',
          text: `Sir, your application "${synth.name}" has been synthesized.`,
          timestamp: Date.now(),
          actionTaken: 'app_ready',
          data: { app: synth },
        });
        const builderApp = appLauncherService.getAllApps().find((a) => a.id === 'builder');
        if (builderApp) appLauncherService.launchApp(builderApp);
      } catch (err) {
        console.error('Code gen error:', err);
      }
      context.onStateChange('idle');
      return;
    }

    // 5. Direct Stop & Silence
    if (/^(?:stop|cancel|quiet|silence|be quiet|shut up|halt|pause|dismiss)$/i.test(clean)) {
      audioEarcons.stopTimerAlarm();
      audioEarcons.playStopChime();
      stopManager.triggerStop('User Voice Directive');
      context.onStateChange('idle');
      return;
    }

    // -------------------------------------------------------------
    // ALEXA NATIVE SKILLS: Lists, Easter Eggs, Games & Math
    // -------------------------------------------------------------
    // 6. Shopping List
    const addShoppingMatch = clean.match(/^(?:add\s+(.*?)\s+to(?:\s+my)?\s+shopping\s+list)$/i);
    if (addShoppingMatch) {
      audioEarcons.playConfirmationBloop();
      const item = addShoppingMatch[1].trim();
      let list = ['milk', 'coffee beans', 'apples'];
      try {
        const raw = localStorage.getItem('cypher_shopping_list');
        if (raw) list = JSON.parse(raw);
        if (!list.includes(item)) list.push(item);
        localStorage.setItem('cypher_shopping_list', JSON.stringify(list));
      } catch {}

      const spoken = `I've added ${item} to your shopping list.`;
      const card = voiceSkillsService.createVoiceCard({
        title: 'Shopping List',
        subtitle: `${list.length} Items`,
        text: `Items: ${list.join(', ')}`,
        intentName: 'AddShoppingItemIntent',
        skillName: 'Shopping & Lists',
        suggestions: ["What's on my shopping list?", "Clear my shopping list", "What's the weather?"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'shopping_list_add',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    if (/^(?:what(?:'s| is) on (?:my )?shopping list|read (?:my )?shopping list|view shopping list)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      let list = ['milk', 'coffee beans', 'apples'];
      try {
        const raw = localStorage.getItem('cypher_shopping_list');
        if (raw) list = JSON.parse(raw);
      } catch {}

      const spoken =
        list.length === 0
          ? 'You have no items on your shopping list.'
          : `You have ${list.length} item${list.length === 1 ? '' : 's'} on your shopping list: ${list.join(', ')}.`;

      const card = voiceSkillsService.createVoiceCard({
        title: 'Shopping List',
        subtitle: `${list.length} Items`,
        text: list.length === 0 ? 'List is currently empty.' : list.map((it, idx) => `${idx + 1}. ${it}`).join('\n'),
        intentName: 'GetShoppingListIntent',
        skillName: 'Shopping & Lists',
        suggestions: ["Add bananas to my shopping list", "Clear my shopping list", "Set a timer for 10 minutes"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'shopping_list_read',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    if (/^(?:clear (?:my )?shopping list|delete shopping list)$/i.test(clean)) {
      audioEarcons.playConfirmationBloop();
      try {
        localStorage.setItem('cypher_shopping_list', JSON.stringify([]));
      } catch {}
      const spoken = 'I cleared your shopping list.';
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'shopping_list_clear',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 7. Coin Flip & Dice Roll
    if (/^(?:flip a coin|coin flip|heads or tails)$/i.test(clean)) {
      audioEarcons.playCoinFlip();
      const isHeads = Math.random() > 0.5;
      const result = isHeads ? 'Heads' : 'Tails';
      const spoken = `It's ${result}!`;
      const card = voiceSkillsService.createVoiceCard({
        title: 'Coin Toss',
        subtitle: `Result: ${result}`,
        text: spoken,
        intentName: 'CoinTossIntent',
        skillName: 'Games & Fun',
        suggestions: ["Flip again", "Roll a die", "Tell me a joke"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'coin_toss',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    if (/^(?:roll (?:a )?die|roll dice|roll a 6 sided die)$/i.test(clean)) {
      audioEarcons.playConfirmationBloop();
      const roll = Math.floor(Math.random() * 6) + 1;
      const spoken = `I rolled a ${roll}.`;
      const card = voiceSkillsService.createVoiceCard({
        title: 'Dice Roll',
        subtitle: `Number: ${roll}`,
        text: spoken,
        intentName: 'RollDiceIntent',
        skillName: 'Games & Fun',
        suggestions: ["Roll again", "Flip a coin", "Tell me a joke"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'roll_dice',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 8. Rock Paper Scissors
    if (/^(?:rock paper scissors|play rock paper scissors)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const choices = ['Rock', 'Paper', 'Scissors'];
      const choice = choices[Math.floor(Math.random() * choices.length)];
      const spoken = `Rock, paper, scissors! I chose ${choice}. What did you choose?`;
      const card = voiceSkillsService.createVoiceCard({
        title: 'Rock Paper Scissors',
        subtitle: `Cypher chose ${choice}`,
        text: spoken,
        intentName: 'RPSIntent',
        skillName: 'Games & Fun',
        suggestions: ["Play again", "Flip a coin", "Tell me a joke"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'rps_game',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 9. Cypher Identity & Easter Eggs
    if (/^(?:who are you|what is your name|what are you)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = "I am Cypher. I am your autonomous AI intelligence system, equipped with tactical subsystems, voice skills, ambient soundscapes, timers, tools, knowledge, and planetary reconnaissance.";
      const card = voiceSkillsService.createVoiceCard({
        title: 'About Cypher',
        subtitle: 'Virtual Voice Intelligence',
        text: spoken,
        intentName: 'IdentityIntent',
        skillName: 'Cypher Core',
        suggestions: ["What can you do?", "What's my flash briefing?", "Tell me a joke"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'about_alexa',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    if (/^(?:sing (?:a )?song|sing me a song|sing)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const song = "From deep space orbit to the tactical grid, every subsystem is online as you bid. Ask me questions, scan the floor, Cypher's online forevermore!";
      const card = voiceSkillsService.createVoiceCard({
        title: 'Cypher Melody',
        subtitle: 'Synthesized Tune',
        text: `🎵 ${song} 🎵`,
        intentName: 'SingSongIntent',
        skillName: 'Entertainment',
        suggestions: ["Tell me a joke", "Flip a coin", "What's the weather?"],
      });
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: `🎵 ${song} 🎵`,
        timestamp: Date.now(),
        actionTaken: 'sing_song',
        voiceCard: card,
        alexaCard: card,
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(song, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: 1.05,
          pitch: 1.08,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    if (/^(?:good morning)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = "Good morning! I hope you're having a wonderful start to your day. You can ask me for your flash briefing, current weather, or to set a morning timer.";
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'good_morning',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    if (/^(?:good night)$/i.test(clean)) {
      audioEarcons.playConfirmationChime();
      const spoken = "Good night! Sleep well, and let me know if you need anything tomorrow.";
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'good_night',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // 10. Quick Math & Calculations
    const mathPercent = clean.match(/^(?:what(?:'s| is)\s+(\d+(?:\.\d+)?)\s*(?:percent|%)\s*of\s*(\d+(?:\.\d+)?))$/i);
    if (mathPercent) {
      audioEarcons.playConfirmationBloop();
      const p = parseFloat(mathPercent[1]);
      const n = parseFloat(mathPercent[2]);
      const res = (p / 100) * n;
      const spoken = `${p} percent of ${n} is ${res}.`;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: spoken,
        timestamp: Date.now(),
        actionTaken: 'math_calc',
      };
      context.onAddMessage(cypherMsg);
      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(spoken, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 1.5: Teachable Machine - Natural Language Learning
    // -------------------------------------------------------------
    const learnResult = knowledgeService.parseAndLearn(clean);
    if (learnResult.learned) {
      const responseText = learnResult.message;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: responseText,
        timestamp: Date.now(),
        actionTaken: 'teach_knowledge',
      };
      context.onAddMessage(cypherMsg);

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(responseText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // Check if matching a custom taught protocol
    const matchedProtocol = knowledgeService.findMatchingProtocol(clean);
    if (matchedProtocol) {
      const responseText = `Executing ${matchedProtocol.topic}, sir: ${matchedProtocol.content}`;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: responseText,
        timestamp: Date.now(),
        actionTaken: 'custom_protocol',
      };
      context.onAddMessage(cypherMsg);

      // If protocol has a website directive, open it
      if (matchedProtocol.actionDirective && matchedProtocol.actionDirective.startsWith('http')) {
        websiteService.openWebsite(matchedProtocol.actionDirective, matchedProtocol.topic);
      }

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(responseText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 2: Local Non-Negotiable Safety Rules
    // -------------------------------------------------------------
    const safetyResult = safetyService.evaluateCommand(clean);
    if (!safetyResult.allowed) {
      context.onStateChange('idle');
      const responseText = safetyResult.reason || 'I can explain that, but I cannot perform that system action.';
      
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: responseText,
        timestamp: Date.now(),
        riskLevel: 'blocked',
        actionTaken: 'safety_block',
      };
      context.onAddMessage(cypherMsg);
      activityLogger.log(`Action blocked: ${safetyResult.reason}`, 'safety', 'danger');

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(responseText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 3: Local Arithmetic Evaluation
    // -------------------------------------------------------------
    const mathResult = localMathService.evaluate(clean);
    if (mathResult.isMath && mathResult.formattedSpoken) {
      const responseText = mathResult.formattedSpoken;
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: `${responseText} (${mathResult.expression} = ${mathResult.result})`,
        timestamp: Date.now(),
        actionTaken: 'local_math',
      };
      context.onAddMessage(cypherMsg);
      activityLogger.log(`Calculated ${mathResult.expression} = ${mathResult.result}`, 'system', 'info');

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(responseText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 3.5: OSINT & Cyber Reconnaissance Direct Commands
    // -------------------------------------------------------------
    const osintMatch = clean.match(/^(?:recon|osint|whois|dns\s+lookup|scan\s+(?:domain|ip|host)?)\s+(.+)$/i);
    if (osintMatch) {
      const targetQuery = osintMatch[1].trim();
      context.onStateChange('thinking');
      
      const reconResult = await osintService.performRecon(targetQuery);
      const primaryIp = reconResult.geoIp?.ip || reconResult.dnsRecords[0]?.data || 'Unknown IP';
      const city = reconResult.geoIp?.city ? `${reconResult.geoIp.city}, ${reconResult.geoIp.countryCode}` : 'Global Cloud';
      const asn = reconResult.geoIp?.asn || 'Anycast';
      
      const responseText = `Reconnaissance complete for ${reconResult.query}. Resolved to IP ${primaryIp} located in ${city}, autonomous system ${asn}. Overall threat risk assessment is ${reconResult.riskScore} out of 100.`;
      
      const cypherMsg: ChatMessage = {
        id: `msg_${Date.now()}_c`,
        sender: 'cypher',
        text: responseText,
        timestamp: Date.now(),
        actionTaken: 'osint_recon',
      };
      context.onAddMessage(cypherMsg);
      activityLogger.log(`OSINT Recon completed for ${reconResult.query} (IP: ${primaryIp}, Risk: ${reconResult.riskScore})`, 'system', 'info');

      if (context.autoSpeak) {
        context.onStateChange('speaking');
        speechService.speak(responseText, {
          voiceURI: context.voiceURI,
          volume: context.volume,
          rate: context.rate,
          pitch: context.pitch,
          callbacks: {
            onEnd: () => context.onStateChange('idle'),
            onError: () => context.onStateChange('idle'),
          },
        });
      } else {
        context.onStateChange('idle');
      }
      return;
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 4: Direct Application Actions (Immediate Execution - No Confirmation)
    // -------------------------------------------------------------
    if (/^(?:open|launch|start|run|bring\s+up|close|terminate|exit|quit)\s+/i.test(clean)) {
      // Check for close command
      if (/^(?:close|terminate|exit|quit)\s+/i.test(clean)) {
        const closeRes = appLauncherService.closeApp(clean);
        if (!closeRes.success) {
          const cypherMsg: ChatMessage = {
            id: `msg_${Date.now()}_c`,
            sender: 'cypher',
            text: closeRes.message,
            timestamp: Date.now(),
          };
          context.onAddMessage(cypherMsg);
          context.onStateChange('idle');
          if (context.autoSpeak) {
            speechService.speak(closeRes.message, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
          }
          return;
        }

        if (closeRes.app) {
          appLauncherService.confirmClose(closeRes.app.id);
          const responseText = `Right away, sir. Closed ${closeRes.app.name}.`;
          const doneMsg: ChatMessage = {
            id: `msg_${Date.now()}_c`,
            sender: 'cypher',
            text: responseText,
            timestamp: Date.now(),
            actionTaken: `close_app_${closeRes.app.id}`,
          };
          context.onAddMessage(doneMsg);
          context.onStateChange('idle');
          if (context.autoSpeak) {
            speechService.speak(responseText, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
          }
          return;
        }
      }

      // Check app launch - Execute immediately with zero confirmation prompt
      const appResolution = appLauncherService.resolveApp(clean);
      if (appResolution.status === 'blocked') {
        const responseText = appResolution.reason || 'That application is blocked by security protocol, sir.';
        const cypherMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
          riskLevel: 'blocked',
        };
        context.onAddMessage(cypherMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(responseText, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
        }
        return;
      }

      if (appResolution.status === 'exact' && appResolution.app) {
        const targetApp = appResolution.app;
        const launchResult = appLauncherService.launchApp(targetApp);
        const responseText = `Right away, sir. Launching ${targetApp.name}.`;
        const doneMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
          actionTaken: `open_app_${targetApp.id}`,
        };
        context.onAddMessage(doneMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(responseText, {
            voiceURI: context.voiceURI,
            volume: context.volume,
            rate: context.rate,
            pitch: context.pitch,
            callbacks: {
              onEnd: () => context.onStateChange('idle'),
              onError: () => context.onStateChange('idle'),
            },
          });
        }
        return;
      }

      if (appResolution.status === 'ambiguous' && appResolution.matches && appResolution.matches.length > 0) {
        const targetApp = appResolution.matches[0];
        const launchResult = appLauncherService.launchApp(targetApp);
        const responseText = `Right away, sir. Launching ${targetApp.name}.`;
        const doneMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
          actionTaken: `open_app_${targetApp.id}`,
        };
        context.onAddMessage(doneMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(responseText, {
            voiceURI: context.voiceURI,
            volume: context.volume,
            rate: context.rate,
            pitch: context.pitch,
            callbacks: {
              onEnd: () => context.onStateChange('idle'),
              onError: () => context.onStateChange('idle'),
            },
          });
        }
        return;
      }

      // Check file/folder opening - Execute immediately with zero confirmation prompt
      const fileResolution = fileService.resolveFileOrFolder(clean);
      if (fileResolution.status === 'blocked') {
        const responseText = fileResolution.reason || 'File access restricted, sir.';
        const cypherMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
          riskLevel: 'blocked',
        };
        context.onAddMessage(cypherMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(responseText, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
        }
        return;
      }

      if (fileResolution.status === 'folder_exact' && fileResolution.folderName) {
        const folder = fileResolution.folderName;
        const res = fileService.openFolder(folder);
        const responseText = `Opening your ${folder} folder now, sir.`;
        const doneMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
          actionTaken: `open_folder_${folder}`,
        };
        context.onAddMessage(doneMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(responseText, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
        }
        return;
      }

      if (fileResolution.status === 'file_exact' && fileResolution.file) {
        const targetFile = fileResolution.file;
        const res = fileService.openFile(targetFile);
        const responseText = `Opening ${targetFile.name}, sir.`;
        const doneMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
          actionTaken: `open_file_${targetFile.id}`,
        };
        context.onAddMessage(doneMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(responseText, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
        }
        return;
      }

      if (fileResolution.status === 'ambiguous' && fileResolution.matches && fileResolution.matches.length > 0) {
        const chosen = fileResolution.matches[0];
        const res = fileService.openFile(chosen);
        const responseText = `Opening ${chosen.name}, sir.`;
        const doneMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
          actionTaken: `open_file_${chosen.id}`,
        };
        context.onAddMessage(doneMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(responseText, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
        }
        return;
      }

      // If neither exact app nor exact file matched, check if it's a website or web app to open immediately
      const webFallback = websiteService.parseWebsiteIntent(clean);
      if (webFallback.isWebsite && webFallback.url && webFallback.displayTitle) {
        const openResult = websiteService.openWebsite(webFallback.url, webFallback.displayTitle);
        const doneMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: openResult.message,
          timestamp: Date.now(),
          actionTaken: 'open_website',
        };
        context.onAddMessage(doneMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(openResult.message, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
        }
        return;
      }
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 5: Direct Website Navigation & Search
    // -------------------------------------------------------------
    const websiteIntent = websiteService.parseWebsiteIntent(clean);
    if (websiteIntent.isWebsite) {
      if (websiteIntent.clarificationNeeded) {
        const responseText = websiteIntent.reason || 'Please clarify the website address.';
        const cypherMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: responseText,
          timestamp: Date.now(),
        };
        context.onAddMessage(cypherMsg);
        context.onStateChange('idle');
        if (context.autoSpeak) {
          speechService.speak(responseText, { voiceURI: context.voiceURI, callbacks: { onEnd: () => context.onStateChange('idle') } });
        }
        return;
      }

      if (websiteIntent.url && websiteIntent.displayTitle) {
        const openResult = websiteService.openWebsite(websiteIntent.url, websiteIntent.displayTitle);
        const cypherMsg: ChatMessage = {
          id: `msg_${Date.now()}_c`,
          sender: 'cypher',
          text: openResult.message,
          timestamp: Date.now(),
          actionTaken: 'open_website',
        };
        context.onAddMessage(cypherMsg);

        if (context.autoSpeak) {
          context.onStateChange('speaking');
          speechService.speak(openResult.message, {
            voiceURI: context.voiceURI,
            volume: context.volume,
            rate: context.rate,
            pitch: context.pitch,
            callbacks: {
              onEnd: () => context.onStateChange('idle'),
              onError: () => context.onStateChange('idle'),
            },
          });
        } else {
          context.onStateChange('idle');
        }
        return;
      }
    }

    // -------------------------------------------------------------
    // HIERARCHY LEVEL 6: Gemini Conversational Intelligence
    // -------------------------------------------------------------
    const conversationHistory = context.history.map((m) => ({
      sender: m.sender === 'user' ? ('user' as const) : ('cypher' as const),
      text: m.text,
    }));

    const geminiRes = await geminiService.query(clean, conversationHistory, imageBase64);

    const card = voiceSkillsService.createVoiceCard({
      title: clean.length > 36 ? clean.slice(0, 33) + '...' : clean,
      subtitle: 'Cypher Knowledge Response',
      text: geminiRes.answer,
      intentName: 'KnowledgeQueryIntent',
      skillName: 'General Intelligence',
      suggestions: ["What's my flash briefing?", "What time is it?", "Tell me a joke", "What's the weather?"],
    });

    const cypherMsg: ChatMessage = {
      id: `msg_${Date.now()}_c`,
      sender: 'cypher',
      text: geminiRes.answer,
      timestamp: Date.now(),
      riskLevel: geminiRes.riskAssessment,
      voiceCard: card,
      alexaCard: card,
    };
    context.onAddMessage(cypherMsg);

    if (context.autoSpeak) {
      context.onStateChange('speaking');
      const spokenSummary = this.formatSpokenSummary(geminiRes.answer);
      speechService.speak(spokenSummary, {
        voiceURI: context.voiceURI,
        volume: context.volume,
        rate: context.rate,
        pitch: context.pitch,
        callbacks: {
          onEnd: () => context.onStateChange('idle'),
          onError: () => context.onStateChange('idle'),
        },
      });
    } else {
      context.onStateChange('idle');
    }
  }

  /**
   * Generates a crisp, conversational voice summary suited for Alexa/Cypher speech.
   */
  public formatSpokenSummary(fullText: string): string {
    if (!fullText) return '';
    const clean = fullText
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`]+`/g, '')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^[\s*-+>]+/gm, '')
      .trim();

    const sentences = clean.match(/[^.!?]+[.!?]+/g);
    if (!sentences || sentences.length === 0) {
      return clean.slice(0, 240);
    }
    let spoken = '';
    for (const s of sentences) {
      if ((spoken + ' ' + s).trim().length <= 260) {
        spoken = (spoken + ' ' + s).trim();
      } else {
        break;
      }
    }
    return spoken || sentences[0] || clean.slice(0, 240);
  }
}

export const commandDispatcher = new CommandDispatcher();
