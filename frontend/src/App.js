import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Camera, Upload, Search, Filter, AlertTriangle, CheckCircle2,
  Clock, Trash2, ChevronDown, X, Zap, Shield, BarChart3,
  ImageIcon, MapPin, Loader2, RefreshCw, Eye
} from 'lucide-react';
import { analyzePhoto, getPunchItems, updatePunchItem, deletePunchItem, getStats } from './api';

/* ════════════════════════════════════════════════════════════
   SEVERITY & CATEGORY CONFIG
   ════════════════════════════════════════════════════════════ */

const SEVERITY_CONFIG = {
  Low: { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' },
  Medium: { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
  High: { bg: '#fee2e2', text: '#dc2626', border: '#fca5a5' },
  Critical: { bg: '#fecaca', text: '#991b1b', border: '#f87171' },
};

const CATEGORY_COLORS = {
  Electrical: '#8b5cf6',
  Plumbing: '#06b6d4',
  HVAC: '#f97316',
  Drywall: '#6b7280',
  Painting: '#ec4899',
  Flooring: '#84cc16',
  FFE: '#2563eb',
  Structural: '#dc2626',
  Roofing: '#a855f7',
  'Doors/Windows': '#14b8a6',
  Safety: '#ef4444',
  Cleanup: '#78716c',
  Other: '#94a3b8',
};

const STATUS_OPTIONS = ['Open', 'In Progress', 'Resolved', 'Verified'];

/* ════════════════════════════════════════════════════════════
   BADGE COMPONENTS
   ════════════════════════════════════════════════════════════ */

function SeverityBadge({ severity }) {
  const config = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.Medium;
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 20,
      fontSize: 12, fontWeight: 600, letterSpacing: 0.3,
      background: config.bg, color: config.text, border: `1px solid ${config.border}`,
    }}>
      {severity}
    </span>
  );
}

function CategoryBadge({ category }) {
  const color = CATEGORY_COLORS[category] || '#94a3b8';
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 20,
      fontSize: 12, fontWeight: 500,
      background: `${color}18`, color, border: `1px solid ${color}30`,
    }}>
      {category}
    </span>
  );
}

/* ════════════════════════════════════════════════════════════
   STAT CARD
   ════════════════════════════════════════════════════════════ */

