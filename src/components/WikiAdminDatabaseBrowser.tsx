import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  classifyJsonAsTextFile,
  createDatabaseTextDocument,
  deleteDatabaseTextDocument,
  formatBytesCompact,
  getParentExplorerPath,
  listDatabaseFolder,
  normalizeExplorerPath,
  ROOT_DATABASE_COLLECTIONS,
  saveDatabaseJsonTextDocument,
  type DatabaseBrowserContext,
  type DatabaseFolderListing,
  type DatabaseFsItem,
} from '../lib/wikiDatabaseBrowser';
import type {
  AccountCheckRecord,
  UserBlockRecord,
  WikiPage,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';

interface WikiAdminDatabaseBrowserProps {
  user: User;
  userRole: WikiRoleName;
  pages: WikiPage[];
  roles: WikiRoleRecord[];
  accountChecks: AccountCheckRecord[];
  activeBlocks: UserBlockRecord[];
  isBlocked?: boolean;
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'size' | 'modified';
type TypeFilter = 'all' | 'folder' | 'text-file';

function parseLineCount(text: string): number {
  return text ? text.split('\n').length : 0;
}

export function WikiAdminDatabaseBrowser({
  user,
  userRole,
  pages,
  roles,
  accountChecks,
  activeBlocks,
  isBlocked = false,
  onNavigateSlug,
  onNotify,
  onError,
}: WikiAdminDatabaseBrowserProps) {
  const unified = useUnifiedBrowser();
  const sectionPrefix = '/administracao/banco-de-dados';

  const [historyStack, setHistoryStack] = useState<string[]>(['/']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = historyStack[historyIndex] ?? '/';
  const fullDisplayPath = `${sectionPrefix}${
    currentPath === '/' ? '' : currentPath
  }`;

  const [listing, setListing] = useState<DatabaseFolderListing | null>(null);
  const [loadingFolder, setLoadingFolder] = useState(true);
  const [folderError, setFolderError] = useState<string | null>(null);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [localPreviewItem, setLocalPreviewItem] = useState<DatabaseFsItem | null>(
    null
  );

  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(sectionPrefix);

  const [expandedRoots, setExpandedRoots] = useState<Record<string, boolean>>({
    pages: true,
    user_talks: false,
    users: false,
  });

  const [isEditingText, setIsEditingText] = useState(false);
  const [textDraft, setTextDraft] = useState('');
  const [savingText, setSavingText] = useState(false);

  const [creatingNewFile, setCreatingNewFile] = useState(false);
  const [newFileJsonDraft, setNewFileJsonDraft] = useState('');
  const [creatingSave, setCreatingSave] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'text' | 'path' | null>(null);

  const folderCacheRef = useRef<Map<string, DatabaseFolderListing>>(new Map());
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);

  const browserCtx = useMemo<DatabaseBrowserContext>(
    () => ({
      user,
      userRole,
      pages,
      roles,
      accountChecks,
      activeBlocks,
    }),
    [user, userRole, pages, roles, accountChecks, activeBlocks]
  );

  const loadPath = useCallback(
    async (targetPath: string, forceRefresh = false) => {
      const norm = normalizeExplorerPath(targetPath);
      if (!forceRefresh) {
        const cached = folderCacheRef.current.get(norm);
        if (cached) {
          setListing(cached);
          setFolderError(null);
          setLoadingFolder(false);
          return;
        }
      }
      setLoadingFolder(true);
      setFolderError(null);
      try {
        const result = await listDatabaseFolder(norm, browserCtx);
        folderCacheRef.current.set(norm, result);
        setListing(result);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Não foi possível ler esta pasta do Firebase.';
        setFolderError(msg);
      } finally {
        setLoadingFolder(false);
      }
    },
    [browserCtx]
  );

  useEffect(() => {
    const pending = unified.consumePendingSubPath('admin', 'db-browser');
    if (pending !== null) {
      const norm = normalizeExplorerPath(pending);
      setLocalPreviewItem(null);
      setHistoryStack([norm]);
      setHistoryIndex(0);
    }
  }, [unified]);

  useEffect(() => {
    setAddressDraft(fullDisplayPath);
    setSelectedItemId(null);
    setConfirmDeleteId(null);
    setIsEditingText(false);
    setCreatingNewFile(false);
    void loadPath(currentPath, false);
  }, [currentPath, fullDisplayPath, loadPath]);

  const navigateToPath = useCallback(
    (rawTarget: string) => {
      const next = normalizeExplorerPath(rawTarget);
      if (next === currentPath) {
        void loadPath(next, true);
        return;
      }
      setLocalPreviewItem(null);
      setHistoryStack((prev) => {
        const truncated = prev.slice(0, historyIndex + 1);
        return [...truncated, next];
      });
      setHistoryIndex((idx) => idx + 1);
    },
    [currentPath, historyIndex, loadPath]
  );

  const handleGoBack = () => {
    if (historyIndex <= 0) return;
    setLocalPreviewItem(null);
    setHistoryIndex((idx) => idx - 1);
  };

  const handleGoForward = () => {
    if (historyIndex >= historyStack.length - 1) return;
    setLocalPreviewItem(null);
    setHistoryIndex((idx) => idx + 1);
  };

  const handleGoUp = () => {
    if (currentPath === '/') {
      if (unified.isAvailable) {
        unified.openAdminSection('overview', '/');
      }
      return;
    }
    navigateToPath(getParentExplorerPath(currentPath));
  };

  const handleRefresh = () => {
    folderCacheRef.current.delete(currentPath);
    setLocalPreviewItem(null);
    void loadPath(currentPath, true);
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditingAddress(false);
    if (unified.navigateUnifiedPath(addressDraft)) return;
    navigateToPath(stripSectionPrefix(addressDraft, sectionPrefix));
  };

  const treeTalkUsers = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of roles) {
      map.set(r.uid, r.displayName || r.uid);
    }
    for (const c of accountChecks) {
      if (!map.has(c.uid)) map.set(c.uid, c.displayName || c.uid);
    }
    if (!map.has(user.uid)) {
      map.set(user.uid, user.displayName || 'Sua conta');
    }
    return Array.from(map.entries())
      .map(([uid, name]) => ({ uid, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [roles, accountChecks, user.uid, user.displayName]);

  const displayedItems = useMemo(() => {
    const raw = listing?.items ?? [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = raw.filter((item) => {
      if (typeFilter !== 'all' && item.kind !== typeFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.classification.typeLabel.toLowerCase().includes(q) ||
        (item.displaySubtitle ?? '').toLowerCase().includes(q) ||
        (item.rawTextContent ?? '').toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      // OS explorer convention: folders always stay grouped above files
      if (a.kind !== b.kind) {
        return a.kind === 'folder' ? -1 : 1;
      }
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
      } else if (sortField === 'type') {
        cmp = a.classification.typeLabel.localeCompare(
          b.classification.typeLabel,
          'pt-BR'
        );
      } else if (sortField === 'size') {
        cmp = a.sizeBytes - b.sizeBytes;
      } else {
        cmp = a.modifiedAtMs - b.modifiedAtMs;
      }
      return sortAsc ? cmp : -cmp;
    });
    return sorted;
  }, [listing, searchQuery, typeFilter, sortField, sortAsc]);

  const folderCounts = useMemo(() => {
    const all = listing?.items ?? [];
    const folders = all.filter((i) => i.kind === 'folder').length;
    const textFiles = all.filter((i) => i.kind === 'text-file').length;
    return { total: all.length, folders, textFiles };
  }, [listing]);

  const activeItem = useMemo<DatabaseFsItem | null>(() => {
    if (localPreviewItem) return localPreviewItem;
    if (!selectedItemId || !listing) return null;
    return listing.items.find((i) => i.id === selectedItemId) ?? null;
  }, [localPreviewItem, selectedItemId, listing]);

  const breadcrumbs = useMemo(() => {
    const segs =
      currentPath === '/' ? [] : currentPath.slice(1).split('/').filter(Boolean);
    const out: { label: string; path: string }[] = [];
    let acc = '';
    for (let i = 0; i < segs.length; i += 1) {
      acc += `/${segs[i]}`;
      // user_talks/{uid} has no direct doc list; jump straight to /user_talks/{uid}/messages
      if (segs[0] === 'user_talks' && i === 1 && segs[2] === 'messages') {
        const displayName =
          treeTalkUsers.find((u) => u.uid === segs[1])?.name ?? segs[1];
        out.push({
          label: displayName,
          path: `/user_talks/${segs[1]}/messages`,
        });
        continue;
      }
      if (segs[0] === 'pages' && i === 1 && segs[2] === 'revisions') {
        out.push({
          label: segs[1],
          path: `/pages/${segs[1]}/revisions`,
        });
        continue;
      }
      if (segs[0] === 'users' && i === 1 && segs[2] === 'edits') {
        out.push({
          label: segs[1],
          path: `/users/${segs[1]}/edits`,
        });
        continue;
      }
      out.push({ label: segs[i], path: acc });
    }
    return out;
  }, [currentPath, treeTalkUsers]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'name' || field === 'type');
    }
  };

  const handleItemSelect = (item: DatabaseFsItem) => {
    setLocalPreviewItem(null);
    setSelectedItemId(item.id);
    setConfirmDeleteId(null);
    setIsEditingText(false);
    setCreatingNewFile(false);
    if (item.kind === 'text-file' && item.rawTextContent !== undefined) {
      setTextDraft(item.rawTextContent);
    }
  };

  const handleItemDoubleClick = (item: DatabaseFsItem) => {
    if (item.kind === 'folder') {
      navigateToPath(item.path);
    } else {
      handleItemSelect(item);
    }
  };

  const handleCopyText = (text: string, key: 'text' | 'path') => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text).then(() => {
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey(null), 1800);
      });
    }
  };

  const handleDownloadTextFile = (
    item: DatabaseFsItem,
    asPlainTxtExt = false
  ) => {
    const content = item.rawTextContent ?? '';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = asPlainTxtExt
      ? item.name.replace(/\.json$/i, '.txt')
      : item.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCurrentFolder = () => {
    const textFiles = displayedItems.filter((i) => i.kind === 'text-file');
    if (textFiles.length === 0) return;
    const bundle = {
      exportedAt: new Date().toISOString(),
      folderPath: currentPath,
      folderType: 'Pasta',
      fileClassification: 'Arquivo de texto (text/plain)',
      totalFiles: textFiles.length,
      documents: textFiles.map((f) => ({
        fileName: f.name,
        type: f.classification.typeLabel,
        mimeType: f.classification.mimeType,
        sizeBytes: f.sizeBytes,
        data: f.rawData ?? {},
      })),
    };
    const text = JSON.stringify(bundle, null, 2);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slugFolder =
      currentPath === '/'
        ? 'raiz'
        : currentPath.slice(1).replace(/[^a-zA-Z0-9_-]+/g, '-');
    a.download = `firebase-${slugFolder}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleLocalFileInspect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const rawText = await file.text();
      let parsedObj: Record<string, unknown> | undefined;
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          parsedObj = parsed as Record<string, unknown>;
        }
      } catch {
        // Keep raw plain text even if malformed JSON so user can inspect/fix it
      }
      const cls = classifyJsonAsTextFile(file.name);
      const previewItem: DatabaseFsItem = {
        id: `local-file-${Date.now()}`,
        name: file.name,
        displaySubtitle: `Arquivo local classificado como ${cls.typeLabel}`,
        path: `/local/${file.name}`,
        parentPath: '/',
        kind: 'text-file',
        classification: cls,
        collectionName: 'pages',
        sizeBytes: file.size,
        lineCount: parseLineCount(rawText),
        modifiedAtMs: file.lastModified || Date.now(),
        modifiedLabel: new Date(file.lastModified || Date.now()).toLocaleString(
          'pt-BR',
          { dateStyle: 'short', timeStyle: 'short' }
        ),
        rawTextContent: parsedObj ? JSON.stringify(parsedObj, null, 2) : rawText,
        rawData: parsedObj,
        editableAsText: false,
        deletable: false,
      };
      setLocalPreviewItem(previewItem);
      setSelectedItemId(null);
      setIsEditingText(false);
      if (listing?.canCreateHere && parsedObj) {
        setCreatingNewFile(true);
        setNewFileJsonDraft(JSON.stringify(parsedObj, null, 2));
      }
      onNotify(
        `Arquivo "${file.name}" carregado e classificado como ${cls.typeLabel} (${cls.mimeType}).`
      );
    } catch {
      onError('Não foi possível ler o arquivo selecionado.');
    }
  };

  const handleStartEditText = () => {
    if (!activeItem || !activeItem.editableAsText) return;
    setTextDraft(activeItem.rawTextContent ?? '');
    setIsEditingText(true);
    onError('');
  };

  const handleSaveTextEdit = async () => {
    if (!activeItem || isBlocked) return;
    setSavingText(true);
    onError('');
    try {
      const notice = await saveDatabaseJsonTextDocument(
        activeItem,
        textDraft,
        browserCtx
      );
      setIsEditingText(false);
      folderCacheRef.current.delete(currentPath);
      await loadPath(currentPath, true);
      onNotify(notice);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Erro ao salvar o arquivo de texto JSON.'
      );
    } finally {
      setSavingText(false);
    }
  };

  const handleStartCreateNewFile = () => {
    if (!listing?.canCreateHere || isBlocked) return;
    setCreatingNewFile(true);
    setIsEditingText(false);
    setLocalPreviewItem(null);
    if (currentPath === '/pages') {
      setNewFileJsonDraft(
        JSON.stringify(
          {
            title: 'Novo Artigo pelo Gerenciador',
            language: 'PT',
            summary: 'Criado pelo navegador de arquivos do banco',
            content:
              '== Introdução ==\nConteúdo inicial criado no navegador de banco de dados.\n\n[[Categoria:Geral]]',
          },
          null,
          2
        )
      );
    } else if (currentPath.startsWith('/user_talks/')) {
      setNewFileJsonDraft(
        JSON.stringify(
          {
            topic: 'Aviso administrativo',
            body: 'Mensagem registrada diretamente pelo gerenciador de banco de dados.',
            messageType: 'comment',
          },
          null,
          2
        )
      );
    }
  };

  const handleCreateNewFileSubmit = async () => {
    if (!listing?.canCreateHere || isBlocked) return;
    setCreatingSave(true);
    onError('');
    try {
      const notice = await createDatabaseTextDocument(
        currentPath,
        newFileJsonDraft,
        browserCtx
      );
      setCreatingNewFile(false);
      folderCacheRef.current.delete(currentPath);
      await loadPath(currentPath, true);
      onNotify(notice);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Erro ao criar novo documento JSON.'
      );
    } finally {
      setCreatingSave(false);
    }
  };

  const handleConfirmDelete = async (item: DatabaseFsItem) => {
    if (!item.deletable || isBlocked) return;
    setDeletingId(item.id);
    onError('');
    try {
      const notice = await deleteDatabaseTextDocument(item, browserCtx);
      setConfirmDeleteId(null);
      setSelectedItemId(null);
      folderCacheRef.current.delete(currentPath);
      await loadPath(currentPath, true);
      onNotify(notice);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Erro ao excluir documento no Firebase.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="border-b border-[var(--wiki-border)] pb-2 flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
            Gerenciador de Banco de Dados (Firebase)
          </h2>
          <p className="text-xs text-[var(--wiki-text-muted)] mt-0.5">
            Navegador de arquivos estilo sistema operacional: todas as coleções funcionam como{' '}
            <strong className="text-[var(--wiki-text)]">Pastas</strong> e todos os arquivos JSON são classificados como{' '}
            <strong className="text-[var(--wiki-text)]">Arquivo de texto</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileUploadInputRef}
            type="file"
            accept=".json,.txt,application/json,text/plain"
            onChange={(e) => void handleLocalFileInspect(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileUploadInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Abrir JSON local (texto)</span>
          </button>
          <button
            type="button"
            disabled={displayedItems.every((i) => i.kind !== 'text-file')}
            onClick={handleExportCurrentFolder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] disabled:opacity-45 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Exportar pasta</span>
          </button>
        </div>
      </div>

      {/* OS File Explorer Window */}
      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] overflow-hidden">
        {/* Window Top Titlebar & Navigation Toolbar */}
        <div className="border-b border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-2 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[var(--wiki-text)]">
              <Database
                className="w-4 h-4 text-[var(--wiki-accent)] shrink-0"
                aria-hidden="true"
              />
              <span className="font-semibold">Explorador Firestore</span>
              <span className="text-[var(--wiki-text-muted)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--wiki-text-muted)] truncate max-w-[260px]">
                {listing?.title ?? 'Carregando...'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {listing?.canCreateHere && !isBlocked && (
                <button
                  type="button"
                  onClick={handleStartCreateNewFile}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] whitespace-nowrap cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{listing.createHint ?? 'Novo arquivo de texto'}</span>
                </button>
              )}

              <div className="flex items-center border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
                <button
                  type="button"
                  onClick={() => setViewLayout('details')}
                  title="Visualização em lista com detalhes"
                  aria-label="Visualização em detalhes"
                  className={`p-1.5 transition-colors cursor-pointer ${
                    viewLayout === 'details'
                      ? 'bg-[var(--wiki-surface-alt)] text-[var(--wiki-accent)]'
                      : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewLayout('icons')}
                  title="Visualização em ícones"
                  aria-label="Visualização em ícones"
                  className={`p-1.5 border-l border-[var(--wiki-border)] transition-colors cursor-pointer ${
                    viewLayout === 'icons'
                      ? 'bg-[var(--wiki-surface-alt)] text-[var(--wiki-accent)]'
                      : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* OS Navigation Controls + Breadcrumb/Address Bar + Folder Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
              <button
                type="button"
                disabled={historyIndex <= 0}
                onClick={handleGoBack}
                title="Voltar"
                aria-label="Voltar pasta anterior"
                className="p-1.5 text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] disabled:opacity-35 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={historyIndex >= historyStack.length - 1}
                onClick={handleGoForward}
                title="Avançar"
                aria-label="Avançar"
                className="p-1.5 border-l border-[var(--wiki-border)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] disabled:opacity-35 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!unified.isAvailable && currentPath === '/'}
                onClick={handleGoUp}
                title="Pasta superior"
                aria-label="Subir um nível"
                className="p-1.5 border-l border-[var(--wiki-border)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] disabled:opacity-35 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleRefresh}
                title="Atualizar pasta"
                aria-label="Atualizar pasta"
                className="p-1.5 border-l border-[var(--wiki-border)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingFolder ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Address / Breadcrumb Bar */}
            <div className="flex-1 min-w-[220px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs flex items-center justify-between gap-2">
              {editingAddress ? (
                <form onSubmit={handleAddressSubmit} className="flex-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={addressDraft}
                    onChange={(e) => setAddressDraft(e.target.value)}
                    onBlur={() => setEditingAddress(false)}
                    autoFocus
                    aria-label="Caminho da pasta no banco"
                    className="w-full font-mono text-xs text-[var(--wiki-text)] bg-transparent focus:outline-none"
                    placeholder="/administracao/banco-de-dados/pages"
                  />
                </form>
              ) : (
                <div
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('button')) return;
                    setAddressDraft(fullDisplayPath);
                    setEditingAddress(true);
                  }}
                  className="flex-1 flex items-center gap-1 overflow-x-auto whitespace-nowrap cursor-text"
                  title="Clique para digitar um caminho diretamente (ex.: /administracao/banco-de-dados/pages)"
                >
                  <WikiUnifiedBreadcrumbPrefix
                    sectionSlug="administracao"
                    adminSubSlug="banco-de-dados"
                    onResetLocalRoot={() => navigateToPath('/')}
                  />
                  {breadcrumbs.map((crumb, idx) => (
                    <span key={`${crumb.path}-${idx}`} className="inline-flex items-center gap-1">
                      <ChevronRight
                        className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0"
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigateToPath(crumb.path);
                        }}
                        className="hover:underline text-[var(--wiki-text)] font-medium cursor-pointer"
                      >
                        {crumb.label}
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setAddressDraft(fullDisplayPath);
                  setEditingAddress((v) => !v);
                }}
                className="text-[11px] font-mono text-[var(--wiki-text-muted)] hover:text-[var(--wiki-accent)] shrink-0 cursor-pointer"
                title="Alternar barra de endereço"
              >
                {editingAddress ? 'OK' : 'Caminho'}
              </button>
            </div>

            {/* Search Inside Current Folder */}
            <div className="relative w-full sm:w-56">
              <Search
                className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar nesta pasta..."
                aria-label="Pesquisar pastas e arquivos texto nesta pasta"
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-8 pr-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
            </div>
          </div>

          {/* Sub-filter strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`px-2.5 py-0.5 border text-[11px] whitespace-nowrap cursor-pointer ${
                  typeFilter === 'all'
                    ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface)] font-semibold text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                }`}
              >
                Todos ({folderCounts.total})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('folder')}
                className={`px-2.5 py-0.5 border text-[11px] whitespace-nowrap cursor-pointer ${
                  typeFilter === 'folder'
                    ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface)] font-semibold text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                }`}
              >
                Pastas ({folderCounts.folders})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('text-file')}
                className={`px-2.5 py-0.5 border text-[11px] whitespace-nowrap cursor-pointer ${
                  typeFilter === 'text-file'
                    ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface)] font-semibold text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                }`}
              >
                Arquivos texto ({folderCounts.textFiles})
              </button>
            </div>
            {listing?.description && (
              <span className="text-[11px] text-[var(--wiki-text-muted)] truncate max-w-md">
                {listing.description}
              </span>
            )}
          </div>
        </div>

        {/* Explorer 3-Pane Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">
          {/* Left Pane: Folder Tree */}
          <aside
            aria-label="Árvore de pastas do banco de dados"
            className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 space-y-1 max-h-[540px] overflow-y-auto"
          >
            <WikiUnifiedTreeWrapper
              activeSection="admin"
              activeAdminTab="db-browser"
            >
              <button
                type="button"
                onClick={() => navigateToPath('/')}
                className={`w-full flex items-center gap-1.5 px-2 py-1 text-left text-xs transition-colors cursor-pointer ${
                  currentPath === '/'
                    ? 'bg-[var(--wiki-surface)] font-semibold text-[var(--wiki-text)] border border-[var(--wiki-border-strong)]'
                    : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface)]'
                }`}
              >
                <Database className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
                <span className="truncate">Raiz (Firebase)</span>
              </button>

              <div className="pl-2 space-y-0.5">
                {ROOT_DATABASE_COLLECTIONS.map((col) => {
                  const colPath = `/${col.name}`;
                  const isActive = currentPath === colPath;
                  const hasSubfolders =
                    col.name === 'pages' ||
                    col.name === 'user_talks' ||
                    col.name === 'users';
                  const isExpanded = Boolean(expandedRoots[col.name]);
                  const isAncestorActive = currentPath.startsWith(`${colPath}/`);

                  return (
                    <div key={col.name} className="space-y-0.5">
                      <div className="flex items-center">
                        {hasSubfolders ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRoots((prev) => ({
                                ...prev,
                                [col.name]: !prev[col.name],
                              }))
                            }
                            aria-label={`Expandir pasta ${col.name}`}
                            className="p-1 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer shrink-0"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="w-3 h-3" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          <span className="w-5 shrink-0" aria-hidden="true" />
                        )}
                        <button
                          type="button"
                          onClick={() => navigateToPath(colPath)}
                          className={`flex-1 min-w-0 flex items-center gap-1.5 px-1.5 py-1 text-left text-xs transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[var(--wiki-surface)] font-semibold text-[var(--wiki-text)] border border-[var(--wiki-border-strong)]'
                              : isAncestorActive
                                ? 'font-medium text-[var(--wiki-accent)]'
                                : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface)]'
                          }`}
                        >
                          {isActive || isAncestorActive ? (
                            <FolderOpen className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
                          ) : (
                            <Folder className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate font-mono">{col.label}</span>
                        </button>
                      </div>

                      {hasSubfolders && isExpanded && col.name === 'pages' && (
                        <div className="pl-6 space-y-0.5">
                          {pages.slice(0, 24).map((p) => {
                            const revPath = `/pages/${p.slug}/revisions`;
                            const activeRev = currentPath === revPath;
                            return (
                              <button
                                key={p.slug}
                                type="button"
                                onClick={() => navigateToPath(revPath)}
                                className={`w-full flex items-center gap-1.5 px-1.5 py-0.5 text-left text-[11px] cursor-pointer ${
                                  activeRev
                                    ? 'bg-[var(--wiki-surface)] font-semibold text-[var(--wiki-text)] border border-[var(--wiki-border)]'
                                    : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] hover:bg-[var(--wiki-surface)]'
                                }`}
                              >
                                <Folder className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{p.slug}/revisions</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {hasSubfolders && isExpanded && col.name === 'user_talks' && (
                        <div className="pl-6 space-y-0.5">
                          {treeTalkUsers.slice(0, 24).map((u) => {
                            const talkPath = `/user_talks/${u.uid}/messages`;
                            const activeTalk = currentPath === talkPath;
                            return (
                              <button
                                key={u.uid}
                                type="button"
                                onClick={() => navigateToPath(talkPath)}
                                className={`w-full flex items-center gap-1.5 px-1.5 py-0.5 text-left text-[11px] cursor-pointer ${
                                  activeTalk
                                    ? 'bg-[var(--wiki-surface)] font-semibold text-[var(--wiki-text)] border border-[var(--wiki-border)]'
                                    : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] hover:bg-[var(--wiki-surface)]'
                                }`}
                              >
                                <Folder className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{u.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {hasSubfolders && isExpanded && col.name === 'users' && (
                        <div className="pl-6 space-y-0.5">
                          <button
                            type="button"
                            onClick={() => navigateToPath(`/users/${user.uid}/edits`)}
                            className={`w-full flex items-center gap-1.5 px-1.5 py-0.5 text-left text-[11px] cursor-pointer ${
                              currentPath === `/users/${user.uid}/edits`
                                ? 'bg-[var(--wiki-surface)] font-semibold text-[var(--wiki-text)] border border-[var(--wiki-border)]'
                                : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] hover:bg-[var(--wiki-surface)]'
                            }`}
                          >
                            <Folder className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">suas-edicoes/edits</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </WikiUnifiedTreeWrapper>
          </aside>

          {/* Center Pane: Folder Contents */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] flex flex-col max-h-[540px]">
            {listing?.readOnlyNotice && (
              <div className="px-3 py-2 border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] text-[11px] text-[var(--wiki-text-muted)]">
                {listing.readOnlyNotice}
              </div>
            )}

            {folderError && (
              <div
                role="alert"
                className="m-3 border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3 py-2 text-xs"
              >
                {folderError}
              </div>
            )}

            <div className="flex-1 overflow-auto">
              {loadingFolder ? (
                <div className="p-4 space-y-2">
                  {[0, 1, 2, 3, 4].map((row) => (
                    <div
                      key={row}
                      className="h-8 bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] animate-pulse"
                    />
                  ))}
                </div>
              ) : displayedItems.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Folder
                    className="w-8 h-8 text-[var(--wiki-text-muted)] mx-auto"
                    aria-hidden="true"
                  />
                  <p className="text-xs text-[var(--wiki-text-muted)]">
                    Esta pasta está vazia ou nenhum item corresponde ao filtro.
                  </p>
                  {listing?.canCreateHere && !isBlocked && (
                    <button
                      type="button"
                      onClick={handleStartCreateNewFile}
                      className="px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                    >
                      {listing.createHint ?? 'Criar primeiro arquivo'}
                    </button>
                  )}
                </div>
              ) : viewLayout === 'details' ? (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] z-10">
                    <tr className="text-[11px] font-semibold text-[var(--wiki-text-muted)]">
                      <th className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() => toggleSort('name')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Nome {sortField === 'name' ? (sortAsc ? '↑' : '↓') : ''}
                        </button>
                      </th>
                      <th className="py-2 px-2.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleSort('type')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Tipo {sortField === 'type' ? (sortAsc ? '↑' : '↓') : ''}
                        </button>
                      </th>
                      <th className="py-2 px-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleSort('size')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Tamanho {sortField === 'size' ? (sortAsc ? '↑' : '↓') : ''}
                        </button>
                      </th>
                      <th className="py-2 px-2.5 text-right whitespace-nowrap hidden sm:table-cell">
                        <button
                          type="button"
                          onClick={() => toggleSort('modified')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Modificado{' '}
                          {sortField === 'modified' ? (sortAsc ? '↑' : '↓') : ''}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--wiki-border)]">
                    {displayedItems.map((item) => {
                      const isSelected = activeItem?.id === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => handleItemSelect(item)}
                          onDoubleClick={() => handleItemDoubleClick(item)}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleItemDoubleClick(item);
                            }
                          }}
                          className={`select-none cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[var(--wiki-surface-alt)] font-medium text-[var(--wiki-text)]'
                              : 'hover:bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                          }`}
                        >
                          <td className="py-2 px-3 max-w-[200px]">
                            <div className="flex items-center gap-2 min-w-0">
                              {item.kind === 'folder' ? (
                                <Folder
                                  className="w-4 h-4 text-[var(--wiki-accent)] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <FileText
                                  className="w-4 h-4 text-[var(--wiki-text-muted)] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="truncate font-mono text-xs">
                                  {item.name}
                                </div>
                                {item.displaySubtitle && (
                                  <div className="truncate text-[11px] text-[var(--wiki-text-muted)] font-sans font-normal">
                                    {item.displaySubtitle}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-2 px-2.5 whitespace-nowrap text-[var(--wiki-text-muted)]">
                            {item.classification.typeLabel}
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap font-mono tabular-nums text-[var(--wiki-text-muted)]">
                            {item.kind === 'folder'
                              ? '—'
                              : formatBytesCompact(item.sizeBytes)}
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap tabular-nums text-[var(--wiki-text-muted)] hidden sm:table-cell">
                            {item.modifiedLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {displayedItems.map((item) => {
                    const isSelected = activeItem?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleItemSelect(item)}
                        onDoubleClick={() => handleItemDoubleClick(item)}
                        className={`p-2.5 border text-left transition-colors cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)]'
                            : 'border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-alt)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          {item.kind === 'folder' ? (
                            <Folder
                              className="w-6 h-6 text-[var(--wiki-accent)] shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <FileText
                              className="w-6 h-6 text-[var(--wiki-text-muted)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="text-[10px] font-mono text-[var(--wiki-text-muted)] tabular-nums">
                            {item.kind === 'folder'
                              ? 'PASTA'
                              : formatBytesCompact(item.sizeBytes)}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-[var(--wiki-text)] truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[var(--wiki-text-muted)] truncate">
                          {item.classification.typeLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Inspector / Text File Reader & Editor */}
          <div className="lg:col-span-4 flex flex-col max-h-[540px] bg-[var(--wiki-surface)]">
            {creatingNewFile ? (
              <div className="flex-1 flex flex-col p-3.5 space-y-3 overflow-auto">
                <div className="border-b border-[var(--wiki-border)] pb-2 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[var(--wiki-text)]">
                      Novo arquivo de texto (.json)
                    </h3>
                    <p className="text-[11px] text-[var(--wiki-text-muted)] font-mono">
                      Pasta: {currentPath}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatingNewFile(false)}
                    className="text-xs text-[var(--wiki-accent)] hover:underline cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
                <textarea
                  value={newFileJsonDraft}
                  onChange={(e) => setNewFileJsonDraft(e.target.value)}
                  rows={14}
                  spellCheck={false}
                  aria-label="Conteúdo JSON do novo arquivo de texto"
                  className="flex-1 w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-3 font-mono text-xs text-[var(--wiki-text)] leading-relaxed focus:outline-none focus:border-[var(--wiki-accent)]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={creatingSave}
                    onClick={() => void handleCreateNewFileSubmit()}
                    className="px-3.5 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer"
                  >
                    {creatingSave ? 'Gravando...' : 'Gravar no Firebase'}
                  </button>
                </div>
              </div>
            ) : !activeItem ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2 text-[var(--wiki-text-muted)]">
                <FileText className="w-8 h-8 opacity-60" aria-hidden="true" />
                <p className="text-xs max-w-xs leading-relaxed">
                  Selecione uma <strong className="text-[var(--wiki-text)]">Pasta</strong> ou um{' '}
                  <strong className="text-[var(--wiki-text)]">Arquivo de texto</strong> para inspecionar propriedades e conteúdo JSON. Clique duas vezes em uma pasta para abri-la.
                </p>
              </div>
            ) : activeItem.kind === 'folder' ? (
              <div className="flex-1 p-4 space-y-4">
                <div className="flex items-start gap-3 border-b border-[var(--wiki-border)] pb-3">
                  <Folder
                    className="w-8 h-8 text-[var(--wiki-accent)] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="font-mono text-sm font-semibold text-[var(--wiki-text)] break-words">
                      {activeItem.name}
                    </h3>
                    <p className="text-xs text-[var(--wiki-text-muted)] mt-0.5">
                      Tipo: {activeItem.classification.typeLabel} (Coleção Firestore)
                    </p>
                  </div>
                </div>

                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-[11px] text-[var(--wiki-text-muted)]">
                      Caminho
                    </dt>
                    <dd className="font-mono text-[var(--wiki-text)] break-all">
                      {activeItem.path}
                    </dd>
                  </div>
                  {activeItem.displaySubtitle && (
                    <div>
                      <dt className="text-[11px] text-[var(--wiki-text-muted)]">
                        Descrição
                      </dt>
                      <dd className="text-[var(--wiki-text)]">
                        {activeItem.displaySubtitle}
                      </dd>
                    </div>
                  )}
                </dl>

                <button
                  type="button"
                  onClick={() => navigateToPath(activeItem.path)}
                  className="px-3.5 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                >
                  Abrir pasta
                </button>
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0">
                {/* Text File Properties Header */}
                <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3.5 py-2.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-mono text-xs font-semibold text-[var(--wiki-text)] truncate">
                        {activeItem.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--wiki-text-muted)] mt-0.5 tabular-nums">
                        <span className="font-medium text-[var(--wiki-text)]">
                          {activeItem.classification.typeLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{activeItem.classification.mimeType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatBytesCompact(activeItem.sizeBytes)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeItem.lineCount} linhas</span>
                      </div>
                    </div>
                  </div>

                  {/* Inspector Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(activeItem.rawTextContent ?? '', 'text')
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] cursor-pointer"
                    >
                      {copiedKey === 'text' ? (
                        <Check className="w-3 h-3 text-[var(--wiki-accent)]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>{copiedKey === 'text' ? 'Copiado' : 'Copiar texto'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadTextFile(activeItem, false)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>.json</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadTextFile(activeItem, true)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>.txt</span>
                    </button>

                    {activeItem.openArticleSlug && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateSlug(activeItem.openArticleSlug as string)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:underline cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        <span>Abrir artigo</span>
                      </button>
                    )}

                    {activeItem.editableAsText && !isBlocked && !isEditingText && (
                      <button
                        type="button"
                        onClick={handleStartEditText}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        <span>Editar texto</span>
                      </button>
                    )}

                    {activeItem.deletable && !isBlocked && (
                      confirmDeleteId === activeItem.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === activeItem.id}
                            onClick={() => void handleConfirmDelete(activeItem)}
                            className="px-2 py-1 text-[11px] font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 cursor-pointer"
                          >
                            {deletingId === activeItem.id
                              ? 'Excluindo...'
                              : 'Confirmar exclusão'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === activeItem.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-[var(--wiki-text-muted)] hover:underline cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(activeItem.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface)] text-[var(--wiki-red-link)] hover:bg-[var(--wiki-alert-bg)] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>Excluir</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Text Content Area */}
                {isEditingText ? (
                  <div className="flex-1 flex flex-col p-3 space-y-2.5 min-h-0">
                    <textarea
                      value={textDraft}
                      onChange={(e) => setTextDraft(e.target.value)}
                      spellCheck={false}
                      aria-label={`Editar arquivo de texto ${activeItem.name}`}
                      className="flex-1 w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-2.5 font-mono text-xs text-[var(--wiki-text)] leading-relaxed focus:outline-none focus:border-[var(--wiki-accent)]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={savingText}
                        onClick={() => setIsEditingText(false)}
                        className="px-3 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] cursor-pointer"
                      >
                        Descartar
                      </button>
                      <button
                        type="button"
                        disabled={savingText}
                        onClick={() => void handleSaveTextEdit()}
                        className="px-3 py-1 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer"
                      >
                        {savingText ? 'Salvando...' : 'Salvar alterações'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 overflow-auto font-mono text-[12px] leading-[1.55]">
                    <table className="w-full border-collapse">
                      <tbody>
                        {(activeItem.rawTextContent ?? '').split('\n').map((line, idx) => (
                          <tr
                            key={idx}
                            className="hover:bg-[var(--wiki-surface-alt)] align-top"
                          >
                            <td className="w-9 select-none text-right pr-2 pl-1.5 py-0.5 text-[10px] text-[var(--wiki-text-muted)] border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="pl-2.5 pr-3 py-0.5 whitespace-pre-wrap break-words text-[var(--wiki-text)]">
                              {line || '\u00A0'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* OS Window Bottom Status Bar */}
        <footer className="border-t border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span>
            {displayedItems.length}{' '}
            {displayedItems.length === 1 ? 'item exibido' : 'itens exibidos'} (
            {folderCounts.folders}{' '}
            {folderCounts.folders === 1 ? 'pasta' : 'pastas'} ·{' '}
            {folderCounts.textFiles}{' '}
            {folderCounts.textFiles === 1
              ? 'arquivo de texto'
              : 'arquivos de texto'}
            )
          </span>
          <span>
            {activeItem
              ? `${activeItem.name} · ${activeItem.classification.typeLabel}${
                  activeItem.kind === 'text-file'
                    ? ` (${formatBytesCompact(activeItem.sizeBytes)})`
                    : ''
                }`
              : fullDisplayPath}
          </span>
        </footer>
      </div>
    </section>
  );
}
