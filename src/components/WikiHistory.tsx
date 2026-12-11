import { useEffect, useState } from 'react';
import { subscribeToPageRevisions } from '../lib/wikiService';
import type { WikiPage, WikiRevision } from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

interface WikiHistoryProps {
  page: WikiPage;
  pagesBySlug: Map<string, WikiPage>;
  canRestore?: boolean;
  categoriesEnabled?: boolean;
  templatesEnabled?: boolean;
  canCreateMissingPages?: boolean;
  onRestore: (revision: WikiRevision) => Promise<void>;
  onNavigateSlug: (slug: string) => void;
  onCreateMissingPage: (title: string) => void;
}

function formatTimestamp(ts: WikiRevision['createdAt']): string {
  if (!ts) return 'Agora';
  try {
    return ts.toDate().toLocaleString('pt-BR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

export function WikiHistory({
  page,
  pagesBySlug,
  canRestore = true,
  categoriesEnabled = true,
  templatesEnabled = true,
  canCreateMissingPages = true,
  onRestore,
  onNavigateSlug,
  onCreateMissingPage,
}: WikiHistoryProps) {
  const [revisions, setRevisions] = useState<WikiRevision[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRevision, setSelectedRevision] = useState<WikiRevision | null>(
    null
  );
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    setSelectedRevision(null);
    const unsub = subscribeToPageRevisions(page.slug, (items) => {
      setRevisions(items);
      setLoading(false);
    });
    return () => unsub();
  }, [page.slug]);

  const handleRestore = async (rev: WikiRevision) => {
    setRestoringVersion(rev.version);
    try {
      await onRestore(rev);
    } finally {
      setRestoringVersion(null);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-[#A2A9B1] pb-2">
        <h1 className="font-serif text-[1.9rem] font-normal text-[#202122]">
          Histórico de revisões: {page.title}
        </h1>
      </div>

      {loading ? (
        <p className="text-sm text-[#54595D]">Carregando histórico...</p>
      ) : revisions.length === 0 ? (
        <p className="text-sm text-[#54595D]">
          Nenhuma revisão registrada para esta página.
        </p>
      ) : (
        <div className="border border-[#EAECF0] bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F8F9FA] border-b border-[#EAECF0] text-xs font-semibold text-[#54595D]">
                <th className="py-2.5 px-4 whitespace-nowrap">Versão</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Data e hora</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Editor</th>
                <th className="py-2.5 px-4">Resumo</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {revisions.map((rev) => (
                <tr key={rev.id} className="hover:bg-[#F8F9FA]/60">
                  <td className="py-3 px-4 font-mono tabular-nums text-[#202122] whitespace-nowrap">
                    v{rev.version}
                  </td>
                  <td className="py-3 px-4 text-[#54595D] tabular-nums whitespace-nowrap">
                    {formatTimestamp(rev.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-[#202122] whitespace-nowrap">
                    {rev.editorName}
                  </td>
                  <td className="py-3 px-4 text-[#54595D]">
                    {rev.summary || '—'}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRevision(
                          selectedRevision?.id === rev.id ? null : rev
                        )
                      }
                      className="text-xs text-[#3366CC] hover:underline cursor-pointer"
                    >
                      {selectedRevision?.id === rev.id ? 'Ocultar' : 'Ver'}
                    </button>
                    {canRestore && rev.version !== page.version && (
                      <button
                        type="button"
                        disabled={restoringVersion === rev.version}
                        onClick={() => void handleRestore(rev)}
                        className="text-xs text-[#3366CC] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {restoringVersion === rev.version
                          ? 'Restaurando...'
                          : 'Restaurar'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedRevision && (
        <div className="border border-[#A2A9B1] bg-white p-6 space-y-4">
          <div className="border-b border-[#EAECF0] pb-2 flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-xl text-[#202122]">
              {selectedRevision.title}
            </h2>
            <span className="text-xs font-mono text-[#54595D] tabular-nums">
              Revisão v{selectedRevision.version}
            </span>
          </div>
          <WikiRenderer
            content={selectedRevision.content}
            pagesBySlug={pagesBySlug}
            currentLang={page.language ?? 'PT'}
            categoriesEnabled={categoriesEnabled}
            templatesEnabled={templatesEnabled}
            canCreateMissingPages={canCreateMissingPages}
            onNavigateSlug={onNavigateSlug}
            onCreateMissingPage={onCreateMissingPage}
          />
        </div>
      )}
    </div>
  );
}
