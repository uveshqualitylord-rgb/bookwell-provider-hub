'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { MessageCircle, Send, ShieldAlert, ArrowLeft, Headset } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import AppImage from '@/components/ui/AppImage';
import Modal from '@/components/ui/Modal';
import noImageAsset from '@/assets/no_image.png.asset.json';
import {
  messagingService,
  mapConversation,
  mapMessage,
  type ChatConversation,
  type ChatMessage,
  type ChatPerson,
} from '@/lib/messagingService';

interface MessagesPanelProps {
  role: 'customer' | 'provider' | 'admin';
}

const FALLBACK_AVATAR = noImageAsset.url;

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
}

export default function MessagesPanel({ role }: MessagesPanelProps) {
  const { user, profile } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedId = searchParams?.get('c') ?? null;

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [people, setPeople] = useState<Record<string, ChatPerson>>({});
  const [latest, setLatest] = useState<Record<string, ChatMessage>>({});
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [activeId, setActiveId] = useState<string | null>(requestedId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [complaintSubject, setComplaintSubject] = useState('');
  const [adminContact, setAdminContact] = useState<ChatPerson | null>(null);
  const [mobileThread, setMobileThread] = useState(!!requestedId);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const myId: string | undefined = profile?.id ?? user?.id;

  const loadPeople = useCallback(
    async (convs: ChatConversation[]) => {
      const missing = convs.filter((c) => {
        const other = c.userA === myId ? c.userB : c.userA;
        return !people[other];
      });
      if (missing.length === 0) return;
      const results = await Promise.all(
        missing.map((c) => messagingService.getParticipants(c.id).catch(() => [] as ChatPerson[]))
      );
      setPeople((prev) => {
        const next = { ...prev };
        results.flat().forEach((p) => {
          next[p.id] = p;
        });
        return next;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [myId]
  );

  const refreshList = useCallback(async () => {
    try {
      const convs = await messagingService.listConversations();
      setConversations(convs);
      const msgs = await messagingService.listLatestMessages(convs.map((c) => c.id));
      const lastBy: Record<string, ChatMessage> = {};
      const unreadBy: Record<string, number> = {};
      msgs.forEach((m) => {
        if (!lastBy[m.conversationId]) lastBy[m.conversationId] = m;
        if (m.senderId !== myId && !m.readAt) unreadBy[m.conversationId] = (unreadBy[m.conversationId] ?? 0) + 1;
      });
      setLatest(lastBy);
      setUnread(unreadBy);
      await loadPeople(convs);
    } catch (e: any) {
      toast.push('error', e?.message ?? 'Could not load conversations');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId, loadPeople]);

  useEffect(() => {
    if (!myId) return;
    refreshList();
  }, [myId, refreshList]);

  useEffect(() => {
    if (role !== 'customer' && role !== 'provider') return;
    messagingService
      .getAdminContact()
      .then(setAdminContact)
      .catch(() => setAdminContact(null));
  }, [role]);

  // Load the active thread
  useEffect(() => {
    if (!activeId || !myId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setThreadLoading(true);
    messagingService
      .listMessages(activeId)
      .then((list) => {
        if (cancelled) return;
        setMessages(list);
        messagingService.markRead(activeId, myId).then(() => {
          setUnread((u) => ({ ...u, [activeId]: 0 }));
        });
      })
      .catch((e: any) => toast.push('error', e?.message ?? 'Could not load messages'))
      .finally(() => {
        if (!cancelled) setThreadLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, myId]);

  // Realtime subscription
  useEffect(() => {
    if (!myId) return;
    const supabase = createClient();
    const channelName = `messaging-${myId}-${activeId ?? 'list'}-${Math.random().toString(36).slice(2)}`;
    let channel = supabase.channel(channelName);
    let listRefreshTimer: ReturnType<typeof setTimeout> | null = null;
    const queueListRefresh = () => {
      if (listRefreshTimer) clearTimeout(listRefreshTimer);
      listRefreshTimer = setTimeout(() => void refreshList(), 250);
    };
    const conversationIdIsSafe = activeId !== null && /^[0-9a-f-]{36}$/i.test(activeId);

    if (conversationIdIsSafe && activeId) {
      channel = channel.on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${activeId}`,
      }, (payload) => {
        const m = mapMessage(payload.new);
        setLatest((prev) => ({ ...prev, [m.conversationId]: m }));
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === m.conversationId);
          if (!exists) {
            queueListRefresh();
            return prev;
          }
          return prev
            .map((c) => (c.id === m.conversationId ? { ...c, lastMessageAt: m.createdAt } : c))
            .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
        });
        if (m.conversationId === activeId) {
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
          if (m.senderId !== myId) void messagingService.markRead(m.conversationId, myId);
        }
      });
    }

    if (role === 'admin') {
      channel = channel
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversations' }, queueListRefresh)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversations' }, queueListRefresh);
    } else {
      channel = channel
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'conversations',
          filter: `user_a=eq.${myId}`,
        }, queueListRefresh)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'conversations',
          filter: `user_b=eq.${myId}`,
        }, queueListRefresh)
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'conversations',
          filter: `user_a=eq.${myId}`,
        }, queueListRefresh)
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'conversations',
          filter: `user_b=eq.${myId}`,
        }, queueListRefresh);
    }

    const subscribedChannel = channel.subscribe();
    return () => {
      if (listRefreshTimer) clearTimeout(listRefreshTimer);
      supabase.removeChannel(subscribedChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myId, activeId, role, refreshList]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeId]);

  const otherOf = useCallback(
    (c: ChatConversation): ChatPerson => {
      const otherId = c.userA === myId ? c.userB : c.userA;
      return people[otherId] ?? { id: otherId, fullName: 'Loading…', avatarUrl: '', role: '' };
    },
    [people, myId]
  );

  const active = useMemo(() => conversations.find((c) => c.id === activeId) ?? null, [conversations, activeId]);

  const label = (c: ChatConversation): string => {
    const p = otherOf(c);
    if (role === 'admin') return p.fullName;
    return p.role === 'admin' ? 'BookNest Support' : p.fullName;
  };

  const selectConversation = (id: string) => {
    setActiveId(id);
    setMobileThread(true);
    router.replace(`${pathname}?c=${id}`);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !myId || !draft.trim() || sending) return;
    const body = draft;
    setSending(true);
    setDraft('');
    try {
      const m = await messagingService.sendMessage(activeId, myId, body);
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      setLatest((prev) => ({ ...prev, [activeId]: m }));
    } catch (err: any) {
      setDraft(body);
      toast.push('error', err?.message ?? 'Message could not be sent');
    } finally {
      setSending(false);
    }
  };

  const startComplaint = async () => {
    if (!adminContact) {
      toast.push('error', 'Support is not available right now');
      return;
    }
    const res = await messagingService.startConversation(
      adminContact.id,
      'complaint',
      complaintSubject.trim() || 'Complaint'
    );
    if (!res.ok || !res.conversationId) {
      toast.push('error', res.reason ?? 'Could not open a complaint');
      return;
    }
    setComplaintOpen(false);
    setComplaintSubject('');
    setPeople((prev) => ({ ...prev, [adminContact.id]: adminContact }));
    await refreshList();
    selectConversation(res.conversationId);
  };

  const messageSupport = async () => {
    if (!adminContact) {
      toast.push('error', 'Support is not available right now');
      return;
    }
    const res = await messagingService.startConversation(adminContact.id, 'direct', 'Support');
    if (!res.ok || !res.conversationId) {
      toast.push('error', res.reason ?? 'Could not open a conversation');
      return;
    }
    setPeople((prev) => ({ ...prev, [adminContact.id]: adminContact }));
    await refreshList();
    selectConversation(res.conversationId);
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-[320px_1fr]">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {(role === 'customer' || role === 'provider') && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {role === 'customer' ? (
            <button
              onClick={() => setComplaintOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <ShieldAlert size={16} /> File a complaint to admin
            </button>
          ) : (
            <button
              onClick={messageSupport}
              className="flex items-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95"
            >
              <Headset size={16} /> Message admin
            </button>
          )}
        </div>
      )}

      {conversations.length === 0 ? (
        <EmptyState
          icon={<MessageCircle size={24} />}
          title="No conversations yet"
          description={
            role === 'customer' ?'Use the Message button on a provider to start chatting. Complaints can be sent to the admin.'
              : role === 'provider' ?'Customers can message you from your listing. You can also message the admin.' :'Provider and complaint conversations will appear here.'
          }
        />
      ) : (
        <div className="grid h-[600px] overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-[320px_1fr]">
          <aside className={`${mobileThread ? 'hidden md:block' : 'block'} overflow-y-auto border-r border-border`}>
            <ul>
              {conversations.map((c) => {
                const p = otherOf(c);
                const last = latest[c.id];
                const count = unread[c.id] ?? 0;
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => selectConversation(c.id)}
                      className={`flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-muted ${
                        c.id === activeId ? 'bg-muted' : ''
                      }`}
                    >
                      <AppImage
                        src={p.avatarUrl || FALLBACK_AVATAR}
                        alt={`${label(c)} avatar`}
                        width={40}
                        height={40}
                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-card-foreground">{label(c)}</p>
                          {c.kind === 'complaint' && (
                            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold uppercase text-destructive">
                              Complaint
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {last?.body ?? (c.subject || 'No messages yet')}
                        </p>
                      </div>
                      {count > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                          {count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <section className={`${mobileThread ? 'flex' : 'hidden md:flex'} min-h-0 flex-col`}>
            {!active ? (
              <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
                Select a conversation to start messaging.
              </div>
            ) : (
              <>
                <header className="flex items-center gap-3 border-b border-border px-4 py-3">
                  <button
                    onClick={() => setMobileThread(false)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <AppImage
                    src={otherOf(active).avatarUrl || FALLBACK_AVATAR}
                    alt={`${label(active)} avatar`}
                    width={36}
                    height={36}
                    className="h-9 w-9 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-card-foreground">{label(active)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {active.kind === 'complaint' ? `Complaint · ${active.subject || 'No subject'}` : otherOf(active).role || ' '}
                    </p>
                  </div>
                </header>

                <div className="flex-1 space-y-2 overflow-y-auto bg-muted/30 p-4">
                  {threadLoading ? (
                    <Skeleton className="h-16" />
                  ) : messages.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">Say hello 👋 — no messages yet.</p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.senderId === myId;
                      return (
                        <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                              mine
                                ? 'rounded-br-sm bg-primary text-primary-foreground'
                                : 'rounded-bl-sm border border-border bg-card text-card-foreground'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{m.body}</p>
                            <p className={`mt-1 text-[10px] ${mine ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                              {formatTime(m.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form onSubmit={send} className="flex items-center gap-2 border-t border-border p-3">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={2000}
                    placeholder="Type a message…"
                    className="flex-1 rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:opacity-50"
                  >
                    <Send size={16} /> Send
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}

      {complaintOpen && (
        <Modal open={complaintOpen} onClose={() => setComplaintOpen(false)} title="File a complaint">
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Complaints go directly to the BookNest admin team. For anything else, message your provider.
            </p>
            <input
              value={complaintSubject}
              onChange={(e) => setComplaintSubject(e.target.value)}
              maxLength={120}
              placeholder="Subject (e.g. Provider did not show up)"
              className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setComplaintOpen(false)}
                className="rounded-lg border border-input bg-card px-4 py-2.5 text-sm font-semibold text-card-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={startComplaint}
                className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                Open complaint
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
