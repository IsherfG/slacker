"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Hash, Plus, X } from "lucide-react";

type Channel = {
  id: number;
  slug: string;
};

interface SidebarProps {
  activeChannelId: number;
  onChannelSelect: (id: number) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  activeChannelId,
  onChannelSelect,
  isOpen,
  onClose,
}: SidebarProps) {
  const [channels, setChannels] = useState<Channel[]>([]);

  useEffect(() => {
    const fetchChannels = async () => {
      const { data } = await supabase
        .from("channels")
        .select("*")
        .order("slug");
      if (data) setChannels(data);
    };
    fetchChannels();
  }, []);

  const createChannel = async () => {
    const name = prompt("Channel name?");
    if (!name) return;
    const slug = name.toLowerCase().replace(/\s+/g, "-");

    const { data } = await supabase
      .from("channels")
      .insert({ slug })
      .select()
      .single();
    if (data) setChannels([...channels, data]);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <div
        className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 border-r border-gray-800 transform transition-transform duration-200 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        md:relative md:translate-x-0 
      `}
      >
        <div className="p-4 font-bold text-xl border-b border-gray-800 tracking-wider flex justify-between items-center">
          <span>SLACKER</span>

          <button onClick={onClose} className="md:hidden text-gray-400">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <div className="mb-2 px-2 text-xs font-semibold text-gray-500 uppercase flex justify-between items-center">
            <span>Channels</span>
            <button onClick={createChannel} className="hover:text-white">
              <Plus size={14} />
            </button>
          </div>

          {channels.map((channel) => (
            <button
              key={channel.id}
              onClick={() => {
                onChannelSelect(channel.id);
                onClose();
              }}
              className={`w-full flex items-center gap-2 px-2 py-2 rounded mb-1 text-sm ${
                activeChannelId === channel.id
                  ? "bg-blue-700 text-white font-medium"
                  : "text-gray-400 hover:bg-gray-800 hover:text-gray-100"
              }`}
            >
              <Hash size={16} />
              {channel.slug}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
