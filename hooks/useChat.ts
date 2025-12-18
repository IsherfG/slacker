import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabaseClient'

type Message = {
    id: number
    content: string
    created_at: string
    user_id: string
    author_name?: string
}

export const useChat = (channelId: number, user: any) => {
    const [messages, setMessages] = useState<Message[]>([])
    const [typingUsers, setTypingUsers] = useState<string[]>([])
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

    useEffect(() => {

        const fetchMessages = async () => {
            const { data } = await supabase
                .from('messages')
                .select('*')
                .eq('channel_id', channelId)
                .order('created_at', { ascending: true })

            if (data) setMessages(data)
        }
        fetchMessages()


        const channel = supabase.channel(`chat_room:${channelId}`)

        channel

            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `channel_id=eq.${channelId}` }, (payload) => {
                setMessages((prev) => [...prev, payload.new as Message])
            })

            .on('broadcast', { event: 'typing' }, (payload) => {
                const userMap = payload.payload


                setTypingUsers((prev) => {
                    if (!prev.includes(userMap.user)) return [...prev, userMap.user]
                    return prev
                })


                setTimeout(() => {
                    setTypingUsers((prev) => prev.filter(u => u !== userMap.user))
                }, 3000)
            })
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [channelId])


    const sendMessage = async (text: string, userId: string, authorName: string) => {
        await supabase.from('messages').insert({ content: text, channel_id: channelId, user_id: userId, author_name: authorName })
    }


    const sendTyping = async () => {
        if (!user) return
        const channel = supabase.channel(`chat_room:${channelId}`)



        await channel.send({
            type: 'broadcast',
            event: 'typing',
            payload: { user: user.email?.split('@')[0] || 'Anonymous' }
        })
    }

    return { messages, sendMessage, sendTyping, typingUsers }
}