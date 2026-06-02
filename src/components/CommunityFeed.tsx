import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Heart, Send, Sparkles, Filter, Loader2, Info, AlertOctagon } from "lucide-react";

interface CommunityFeedProps {
  token: string | null;
  userId: string | null;
}

interface CommunityComment {
  id: string;
  name: string;
  content: string;
  timestamp: string;
}

interface CommunityPost {
  id: string;
  name: string;
  avatar: string;
  content: string;
  category: string;
  timestamp: string;
  likes: string[];
  comments: CommunityComment[];
}

export default function CommunityFeed({ token, userId }: CommunityFeedProps) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [newPostText, setNewPostText] = useState("");
  const [newPostCategory, setNewPostCategory] = useState("support");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  
  // Track open comment state maps per post
  const [commentInputs, setCommentInputs] = useState<{ [postId: string]: string }>({});
  const [activeCommentsPostId, setActiveCommentsPostId] = useState<string | null>(null);

  const categories = [
    { value: "support", label: "🤝 Supportive Circles" },
    { value: "anxiety", label: "🌪️ Study & Work Tension" },
    { value: "fatigue", label: "🔋 Fatigue & Recovery" },
    { value: "joy", label: "✨ Moments of Gratitude" },
    { value: "hope", label: "🌱 Healing & Hope" }
  ];

  const loadFeed = async () => {
    try {
      setLoading(true);
      setError("");
      
      let url = "/api/community";
      if (selectedCategory) {
        url += `?category=${selectedCategory}`;
      }

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Could not load circles feed.");
      const data = await res.json();
      setPosts(data);
    } catch (e: any) {
      setError(e.message || "Failed parsing supportive community posts.");
    } finally {
      setLoading(false);
    }
  };

  const createPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim()) return;

    try {
      setSubmitting(true);
      setError("");

      const res = await fetch("/api/community/post", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          content: newPostText,
          category: newPostCategory
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Post sharing was moderate-flagged.");
      }

      const created = await res.json();
      setPosts((prev) => [created, ...prev]);
      setNewPostText("");
    } catch (e: any) {
      setError(e.message || "Post rejected. Check community supportive directives.");
    } finally {
      setSubmitting(false);
    }
  };

  const likePost = async (postId: string) => {
    try {
      // Optimistic update
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id === postId) {
            const index = p.likes.indexOf(userId || "");
            const newLikes = [...p.likes];
            if (index > -1) {
              newLikes.splice(index, 1);
            } else {
              newLikes.push(userId || "");
            }
            return { ...p, likes: newLikes };
          }
          return p;
        })
      );

      const res = await fetch("/api/community/like", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ postId })
      });

      if (!res.ok) throw new Error();
    } catch (e) {
      // Re-load to undo if fails
      loadFeed();
    }
  };

  const postComment = async (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const txt = commentInputs[postId];
    if (!txt || !txt.trim()) return;

    try {
      const res = await fetch("/api/community/comment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ postId, content: txt })
      });

      if (!res.ok) throw new Error("Could not leave comment.");
      const updatedPost = await res.json();
      
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, comments: updatedPost.comments } : p))
      );
      
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
    } catch (err: any) {
      setError(err.message || "Unable to reply.");
    }
  };

  useEffect(() => {
    if (token) loadFeed();
  }, [token, selectedCategory]);

  return (
    <div className="space-y-6" id="community-circles-feed">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight font-display text-slate-200">Interactive Support Circles</h2>
          <p className="text-sm text-slate-400">Share struggles and support constructive reflections completely anonymously.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Quick Share Form & Filters */}
        <div className="space-y-5 lg:col-span-1">
          {/* Form */}
          <form onSubmit={createPost} className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-4">
            <h3 className="font-semibold text-slate-200 text-sm font-display flex items-center gap-1.5 select-none">
              <Sparkles className="w-4.5 h-4.5 text-indigo-400" /> Share Something Safely
            </h3>

            <div className="space-y-1">
              <textarea
                value={newPostText}
                onChange={(e) => setNewPostText(e.target.value)}
                placeholder="Share your thoughts anonymously today... (AI moderated support checks active)"
                className="w-full h-24 px-3.5 py-2.5 bg-slate-950/80 rounded-xl text-sm border border-slate-800 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 resize-none font-sans"
              />
            </div>

            <div className="grid grid-cols-1 gap-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">Select Circle tag</label>
              <select
                value={newPostCategory}
                onChange={(e) => setNewPostCategory(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-lg text-xs text-slate-350 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting || !newPostText.trim()}
              className="w-full py-2.5 text-xs font-bold uppercase tracking-wider font-display rounded-xl bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-600 hover:to-blue-600 transition text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-100" />
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" /> Post Anonymously
                </>
              )}
            </button>
          </form>

          {/* AI Moderated notification warning */}
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/60 text-slate-400 text-xs flex gap-2">
            <Info className="w-4.5 h-4.5 text-indigo-400 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Support guidelines:</strong> Offensive profiles or direct medical self-harm prompts are moderated automatically. Keep entries supportive and constructive.
            </p>
          </div>
        </div>

        {/* Right column: Main Feed timeline */}
        <div className="lg:col-span-2 space-y-4">
          {/* Quick Category filter buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none select-none">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg flex-shrink-0 transition cursor-pointer select-none ${
                selectedCategory === null
                  ? "bg-slate-200 text-slate-950"
                  : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              🌌 All Circles
            </button>
            {categories.map((c) => (
              <button
                key={c.value}
                onClick={() => setSelectedCategory(c.value)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg flex-shrink-0 transition cursor-pointer select-none ${
                  selectedCategory === c.value
                    ? "bg-slate-200 text-slate-950"
                    : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-300 text-xs whitespace-pre-wrap">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
              <p className="text-xs text-slate-500">Unveiling collective spheres...</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-slate-800 text-slate-450 select-none">
              Nobody has posted in this support circle yet. Be the first to share!
            </div>
          ) : (
            <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
              {posts.map((post) => {
                const isLiked = post.likes?.includes(userId || "");
                const commentsOpen = activeCommentsPostId === post.id;
                
                return (
                  <motion.div
                    key={post.id}
                    layoutId={`post-${post.id}`}
                    className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-4"
                    id={`community-post-${post.id}`}
                  >
                    {/* Header: User avatar and stamp */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3 select-none">
                        <span className="text-2xl" role="img" aria-label="Anonymity avatar icon">{post.avatar || "🦦"}</span>
                        <div>
                          <div className="text-sm font-bold text-slate-200 tracking-wide font-display">{post.name}</div>
                          <div className="text-[10px] text-slate-500 font-medium">Shared {new Date(post.timestamp).toLocaleDateString()}</div>
                        </div>
                      </div>
                      
                      {/* Tag label */}
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-semibold text-indigo-300 font-sans tracking-wide uppercase select-none">
                        {post.category}
                      </span>
                    </div>

                    {/* Content text */}
                    <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line font-sans pt-1">
                      {post.content}
                    </p>

                    {/* Foot action counters */}
                    <div className="flex items-center space-x-4 border-t border-slate-800/40 pt-3 select-none">
                      <button
                        onClick={() => likePost(post.id)}
                        className={`flex items-center space-x-1.5 text-xs font-bold transition cursor-pointer ${
                          isLiked ? "text-rose-400 scale-102" : "text-slate-400 hover:text-rose-400"
                        }`}
                        aria-label="Heart post button"
                      >
                        <Heart className={`w-4 h-4 ${isLiked ? "fill-rose-500" : ""}`} />
                        <span>{post.likes?.length || 0}</span>
                      </button>

                      <button
                        onClick={() => setActiveCommentsPostId(commentsOpen ? null : post.id)}
                        className={`flex items-center space-x-1.5 text-xs font-semibold cursor-pointer ${
                          commentsOpen ? "text-indigo-400" : "text-slate-400 hover:text-indigo-400"
                        }`}
                        aria-label="Toggle replies list"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>{post.comments?.length || 0} Responses</span>
                      </button>
                    </div>

                    {/* Expandable replies list */}
                    {commentsOpen && (
                      <div className="space-y-3.5 border-t border-slate-800/60 pt-4 bg-slate-950/20 rounded-xl p-3">
                        <h4 className="text-[10px] font-black tracking-widest text-slate-500 mb-1">REPLY MATRIX</h4>

                        {post.comments && post.comments.length > 0 && (
                          <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                            {post.comments.map((comm) => (
                              <div key={comm.id} className="p-3 rounded-lg bg-slate-900/30 border border-slate-850 text-xs space-y-1">
                                <div className="flex items-center justify-between text-[10px] text-indigo-400 font-bold select-none">
                                  <span>{comm.name}</span>
                                  <span className="text-slate-500 font-mono font-medium">{new Date(comm.timestamp).toLocaleDateString()}</span>
                                </div>
                                <p className="text-slate-300 leading-relaxed font-sans">{comm.content}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Leave a reply form */}
                        <form onSubmit={(e) => postComment(post.id, e)} className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Type a compassionate, constructive reply..."
                            value={commentInputs[post.id] || ""}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            className="flex-1 px-3 py-1.5 text-xs bg-slate-950/80 border border-slate-800 focus:outline-none focus:border-indigo-500 rounded-lg text-slate-200 placeholder:text-slate-500"
                          />
                          <button
                            type="submit"
                            disabled={!commentInputs[post.id]?.trim()}
                            className="p-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-500/20 text-indigo-300 cursor-pointer disabled:opacity-40"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
