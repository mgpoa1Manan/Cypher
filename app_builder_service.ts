/**
 * @file app_builder_service.ts
 * @description Autonomous App & Website Synthesis Engine for CYPHER Assistant.
 * Generates interactive Single-Page Applications and Websites using LLM integration
 * or rapid local synthesis matrix, with code editing and live preview.
 */

import { CreatedApp } from '../types';
import { activityLogger } from './activity_logger';

const STORAGE_KEY = 'cypher_created_apps_v1';
const ACTIVE_APP_KEY = 'cypher_active_created_app_id';

class AppBuilderService {
  private apps: CreatedApp[] = [];
  private activeAppId: string | null = null;
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadApps();
  }

  private loadApps() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        this.apps = JSON.parse(saved);
      }
      this.activeAppId = localStorage.getItem(ACTIVE_APP_KEY) || (this.apps[0]?.id ?? null);
    } catch {
      this.apps = [];
    }

    if (this.apps.length === 0) {
      this.seedDefaultApps();
    }
  }

  private seedDefaultApps() {
    const starterApp: CreatedApp = {
      id: 'app_matrix_todo',
      name: 'CYPHER Task Matrix',
      description: 'Tactical productivity task matrix with filters, status badges, and local persistence.',
      category: 'app',
      promptUsed: 'Create a dark cyberpunk task list app with status badges and filters',
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now(),
      framework: 'html_tailwind',
      code: `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CYPHER Task Matrix</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
  <style>
    body { background-color: #09090b; color: #fafafa; font-family: ui-sans-serif, system-ui, sans-serif; }
  </style>
</head>
<body class="min-h-screen p-4 md:p-8 flex flex-col items-center">
  <div class="w-full max-w-2xl bg-[#111116] border border-orange-500/30 rounded-2xl p-6 shadow-2xl">
    <div class="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
      <div class="flex items-center gap-3">
        <div class="w-3 h-3 rounded-full bg-orange-500 animate-pulse"></div>
        <h1 class="text-xl font-bold tracking-wider text-white">TASK MATRIX <span class="text-xs text-orange-400 font-mono">v1.2</span></h1>
      </div>
      <span id="task-counter" class="text-xs font-mono text-orange-400 bg-orange-500/10 px-3 py-1 rounded-full border border-orange-500/20">0 ACTIVE</span>
    </div>

    <!-- Input Form -->
    <div class="flex gap-2 mb-6">
      <input id="task-input" type="text" placeholder="Enter new directive or objective..." class="flex-1 bg-black/60 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-orange-500 transition" />
      <button id="add-btn" class="bg-orange-500 hover:bg-orange-600 text-black font-bold px-5 py-3 rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-lg shadow-orange-500/20">
        <i data-lucide="plus" class="w-4 h-4"></i> Add
      </button>
    </div>

    <!-- Filters -->
    <div class="flex gap-2 mb-4">
      <button onclick="filterTasks('all')" id="filter-all" class="px-3 py-1 rounded-lg text-xs font-bold bg-orange-500 text-black">All</button>
      <button onclick="filterTasks('active')" id="filter-active" class="px-3 py-1 rounded-lg text-xs font-bold bg-white/5 text-white/70 hover:bg-white/10">Active</button>
      <button onclick="filterTasks('completed')" id="filter-completed" class="px-3 py-1 rounded-lg text-xs font-bold bg-white/5 text-white/70 hover:bg-white/10">Completed</button>
    </div>

    <!-- Task List -->
    <div id="task-list" class="space-y-2"></div>
  </div>

  <script>
    let tasks = JSON.parse(localStorage.getItem('matrix_tasks_data') || '[]');
    let currentFilter = 'all';

    function saveAndRender() {
      localStorage.setItem('matrix_tasks_data', JSON.stringify(tasks));
      render();
    }

    function render() {
      const list = document.getElementById('task-list');
      const counter = document.getElementById('task-counter');
      list.innerHTML = '';
      
      const filtered = tasks.filter(t => {
        if (currentFilter === 'active') return !t.completed;
        if (currentFilter === 'completed') return t.completed;
        return true;
      });

      const activeCount = tasks.filter(t => !t.completed).length;
      counter.textContent = activeCount + ' ACTIVE';

      if (filtered.length === 0) {
        list.innerHTML = '<div class="text-center py-8 text-white/30 text-sm">No tasks in current filter. Add one above!</div>';
        lucide.createIcons();
        return;
      }

      filtered.forEach((task) => {
        const item = document.createElement('div');
        item.className = 'flex items-center justify-between p-3.5 bg-black/40 border border-white/5 hover:border-orange-500/30 rounded-xl transition group';
        item.innerHTML = \`
          <div class="flex items-center gap-3 flex-1">
            <input type="checkbox" \${task.completed ? 'checked' : ''} onchange="toggleTask('\${task.id}')" class="w-4 h-4 accent-orange-500 rounded cursor-pointer">
            <span class="\${task.completed ? 'line-through text-white/30' : 'text-white/90'} text-sm font-medium">\${task.title}</span>
          </div>
          <button onclick="deleteTask('\${task.id}')" class="text-white/30 hover:text-red-400 p-1 rounded-lg transition opacity-0 group-hover:opacity-100 cursor-pointer">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        \`;
        list.appendChild(item);
      });
      lucide.createIcons();
    }

    function addTask() {
      const input = document.getElementById('task-input');
      const title = input.value.trim();
      if (!title) return;
      tasks.unshift({ id: 't_' + Date.now(), title, completed: false, createdAt: Date.now() });
      input.value = '';
      saveAndRender();
    }

    function toggleTask(id) {
      const t = tasks.find(x => x.id === id);
      if (t) t.completed = !t.completed;
      saveAndRender();
    }

    function deleteTask(id) {
      tasks = tasks.filter(x => x.id !== id);
      saveAndRender();
    }

    function filterTasks(f) {
      currentFilter = f;
      ['all', 'active', 'completed'].forEach(id => {
        const b = document.getElementById('filter-' + id);
        if (id === f) {
          b.className = 'px-3 py-1 rounded-lg text-xs font-bold bg-orange-500 text-black';
        } else {
          b.className = 'px-3 py-1 rounded-lg text-xs font-bold bg-white/5 text-white/70 hover:bg-white/10';
        }
      });
      render();
    }

    document.getElementById('add-btn').addEventListener('click', addTask);
    document.getElementById('task-input').addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });

    if (tasks.length === 0) {
      tasks = [
        { id: '1', title: 'Initialize neural memory routines', completed: true, createdAt: Date.now() },
        { id: '2', title: 'Calibrate GOD\\'S EYE orbital radar', completed: false, createdAt: Date.now() },
        { id: '3', title: 'Test PowerShell file opener integration', completed: false, createdAt: Date.now() }
      ];
    }
    render();
  </script>
</body>
</html>`,
    };

    const arcadeGameApp: CreatedApp = {
      id: 'app_star_defense',
      name: 'CYPHER: Star Defense 2088',
      description: 'Retro arcade space shooter with laser weapons, enemy waves, audio synth, and high scores.',
      category: 'game',
      promptUsed: 'Build a retro 2D arcade space shooter with laser sound effects, scores, and particles',
      createdAt: Date.now() - 43200000,
      updatedAt: Date.now(),
      framework: 'html_tailwind',
      code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CYPHER: Star Defense 2088</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
  <style>
    body { background-color: #050508; color: #fff; font-family: ui-sans-serif, system-ui, sans-serif; overflow: hidden; }
    canvas { background: radial-gradient(circle at center, #0c0c1e 0%, #04040a 100%); }
  </style>
</head>
<body class="h-screen w-screen flex flex-col items-center justify-center p-4">
  <div class="w-full max-w-2xl bg-[#0e0e18] border border-cyan-500/40 rounded-2xl p-4 shadow-[0_0_40px_rgba(6,182,212,0.15)] flex flex-col items-center">
    <div class="w-full flex items-center justify-between pb-3 border-b border-white/10 mb-3">
      <div class="flex items-center gap-2">
        <span class="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
        <span class="font-mono text-sm font-bold text-cyan-400 tracking-wider">STAR DEFENSE 2088</span>
      </div>
      <div class="flex items-center gap-4 font-mono text-xs">
        <div>SCORE: <span id="score-val" class="text-yellow-400 font-bold">0</span></div>
        <div>LIVES: <span id="lives-val" class="text-rose-400 font-bold">3</span></div>
        <div>HI: <span id="hiscore-val" class="text-cyan-400">0</span></div>
      </div>
    </div>
    <div class="relative w-full aspect-[4/3] max-h-[460px] rounded-xl overflow-hidden border border-white/10">
      <canvas id="gameCanvas" width="600" height="450" class="w-full h-full block"></canvas>
      <div id="game-overlay" class="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-3 backdrop-blur-sm">
        <h2 id="overlay-title" class="text-2xl font-bold font-mono tracking-wider text-cyan-400">CYPHER DEFENDER</h2>
        <p class="text-xs text-white/60 font-mono">Use LEFT/RIGHT arrow keys or A/D to move. SPACE to fire laser.</p>
        <button id="start-btn" class="bg-cyan-500 hover:bg-cyan-400 text-black font-bold font-mono px-6 py-2.5 rounded-xl transition shadow-[0_0_20px_rgba(6,182,212,0.4)] cursor-pointer mt-2">
          ENGAGE MISSION
        </button>
      </div>
    </div>
    <div class="w-full flex justify-between items-center text-[11px] font-mono text-white/40 mt-3 px-1">
      <span>CONTROLS: [←/→] MOVE · [SPACE] FIRE LASER</span>
      <span class="text-cyan-400/80">NEURAL ARCADE ENGINE</span>
    </div>
  </div>
  <script>
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    let audioCtx = null;
    function playLaser() {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + 0.15);
      } catch(e){}
    }
    function playBoom() {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(30, audioCtx.currentTime + 0.25);
        gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.25);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + 0.25);
      } catch(e){}
    }

    let running = false;
    let score = 0;
    let lives = 3;
    let hiScore = parseInt(localStorage.getItem('cypher_sd_hi') || '0');
    document.getElementById('hiscore-val').textContent = hiScore;

    const player = { x: 280, y: 410, w: 40, h: 24, speed: 6, moveLeft: false, moveRight: false };
    let bullets = [];
    let enemies = [];
    let particles = [];
    let stars = Array.from({length: 45}, () => ({ x: Math.random() * 600, y: Math.random() * 450, s: Math.random() * 2 + 1 }));
    let enemySpawnTimer = 0;

    function resetGame() {
      score = 0; lives = 3;
      bullets = []; enemies = []; particles = [];
      player.x = 280;
      document.getElementById('score-val').textContent = score;
      document.getElementById('lives-val').textContent = lives;
    }

    function spawnEnemy() {
      const x = 30 + Math.random() * 540;
      enemies.push({ x, y: -20, w: 28, h: 20, speed: 1.5 + Math.random() * 1.5, hp: 1 });
    }

    window.addEventListener('keydown', e => {
      if (['ArrowLeft','KeyA'].includes(e.code)) player.moveLeft = true;
      if (['ArrowRight','KeyD'].includes(e.code)) player.moveRight = true;
      if (e.code === 'Space') {
        if (!running) return;
        bullets.push({ x: player.x + player.w/2 - 2, y: player.y, w: 4, h: 12, speed: 8 });
        playLaser();
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', e => {
      if (['ArrowLeft','KeyA'].includes(e.code)) player.moveLeft = false;
      if (['ArrowRight','KeyD'].includes(e.code)) player.moveRight = false;
    });

    document.getElementById('start-btn').addEventListener('click', () => {
      document.getElementById('game-overlay').style.display = 'none';
      resetGame();
      running = true;
      requestAnimationFrame(gameLoop);
    });

    function gameLoop() {
      if (!running) return;
      ctx.clearRect(0, 0, 600, 450);

      // Stars
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      stars.forEach(s => {
        s.y += s.s * 0.5;
        if (s.y > 450) s.y = 0;
        ctx.fillRect(s.x, s.y, s.s, s.s);
      });

      // Player move
      if (player.moveLeft) player.x = Math.max(10, player.x - player.speed);
      if (player.moveRight) player.x = Math.min(600 - player.w - 10, player.x + player.speed);

      // Draw player ship
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.moveTo(player.x + player.w/2, player.y);
      ctx.lineTo(player.x + player.w, player.y + player.h);
      ctx.lineTo(player.x, player.y + player.h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(player.x + player.w/2 - 2, player.y - 4, 4, 8);

      // Bullets
      ctx.fillStyle = '#facc15';
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.y -= b.speed;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        if (b.y < -10) bullets.splice(i, 1);
      }

      // Enemy spawn
      enemySpawnTimer++;
      if (enemySpawnTimer > 40) {
        spawnEnemy();
        enemySpawnTimer = 0;
      }

      // Enemies
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.y += e.speed;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(e.x + e.w/2, e.y + e.h);
        ctx.lineTo(e.x + e.w, e.y);
        ctx.lineTo(e.x, e.y);
        ctx.closePath();
        ctx.fill();

        // Check collision with bullets
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (b.x > e.x && b.x < e.x + e.w && b.y > e.y && b.y < e.y + e.h) {
            bullets.splice(j, 1);
            enemies.splice(i, 1);
            playBoom();
            score += 100;
            document.getElementById('score-val').textContent = score;
            if (score > hiScore) {
              hiScore = score;
              localStorage.setItem('cypher_sd_hi', hiScore);
              document.getElementById('hiscore-val').textContent = hiScore;
            }
            for (let p = 0; p < 8; p++) {
              particles.push({ x: e.x + e.w/2, y: e.y + e.h/2, vx: (Math.random()-0.5)*5, vy: (Math.random()-0.5)*5, life: 20 });
            }
            break;
          }
        }

        // Check collision with player
        if (e.y + e.h > player.y && e.x < player.x + player.w && e.x + e.w > player.x) {
          enemies.splice(i, 1);
          playBoom();
          lives--;
          document.getElementById('lives-val').textContent = lives;
          if (lives <= 0) {
            running = false;
            document.getElementById('overlay-title').textContent = 'MISSION FAILED';
            document.getElementById('game-overlay').style.display = 'flex';
            return;
          }
        }

        if (e.y > 460) enemies.splice(i, 1);
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.life--;
        ctx.fillStyle = 'rgba(250,204,21,' + (p.life/20) + ')';
        ctx.fillRect(p.x, p.y, 3, 3);
        if (p.life <= 0) particles.splice(i, 1);
      }

      requestAnimationFrame(gameLoop);
    }
  </script>
