"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabaseClient";
import { User } from "@supabase/supabase-js";
import { Menu, Send, LogOut, Hash } from "lucide-react";

import { useChat } from "@/hooks/useChat";
import Sidebar from "@/components/Sidebar";
import Auth from "@/components/Auth";
import MessageContent from "@/components/MessageContent";

export default function ChatPage() {
  const [user, setUser] = useState<User | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<number>(1);
  const [activeChannelName, setActiveChannelName] = useState<string>("general");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [newMessage, setNewMessage] = useState("");

  const { messages, sendMessage, sendTyping, typingUsers } = useChat(
    activeChannelId,
    user
  );

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const fetchChannelName = async () => {
      const { data } = await supabase
        .from("channels")
        .select("slug")
        .eq("id", activeChannelId)
        .single();

      if (data) setActiveChannelName(data.slug);
    };
    fetchChannelName();
  }, [activeChannelId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    const displayName = user.email?.split("@")[0] || "Anonymous";

    await sendMessage(newMessage, user.id, displayName);
    setNewMessage("");
  };

  if (!user) return <Auth />;

  return (
    <div className="flex h-screen bg-gray-900 text-white overflow-hidden font-sans">
      <Sidebar
        activeChannelId={activeChannelId}
        onChannelSelect={(id) => {
          setActiveChannelId(id);
          setIsSidebarOpen(false);
        }}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        <header className="px-6 py-4 border-b border-gray-800 bg-gray-900 flex justify-between items-center z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 hover:bg-gray-800 rounded-lg text-gray-400"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <Hash size={20} className="text-gray-500" />
              <span className="font-bold text-lg tracking-tight">
                {activeChannelName}
              </span>
            </div>
          </div>

          <button
            onClick={() => supabase.auth.signOut()}
            className="flex items-center gap-2 text-xs font-medium text-gray-400 hover:text-red-400 transition-colors"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 bg-gray-900 scroll-smooth">
          {messages.map((msg, index) => {
            const isMe = msg.user_id === user.id;
            const isSequence =
              index > 0 && messages[index - 1].user_id === msg.user_id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isMe ? "items-end" : "items-start"
                } animate-in fade-in slide-in-from-bottom-2 duration-300`}
              >
                {!isMe && !isSequence && (
                  <span className="text-xs text-gray-500 mb-1 ml-1 font-medium">
                    @{msg.author_name || "unknown"}
                  </span>
                )}

                <div
                  className={`
                  max-w-[90%] md:max-w-3xl px-4 py-3 shadow-sm text-sm md:text-base
                  ${
                    isMe
                      ? "bg-blue-600 text-white rounded-2xl rounded-tr-sm"
                      : "bg-gray-800 text-gray-200 rounded-2xl rounded-tl-sm"
                  }
                `}
                >
                  <MessageContent content={msg.content || ""} />
                </div>

                <span
                  className={`
                    text-[10px] text-gray-600 mt-1 px-1 transition-opacity duration-200
                    ${isMe ? "text-right" : "text-left"}
                `}
                >
                  {new Date(msg.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            );
          })}

          <div ref={messagesEndRef} />
        </div>

        <div className="bg-gray-900 p-4 md:px-6 md:pb-6">
          <div className="h-6 min-h-[1.5rem] px-2 mb-1">
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-gray-400 animate-pulse">
                <span className="font-bold text-blue-400">
                  {typingUsers.join(", ")}
                </span>
                is typing...
              </div>
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="relative flex items-end gap-2 bg-gray-800 p-2 rounded-xl border border-gray-700 focus-within:border-gray-600 transition-colors"
          >
            <input
              className="flex-1 bg-transparent text-white p-3 min-h-[44px] max-h-32 focus:outline-none placeholder-gray-500"
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                sendTyping();
              }}
              placeholder={`Message #${activeChannelName}`}
            />

            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 text-white p-2 rounded-lg transition-all"
            >
              <Send size={18} />
            </button>
          </form>

          <div className="text-center mt-3 text-[10px] text-gray-600 select-none">
            **bold**, *italics*, and `code` supported
          </div>
        </div>
      </div>
    </div>
  );
}
