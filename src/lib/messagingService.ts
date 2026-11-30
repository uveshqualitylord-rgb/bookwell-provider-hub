'use client';

import { createClient } from '@/lib/supabase/client';

export interface ChatPerson {
  id: string;
  fullName: string;
  avatarUrl: string;
  role: string;
}

export interface ChatConversation {
  id: string;
  kind: 'direct' | 'complaint';
  subject: string;
  userA: string;
  userB: string;
  adminThread: boolean;
  lastMessageAt: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export const mapConversation = (r: any): ChatConversation => ({
  id: r.id,
  kind: r.kind,
  subject: r.subject ?? '',
  userA: r.user_a,
  userB: r.user_b,
  adminThread: !!r.admin_thread,
  lastMessageAt: r.last_message_at,
  createdAt: r.created_at,
});

export const mapMessage = (r: any): ChatMessage => ({
  id: r.id,
  conversationId: r.conversation_id,
  senderId: r.sender_id,
  body: r.body,
  readAt: r.read_at ?? null,
  createdAt: r.created_at,
});

export const messagingService = {
  async listConversations(): Promise<ChatConversation[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .order('last_message_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapConversation);
  },

  async listMessages(conversationId: string): Promise<ChatMessage[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapMessage);
  },

  async listLatestMessages(conversationIds: string[]): Promise<ChatMessage[]> {
    if (conversationIds.length === 0) return [];
    const supabase = createClient();
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .in('conversation_id', conversationIds)
      .order('created_at', { ascending: false })
      .limit(300);
    if (error) throw error;
    return (data ?? []).map(mapMessage);
  },

  async getParticipants(conversationId: string): Promise<ChatPerson[]> {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('conversation_participants', { p_conversation_id: conversationId });
    if (error) throw error;
    return ((data as any[]) ?? []).map((p) => ({
      id: p.id,
      fullName: p.full_name || 'BookNest user',
      avatarUrl: p.avatar_url || '',
      role: p.role,
    }));
  },

  async sendMessage(conversationId: string, senderId: string, body: string): Promise<ChatMessage> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('messages')
      .insert({ conversation_id: conversationId, sender_id: senderId, body: body.trim() })
      .select()
      .single();
    if (error) throw error;
    return mapMessage(data);
  },

  async markRead(conversationId: string, myId: string): Promise<void> {
    const supabase = createClient();
    await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .neq('sender_id', myId)
      .is('read_at', null);
  },

  async startConversation(
    otherUserId: string,
    kind: 'direct' | 'complaint' = 'direct',
    subject = ''
  ): Promise<{ ok: boolean; conversationId?: string; reason?: string }> {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('start_conversation', {
      p_other_user_id: otherUserId,
      p_kind: kind,
      p_subject: subject,
    });
    if (error) return { ok: false, reason: error.message };
    const res = data as any;
    if (!res?.ok) return { ok: false, reason: res?.reason ?? 'not_allowed' };
    return { ok: true, conversationId: res.conversation_id };
  },

  async getAdminContact(): Promise<ChatPerson | null> {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('list_admin_contacts');
    if (error) throw error;
    const row = ((data as any[]) ?? [])[0];
    if (!row) return null;
    return { id: row.id, fullName: row.full_name || 'BookNest Support', avatarUrl: row.avatar_url || '', role: 'admin' };
  },
};
