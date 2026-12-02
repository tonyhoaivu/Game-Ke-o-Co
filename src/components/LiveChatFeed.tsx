import { useEffect, useRef } from 'react';
import { MessageSquare } from 'lucide-react';
import type { ChatMessageItem } from '../types/game';
import { ViewerAvatar } from './ViewerAvatar';

interface LiveChatFeedProps {
  messages: ChatMessageItem[];
}

export function LiveChatFeed({ messages }: LiveChatFeedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoScrollRef = useRef(true);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    autoScrollRef.current = distanceFromBottom < 48;
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !autoScrollRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  return (
    <section
      className="flex-1 min-h-[160px] flex flex-col px-3.5 py-2.5 bg-[#090B10] overflow-hidden"
      aria-label="Bình luận trực tiếp"
    >
      <div className="flex items-center justify-between mb-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
          <h2 className="font-display font-bold text-xs tracking-wide text-slate-100">
            Bình luận trực tiếp
          </h2>
        </div>
        <span className="text-[11px] text-slate-500 font-mono tabular-nums">
          {messages.length}/40 dòng
        </span>
      </div>

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="chat-scroll flex-1 overflow-y-auto space-y-1.5 pr-1"
      >
        {messages.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Đang chờ bình luận từ người xem... Hãy bật Khán giả mô phỏng hoặc kết nối phòng TikTok Live.
          </p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="flex items-start gap-2 py-1 px-2 rounded-lg bg-[#111520]/80"
            >
              <ViewerAvatar
                src={msg.avatar}
                name={msg.displayName}
                team={msg.team}
                size="sm"
              />
              <div className="min-w-0 flex-1 text-xs leading-snug">
                <span
                  className={`font-semibold mr-1.5 ${
                    msg.team === 'blue' ? 'text-[#2fd8e6]' : 'text-[#ff4d79]'
                  }`}
                >
                  {msg.displayName}
                </span>
                <span className="text-slate-500 mr-1.5 text-[11px]">
                  ({msg.team === 'blue' ? 'Xanh' : 'Hồng'})
                </span>
                <span
                  className={
                    msg.isSystem ? 'text-amber-300 font-medium' : 'text-slate-100 break-words'
                  }
                >
                  {msg.content}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
