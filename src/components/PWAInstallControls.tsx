import { Download, Monitor, Share2, Smartphone, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PwaCopy {
  installBtn: string;
  installAppShort: string;
  modalTitle: string;
  desktopHeading: string;
  desktopSteps: string;
  mobileAndroidHeading: string;
  mobileAndroidSteps: string;
  mobileIosHeading: string;
  mobileIosSteps: string;
  closeBtn: string;
  offlineNotice: string;
}

const PWA_COPY: Record<string, PwaCopy> = {
  PT: {
    installBtn: 'Instalar App',
    installAppShort: 'App',
    modalTitle: 'Instalar MinimoWiki no Computador e Celular',
    desktopHeading: 'Computador (Windows, macOS, Linux)',
    desktopSteps:
      'No Chrome, Edge ou navegador compatível, clique no ícone de instalação na barra de endereços ou abra o menu do navegador e selecione "Instalar MinimoWiki" para executar em janela dedicada.',
    mobileAndroidHeading: 'Celular Android',
    mobileAndroidSteps:
      'Abra o menu (⋮) no Chrome ou Edge e toque em "Instalar aplicativo" ou "Adicionar à tela inicial".',
    mobileIosHeading: 'iPhone e iPad (Safari)',
    mobileIosSteps:
      'Toque no botão Compartilhar na barra do Safari e selecione "Adicionar à Tela de Início".',
    closeBtn: 'Fechar',
    offlineNotice: 'Modo offline — exibindo conteúdo em cache.',
  },
  EN: {
    installBtn: 'Install App',
    installAppShort: 'App',
    modalTitle: 'Install MinimoWiki on Computer & Mobile',
    desktopHeading: 'Desktop (Windows, macOS, Linux)',
    desktopSteps:
      'In Chrome, Edge, or a compatible browser, click the install icon in the address bar or open the browser menu and select "Install MinimoWiki" for standalone window mode.',
    mobileAndroidHeading: 'Android Phone',
    mobileAndroidSteps:
      'Open the browser menu (⋮) in Chrome or Edge and tap "Install app" or "Add to Home screen".',
    mobileIosHeading: 'iPhone & iPad (Safari)',
    mobileIosSteps:
      'Tap the Share button in Safari toolbar, scroll down, and tap "Add to Home Screen".',
    closeBtn: 'Close',
    offlineNotice: 'Offline mode — cached data is active.',
  },
  ES: {
    installBtn: 'Instalar App',
    installAppShort: 'App',
    modalTitle: 'Instalar MinimoWiki en Computadora y Móvil',
    desktopHeading: 'Computadora (Windows, macOS, Linux)',
    desktopSteps:
      'En Chrome, Edge o navegador compatible, haz clic en el icono de instalación de la barra de direcciones o abre el menú y elige "Instalar MinimoWiki".',
    mobileAndroidHeading: 'Teléfono Android',
    mobileAndroidSteps:
      'Abre el menú (⋮) en Chrome o Edge y toca "Instalar aplicación" o "Añadir a la pantalla de inicio".',
    mobileIosHeading: 'iPhone y iPad (Safari)',
    mobileIosSteps:
      'Toca Compartir en la barra de Safari y selecciona "Añadir a la pantalla de inicio".',
    closeBtn: 'Cerrar',
    offlineNotice: 'Modo sin conexión — usando datos en caché.',
  },
  FR: {
    installBtn: 'Installer l’app',
    installAppShort: 'App',
    modalTitle: 'Installer MinimoWiki sur Ordinateur et Mobile',
    desktopHeading: 'Ordinateur (Windows, macOS, Linux)',
    desktopSteps:
      'Dans Chrome, Edge ou un navigateur compatible, cliquez sur l’icône d’installation dans la barre d’adresse ou sélectionnez « Installer MinimoWiki ».',
    mobileAndroidHeading: 'Téléphone Android',
    mobileAndroidSteps:
      'Ouvrez le menu (⋮) dans Chrome ou Edge et appuyez sur « Installer l’application ».',
    mobileIosHeading: 'iPhone et iPad (Safari)',
    mobileIosSteps:
      'Touchez Partager dans Safari, puis choisissez « Sur l’écran d’accueil ».',
    closeBtn: 'Fermer',
    offlineNotice: 'Mode hors ligne — cache local actif.',
  },
  DE: {
    installBtn: 'App installieren',
    installAppShort: 'App',
    modalTitle: 'MinimoWiki auf Computer & Handy installieren',
    desktopHeading: 'Computer (Windows, macOS, Linux)',
    desktopSteps:
      'Klicken Sie in Chrome oder Edge auf das Installationssymbol in der Adressleiste oder wählen Sie im Menü „MinimoWiki installieren“.',
    mobileAndroidHeading: 'Android-Smartphone',
    mobileAndroidSteps:
      'Öffnen Sie das Menü (⋮) in Chrome oder Edge und tippen Sie auf „App installieren“.',
    mobileIosHeading: 'iPhone & iPad (Safari)',
    mobileIosSteps:
      'Tippen Sie in Safari auf „Teilen“ und anschließend auf „Zum Home-Bildschirm“.',
    closeBtn: 'Schließen',
    offlineNotice: 'Offline-Modus — Zwischengespeicherte Daten aktiv.',
  },
  IT: {
    installBtn: 'Installa App',
    installAppShort: 'App',
    modalTitle: 'Installa MinimoWiki su Computer e Cellulare',
    desktopHeading: 'Computer (Windows, macOS, Linux)',
    desktopSteps:
      'In Chrome, Edge o browser compatibile, fai clic sull’icona di installazione nella barra degli indirizzi o scegli "Installa MinimoWiki".',
    mobileAndroidHeading: 'Smartphone Android',
    mobileAndroidSteps:
      'Apri il menu (⋮) in Chrome o Edge e tocca "Installa app" o "Aggiungi a schermata Home".',
    mobileIosHeading: 'iPhone e iPad (Safari)',
    mobileIosSteps:
      'Tocca Condividi in Safari e seleziona "Aggiungi alla schermata Home".',
    closeBtn: 'Chiudi',
    offlineNotice: 'Modalità offline — dati nella cache in uso.',
  },
};

function resolveCopy(lang: string): PwaCopy {
  return PWA_COPY[lang.toUpperCase()] ?? PWA_COPY.PT;
}

export function PWAInstallButton({ lang }: { lang: string }) {
  const { isInstallable, isInstalled, isIOS, isMobile, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const copy = resolveCopy(lang);

  // Automatically hide once running in installed standalone desktop/mobile mode
  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleAction()}
        title={copy.modalTitle}
        className={
          isInstallable
            ? 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : isMobile || isIOS ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{copy.installBtn}</span>
        <span className="sm:hidden">{copy.installAppShort}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--wiki-border)] pb-2.5">
              <h2
                id="pwa-install-dialog-title"
                className="font-serif text-lg font-normal text-[var(--wiki-text)]"
              >
                {copy.modalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={copy.closeBtn}
                className="p-1 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm leading-relaxed">
              <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3 space-y-1">
                <p className="font-semibold text-[var(--wiki-text)] flex items-center gap-1.5">
                  <Monitor className="w-4 h-4 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
                  <span>{copy.desktopHeading}</span>
                </p>
                <p className="text-[var(--wiki-text-muted)]">{copy.desktopSteps}</p>
              </div>

              <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3 space-y-1">
                <p className="font-semibold text-[var(--wiki-text)] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
                  <span>{copy.mobileAndroidHeading}</span>
                </p>
                <p className="text-[var(--wiki-text-muted)]">{copy.mobileAndroidSteps}</p>
              </div>

              <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3 space-y-1">
                <p className="font-semibold text-[var(--wiki-text)] flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
                  <span>{copy.mobileIosHeading}</span>
                </p>
                <p className="text-[var(--wiki-text-muted)]">{copy.mobileIosSteps}</p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
              >
                {copy.closeBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator({ lang }: { lang: string }) {
  const isOnline = useOnlineStatus();
  const copy = resolveCopy(lang);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3 py-2 text-xs font-medium shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{copy.offlineNotice}</span>
    </div>
  );
}