</body>
</html>`,
    };

    this.apps = [starterApp, arcadeGameApp];
    this.activeAppId = starterApp.id;
    this.saveApps();
  }

  private saveApps() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.apps));
      if (this.activeAppId) {
        localStorage.setItem(ACTIVE_APP_KEY, this.activeAppId);
      }
      this.notify();
    } catch (e) {
      console.warn('Failed to save created apps:', e);
    }
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (e) {
        console.warn('App builder listener error:', e);
      }
    });
  }

  public getAllApps(): CreatedApp[] {
    return [...this.apps];
  }

  public getAppById(id: string): CreatedApp | undefined {
    return this.apps.find((a) => a.id === id);
  }

  public getActiveApp(): CreatedApp | null {
    if (!this.activeAppId) return this.apps[0] || null;
    return this.apps.find((a) => a.id === this.activeAppId) || this.apps[0] || null;
  }

  public setActiveApp(id: string) {
    this.activeAppId = id;
    this.saveApps();
  }

  /**
   * Launches a synthesized app as a floating draggable window in CYPHER OS
   */
  public launchInWindow(app: CreatedApp) {
    activityLogger.log(`App Builder: Launching "${app.name}" into floating window`, 'app', 'info');
    window.dispatchEvent(
      new CustomEvent('cypher-launch-synthesized-app', {
        detail: { app },
      })
    );
  }

  /**
   * Generates a new website or app based on prompt
   */
  public async generateApp(
    prompt: string,
    type: 'app' | 'website' | 'game' | 'utility' = 'app',
    clientApiKey?: string
  ): Promise<CreatedApp> {
    activityLogger.log(`App Builder: Initiated synthesis for "${prompt}"`, 'system', 'info');

    let responseData: any = null;

    try {
      const res = await fetch('/api/builder/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, type, clientApiKey }),
      });

      if (res.ok) {
        responseData = await res.json();
      }
    } catch (err) {
      console.warn('Backend app builder fetch failed, falling back to local synthesis:', err);
    }

    if (!responseData || !responseData.code) {
      // Fallback generator
      responseData = {
        title: `App: ${prompt.slice(0, 20)}`,
        description: `Application synthesized for directive: ${prompt}`,
        category: type,
        code: `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${prompt}</title><script src="https://cdn.tailwindcss.com"></script></head><body class="bg-black text-white p-8"><div class="max-w-xl mx-auto border border-orange-500 p-6 rounded-2xl"><h1 class="text-xl font-bold mb-4">${prompt}</h1><p class="text-gray-300">Application synthesized by CYPHER offline protocol.</p></div></body></html>`,
      };
    }

    const newApp: CreatedApp = {
      id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: responseData.title || 'Generated Application',
      description: responseData.description || `Application synthesized by CYPHER for: ${prompt}`,
      category: responseData.category || type,
      code: responseData.code,
      promptUsed: prompt,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      framework: 'html_tailwind',
    };

    this.apps.unshift(newApp);
    this.activeAppId = newApp.id;
    this.saveApps();

    activityLogger.log(`App Builder: Successfully generated "${newApp.name}"`, 'app', 'success');
    return newApp;
  }

  /**
   * Refines or modifies existing app code with a new prompt
   */
  public async refineApp(appId: string, prompt: string, clientApiKey?: string): Promise<CreatedApp | null> {
    const target = this.apps.find((a) => a.id === appId);
    if (!target) return null;

    activityLogger.log(`App Builder: Modifying "${target.name}" with "${prompt}"`, 'app', 'info');

    try {
      const res = await fetch('/api/builder/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          currentCode: target.code,
          type: target.category,
          clientApiKey,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        target.code = data.code || target.code;
        target.updatedAt = Date.now();
        if (data.title && data.title !== 'Custom Application') {
          target.name = data.title;
        }
        this.saveApps();
        return target;
      }
    } catch (err) {
      console.warn('Failed to refine app:', err);
    }

    return target;
  }

  public updateAppCode(appId: string, newCode: string): boolean {
    const target = this.apps.find((a) => a.id === appId);
    if (!target) return false;
    target.code = newCode;
    target.updatedAt = Date.now();
    this.saveApps();
    return true;
  }

  public deleteApp(appId: string): boolean {
    const initialLen = this.apps.length;
    this.apps = this.apps.filter((a) => a.id !== appId);
    if (this.activeAppId === appId) {
      this.activeAppId = this.apps[0]?.id || null;
    }
    this.saveApps();
    return this.apps.length < initialLen;
  }

  public exportAsHtml(app: CreatedApp) {
    const blob = new Blob([app.code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${app.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

export const appBuilderService = new AppBuilderService();
