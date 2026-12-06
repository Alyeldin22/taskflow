import { useState, type FormEvent } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { Textarea } from '@/components/ui/form-field';
import { useAuthStore } from '@/stores/auth.store';
import { useAddComment, useComments, useDeleteComment } from '../hooks';

export function CommentSection({
  taskId,
  projectId,
  isAdmin,
}: {
  taskId: string;
  projectId: string;
  isAdmin: boolean;
}) {
  const userId = useAuthStore((s) => s.user?.id);
  const comments = useComments(taskId);
  const addComment = useAddComment(taskId, projectId);
  const deleteComment = useDeleteComment(taskId, projectId);
  const [body, setBody] = useState('');

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const text = body.trim();
    if (!text) return;
    addComment.mutate(text, { onSuccess: () => setBody('') });
  };

  return (
    <section aria-labelledby="comments-heading" className="space-y-4">
      <h3 id="comments-heading" className="text-sm font-semibold text-slate-700">
        Comments {comments.data && <span className="text-slate-400">· {comments.data.length}</span>}
      </h3>

      {comments.isPending ? (
        <Spinner />
      ) : comments.error ? (
        <ErrorState error={comments.error} onRetry={() => void comments.refetch()} />
      ) : comments.data.length === 0 ? (
        <p className="text-sm text-slate-400">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="space-y-4">
          {comments.data.map((c) => (
            <li key={c.id} className="group flex gap-3">
              <Avatar user={c.author} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium text-slate-900">{c.author.name}</span>
                  <time dateTime={c.createdAt} className="text-xs text-slate-400">
                    {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                  </time>
                  {(c.author.id === userId || isAdmin) && (
                    <button
                      type="button"
                      onClick={() => deleteComment.mutate(c.id)}
                      className="ml-auto text-slate-400 opacity-0 group-hover:opacity-100 hover:text-red-600 focus:opacity-100"
                      aria-label="Delete comment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-0.5 text-sm whitespace-pre-wrap text-slate-700">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="space-y-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
          }}
          placeholder="Write a comment… (Ctrl+Enter to send)"
          aria-label="New comment"
          rows={3}
          maxLength={5000}
        />
        <div className="flex justify-end">
          <Button type="submit" size="sm" loading={addComment.isPending} disabled={!body.trim()}>
            Comment
          </Button>
        </div>
      </form>
    </section>
  );
}