function StatCard({ icon: Icon, label, value, color, delay = 0 }) {
  return (
    <div className="slide-up" style={{
      background: '#fff', borderRadius: 'var(--radius)', padding: '20px 24px',
      boxShadow: 'var(--shadow)', border: '1px solid var(--border)',
      animationDelay: `${delay}ms`, display: 'flex', alignItems: 'center', gap: 16,
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: 10, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        background: `${color}14`, color,
      }}>
        <Icon size={22} />
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--text)', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   UPLOAD ZONE
   ════════════════════════════════════════════════════════════ */

function UploadZone({ onAnalyze, isAnalyzing }) {
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState(null);
  const [location, setLocation] = useState('');
  const fileInputRef = useRef(null);

  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const handleSubmit = () => {
    if (preview) {
      onAnalyze(preview, location);
      setPreview(null);
      setLocation('');
    }
  };

  return (
    <div className="slide-up" style={{
      background: '#fff', borderRadius: 'var(--radius)', overflow: 'hidden',
      boxShadow: 'var(--shadow)', border: '1px solid var(--border)',
    }}>
      {/* Header bar matching proficientpro dark style */}
      <div style={{
        background: 'var(--header-bg)', padding: '14px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
          <Camera size={18} />
          <span style={{ fontWeight: 600, fontSize: 15 }}>Upload Construction Photo</span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b' }} />
          <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#10b981' }} />
          <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#3b82f6' }} />
        </div>
      </div>

      <div style={{ padding: 24 }}>
        {!preview ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: `2px dashed ${dragActive ? 'var(--primary)' : '#cbd5e1'}`,
              borderRadius: 'var(--radius)', padding: '48px 24px',
              textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s',
              background: dragActive ? '#eff6ff' : '#fafbfc',
            }}
          >
            <Upload size={40} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>
              Drop your construction photo here
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              or click to browse — supports JPG, PNG, WebP
            </p>
            <input
              ref={fileInputRef} type="file" accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => handleFile(e.target.files[0])}
            />
          </div>
        ) : (
          <div>
            <div style={{
              position: 'relative', borderRadius: 'var(--radius-sm)',
              overflow: 'hidden', marginBottom: 16,
            }}>
              <img src={preview} alt="Preview" style={{
                width: '100%', maxHeight: 300, objectFit: 'cover',
                borderRadius: 'var(--radius-sm)',
              }} />
              <button onClick={() => setPreview(null)} style={{
                position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.6)',
                border: 'none', borderRadius: '50%', width: 32, height: 32,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: '#fff',
              }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <MapPin size={16} style={{
                  position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }} />
                <input
                  type="text" placeholder="Location (e.g., Office A, East Wall)"
                  value={location} onChange={(e) => setLocation(e.target.value)}
                  style={{
                    width: '100%', padding: '10px 12px 10px 36px', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)', fontSize: 14,
                    fontFamily: 'inherit', outline: 'none',
                  }}
                />
              </div>
            </div>

            <button onClick={handleSubmit} disabled={isAnalyzing} style={{
              width: '100%', padding: '12px 24px', border: 'none',
              borderRadius: 'var(--radius-sm)', fontSize: 15, fontWeight: 600,
              fontFamily: 'inherit', cursor: isAnalyzing ? 'not-allowed' : 'pointer',
              background: isAnalyzing ? '#94a3b8' : 'var(--primary)',
              color: '#fff', display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: 8, transition: 'background 0.2s',
            }}>
              {isAnalyzing ? (
                <>
                  <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Analyze Photo with AI
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   PUNCH ITEM CARD  (matches screenshot style)
   ════════════════════════════════════════════════════════════ */

function PunchItemCard({ item, onStatusChange, onDelete, delay = 0 }) {
  const [showActions, setShowActions] = useState(false);

  return (
    <div className="fade-in" style={{
      display: 'flex', gap: 16, padding: '18px 20px',
      borderBottom: '1px solid var(--border-light)',
      animationDelay: `${delay}ms`, transition: 'background 0.15s',
      position: 'relative',
    }}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Thumbnail */}
      <div style={{
        width: 80, height: 64, borderRadius: 'var(--radius-sm)',
        overflow: 'hidden', flexShrink: 0, background: '#f1f5f9',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {item.image_base64 ? (
          <img src={item.image_base64} alt="" style={{
            width: '100%', height: '100%', objectFit: 'cover',
          }} />
        ) : (
          <ImageIcon size={24} style={{ color: '#cbd5e1' }} />
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>
            {item.title}
          </span>
          <span style={{
            fontSize: 12, fontWeight: 600, color: 'var(--text-muted)',
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            #{String(item.item_number).padStart(2, '0')}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
          <CategoryBadge category={item.category} />
          <SeverityBadge severity={item.severity} />
          {item.status !== 'Open' && (
            <span style={{
              display: 'inline-block', padding: '2px 10px', borderRadius: 20,
              fontSize: 12, fontWeight: 500,
              background: item.status === 'Resolved' ? '#dcfce7' : '#e0f2fe',
              color: item.status === 'Resolved' ? '#166534' : '#0369a1',
            }}>
              {item.status}
            </span>
          )}
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
          {item.description} — <span style={{ fontStyle: 'italic' }}>{item.location}</span>
        </p>
      </div>

      {/* Hover Actions */}
      {showActions && (
        <div style={{
          position: 'absolute', right: 16, top: 16,
          display: 'flex', gap: 4,
        }}>
          <select
            value={item.status}
            onChange={(e) => onStatusChange(item.id, e.target.value)}
            style={{
              padding: '4px 8px', fontSize: 12, border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', background: '#fff',
              fontFamily: 'inherit', cursor: 'pointer',
            }}
          >
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={() => onDelete(item.id)} style={{
            padding: '4px 8px', border: '1px solid #fca5a5', borderRadius: 'var(--radius-sm)',
            background: '#fef2f2', cursor: 'pointer', display: 'flex',
            alignItems: 'center', color: '#dc2626',
          }}>
            <Trash2 size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   MAIN APP
   ════════════════════════════════════════════════════════════ */

export default function App() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [filterSeverity, setFilterSeverity] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState(null);

  const fetchItems = useCallback(async () => {
    try {
      const filters = {};
      if (filterSeverity) filters.severity = filterSeverity;
      if (filterCategory) filters.category = filterCategory;
      const data = await getPunchItems(filters);
      setItems(data.items);
    } catch (err) {
      console.error('Failed to fetch items:', err);
    }
  }, [filterSeverity, filterCategory]);

  const fetchStats = useCallback(async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  }, []);

  useEffect(() => { fetchItems(); fetchStats(); }, [fetchItems, fetchStats]);

  const handleAnalyze = async (imageBase64, location) => {
    setIsAnalyzing(true);
    setError(null);
    setAnalysisResult(null);
    try {
      const result = await analyzePhoto(imageBase64, location || 'Not specified');
      setAnalysisResult(result);
      // Use items + stats from the single analyze response (no extra API calls)
      if (result.all_items) setItems(result.all_items);
      if (result.stats) setStats(result.stats);
    } catch (err) {
      console.error('Analysis failed:', err);
      setError(err.response?.data?.detail || 'Analysis failed. Check your API key and try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleStatusChange = async (itemId, newStatus) => {
    try {
      await updatePunchItem(itemId, { status: newStatus });
      await fetchItems();
      await fetchStats();
    } catch (err) {
      console.error('Update failed:', err);
    }
  };

  const handleDelete = async (itemId) => {
    try {
      await deletePunchItem(itemId);
      await fetchItems();
      await fetchStats();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const filteredItems = items.filter(item =>
    !searchQuery || item.title.toLowerCase().includes(searchQuery.toLowerCase())
    || item.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* ─── TOP NAV ─── */}
      <header style={{
        background: 'var(--header-bg)', padding: '0 32px', height: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Shield size={24} style={{ color: '#3b82f6' }} />
          <span style={{
            fontSize: 20, fontWeight: 700, color: '#fff', letterSpacing: -0.5,
          }}>
            Proficient<span style={{ color: '#60a5fa' }}>&nbsp; Pro</span>
          </span>
        </div>
        <span style={{ fontSize: 13, color: '#94a3b8' }}>
          AI Quality Intelligence for Construction
        </span>
      </header>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 24px' }}>

        {/* ─── STATS ROW ─── */}
        {stats && (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16, marginBottom: 28,
          }}>
            <StatCard icon={BarChart3} label="Total Items" value={stats.total} color="#2563eb" delay={0} />
            <StatCard icon={AlertTriangle} label="Open" value={stats.open} color="#f59e0b" delay={50} />
            <StatCard icon={Clock} label="In Progress" value={stats.in_progress} color="#8b5cf6" delay={100} />
            <StatCard icon={CheckCircle2} label="Resolved" value={stats.resolved} color="#10b981" delay={150} />
          </div>
        )}

        <div style={{
          display: 'grid', gridTemplateColumns: '400px 1fr', gap: 24,
          alignItems: 'start',
        }}>
          {/* ─── LEFT: Upload + Analysis Result ─── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <UploadZone onAnalyze={handleAnalyze} isAnalyzing={isAnalyzing} />

            {error && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 'var(--radius)',
                padding: 16, color: '#dc2626', fontSize: 14,
              }}>
                <strong>Error:</strong> {error}
              </div>
            )}

            {analysisResult && (
              <div className="slide-up" style={{
                background: '#fff', borderRadius: 'var(--radius)',
                boxShadow: 'var(--shadow)', border: '1px solid var(--border)',
                overflow: 'hidden',
              }}>
                <div style={{
                  background: '#ecfdf5', padding: '12px 20px',
                  borderBottom: '1px solid #a7f3d0',
                  display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <CheckCircle2 size={18} style={{ color: '#059669' }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#065f46' }}>
                    {analysisResult.items.length} issue{analysisResult.items.length !== 1 ? 's' : ''} detected
                  </span>
                </div>
                <div style={{ padding: '12px 20px' }}>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {analysisResult.analysis_summary}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ─── RIGHT: Punch List ─── */}
          <div style={{
            background: '#fff', borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow)', border: '1px solid var(--border)',
            overflow: 'hidden',
          }}>
            {/* Header matching screenshot style */}
            <div style={{
              background: 'var(--header-bg)', padding: '14px 24px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
                <Camera size={18} />
                <span style={{ fontWeight: 600, fontSize: 15 }}>AI-Generated Punch Items</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b' }} />
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#10b981' }} />
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#3b82f6' }} />
              </div>
            </div>

            {/* Filters */}
            <div style={{
              padding: '12px 20px', borderBottom: '1px solid var(--border)',
              display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center',
            }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
                <Search size={15} style={{
                  position: 'absolute', left: 10, top: '50%',
                  transform: 'translateY(-50%)', color: 'var(--text-muted)',
                }} />
                <input
                  type="text" placeholder="Search items..."
                  value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%', padding: '8px 10px 8px 32px', fontSize: 13,
                    border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                    fontFamily: 'inherit', outline: 'none',
                  }}
                />
              </div>
              <select value={filterSeverity} onChange={(e) => setFilterSeverity(e.target.value)}
                style={{
                  padding: '8px 12px', fontSize: 13, border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)', background: '#fff',
                  fontFamily: 'inherit', cursor: 'pointer',
                }}>
                <option value="">All Severities</option>
                {Object.keys(SEVERITY_CONFIG).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}
                style={{
                  padding: '8px 12px', fontSize: 13, border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)', background: '#fff',
                  fontFamily: 'inherit', cursor: 'pointer',
                }}>
                <option value="">All Categories</option>
                {Object.keys(CATEGORY_COLORS).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <button onClick={() => { fetchItems(); fetchStats(); }} style={{
                padding: '8px 12px', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)', background: '#fff',
                cursor: 'pointer', display: 'flex', alignItems: 'center',
                color: 'var(--text-secondary)',
              }}>
                <RefreshCw size={14} />
              </button>
            </div>

            {/* Item List */}
            <div style={{ maxHeight: 600, overflowY: 'auto' }}>
              {filteredItems.length === 0 ? (
                <div style={{
                  padding: '60px 24px', textAlign: 'center',
                  color: 'var(--text-muted)',
                }}>
                  <ImageIcon size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
                  <p style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>No punch items yet</p>
                  <p style={{ fontSize: 13 }}>Upload a construction photo to get started</p>
                </div>
              ) : (
                filteredItems.map((item, i) => (
                  <PunchItemCard
                    key={item.id} item={item}
                    onStatusChange={handleStatusChange}
                    onDelete={handleDelete}
                    delay={i * 40}
                  />
                ))
              )}
            </div>

            {/* Footer */}
            {filteredItems.length > 0 && (
              <div style={{
                padding: '10px 20px', borderTop: '1px solid var(--border)',
                fontSize: 12, color: 'var(--text-muted)',
                display: 'flex', justifyContent: 'space-between',
              }}>
                <span>Showing {filteredItems.length} of {items.length} items</span>
                <span>Powered by AI Vision Analysis</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}