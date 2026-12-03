/**
 * @file knowledge_view.tsx
 * @description Teachable Knowledge Core & Protocols Manager for CYPHER.
 */

import React, { useEffect, useState } from 'react';
import { KnowledgeItem, knowledgeService } from '../services/knowledge_service';
import { Plus, Trash2, BookOpen, Terminal, Sparkles, Search, CheckCircle, ShieldAlert, Play } from 'lucide-react';

interface KnowledgeViewProps {
  onExecuteCommand?: (cmd: string) => void;
}

export const KnowledgeView: React.FC<KnowledgeViewProps> = ({ onExecuteCommand }) => {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'fact' | 'protocol' | 'shortcut' | 'preference'>('all');
  
  // New entry form state
  const [isAdding, setIsAdding] = useState(false);
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'fact' | 'protocol' | 'shortcut' | 'preference'>('fact');
  const [actionDirective, setActionDirective] = useState('');

  useEffect(() => {
    setItems(knowledgeService.getAll());
    const unsub = knowledgeService.subscribe(() => {
      setItems(knowledgeService.getAll());
    });
    return unsub;
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !content.trim()) return;

    knowledgeService.add(topic, content, category, actionDirective || undefined, 'user_ui');
    setTopic('');
    setContent('');
    setActionDirective('');
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    knowledgeService.remove(id);
  };

  const filteredItems = items.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch =
      item.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-[#030303] text-white p-4 md:p-6 overflow-y-auto space-y-4 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#FF6321]/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FF6321]" />
            <h2 className="text-lg md:text-xl font-bold font-mono tracking-wider text-white">
              TEACHABLE KNOWLEDGE CORE
            </h2>
          </div>
          <p className="text-xs text-white/50 font-mono mt-1">
            Teach CYPHER custom knowledge, tactical protocols, facts, and website shortcuts.
          </p>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          className="px-3.5 py-1.5 rounded-xl bg-[#0A0A0A] hover:bg-[#FF6321] text-[#FF6321] hover:text-black border border-[#FF6321]/40 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdding ? 'CANCEL' : 'TEACH NEW KNOWLEDGE'}</span>
        </button>
      </div>

      {/* Adding Form */}
      {isAdding && (
        <form
          onSubmit={handleAdd}
          className="p-4 rounded-xl bg-[#0A0A0A] border border-[#FF6321]/40 shadow-[0_0_20px_rgba(255,99,33,0.1)] space-y-3"
        >
          <div className="text-xs font-mono font-bold text-[#FF6321] uppercase tracking-wider">
            TEACH NEW MEMORY OR PROTOCOL
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono text-white/50 uppercase mb-1">
                Topic / Protocol Name
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Protocol Mark 50 or Project X"
                className="w-full bg-black border border-[#FF6321]/30 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#FF6321] font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-white/50 uppercase mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full bg-black border border-[#FF6321]/30 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF6321] font-mono"
              >
                <option value="fact">Fact / Knowledge</option>
                <option value="protocol">Tactical Protocol</option>
                <option value="shortcut">Website Shortcut</option>
                <option value="preference">Personal Preference</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-white/50 uppercase mb-1">
                Optional URL / Action Directive
              </label>
              <input
                type="text"
                value={actionDirective}
                onChange={(e) => setActionDirective(e.target.value)}
                placeholder="e.g. https://github.com or action"
                className="w-full bg-black border border-[#FF6321]/30 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#FF6321] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-white/50 uppercase mb-1">
              Content / Instructions
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Provide exact facts, details, or protocol responses..."
              rows={2}
              className="w-full bg-black border border-[#FF6321]/30 rounded-lg p-2 text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#FF6321] font-mono"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-[#FF6321] text-black font-mono font-bold text-xs uppercase tracking-wider hover:bg-[#ff7738] transition-all shadow-[0_0_10px_#FF6321]"
            >
              SAVE TO MEMORY
            </button>
          </div>
        </form>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[#0A0A0A] border border-[#FF6321]/20 rounded-xl px-3 py-1.5 w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-[#FF6321]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search learned archives..."
            className="bg-transparent text-xs text-white placeholder-white/30 focus:outline-none font-mono w-full"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {(['all', 'fact', 'protocol', 'shortcut', 'preference'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase tracking-wider transition-all shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#FF6321] text-black font-bold shadow-[0_0_8px_#FF6321]'
                  : 'bg-[#0A0A0A] text-white/50 border border-white/10 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Voice Learning Tip Box */}
      <div className="p-3 rounded-xl bg-[#0A0A0A]/70 border border-[#FF6321]/15 text-[11px] font-mono text-white/70 flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-[#FF6321] shrink-0 mt-0.5" />
        <div>
          <span className="text-[#FF6321] font-bold">Voice Learning:</span> You can also teach CYPHER naturally via speech or text anytime:
          <span className="text-white/90 italic ml-1">
            "Cypher, remember that my favorite movie is Interstellar", "Cypher, teach protocol Red Alert: close all browsers", "Cypher, my portfolio website is https://..."
          </span>
        </div>
      </div>

      {/* Knowledge Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="p-3.5 rounded-xl bg-[#0A0A0A] border border-[#FF6321]/20 hover:border-[#FF6321]/50 transition-all space-y-2 relative group shadow-[0_0_15px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase font-bold ${
                    item.category === 'protocol'
                      ? 'bg-[#FF6321]/20 text-[#FF6321] border border-[#FF6321]/40'
                      : item.category === 'shortcut'
                      ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                      : 'bg-white/10 text-white/70'
                  }`}
                >
                  {item.category}
                </span>
                <h3 className="font-mono font-bold text-xs text-white">{item.topic}</h3>
              </div>

              <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                {item.category === 'protocol' && onExecuteCommand && (
                  <button
                    onClick={() => onExecuteCommand(item.topic)}
                    className="p-1 rounded bg-[#FF6321]/20 hover:bg-[#FF6321] text-[#FF6321] hover:text-black transition-all"
                    title="Execute Protocol"
                  >
                    <Play className="w-3 h-3" />
                  </button>
                )}
                {item.source !== 'system_default' && (
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1 rounded bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white transition-all"
                    title="Delete Memory"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs text-white/80 font-mono leading-relaxed">{item.content}</p>

            {item.actionDirective && (
              <div className="text-[10px] font-mono text-[#FF6321]/80 bg-black/40 px-2 py-1 rounded border border-[#FF6321]/15 truncate">
                Directive: {item.actionDirective}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
