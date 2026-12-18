import {
  ArrowLeft,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Search,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useUnifiedBrowser } from '../context/WikiUnifiedBrowserContext';
import type { TranslationMessages } from '../lib/i18n';
import type { UnifiedNavItem } from '../lib/wikiRootNavigation';

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'status';

interface WikiUnifiedRootExplorerProps {
  msg: TranslationMessages;
}

export function WikiUnifiedRootExplorer({ msg }: WikiUnifiedRootExplorerProps) {
  const unified = useUnifiedBrowser();
  const [selectedId, setSelectedId] = useState<string | null>(
    unified.rootItems[0]?.id ?? null
  );
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState('/');

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = unified.rootItems.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.typeLabel.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (a.kind !== b.kind) {
        return a.kind === 'folder' ? -1 : 1;
      }
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name, 'pt-BR');
      } else if (sortField === 'type') {
        cmp = a.typeLabel.localeCompare(b.typeLabel, 'pt-BR');
      } else {
        cmp = a.statusLabel.localeCompare(b.statusLabel, 'pt-BR');
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [unified.rootItems, searchQuery, sortField, sortAsc]);

  useEffect(() => {
    setSelectedId((prev) => {
      if (prev && displayedItems.some((item) => item.id === prev)) {
        return prev;
      }
      return displayedItems[0]?.id ?? null;
    });
  }, [displayedItems]);

  const selectedItem = useMemo<UnifiedNavItem | null>(
    () =>
      displayedItems.find((item) => item.id === selectedId) ??
      unified.rootItems.find((item) => item.id === selectedId) ??
      null,
    [displayedItems, unified.rootItems, selectedId]
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const sortIndicator = (field: SortField) => {
    if (sortField !== field) return null;
    return sortAsc ? ' ▲' : ' ▼';
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditingAddress(false);
    unified.navigateUnifiedPath(addressDraft);
  };

  const renderItemIcon = (item: UnifiedNavItem, selected: boolean, lg = false) => {
    const cls = `${lg ? 'w-8 h-8 mb-1.5' : 'w-4 h-4 shrink-0'} ${
      selected ? 'text-white' : 'text-[var(--wiki-accent)]'
    }`;
    if (item.kind === 'shortcut') return <Zap className={cls} />;
    return <Folder className={cls} />;
  };

  return (
    <div className="max-w-[1380px] space-y-6">
      <div className="border-b border-[var(--wiki-border-strong)] pb-1.5 flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)]">
            Diretório Raiz — {msg.navigationHeading}
          </h1>
          <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
            Todos os navegadores unificados sob o diretório raiz (/). Selecione qualquer pasta ou atalho de navegação para abrir diretamente a página correspondente.
          </p>
        </div>
      </div>

      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] px-3 py-2 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => unified.navigateBackFromRoot()}
              disabled={!unified.canNavigateBackHistory}
              title="Voltar para a tela anterior"
              aria-label="Voltar"
              className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 min-w-[200px]">
            {editingAddress ? (
              <form onSubmit={handleAddressSubmit}>
                <input
                  type="text"
                  value={addressDraft}
                  onChange={(e) => setAddressDraft(e.target.value)}
                  onBlur={() => setEditingAddress(false)}
                  autoFocus
                  aria-label="Caminho unificado no MinimoWiki"
                  className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                />
              </form>
            ) : (
              <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                <div className="flex items-center gap-1">
                  <FolderOpen className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                  <span className="font-semibold text-[var(--wiki-text)]">
                    Raiz ({msg.navigationHeading})
                  </span>
                  <span className="font-mono text-[var(--wiki-text-muted)] ml-1">
                    /
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAddressDraft('/');
                    setEditingAddress(true);
                  }}
                  title="Digitar caminho de destino (ex.: /artigos-recentes/novos)"
                  aria-label="Editar caminho"
                  className="text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] p-0.5 cursor-pointer shrink-0 ml-2"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar navegação..."
                aria-label="Filtrar pastas da navegação"
                className="w-40 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-8 pr-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
            </div>

            <div className="flex border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
              <button
                type="button"
                onClick={() => setViewLayout('details')}
                title="Lista com detalhes"
                aria-label="Visualização em detalhes"
                className={`p-1.5 cursor-pointer ${
                  viewLayout === 'details'
                    ? 'bg-[var(--wiki-accent-btn)] text-white'
                    : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('icons')}
                title="Ícones grandes"
                aria-label="Visualização em ícones"
                className={`p-1.5 border-l border-[var(--wiki-border-strong)] cursor-pointer ${
                  viewLayout === 'icons'
                    ? 'bg-[var(--wiki-accent-btn)] text-white'
                    : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 3-Pane Explorer Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_390px] min-h-[460px]">
          {/* Left Root Tree */}
          <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[600px]">
            <div className="w-full flex items-center gap-1.5 px-2 py-1 bg-[var(--wiki-accent-btn)] text-white font-medium">
              <FolderOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Raiz ({msg.navigationHeading})</span>
            </div>
            <div className="pl-3 space-y-0.5 border-l border-[var(--wiki-border)] ml-2">
              {unified.rootItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => unified.navigateUnifiedPath(item.path)}
                  className="w-full flex items-center gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                >
                  {item.kind === 'shortcut' ? (
                    <Zap className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                  ) : (
                    <Folder className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                  )}
                  <span className="truncate font-mono">{item.name}</span>
                </button>
              ))}
            </div>
          </aside>

          {/* Center Folder List */}
          <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto max-h-[600px]">
            {displayedItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                Nenhum destino encontrado na navegação.
              </div>
            ) : viewLayout === 'details' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] z-10">
                  <tr className="text-[var(--wiki-text-muted)] font-semibold">
                    <th className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Nome{sortIndicator('name')}
                      </button>
                    </th>
                    <th className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('type')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Tipo{sortIndicator('type')}
                      </button>
                    </th>
                    <th className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Conteúdo / Estado{sortIndicator('status')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--wiki-border)]">
                  {displayedItems.map((item) => {
                    const isSelected = selectedId === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        onDoubleClick={() => unified.navigateUnifiedPath(item.path)}
                        className={`cursor-pointer select-none ${
                          isSelected
                            ? 'bg-[var(--wiki-accent-btn)] text-white'
                            : 'hover:bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2 min-w-0">
                            {renderItemIcon(item, isSelected, false)}
                            <div className="min-w-0">
                              <div className="font-mono font-medium truncate">
                                {item.name}
                              </div>
                              <div
                                className={`text-[11px] truncate ${
                                  isSelected
                                    ? 'text-white/85'
                                    : 'text-[var(--wiki-text-muted)]'
                                }`}
                              >
                                {item.label} — {item.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td
                          className={`py-2.5 px-3 whitespace-nowrap ${
                            isSelected
                              ? 'text-white/90'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.typeLabel}
                        </td>
                        <td
                          className={`py-2.5 px-3 tabular-nums whitespace-nowrap ${
                            isSelected
                              ? 'text-white font-medium'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {displayedItems.map((item) => {
                  const isSelected = selectedId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      onDoubleClick={() => unified.navigateUnifiedPath(item.path)}
                      className={`flex flex-col items-center text-center p-3 border transition-colors cursor-pointer select-none ${
                        isSelected
                          ? 'bg-[var(--wiki-accent-btn)] text-white border-[var(--wiki-accent)]'
                          : 'bg-[var(--wiki-surface)] text-[var(--wiki-text)] border-[var(--wiki-border)] hover:bg-[var(--wiki-surface-alt)]'
                      }`}
                    >
                      {renderItemIcon(item, isSelected, true)}
                      <span className="font-mono text-xs font-medium break-all line-clamp-1">
                        {item.name}
                      </span>
                      <span
                        className={`text-[10px] mt-0.5 line-clamp-1 ${
                          isSelected
                            ? 'text-white/85'
                            : 'text-[var(--wiki-text-muted)]'
                        }`}
                      >
                        {item.label}
                      </span>
                      <span
                        className={`text-[10px] mt-0.5 line-clamp-1 ${
                          isSelected
                            ? 'text-white/95'
                            : 'text-[var(--wiki-text-muted)]'
                        }`}
                      >
                        {item.statusLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Inspector Pane */}
          <aside className="bg-[var(--wiki-surface-alt)] p-4 text-xs flex flex-col justify-between gap-4 overflow-y-auto max-h-[600px]">
            {!selectedItem ? (
              <div className="space-y-2 text-[var(--wiki-text-muted)]">
                <p className="font-semibold text-[var(--wiki-text)]">
                  Navegação unificada
                </p>
                <p>
                  Selecione um item da raiz para abrir sua página ou explorar suas subpastas.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                  {renderItemIcon(selectedItem, false, false)}
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-sm text-[var(--wiki-text)]">
                      {selectedItem.name}
                    </div>
                    <div className="text-[11px] text-[var(--wiki-text-muted)]">
                      {selectedItem.typeLabel} · {selectedItem.label}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                  {selectedItem.description}
                </p>

                <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--wiki-text-muted)]">Link:</span>
                    <span className="font-medium text-[var(--wiki-text)]">
                      {selectedItem.label}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--wiki-text-muted)]">Caminho:</span>
                    <span className="font-mono text-[var(--wiki-text)]">
                      {selectedItem.path}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--wiki-text-muted)]">Estado:</span>
                    <span className="tabular-nums text-[var(--wiki-text)]">
                      {selectedItem.statusLabel}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => unified.navigateUnifiedPath(selectedItem.path)}
                  className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors cursor-pointer"
                >
                  Abrir {selectedItem.label}
                </button>
              </div>
            )}

            {selectedItem && (
              <div className="border-t border-[var(--wiki-border)] pt-2.5 text-[11px] text-[var(--wiki-text-muted)] space-y-1">
                <div className="flex justify-between gap-2">
                  <span>MIME:</span>
                  <span className="font-mono text-[var(--wiki-text)]">
                    {selectedItem.mimeType}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Destino raiz:</span>
                  <span className="font-mono text-[var(--wiki-text)]">
                    {selectedItem.path}
                  </span>
                </div>
              </div>
            )}
          </aside>
        </div>

        <div className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <div className="flex items-center gap-3">
            <span>{displayedItems.length} destino(s) na raiz</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">/</span>
          </div>
          <div>
            {selectedItem ? (
              <span>
                Selecionado: <strong className="text-[var(--wiki-text)]">{selectedItem.label}</strong> ({selectedItem.path})
              </span>
            ) : (
              <span>Pronto</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
