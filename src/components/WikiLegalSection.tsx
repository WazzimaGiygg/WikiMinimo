import { ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { TranslationMessages } from '../lib/i18n';

export type LegalTab = 'privacy' | 'terms' | 'cookies';

export const PRIVACY_CONSENT_KEY = 'minimowiki_privacy_consent_v1';

export interface PrivacyConsentRecord {
  version: number;
  essentialAccepted: boolean;
  acknowledgedAt: string;
}

export function loadPrivacyConsent(): PrivacyConsentRecord | null {
  try {
    const raw = window.localStorage.getItem(PRIVACY_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PrivacyConsentRecord>;
    if (typeof parsed.essentialAccepted === 'boolean' && parsed.acknowledgedAt) {
      return {
        version: Number(parsed.version ?? 1),
        essentialAccepted: parsed.essentialAccepted,
        acknowledgedAt: String(parsed.acknowledgedAt),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function savePrivacyConsent(): PrivacyConsentRecord {
  const record: PrivacyConsentRecord = {
    version: 1,
    essentialAccepted: true,
    acknowledgedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(PRIVACY_CONSENT_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage access restrictions
  }
  return record;
}

interface WikiPrivacyNoticeBannerProps {
  msg: TranslationMessages;
  onAcceptEssential: () => void;
  onOpenLegal: (tab: LegalTab) => void;
}

export function WikiPrivacyNoticeBanner({
  msg,
  onAcceptEssential,
  onOpenLegal,
}: WikiPrivacyNoticeBannerProps) {
  return (
    <aside
      role="region"
      aria-label={msg.cookiePreferencesLink}
      className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-6 lg:px-10 py-3.5"
    >
      <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-[var(--wiki-text)] leading-relaxed max-w-4xl">
          <ShieldCheck
            className="w-4 h-4 shrink-0 text-[var(--wiki-accent)] mt-0.5"
            aria-hidden="true"
          />
          <p className="text-justify">{msg.cookieBannerText}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            {msg.cookieConfigureBtn}
          </button>
          <button
            type="button"
            onClick={onAcceptEssential}
            className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-accent-btn)] bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            {msg.cookieAcceptEssential}
          </button>
        </div>
      </div>
    </aside>
  );
}

interface WikiLegalModalProps {
  activeTab: LegalTab;
  lang: string;
  msg: TranslationMessages;
  consentRecord: PrivacyConsentRecord | null;
  onSelectTab: (tab: LegalTab) => void;
  onConfirmEssential: () => void;
  onResetConsent: () => void;
  onClose: () => void;
}

export function WikiLegalModal({
  activeTab,
  lang,
  msg,
  consentRecord,
  onSelectTab,
  onConfirmEssential,
  onResetConsent,
  onClose,
}: WikiLegalModalProps) {
  const isPortuguese = lang.toUpperCase() === 'PT';
  const [savedNotice, setSavedNotice] = useState(false);

  const handleConfirm = () => {
    onConfirmEssential();
    setSavedNotice(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="minimowiki-legal-title"
      className="fixed inset-0 z-50 bg-[var(--wiki-overlay)] flex items-center justify-center p-4"
    >
      <div className="bg-[var(--wiki-surface)] border border-[var(--wiki-border-strong)] w-full max-w-3xl max-h-[88vh] flex flex-col">
        <header className="border-b border-[var(--wiki-border)] px-6 py-4 flex items-center justify-between gap-4 bg-[var(--wiki-surface-alt)]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
            <h2
              id="minimowiki-legal-title"
              className="font-serif text-xl font-normal text-[var(--wiki-text)]"
            >
              {isPortuguese
                ? 'Conformidade Legal, Privacidade e Dados (LGPD · Marco Civil · RGPD/UE)'
                : 'Privacy, Legal Notice & Data Protection (GDPR · LGPD · Marco Civil)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={msg.close}
            className="p-1.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>

        <div className="border-b border-[var(--wiki-border)] px-6 flex flex-wrap items-center gap-6 text-sm bg-[var(--wiki-surface)]">
          <button
            type="button"
            onClick={() => {
              setSavedNotice(false);
              onSelectTab('privacy');
            }}
            className={`py-2.5 border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'privacy'
                ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
            }`}
          >
            {msg.privacyPolicyLink}
          </button>
          <button
            type="button"
            onClick={() => {
              setSavedNotice(false);
              onSelectTab('terms');
            }}
            className={`py-2.5 border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'terms'
                ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
            }`}
          >
            {msg.termsMarcoCivilLink}
          </button>
          <button
            type="button"
            onClick={() => {
              setSavedNotice(false);
              onSelectTab('cookies');
            }}
            className={`py-2.5 border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'cookies'
                ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
            }`}
          >
            {msg.cookiePreferencesLink}
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm text-[var(--wiki-text)] leading-relaxed text-justify">
          {activeTab === 'privacy' && (
            <>
              <section className="space-y-2">
                <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
                  {isPortuguese
                    ? '1. Controlador e Escopo (LGPD e RGPD Europeu)'
                    : '1. Data Controller & Scope (EU GDPR & Brazilian LGPD)'}
                </h3>
                <p>
                  {isPortuguese
                    ? 'O MinimoWiki integra o ecossistema independente WazzimaGiygg e trata dados pessoais estritamente necessários para autenticação e publicação colaborativa, em conformidade com a Lei Geral de Proteção de Dados do Brasil (LGPD — Lei nº 13.709/2018) e o Regulamento Geral sobre a Proteção de Dados da União Europeia (RGPD/GDPR — Regulamento (UE) 2016/679).'
                    : 'MinimoWiki is part of the WazzimaGiygg ecosystem and processes strictly necessary personal data for authentication and collaborative wiki publishing in compliance with the Brazilian General Data Protection Law (LGPD — Law No. 13.709/2018) and the EU General Data Protection Regulation (GDPR — Regulation (EU) 2016/679).'}
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
                  {isPortuguese
                    ? '2. Dados Coletados e Minimização (Art. 5º GDPR / Art. 6º LGPD)'
                    : '2. Data Collected & Minimization'}
                </h3>
                <ul className="list-disc pl-6 space-y-1.5">
                  <li>
                    <strong>
                      {isPortuguese
                        ? 'Dados de autenticação (Google Firebase Auth):'
                        : 'Authentication data (Google Firebase Auth):'}
                    </strong>{' '}
                    {isPortuguese
                      ? 'identificador único (UID), nome de exibição e endereço de e-mail verificado. O e-mail é mantido exclusivamente em registro privado (/users/{uid}) acessível somente ao titular e à administração do sistema, nunca sendo exposto em artigos públicos ou páginas de discussão.'
                      : 'unique user ID (UID), display name, and verified email address. Your email is stored strictly in your private user record (/users/{uid}) and is never exposed in public articles or talk pages.'}
                  </li>
                  <li>
                    <strong>
                      {isPortuguese
                        ? 'Contribuições colaborativas:'
                        : 'Collaborative contributions:'}
                    </strong>{' '}
                    {isPortuguese
                      ? 'artigos criados, revisões históricas imutáveis, comentários em páginas de discussão, apresentação opcional na página do usuário e nome público atribuído para autoria editorial.'
                      : 'created articles, immutable revision snapshots, talk page messages, optional user bio, and public attribution name.'}
                  </li>
                  <li>
                    <strong>
                      {isPortuguese
                        ? 'Sem venda ou perfilamento comercial:'
                        : 'No profiling or sale of data:'}
                    </strong>{' '}
                    {isPortuguese
                      ? 'o MinimoWiki não vende, aluga ou compartilha dados pessoais com anunciantes, nem realiza decisões automatizadas ou rastreamento comportamental.'
                      : 'MinimoWiki does not sell or share personal data with advertisers and does not perform automated profiling or behavioral tracking.'}
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
                  {isPortuguese
                    ? '3. Bases Legais e Transferência Internacional'
                    : '3. Lawful Bases & International Transfers'}
                </h3>
                <p>
                  {isPortuguese
                    ? 'O tratamento fundamenta-se no consentimento ao ingressar com conta Google (Art. 7º, I da LGPD / Art. 6º, 1, "a" do RGPD), na execução da funcionalidade solicitada pelo usuário (Art. 7º, V da LGPD / Art. 6º, 1, "b" do RGPD) e no legítimo interesse de segurança, moderação e integridade histórica da enciclopédia (Art. 7º, IX da LGPD / Art. 6º, 1, "f" do RGPD). Os dados são hospedados em infraestrutura Google Firebase / Google Cloud, sujeita a salvaguardas contratuais equivalentes às Cláusulas Contratuais-Padrão (Art. 33 LGPD / Capítulo V RGPD).'
                    : 'Processing relies on consent upon Google Sign-In (GDPR Art. 6(1)(a) / LGPD Art. 7(I)), performance of the requested wiki service (GDPR Art. 6(1)(b)), and legitimate interest in security, moderation, and editorial integrity (GDPR Art. 6(1)(f)). Data is hosted on Google Firebase / Google Cloud infrastructure protected under Standard Contractual Clauses (GDPR Chapter V / LGPD Art. 33).'}
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
                  {isPortuguese
                    ? '4. Direitos do Titular e Canal de Atendimento (DPO / Encarregado)'
                    : '4. Data Subject Rights & DPO Contact'}
                </h3>
                <p>
                  {isPortuguese
                    ? 'Nos termos do Art. 18 da LGPD e dos Arts. 15 a 22 do RGPD, você pode confirmar o tratamento, acessar, retificar, exportar seus dados em formato portátil (JSON) e excluir seu perfil privado diretamente na aba "Privacidade e Dados" da sua Página do usuário. Decisões administrativas e revisões colaborativas podem ser mantidas no histórico editorial para preservação da informação de interesse público (Art. 17º, 3, "a" do RGPD), sendo possível solicitar revisão, anonimização ou esclarecimentos junto ao Encarregado pelo portal oficial de suporte: '
                    : 'Under GDPR Arts. 15–22 and LGPD Art. 18, you may access, rectify, export (JSON portability), or delete your private profile directly from the "Privacy & Data" tab of your User Page. Administrative records and collaborative wiki revisions may be preserved for public-interest editorial integrity (GDPR Art. 17(3)(a)). For formal DPO inquiries or complaints, contact our support portal: '}
                  <a
                    href="https://support.wazzimagiygg.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    className="text-[var(--wiki-accent)] hover:underline"
                  >
                    https://support.wazzimagiygg.com/
                  </a>
                  {isPortuguese
                    ? '. Você também possui o direito de apresentar reclamação à ANPD (Brasil) ou à autoridade supervisora de proteção de dados do seu Estado-Membro na União Europeia.'
                    : '. You also retain the right to lodge a complaint with Brazil’s ANPD or your EU supervisory authority.'}
                </p>
              </section>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <section className="space-y-2">
                <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
                  {isPortuguese
                    ? '1. Marco Civil da Internet (Lei nº 12.965/2014)'
                    : '1. Brazilian Internet Bill of Rights (Marco Civil — Law No. 12.965/2014)'}
                </h3>
                <p>
                  {isPortuguese
                    ? 'O MinimoWiki observa os princípios da liberdade de expressão, proteção da privacidade, proteção de dados pessoais, neutralidade e transparência previstos no Marco Civil da Internet (Arts. 3º e 7º). As informações cadastrais e registros de autenticação são mantidos sob sigilo e somente podem ser disponibilizados mediante requerimento do próprio titular ou ordem judicial específica, nos termos da legislação brasileira.'
                    : 'MinimoWiki upholds freedom of expression, privacy, personal data protection, and operational transparency as set out in Brazil’s Marco Civil da Internet (Arts. 3 and 7). Account details and authentication records remain confidential and are only disclosed at the data subject’s request or upon specific judicial order.'}
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
                  {isPortuguese
                    ? '2. Registros de Aplicação e Histórico Editorial'
                    : '2. Application Logs & Editorial History'}
                </h3>
                <p>
                  {isPortuguese
                    ? 'Para segurança contra abusos, auditoria de integridade e cumprimento do dever de guarda de registros de acesso a aplicações de internet (Art. 15 do Marco Civil), cada criação, edição ou restauração de artigo registra data, hora UTC/servidor, identificador do colaborador e resumo da edição no histórico do artigo.'
                    : 'To ensure security, accountability, and compliance with application access record rules (Marco Civil Art. 15), every page creation, edit, and restoration records a server timestamp, contributor ID, and edit summary in the revision log.'}
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
                  {isPortuguese
                    ? '3. Responsabilidade de Conteúdo, Links Externos e Remoção (Arts. 19–21 / DSA)'
                    : '3. Content Responsibility, External Media & Notice-and-Takedown'}
                </h3>
                <p>
                  {isPortuguese
                    ? 'Os colaboradores são responsáveis pela veracidade, licenciamento e legalidade dos textos e das URLs de imagens externas incorporadas nos artigos. Imagens externas são carregadas com política referrerPolicy="no-referrer" para evitar o envio desnecessário de cabeçalhos de origem a servidores terceiros. Caso identifique conteúdo ilegal, violação de direitos autorais ou violação de intimidade/privacidade (Art. 21 do Marco Civil / EU Digital Services Act), solicite análise e remoção imediata pelo canal oficial: '
                    : 'Contributors are responsible for the accuracy, licensing, and lawfulness of submitted text and external image URLs. External images load with referrerPolicy="no-referrer" to minimize third-party metadata leakage. To report unlawful content, copyright infringement, or privacy violations (Marco Civil Arts. 19–21 / EU Digital Services Act), contact: '}
                  <a
                    href="https://support.wazzimagiygg.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    className="text-[var(--wiki-accent)] hover:underline"
                  >
                    https://support.wazzimagiygg.com/
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {activeTab === 'cookies' && (
            <>
              <section className="space-y-2">
                <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
                  {isPortuguese
                    ? 'Transparência sobre Cookies e Armazenamento Local (ePrivacy / LGPD / Marco Civil)'
                    : 'Cookies & Local Storage Transparency (EU ePrivacy / LGPD / Marco Civil)'}
                </h3>
                <p>
                  {isPortuguese
                    ? 'Em respeito à Diretiva ePrivacy da União Europeia, ao RGPD, à LGPD e ao Art. 7º, VIII e IX do Marco Civil da Internet, o MinimoWiki utiliza exclusivamente armazenamento estritamente necessário para funcionamento técnico:'
                    : 'In compliance with the EU ePrivacy Directive, GDPR, LGPD, and Marco Civil Art. 7, MinimoWiki uses strictly necessary technical storage only:'}
                </p>
                <div className="border border-[var(--wiki-border)] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border)] text-[var(--wiki-text-muted)]">
                        <th className="py-2 px-3">
                          {isPortuguese ? 'Mecanismo' : 'Mechanism'}
                        </th>
                        <th className="py-2 px-3">
                          {isPortuguese ? 'Finalidade' : 'Purpose'}
                        </th>
                        <th className="py-2 px-3">
                          {isPortuguese ? 'Categoria' : 'Category'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--wiki-border)]">
                      <tr>
                        <td className="py-2 px-3 font-mono">Firebase Auth / IndexedDB</td>
                        <td className="py-2 px-3">
                          {isPortuguese
                            ? 'Manter sua sessão autenticada via Google com segurança.'
                            : 'Maintains your authenticated Google session securely.'}
                        </td>
                        <td className="py-2 px-3">
                          {isPortuguese ? 'Estritamente essencial' : 'Strictly necessary'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono">minimowiki_privacy_consent_v1</td>
                        <td className="py-2 px-3">
                          {isPortuguese
                            ? 'Registra que você visualizou e confirmou as preferências de privacidade.'
                            : 'Stores your acknowledgement of privacy and storage preferences.'}
                        </td>
                        <td className="py-2 px-3">
                          {isPortuguese ? 'Estritamente essencial' : 'Strictly necessary'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono">minimowiki_first_article_seeded</td>
                        <td className="py-2 px-3">
                          {isPortuguese
                            ? 'Evita recriar o artigo inicial de boas-vindas após a primeira execução.'
                            : 'Prevents duplicating the starter article after initial setup.'}
                        </td>
                        <td className="py-2 px-3">
                          {isPortuguese ? 'Funcional essencial' : 'Essential functional'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono">minimowiki_theme_v1</td>
                        <td className="py-2 px-3">
                          {isPortuguese
                            ? 'Armazena localmente o tema visual escolhido (Editorial, Arquivístico, Ardósia ou Noturno).'
                            : 'Stores your chosen local visual theme (Editorial, Archival, Slate, or Dark).'}
                        </td>
                        <td className="py-2 px-3">
                          {isPortuguese ? 'Funcional essencial' : 'Essential functional'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-[var(--wiki-text-muted)]">
                  {isPortuguese
                    ? 'Não há cookies de publicidade, pixels de terceiros ou rastreadores analíticos.'
                    : 'There are zero advertising cookies, third-party pixels, or analytics trackers.'}
                </p>
              </section>

              <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4 space-y-3">
                <div className="text-xs text-[var(--wiki-text)]">
                  {consentRecord ? (
                    <span>
                      {isPortuguese
                        ? `Preferência confirmada em ${new Date(consentRecord.acknowledgedAt).toLocaleString('pt-BR')} (apenas armazenamento essencial).`
                        : `Preference confirmed on ${new Date(consentRecord.acknowledgedAt).toLocaleString('en-US')} (essential storage only).`}
                    </span>
                  ) : (
                    <span>
                      {isPortuguese
                        ? 'Aguardando confirmação do aviso de armazenamento essencial.'
                        : 'Awaiting confirmation of essential storage notice.'}
                    </span>
                  )}
                </div>
                {savedNotice && (
                  <p className="text-xs text-[var(--wiki-success-text)]">
                    {isPortuguese
                      ? 'Preferência salva com sucesso.'
                      : 'Preference saved successfully.'}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="px-3.5 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors cursor-pointer"
                  >
                    {msg.cookieAcceptEssential}
                  </button>
                  {consentRecord && (
                    <button
                      type="button"
                      onClick={() => {
                        setSavedNotice(false);
                        onResetConsent();
                      }}
                      className="px-3.5 py-1.5 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors cursor-pointer"
                    >
                      {isPortuguese
                        ? 'Exibir aviso novamente'
                        : 'Show notice banner again'}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <footer className="border-t border-[var(--wiki-border)] px-6 py-3 bg-[var(--wiki-surface-alt)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-sm border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors cursor-pointer"
          >
            {msg.close}
          </button>
        </footer>
      </div>
    </div>
  );
}
