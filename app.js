/* IPCC Agent — application de l'agent (navigateur)
   - Mode serveur : données dans la base SQLite via /api (node server.js)
   - Mode démo : si aucun serveur n'est trouvé (GitHub Pages), données dans le navigateur
   - Téléphonie : JsSIP (WebRTC) vers Asterisk/FreeSWITCH quand les paramètres SIP sont remplis */
'use strict';
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const mmss = s => p2(Math.floor(s / 60)) + ':' + p2(Math.floor(s % 60));
const hms = s => p2(Math.floor(s / 3600)) + ':' + mmss(s % 3600);
const hm = iso => { if (!iso) return ''; const d = new Date(iso); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const dt = iso => { if (!iso) return '—'; const d = new Date(iso); return d.getDate() + ' ' + d.toLocaleString(L(), { month: 'short' }) + ' ' + d.getFullYear() + ', ' + hm(iso); };
const dayKey = d => { d = new Date(d); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const isToday = iso => iso && dayKey(iso) === dayKey(new Date());
const nowIso = () => new Date().toISOString();
const clean = v => String(v || '').replace(/[^\d+]/g, '');
const fmt = n => { n = clean(n); return !n ? '' : n.startsWith('+') ? n : n.length === 8 ? '+222' + n : n; };
const local8 = n => clean(n).replace(/^\+?222/, '');
const PH = '<span class="ph"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg></span>';
const INBOX = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 2h6l1-2h5"/></svg>';

// ---------------- traductions ----------------
const T = {
en: { sWork: 'WORK', sDesign: 'DESIGN', sInsight: 'INSIGHT', workspace: 'Workspace', customers: 'Customers', tickets: 'Tickets', complaints: 'Complaints', kb: 'Knowledge base', quality: 'Quality', agent: 'Agent', AGENT: 'AGENT',
  spOff: 'Softphone not connected', spMsg: 'Calls will not ring in this browser until it reconnects. · Registering again', spNone: 'No SIP account is set yet. Open Audio settings to add it, or use “Test incoming call”.', spWait: 'Softphone connecting…', spOk: 'Softphone connected', spOkMsg: 'Calls to {did} will ring in this browser when you are Available.', spFail: 'Registration failed: {r}',
  recon: 'Reconnect', audio: 'Audio settings', today: 'Today', handled: 'Handled', missed: 'Missed', avg: 'Avg talk', newCall: 'New call', call: 'Call', active: 'Active', preview: 'Preview dialing', history: 'History', breaks: 'My breaks today', recent: 'My recent calls', dial: 'Dial',
  noAct: 'No active interactions. Set yourself Available to receive calls and chats.', onCall: 'On a call', ringing: 'Incoming call', dialing: 'Calling…', answer: 'Answer', decline: 'Decline', hangup: 'End call', mute: 'Mute', unmute: 'Unmute', hold: 'Hold', resume: 'Resume', notes: 'Call notes…', gotAns: 'Answered', noAns: 'No answer', telNote: 'No softphone: the call opens your phone dialer. Mark how it ended.', test: 'test', unknown: 'Unknown caller',
  offline: 'Offline', available: 'Available', break: 'Break', tech: 'Technical issue', login: 'Log in to queues', logout: 'Log out of queues', answered: 'Answered', missedS: 'Missed', none: 'Nothing here yet', inProg: 'in progress',
  cuLead: 'Everyone who has contacted the contact center. Callers are matched to a customer by phone number.', atRisk: 'At risk', atRiskS: 'Repeated or open complaints', contacted: 'Contacted in 30 days', contactedS: 'On any channel', openAct: 'My open activities', openActS: 'None overdue', search: 'Search name or number', city: 'City', myCu: 'My customers', openCmp: 'Open complaint', addCu: 'New customer', name: 'Name', phone: 'Phone', channels: 'Channels', owner: 'Owner', openTasks: 'Open tasks', lastContact: 'Last contact', segment: 'Segment',
  tiLead: 'Tickets created by agents or automatically (dropped call: High; CRM lookup failure: Medium; voicemail: Medium). SLA timers escalate on breach.', newTicket: 'New ticket', subject: 'Subject', priority: 'Priority', status: 'Status', source: 'Source', due: 'Due', created: 'Created', open: 'Open', inprog: 'In progress', closed: 'Closed', high: 'High', medium: 'Medium', low: 'Low', overdue: 'Overdue',
  coLead: 'Customer complaints. Each complaint is recorded with a reference, a category, the serving area and the channel.', record: 'Record complaint', days: '{n} days', total: 'Total', resolved: 'Resolved', avgRes: 'average {h} h to resolve', mostArea: 'Most affected area', perDay: 'Complaints per day by category', byArea: 'By serving area', ref: 'Reference', category: 'Category', area: 'Serving area', channel: 'Channel', description: 'Description', allCh: 'All channels', resolve: 'Resolve', reopen: 'Reopen',
  kbLead: 'Articles used by agents and by suggested replies.', ask: 'Ask a question to test the search', newArt: 'New article', title: 'Title', lang: 'Language', body: 'Text',
  qaLead: 'Each call receives an automated score against the scorecard. Low or critical results are queued for a QA analyst; agents acknowledge their feedback.', evals: 'Evaluations', crit: 'Critical failures', ack: 'Acknowledged', by: 'By', score: 'Score', critical: 'Critical', acknowledge: 'Acknowledge', callCol: 'Call',
  save: 'Save', cancel: 'Cancel', del: 'Delete', edit: 'Edit', close: 'Close', sipTitle: 'Softphone & audio', wss: 'WebSocket server (WSS)', domain: 'SIP domain', sipUser: 'Extension / user', sipPass: 'Password', display: 'Display name', did: 'Test number (DID)', mic: 'Microphone', testIn: 'Test incoming call', testFrom: 'Caller number for the test', sipNote: 'These come from the company (Asterisk/FreeSWITCH administrator). Without them, use the test call to try the whole flow.', demo: 'Demo mode: data is kept in this browser only.', saved: 'Saved', confirmDel: 'Delete this item?', yes: 'Yes, delete', autoTicket: 'Missed call from {n}', noMic: 'Microphone access was refused.' },
fr: { sWork: 'TRAVAIL', sDesign: 'CONCEPTION', sInsight: 'ANALYSE', workspace: 'Espace de travail', customers: 'Clients', tickets: 'Tickets', complaints: 'Réclamations', kb: 'Base de connaissances', quality: 'Qualité', agent: 'Agent', AGENT: 'AGENT',
  spOff: 'Softphone non connecté', spMsg: 'Les appels ne sonneront pas dans ce navigateur jusqu\'à la reconnexion. · Nouvel enregistrement', spNone: 'Aucun compte SIP n\'est encore saisi. Ouvrez Paramètres audio, ou utilisez « Tester un appel entrant ».', spWait: 'Connexion du softphone…', spOk: 'Softphone connecté', spOkMsg: 'Les appels vers le {did} sonneront ici quand vous êtes Disponible.', spFail: 'Échec d\'enregistrement : {r}',
  recon: 'Reconnecter', audio: 'Paramètres audio', today: 'Aujourd\'hui', handled: 'Traités', missed: 'Manqués', avg: 'Durée moy.', newCall: 'Nouvel appel', call: 'Appeler', active: 'Actifs', preview: 'Numérotation en aperçu', history: 'Historique', breaks: 'Mes pauses du jour', recent: 'Mes appels récents', dial: 'Composer',
  noAct: 'Aucune interaction active. Passez en Disponible pour recevoir appels et chats.', onCall: 'En appel', ringing: 'Appel entrant', dialing: 'Appel en cours…', answer: 'Répondre', decline: 'Refuser', hangup: 'Raccrocher', mute: 'Muet', unmute: 'Micro', hold: 'Attente', resume: 'Reprendre', notes: 'Notes d\'appel…', gotAns: 'Répondu', noAns: 'Sans réponse', telNote: 'Pas de softphone : l\'appel ouvre le composeur du téléphone. Indiquez comment il s\'est terminé.', test: 'test', unknown: 'Appelant inconnu',
  offline: 'Hors ligne', available: 'Disponible', break: 'Pause', tech: 'Problème technique', login: 'Se connecter aux files', logout: 'Se déconnecter des files', answered: 'Répondu', missedS: 'Manqué', none: 'Rien pour l\'instant', inProg: 'en cours',
  cuLead: 'Toutes les personnes ayant contacté le centre. Les appelants sont reconnus par leur numéro.', atRisk: 'À risque', atRiskS: 'Réclamations répétées ou ouvertes', contacted: 'Contactés en 30 jours', contactedS: 'Tous canaux', openAct: 'Mes activités ouvertes', openActS: 'Aucune en retard', search: 'Nom ou numéro', city: 'Ville', myCu: 'Mes clients', openCmp: 'Réclamation ouverte', addCu: 'Nouveau client', name: 'Nom', phone: 'Téléphone', channels: 'Canaux', owner: 'Responsable', openTasks: 'Tâches ouvertes', lastContact: 'Dernier contact', segment: 'Segment',
  tiLead: 'Tickets créés par les agents ou automatiquement (appel coupé : Haute ; échec de recherche CRM : Moyenne ; messagerie : Moyenne). Les délais SLA escaladent en cas de dépassement.', newTicket: 'Nouveau ticket', subject: 'Objet', priority: 'Priorité', status: 'Statut', source: 'Source', due: 'Échéance', created: 'Créé', open: 'Ouvert', inprog: 'En cours', closed: 'Clos', high: 'Haute', medium: 'Moyenne', low: 'Basse', overdue: 'En retard',
  coLead: 'Réclamations des clients. Chacune est enregistrée avec une référence, une catégorie, la zone desservie et le canal.', record: 'Enregistrer une réclamation', days: '{n} jours', total: 'Total', resolved: 'Résolues', avgRes: 'moyenne {h} h pour résoudre', mostArea: 'Zone la plus touchée', perDay: 'Réclamations par jour et par catégorie', byArea: 'Par zone desservie', ref: 'Référence', category: 'Catégorie', area: 'Zone desservie', channel: 'Canal', description: 'Description', allCh: 'Tous les canaux', resolve: 'Résoudre', reopen: 'Rouvrir',
  kbLead: 'Articles utilisés par les agents et par les réponses suggérées.', ask: 'Posez une question pour tester la recherche', newArt: 'Nouvel article', title: 'Titre', lang: 'Langue', body: 'Texte',
  qaLead: 'Chaque appel reçoit une note automatique selon la grille. Les résultats faibles ou critiques vont à un analyste qualité ; les agents prennent connaissance du retour.', evals: 'Évaluations', crit: 'Échecs critiques', ack: 'Pris en compte', by: 'Par', score: 'Note', critical: 'Critique', acknowledge: 'Prendre en compte', callCol: 'Appel',
  save: 'Enregistrer', cancel: 'Annuler', del: 'Supprimer', edit: 'Modifier', close: 'Fermer', sipTitle: 'Softphone et audio', wss: 'Serveur WebSocket (WSS)', domain: 'Domaine SIP', sipUser: 'Extension / utilisateur', sipPass: 'Mot de passe', display: 'Nom affiché', did: 'Numéro de test (SDA)', mic: 'Microphone', testIn: 'Tester un appel entrant', testFrom: 'Numéro appelant pour le test', sipNote: 'Ces valeurs viennent de la société (administrateur Asterisk/FreeSWITCH). Sans elles, utilisez l\'appel de test pour essayer tout le parcours.', demo: 'Mode démo : les données restent dans ce navigateur.', saved: 'Enregistré', confirmDel: 'Supprimer cet élément ?', yes: 'Oui, supprimer', autoTicket: 'Appel manqué du {n}', noMic: 'L\'accès au microphone a été refusé.' },
ar: { sWork: 'العمل', sDesign: 'التصميم', sInsight: 'التحليل', workspace: 'مساحة العمل', customers: 'العملاء', tickets: 'التذاكر', complaints: 'الشكاوى', kb: 'قاعدة المعرفة', quality: 'الجودة', agent: 'موظف', AGENT: 'موظف',
  spOff: 'الهاتف البرمجي غير متصل', spMsg: 'لن ترن المكالمات في هذا المتصفح حتى يُعاد الاتصال. · جارٍ التسجيل مجددًا', spNone: 'لم يُدخل حساب SIP بعد. افتح إعدادات الصوت لإضافته، أو استعمل «تجربة مكالمة واردة».', spWait: 'جارٍ اتصال الهاتف البرمجي…', spOk: 'الهاتف البرمجي متصل', spOkMsg: 'المكالمات إلى {did} سترن هنا عندما تكون متاحًا.', spFail: 'فشل التسجيل: {r}',
  recon: 'إعادة الاتصال', audio: 'إعدادات الصوت', today: 'اليوم', handled: 'المعالَجة', missed: 'الفائتة', avg: 'متوسط المدة', newCall: 'مكالمة جديدة', call: 'اتصال', active: 'النشطة', preview: 'الاتصال المسبق', history: 'السجل', breaks: 'استراحاتي اليوم', recent: 'مكالماتي الأخيرة', dial: 'اتصال',
  noAct: 'لا توجد تفاعلات نشطة. اجعل حالتك متاحًا لاستقبال المكالمات والمحادثات.', onCall: 'في مكالمة', ringing: 'مكالمة واردة', dialing: 'جارٍ الاتصال…', answer: 'رد', decline: 'رفض', hangup: 'إنهاء المكالمة', mute: 'كتم', unmute: 'إلغاء الكتم', hold: 'انتظار', resume: 'استئناف', notes: 'ملاحظات المكالمة…', gotAns: 'تم الرد', noAns: 'لم يتم الرد', telNote: 'لا يوجد هاتف برمجي: المكالمة تفتح لوحة الاتصال في هاتفك. حدّد كيف انتهت.', test: 'تجربة', unknown: 'متصل غير معروف',
  offline: 'غير متصل', available: 'متاح', break: 'استراحة', tech: 'مشكلة تقنية', login: 'الدخول إلى الطوابير', logout: 'الخروج من الطوابير', answered: 'تم الرد', missedS: 'فائتة', none: 'لا شيء بعد', inProg: 'جارية',
  cuLead: 'كل من تواصل مع مركز الاتصال. يُتعرّف على المتصل من رقمه.', atRisk: 'معرّضون للخطر', atRiskS: 'شكاوى متكررة أو مفتوحة', contacted: 'تواصلوا خلال 30 يومًا', contactedS: 'عبر كل القنوات', openAct: 'أنشطتي المفتوحة', openActS: 'لا شيء متأخر', search: 'الاسم أو الرقم', city: 'المدينة', myCu: 'عملائي', openCmp: 'شكوى مفتوحة', addCu: 'عميل جديد', name: 'الاسم', phone: 'الهاتف', channels: 'القنوات', owner: 'المسؤول', openTasks: 'مهام مفتوحة', lastContact: 'آخر تواصل', segment: 'الفئة',
  tiLead: 'تذاكر ينشئها الموظفون أو تُنشأ تلقائيًا (مكالمة مقطوعة: عالية؛ فشل البحث في CRM: متوسطة؛ بريد صوتي: متوسطة). تُصعَّد عند تجاوز مهلة SLA.', newTicket: 'تذكرة جديدة', subject: 'الموضوع', priority: 'الأولوية', status: 'الحالة', source: 'المصدر', due: 'الموعد', created: 'أُنشئت', open: 'مفتوحة', inprog: 'قيد المعالجة', closed: 'مغلقة', high: 'عالية', medium: 'متوسطة', low: 'منخفضة', overdue: 'متأخرة',
  coLead: 'شكاوى العملاء. تُسجَّل كل شكوى برقم مرجعي وفئة والمنطقة المخدومة والقناة.', record: 'تسجيل شكوى', days: '{n} يومًا', total: 'المجموع', resolved: 'المحلولة', avgRes: 'متوسط الحل {h} ساعة', mostArea: 'المنطقة الأكثر تأثرًا', perDay: 'الشكاوى يوميًا حسب الفئة', byArea: 'حسب المنطقة المخدومة', ref: 'المرجع', category: 'الفئة', area: 'المنطقة', channel: 'القناة', description: 'الوصف', allCh: 'كل القنوات', resolve: 'حل', reopen: 'إعادة فتح',
  kbLead: 'مقالات يستعملها الموظفون والردود المقترحة.', ask: 'اكتب سؤالًا لتجربة البحث', newArt: 'مقال جديد', title: 'العنوان', lang: 'اللغة', body: 'النص',
  qaLead: 'كل مكالمة تحصل على تقييم آلي حسب بطاقة التقييم. النتائج الضعيفة أو الحرجة تُحال إلى محلل الجودة، ويطّلع الموظفون على الملاحظات.', evals: 'التقييمات', crit: 'إخفاقات حرجة', ack: 'تم الاطلاع', by: 'بواسطة', score: 'النتيجة', critical: 'حرج', acknowledge: 'اطّلعت', callCol: 'المكالمة',
  save: 'حفظ', cancel: 'إلغاء', del: 'حذف', edit: 'تعديل', close: 'إغلاق', sipTitle: 'الهاتف البرمجي والصوت', wss: 'خادم WebSocket ‏(WSS)', domain: 'نطاق SIP', sipUser: 'الرقم الداخلي / المستخدم', sipPass: 'كلمة المرور', display: 'الاسم الظاهر', did: 'رقم التجربة (DID)', mic: 'الميكروفون', testIn: 'تجربة مكالمة واردة', testFrom: 'رقم المتصل في التجربة', sipNote: 'هذه البيانات تعطيها الشركة (مسؤول Asterisk أو FreeSWITCH). بدونها، جرّب كل المسار بمكالمة التجربة.', demo: 'وضع تجريبي: البيانات محفوظة في هذا المتصفح فقط.', saved: 'تم الحفظ', confirmDel: 'حذف هذا العنصر؟', yes: 'نعم، احذف', autoTicket: 'مكالمة فائتة من {n}', noMic: 'رُفض الوصول إلى الميكروفون.' }
};
const LOC = { en: 'en-GB', fr: 'fr-FR', ar: 'ar' };
const L = () => LOC[S.lang] || 'en-GB';
const t = (k, v) => { let s = (T[S.lang] && T[S.lang][k]) ?? T.en[k] ?? k; if (v) for (const x in v) s = s.replace('{' + x + '}', v[x]); return s; };

// ---------------- préférences locales ----------------
const PK = 'ipcc-prefs-v1';
let P = { lang: 'en', status: 'off', sip: {} };
try { Object.assign(P, JSON.parse(localStorage.getItem(PK) || '{}')); } catch (e) {}
const savePrefs = () => { try { localStorage.setItem(PK, JSON.stringify(P)); } catch (e) {} };
const S = { get lang() { return P.lang; } };

// ---------------- accès aux données ----------------
const TABLES = ['customers', 'tickets', 'complaints', 'kb', 'calls', 'breaks', 'quality'];
const D = Object.fromEntries(TABLES.map(x => [x, []]));
let API = null, SERVER_CFG = null;

const ServerApi = {
  mode: 'server',
  async req(method, url, body) {
    const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error((await r.text()) || r.status);
    return r.json();
  },
  list: t => ServerApi.req('GET', '/api/' + t + '?limit=2000'),
  create: (t, b) => ServerApi.req('POST', '/api/' + t, b),
  update: (t, id, b) => ServerApi.req('PATCH', '/api/' + t + '/' + id, b),
  remove: (t, id) => ServerApi.req('DELETE', '/api/' + t + '/' + id),
  simulate: from => ServerApi.req('POST', '/api/incoming', { from, simulated: true })
};

const LK = 'ipcc-local-db-v1';
const SEED_KB = [
  ['Consulter son solde', 'Billing', 'fr', 'Le client compose le code USSD de consultation du solde ou appelle le serveur vocal. Le solde principal et les forfaits actifs s\'affichent aussitôt. Ce service est gratuit.'],
  ['Moyens de paiement des factures', 'Billing', 'fr', 'Les factures se règlent en agence, par mobile money depuis l\'application ou par virement. Le paiement apparaît sur le compte sous 24 heures.'],
  ['Déposer une réclamation', 'Complaints', 'fr', 'Une réclamation peut être déposée par téléphone, WhatsApp ou en agence. Donner au client le numéro de référence. Délai de réponse : 48 heures ouvrées.'],
  ['Activer un forfait internet', 'Offers', 'fr', 'Le client compose le code USSD des forfaits et choisit l\'offre voulue. Le forfait est actif dès réception du SMS de confirmation.'],
  ['Remplacer une carte SIM', 'Services', 'fr', 'Le remplacement se fait en agence sur présentation d\'une pièce d\'identité. Le numéro et le solde sont conservés.'],
  ['Roaming', 'Services', 'en', 'International roaming is activated on request in any shop or by WhatsApp. Calls abroad are billed per minute; mobile data abroad needs a roaming bundle.'],
  ['Configurer Internet (APN)', 'Technical', 'fr', 'Dans les réglages du téléphone, créer un point d\'accès avec le nom APN de l\'opérateur, sans nom d\'utilisateur ni mot de passe, puis redémarrer. Si le problème persiste, vérifier que les données mobiles sont activées.'],
  ['معرفة الرصيد', 'Billing', 'ar', 'يطلب العميل رمز USSD الخاص بالرصيد أو يتصل بالخادم الصوتي، فيظهر الرصيد الرئيسي والباقات النشطة فورًا. الخدمة مجانية.'],
  ['تفعيل باقة الإنترنت', 'Offers', 'ar', 'يطلب العميل رمز الباقات ويختار الباقة المناسبة. تصبح الباقة فعالة بمجرد وصول رسالة التأكيد.'],
  ['Appel coupé ou mauvaise qualité réseau', 'Technical', 'fr', 'Demander la zone, l\'heure et le type de téléphone. Si plusieurs clients de la même zone signalent le problème, enregistrer une réclamation « Network and data » avec la zone desservie.']
];
const LocalApi = {
  mode: 'local',
  db: null,
  load() {
    if (this.db) return this.db;
    try { this.db = JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) {}
    if (!this.db) {
      this.db = { seq: 0 };
      TABLES.forEach(x => this.db[x] = []);
      SEED_KB.forEach(([title, category, lang, body]) => this.db.kb.push({ id: ++this.db.seq, title, category, lang, body, created_at: nowIso() }));
    }
    return this.db;
  },
  persist() { try { localStorage.setItem(LK, JSON.stringify(this.db)); } catch (e) {} },
  async list(tb) { return this.load()[tb].slice().sort((a, b) => b.id - a.id); },
  async create(tb, b) {
    const db = this.load(), row = { ...b, id: ++db.seq, created_at: nowIso() };
    if (tb === 'complaints' && !row.ref) row.ref = 'CMP-' + String(row.id).padStart(5, '0');
    db[tb].push(row);
    if (tb === 'calls' && row.status !== 'ringing') db.quality.push({ ...autoScore(row), id: ++db.seq, created_at: nowIso() });
    this.persist(); return row;
  },
  async update(tb, id, b) { const r = this.load()[tb].find(x => x.id === id); Object.assign(r, b); this.persist(); return r; },
  async remove(tb, id) { const db = this.load(); db[tb] = db[tb].filter(x => x.id !== id); this.persist(); return { ok: true }; },
  async simulate(from) { onIncoming({ from, simulated: true }); return { ok: true }; }
};
function autoScore(c) { // même grille que le serveur
  let s = 100, crit = 0;
  if (c.status === 'missed') { s = 0; crit = 1; }
  else { if (c.duration < 20) { s -= 30; crit = 1; } else if (c.duration < 45) s -= 15; if (c.duration > 600) s -= 15; if (!c.notes) s -= 15; }
  return { call_id: c.id, agent: c.agent, number: c.number, reviewer: 'Automated', score: Math.max(s, 0), critical: crit, acknowledged: 0 };
}

async function loadAll(only) {
  const list = only ? [only] : TABLES;
  await Promise.all(list.map(async x => { D[x] = await API.list(x); }));
  renderAll();
}
async function add(tb, b) { const r = await API.create(tb, b); await loadAll(tb); if (tb === 'calls') await loadAll('quality'); return r; }
async function upd(tb, id, b) { await API.update(tb, id, b); await loadAll(tb); }
async function del(tb, id) { await API.remove(tb, id); await loadAll(tb); }

// ---------------- agent, statut, pauses ----------------
const agentName = () => (P.sip.display || SERVER_CFG?.sip?.display || 'Hamoude sidi mohamed');
const STC = { off: '#9a8b83', av: '#1f9d55', br: '#f2a31b', tech: '#d64545' };
const STK = { off: 'offline', av: 'available', br: 'break', tech: 'tech' };
async function setStatus(v) {
  const now = nowIso(), open = D.breaks.find(b => !b.ended_at);
  if (open) await API.update('breaks', open.id, { ended_at: now });
  if (v === 'br' || v === 'tech') await API.create('breaks', { kind: v === 'tech' ? 'tech' : 'break', started_at: now, agent: agentName() });
  P.status = v; savePrefs();
  await loadAll('breaks');
}

// ---------------- softphone (JsSIP) ----------------
let UA = null, spState = 'none', spReason = '';
const sipCfg = () => {
  const s = SERVER_CFG?.sip || {};
  const m = { ...s }; for (const k in P.sip) if (P.sip[k]) m[k] = P.sip[k];
  if (!m.did) m.did = '20200107';
  return m;
};
function loadJsSip() {
  if (window.JsSIP) return Promise.resolve();
  return new Promise((ok, ko) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/jssip@3.10.1/dist/jssip.min.js';
    sc.onload = ok; sc.onerror = () => ko(new Error('JsSIP'));
    document.head.appendChild(sc);
  });
}
async function connectSip() {
  const c = sipCfg();
  if (UA) { try { UA.stop(); } catch (e) {} UA = null; }
  if (!c.wss || !c.domain || !c.user) { spState = 'none'; renderSp(); return; }
  spState = 'wait'; renderSp();
  try { await loadJsSip(); } catch (e) { spState = 'fail'; spReason = 'JsSIP'; renderSp(); return; }
  try {
    const socket = new JsSIP.WebSocketInterface(c.wss);
    UA = new JsSIP.UA({ sockets: [socket], uri: 'sip:' + c.user + '@' + c.domain, password: c.password || '', display_name: c.display || agentName(), register: true, session_timers: false });
    UA.on('registered', () => { spState = 'ok'; renderSp(); });
    UA.on('unregistered', () => { if (spState === 'ok') { spState = 'off'; renderSp(); } });
    UA.on('disconnected', () => { if (spState !== 'fail') { spState = 'off'; renderSp(); } });
    UA.on('registrationFailed', e => { spState = 'fail'; spReason = e.cause || ''; renderSp(); });
    UA.on('newRTCSession', e => { if (e.originator === 'remote') onSipIncoming(e.session); });
    UA.start();
  } catch (e) { spState = 'fail'; spReason = e.message; renderSp(); }
}
function renderSp() {
  const c = sipCfg(), pill = $('spPill'), box = $('spBox');
  pill.className = 'sp' + (spState === 'ok' ? ' ok' : spState === 'wait' ? ' wait' : '');
  pill.textContent = '✆ ' + (spState === 'ok' ? t('spOk') : spState === 'wait' ? t('spWait') : t('spOff'));
  box.className = 'warn' + (spState === 'ok' ? ' ok' : '');
  $('spH').textContent = spState === 'ok' ? t('spOk') : spState === 'wait' ? t('spWait') : t('spOff');
  $('spP').textContent = spState === 'ok' ? t('spOkMsg', { did: c.did }) : spState === 'none' ? t('spNone') : spState === 'fail' ? t('spFail', { r: spReason }) : t('spMsg');
}

// ---------------- appels ----------------
let CALL = null, tick = null, ringTimer = null;
const RTC = () => { const c = sipCfg(); return { iceServers: c.stun ? [{ urls: c.stun }] : [] }; };
const findCustomer = n => { const x = local8(n); return x ? D.customers.find(c => local8(c.phone) === x) : null; };

function onIncoming(ev) { // webhook serveur ou test
  if (!ev.simulated && spState === 'ok') return; // l'appel réel arrive par SIP
  if (CALL) return;
  if (P.status !== 'av') { toast(t('noAct')); return; }
  startRinging({ dir: 'in', number: ev.from || '', simulated: !!ev.simulated, customer: ev.customer || findCustomer(ev.from) });
}
function onSipIncoming(session) {
  const num = session.remote_identity?.uri?.user || '';
  if (CALL || P.status !== 'av') { session.terminate({ status_code: 486, reason_phrase: 'Busy Here' }); return; }
  startRinging({ dir: 'in', number: num, session, customer: findCustomer(num) });
  session.on('ended', () => finish(true));
  session.on('failed', () => finish(CALL && CALL.phase === 'talk'));
  session.on('confirmed', () => toTalk());
}
function startRinging(c) {
  CALL = { ...c, phase: 'ringing', at: nowIso(), notes: '', muted: false, held: false };
  ring(true);
  ringTimer = setTimeout(() => { if (CALL && CALL.phase === 'ringing') decline(); }, 30000);
  renderCall();
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    try { new Notification(t('ringing'), { body: fmt(c.number) }); } catch (e) {}
  }
}
function answer() {
  if (!CALL) return;
  ring(false); clearTimeout(ringTimer);
  if (CALL.session) {
    CALL.session.answer({ mediaConstraints: { audio: true, video: false }, pcConfig: RTC() });
    attachAudio(CALL.session);
  } else toTalk();
}
function toTalk() {
  if (!CALL || CALL.phase === 'talk') return;
  CALL.phase = 'talk'; CALL.answeredAt = nowIso();
  clearInterval(tick); tick = setInterval(() => { const e = $('tm'); if (e && CALL) e.textContent = mmss((Date.now() - new Date(CALL.answeredAt)) / 1000); }, 500);
  renderCall();
}
function decline() {
  if (!CALL) return;
  if (CALL.session) { try { CALL.session.terminate({ status_code: 486 }); } catch (e) {} }
  finish(false);
}
function hangup(answered) {
  if (!CALL) return;
  if (CALL.session) { try { CALL.session.terminate(); } catch (e) {} }
  if (answered && CALL.phase !== 'talk') toTalk();
  finish(answered ?? CALL.phase === 'talk');
}
let finishing = false;
async function finish(answered) {
  if (!CALL || finishing) return;
  finishing = true;
  const c = CALL; CALL = null;
  ring(false); clearTimeout(ringTimer); clearInterval(tick);
  const end = nowIso();
  const dur = answered && c.answeredAt ? Math.round((new Date(end) - new Date(c.answeredAt)) / 1000) : 0;
  renderCall();
  try {
    await add('calls', { direction: c.dir, number: fmt(c.number), status: answered ? 'answered' : 'missed', started_at: c.at, answered_at: c.answeredAt || null, ended_at: end, duration: dur, agent: agentName(), customer_id: c.customer?.id || null, notes: (c.notes || '') + (c.simulated ? ' [' + t('test') + ']' : '') });
    if (c.customer) await upd('customers', c.customer.id, { last_contact: end });
    if (!answered && c.dir === 'in') await add('tickets', { subject: t('autoTicket', { n: fmt(c.number) || t('unknown') }), phone: fmt(c.number), customer_id: c.customer?.id || null, priority: 'High', status: 'Open', source: 'Dropped call', due_at: new Date(Date.now() + 4 * 3600e3).toISOString() });
  } catch (e) { toast(e.message); }
  finishing = false;
}
async function placeCall(num) {
  num = clean(num); if (!num || CALL) return;
  $('dialBox').hidden = true;
  if (P.status !== 'av') await setStatus('av');
  const c = sipCfg();
  if (spState === 'ok' && UA) {
    CALL = { dir: 'out', number: num, phase: 'dialing', at: nowIso(), notes: '', customer: findCustomer(num) };
    const target = 'sip:' + num + '@' + c.domain;
    const session = UA.call(target, { mediaConstraints: { audio: true, video: false }, pcConfig: RTC() });
    CALL.session = session;
    session.on('confirmed', () => toTalk());
    session.on('ended', () => finish(true));
    session.on('failed', () => finish(false));
    session.connection && attachPc(session.connection);
    session.on('peerconnection', e => attachPc(e.peerconnection));
    renderCall();
  } else {
    CALL = { dir: 'out', number: num, phase: 'manual', at: nowIso(), notes: '', customer: findCustomer(num) };
    renderCall();
    try { location.href = 'tel:' + fmt(num); } catch (e) {}
  }
}
function attachAudio(session) { if (session.connection) attachPc(session.connection); session.on('peerconnection', e => attachPc(e.peerconnection)); }
function attachPc(pc) { pc.addEventListener('track', e => { $('remote').srcObject = e.streams[0]; }); }
function toggleMute() { if (!CALL?.session) return; CALL.muted = !CALL.muted; CALL.muted ? CALL.session.mute() : CALL.session.unmute(); renderCall(); }
function toggleHold() { if (!CALL?.session) return; CALL.held = !CALL.held; CALL.held ? CALL.session.hold() : CALL.session.unhold(); renderCall(); }

// sonnerie générée (aucun fichier audio)
let AC = null, ringIv = null;
function ring(on) {
  clearInterval(ringIv); ringIv = null;
  if (!on) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const beep = () => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 440; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(.15, AC.currentTime); o.start(); o.stop(AC.currentTime + .8); };
    beep(); ringIv = setInterval(beep, 2000);
  } catch (e) {}
}

function renderCall() {
  const box = $('active');
  $('actN').textContent = CALL ? 1 : 0;
  if (!CALL) { box.innerHTML = `<div class="empty">${t('noAct')}</div>`; renderProfile(); return; }
  const c = CALL, who = c.customer ? esc(c.customer.name) : t('unknown');
  const num = esc(fmt(c.number)) || '—';
  const tag = c.simulated ? ` <span class="tag wn">${t('test')}</span>` : '';
  let body = '';
  if (c.phase === 'ringing') body = `<div>${t('ringing')}${tag}</div><div class="num n">${num}</div><div class="who">${who}</div><div class="row"><button class="btn okb" id="cAns">${t('answer')}</button><button class="btn nob" id="cDec">${t('decline')}</button></div>`;
  else if (c.phase === 'dialing') body = `<div>${t('dialing')}</div><div class="num n">${num}</div><div class="who">${who}</div><div class="row"><button class="btn nob" id="cEnd">${t('hangup')}</button></div>`;
  else if (c.phase === 'manual') body = `<div>${t('dialing')}</div><div class="num n"><a href="tel:${esc(fmt(c.number))}" style="color:inherit">${num}</a></div><div class="who">${t('telNote')}</div><textarea id="cNotes" placeholder="${t('notes')}">${esc(c.notes)}</textarea><div class="row"><button class="btn okb" id="cOk">${t('gotAns')}</button><button class="btn nob" id="cNo">${t('noAns')}</button></div>`;
  else body = `<div>${t('onCall')}${tag}</div><div class="tm n" id="tm">${mmss((Date.now() - new Date(c.answeredAt)) / 1000)}</div><div class="num n">${num}</div><div class="who">${who}</div><textarea id="cNotes" placeholder="${t('notes')}">${esc(c.notes)}</textarea><div class="row">${c.session ? `<button class="btn" id="cMute">${c.muted ? t('unmute') : t('mute')}</button><button class="btn" id="cHold">${c.held ? t('resume') : t('hold')}</button>` : ''}<button class="btn nob" id="cEnd">${t('hangup')}</button></div>`;
  box.innerHTML = `<div class="live${c.phase === 'ringing' ? ' ring' : ''}">${body}</div>`;
  const on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
  on('cAns', answer); on('cDec', decline); on('cEnd', () => hangup()); on('cMute', toggleMute); on('cHold', toggleHold);
  on('cOk', () => { CALL.answeredAt = CALL.at; hangup(true); }); on('cNo', () => hangup(false));
  const n = $('cNotes'); if (n) n.oninput = () => { if (CALL) CALL.notes = n.value; };
  renderProfile();
}

// ---------------- rendus ----------------
let VIEW = 'workspace';
const VIEWS = ['workspace', 'customers', 'tickets', 'complaints', 'kb', 'quality'];
function i18n() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  document.querySelectorAll('[data-l]').forEach(b => b.classList.toggle('on', b.dataset.l === S.lang));
  $('dial').placeholder = sipCfg().did;
  renderSp(); renderCall(); renderAll();
}
function renderAll() {
  const n = agentName();
  ['meName', 'agName', 'profName'].forEach(id => $(id).textContent = n);
  $('stDot').style.background = STC[P.status]; $('stTxt').textContent = t(STK[P.status]);
  $('ttl').textContent = t(VIEW);
  renderTopAction();
  renderWorkspace();
  if (VIEW === 'customers') renderCustomers();
  if (VIEW === 'tickets') renderTickets();
  if (VIEW === 'complaints') renderComplaints();
  if (VIEW === 'kb') renderKb();
  if (VIEW === 'quality') renderQuality();
}
function renderTopAction() {
  const a = { customers: ['addCu', () => editCustomer()], tickets: ['newTicket', () => editTicket()], complaints: ['record', () => editComplaint()], kb: ['newArt', () => editKb()] }[VIEW];
  $('topAction').innerHTML = a ? `<button class="btn red" id="topBtn">+ ${t(a[0])}</button>` : '';
  if (a) $('topBtn').onclick = a[1];
}
function renderProfile() {
  $('profP').textContent = CALL ? t(CALL.phase === 'ringing' ? 'ringing' : 'onCall') + ' · ' + (fmt(CALL.number) || '—') : t('noAct');
  $('pDot').style.background = STC[P.status]; $('pTxt').textContent = t(STK[P.status]);
}
function renderWorkspace() {
  const cs = D.calls.filter(c => isToday(c.created_at)), a = cs.filter(c => c.status === 'answered');
  const avg = mmss(a.length ? a.reduce((s, c) => s + (c.duration || 0), 0) / a.length : 0);
  $('h1').textContent = $('h2').textContent = a.length;
  $('m1').textContent = $('m2').textContent = cs.filter(c => c.status === 'missed').length;
  $('a1').textContent = $('a2').textContent = avg;
  $('cn').className = 'cn ' + (P.status === 'av' ? 'ok' : P.status === 'off' ? 'off' : '');
  $('cnT').textContent = '● ' + t(STK[P.status]);
  const lbl = c => c.status === 'answered' ? t('answered') : t('missedS');
  $('hist').innerHTML = cs.length ? cs.slice(0, 50).map(c => `<li>${PH}<div><span class="n">${esc(c.number || '—')}</span><small>${lbl(c)} · <span class="n">${hm(c.created_at)}</span></small></div></li>`).join('') : `<li class="empty" style="display:block">${t('none')}</li>`;
  $('recent').innerHTML = cs.length ? cs.slice(0, 5).map(c => `<div class="rc">${PH}<span class="n">${esc(c.number || '—')}</span><span class="r">${lbl(c)} <span class="n">${hm(c.created_at)}</span></span></div>`).join('') : `<div class="empty">${t('none')}</div>`;
  const bs = D.breaks.filter(b => isToday(b.started_at)).sort((x, y) => x.id - y.id), now = Date.now();
  $('brT').textContent = hms(bs.reduce((s, b) => s + ((b.ended_at ? new Date(b.ended_at) : now) - new Date(b.started_at)) / 1000, 0)) + ' / 02:00:00';
  $('brk').innerHTML = bs.length ? bs.map(b => `<tr><td>${t(b.kind === 'tech' ? 'tech' : 'break')}</td><td class="r n">${hm(b.started_at)}</td><td class="r n">${b.ended_at ? mmss((new Date(b.ended_at) - new Date(b.started_at)) / 1000) : t('inProg')}</td></tr>`).join('') : `<tr><td class="empty">${t('none')}</td></tr>`;
}

// --- Clients
const cuF = { q: '', city: '', mine: false, cmp: false };
function renderCustomers() {
  const openCmp = new Set(D.complaints.filter(c => c.status !== 'Resolved').map(c => local8(c.phone)));
  const since = Date.now() - 30 * 864e5;
  const contacted = new Set(D.calls.filter(c => new Date(c.created_at) >= since).map(c => local8(c.number))).size;
  const openT = D.tickets.filter(x => x.status !== 'Closed');
  const overdue = openT.filter(x => x.due_at && new Date(x.due_at) < Date.now()).length;
  const cities = [...new Set(D.customers.map(c => c.city).filter(Boolean))].sort();
  const me = agentName(), q = cuF.q.toLowerCase();
  const rows = D.customers.filter(c => (!q || (c.name || '').toLowerCase().includes(q) || local8(c.phone).includes(local8(q) || '§')) && (!cuF.city || c.city === cuF.city) && (!cuF.mine || c.owner === me) && (!cuF.cmp || openCmp.has(local8(c.phone))));
  const cnt = (arr, ph) => arr.filter(x => local8(x.phone) === local8(ph)).length;
  $('v-customers').innerHTML = `<p class="lead">${t('cuLead')}</p>
  <div class="k3">
    <div class="card kpi"><span>⚠ ${t('atRisk')}</span><b class="n">${D.customers.filter(c => openCmp.has(local8(c.phone))).length}</b><small>${t('atRiskS')}</small></div>
    <div class="card kpi"><span>✆ ${t('contacted')}</span><b class="n">${contacted}</b><small>${t('contactedS')}</small></div>
    <div class="card kpi"><span>▤ ${t('openAct')}</span><b class="n">${openT.length}</b><small>${overdue ? overdue + ' ' + t('overdue') : t('openActS')}</small></div>
  </div>
  <div class="card">
    <div class="filters">
      <input type="search" id="cuQ" placeholder="${t('search')}" value="${esc(cuF.q)}">
      <select id="cuCity"><option value="">${t('city')}</option>${cities.map(c => `<option ${c === cuF.city ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <label><input type="checkbox" id="cuMine" ${cuF.mine ? 'checked' : ''}> ${t('myCu')}</label>
      <label><input type="checkbox" id="cuCmp" ${cuF.cmp ? 'checked' : ''}> ${t('openCmp')}</label>
    </div>
    <div class="scroll"><table class="t"><thead><tr><th>${t('name')}</th><th>${t('phone')}</th><th>${t('city')}</th><th>${t('channels')}</th><th>${t('owner')}</th><th class="r">${t('openTasks')}</th><th class="r">${t('complaints')}</th><th>${t('lastContact')}</th><th></th></tr></thead>
    <tbody>${rows.length ? rows.map(c => `<tr><td><b>${esc(c.name)}</b>${c.segment ? ` <span class="tag">${esc(c.segment)}</span>` : ''}</td><td class="n">${esc(fmt(c.phone))}</td><td>${esc(c.city || '—')}</td><td>${PH}</td><td>${esc(c.owner || '—')}</td><td class="r n">${cnt(openT, c.phone) || '—'}</td><td class="r n">${cnt(D.complaints, c.phone) || '—'}</td><td class="n">${dt(c.last_contact)}</td><td><span class="row" style="flex-wrap:nowrap"><button class="btn sm" data-call="${esc(c.phone)}">${t('call')}</button><button class="btn sm" data-edit="customers:${c.id}">${t('edit')}</button></span></td></tr>`).join('') : `<tr><td colspan="9"><div class="empty">${INBOX}${t('none')}</div></td></tr>`}</tbody></table></div>
  </div>`;
  const on = (id, ev, f) => { const e = $(id); e[ev] = f; };
  on('cuQ', 'oninput', e => { cuF.q = e.target.value; renderCustomers(); const i = $('cuQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); });
  on('cuCity', 'onchange', e => { cuF.city = e.target.value; renderCustomers(); });
  on('cuMine', 'onchange', e => { cuF.mine = e.target.checked; renderCustomers(); });
  on('cuCmp', 'onchange', e => { cuF.cmp = e.target.checked; renderCustomers(); });
}

// --- Tickets
function renderTickets() {
  const pr = { High: 'bad', Medium: 'wn', Low: '' }, st = { Open: 'open', 'In progress': 'inprog', Closed: 'closed' };
  const rows = D.tickets;
  $('v-tickets').innerHTML = `<p class="lead">${t('tiLead')}</p><div class="card">${rows.length ? `<div class="scroll"><table class="t"><thead><tr><th>#</th><th>${t('subject')}</th><th>${t('phone')}</th><th>${t('priority')}</th><th>${t('source')}</th><th>${t('status')}</th><th>${t('due')}</th><th>${t('created')}</th><th></th></tr></thead><tbody>${rows.map(x => {
    const late = x.status !== 'Closed' && x.due_at && new Date(x.due_at) < Date.now();
    return `<tr><td class="n">${x.id}</td><td><b>${esc(x.subject)}</b>${x.notes ? `<br><small class="note">${esc(x.notes)}</small>` : ''}</td><td class="n">${esc(x.phone || '—')}</td><td><span class="tag ${pr[x.priority] || ''}">${t((x.priority || 'Medium').toLowerCase())}</span></td><td>${esc(x.source || '—')}</td><td><span class="tag ${x.status === 'Closed' ? 'ok' : ''}">${t(st[x.status] || 'open')}</span></td><td class="n">${x.due_at ? dt(x.due_at) : '—'}${late ? ` <span class="tag bad">${t('overdue')}</span>` : ''}</td><td class="n">${dt(x.created_at)}</td><td><span class="row" style="flex-wrap:nowrap">${x.phone ? `<button class="btn sm" data-call="${esc(x.phone)}">${t('call')}</button>` : ''}<button class="btn sm" data-edit="tickets:${x.id}">${t('edit')}</button></span></td></tr>`;
  }).join('')}</tbody></table></div>` : `<div class="empty">${INBOX}${t('none')}</div>`}</div>`;
}

// --- Réclamations
const CATS = ['Network and data', 'Billing', 'Offers', 'Services', 'Customer service', 'Other'];
const CCOL = ['#2a9d8f', '#f26a1b', '#3b2219', '#e9b44c', '#8a6fdf', '#b8aaa2'];
const AREAS = ['Tevragh Zeina', 'Ksar', 'Arafat', 'Dar Naim', 'Toujounine', 'Sebkha', 'El Mina', 'Riyad', 'Teyarett', 'Nouadhibou', 'Rosso', 'Kiffa'];
const coF = { days: 30, ch: '' };
function renderComplaints() {
  const since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - coF.days + 1);
  const all = D.complaints.filter(c => new Date(c.created_at) >= since);
  const rows = all.filter(c => !coF.ch || c.channel === coF.ch);
  const res = rows.filter(c => c.status === 'Resolved');
  const avgH = res.length ? Math.round(res.reduce((s, c) => s + (new Date(c.resolved_at || c.created_at) - new Date(c.created_at)), 0) / res.length / 36e5) : '—';
  const areaN = {}; rows.forEach(c => { if (c.area) areaN[c.area] = (areaN[c.area] || 0) + 1; });
  const areas = Object.entries(areaN).sort((a, b) => b[1] - a[1]);
  const days = []; for (let i = 0; i < coF.days; i++) { const d = new Date(since); d.setDate(d.getDate() + i); days.push(dayKey(d)); }
  const per = days.map(k => CATS.map(cat => rows.filter(c => dayKey(c.created_at) === k && (c.category || 'Other') === cat).length));
  const max = Math.max(1, ...per.map(a => a.reduce((s, x) => s + x, 0)));
  const chans = [...new Set(D.complaints.map(c => c.channel).filter(Boolean))];
  const first = new Date(since), last = new Date();
  $('v-complaints').innerHTML = `<div class="hd"><p class="lead" style="margin:0">${t('coLead')}</p><span class="seg">${[7, 30, 90].map(n => `<button data-days="${n}" class="${coF.days === n ? 'on' : ''}">${t('days', { n })}</button>`).join('')}</span></div>
  <div class="k3" style="margin-top:12px">
    <div class="card kpi"><span>${t('total')}</span><b class="n">${rows.length}</b></div>
    <div class="card kpi"><span>✓ ${t('resolved')}</span><b class="n">${res.length}</b><small>${t('avgRes', { h: avgH })}</small></div>
    <div class="card kpi"><span>⌖ ${t('mostArea')}</span><b>${areas[0] ? esc(areas[0][0]) : '—'}</b></div>
  </div>
  <div class="two">
    <div class="card"><div class="hd"><h3>${t('perDay')}</h3></div>
      <div class="legend">${CATS.map((c, i) => `<span><i style="background:${CCOL[i]}"></i>${esc(c)}</span>`).join('')}</div>
      <div class="chart">${per.map((a, i) => `<div class="c" title="${days[i]}">${a.map((v, j) => v ? `<i style="height:${v / max * 100}%;background:${CCOL[j]}"></i>` : '').join('')}</div>`).join('')}</div>
      <div class="xl"><span>${first.toLocaleDateString(L(), { day: 'numeric', month: 'short' })}</span><span>${last.toLocaleDateString(L(), { day: 'numeric', month: 'short' })}</span></div>
    </div>
    <div class="card"><div class="hd"><h3>${t('byArea')}</h3></div>
      <div class="bars">${areas.length ? areas.slice(0, 8).map(([a, n]) => `<div class="b"><span>${esc(a)}</span><div><i style="width:${n / areas[0][1] * 100}%"></i></div><span class="n">${n}</span></div>`).join('') : `<div class="empty">${t('none')}</div>`}</div>
    </div>
  </div>
  <div class="card">
    <div class="filters"><select id="coCh"><option value="">${t('allCh')}</option>${chans.map(c => `<option ${c === coF.ch ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
    ${rows.length ? `<div class="scroll"><table class="t"><thead><tr><th>${t('ref')}</th><th>${t('phone')}</th><th>${t('category')}</th><th>${t('area')}</th><th>${t('channel')}</th><th>${t('description')}</th><th>${t('status')}</th><th>${t('created')}</th><th></th></tr></thead><tbody>${rows.map(c => `<tr><td class="n"><b>${esc(c.ref)}</b></td><td class="n">${esc(c.phone || '—')}</td><td>${esc(c.category || '—')}</td><td>${esc(c.area || '—')}</td><td>${esc(c.channel || '—')}</td><td>${esc(c.description || '')}</td><td><span class="tag ${c.status === 'Resolved' ? 'ok' : 'wn'}">${c.status === 'Resolved' ? t('resolved') : t('open')}</span></td><td class="n">${dt(c.created_at)}</td><td><span class="row" style="flex-wrap:nowrap"><button class="btn sm" data-res="${c.id}">${c.status === 'Resolved' ? t('reopen') : t('resolve')}</button><button class="btn sm" data-edit="complaints:${c.id}">${t('edit')}</button></span></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">${INBOX}${t('none')}</div>`}
  </div>`;
  document.querySelectorAll('[data-days]').forEach(b => b.onclick = () => { coF.days = +b.dataset.days; renderComplaints(); });
  $('coCh').onchange = e => { coF.ch = e.target.value; renderComplaints(); };
}

// --- Base de connaissances
let kbQ = '';
function renderKb() {
  const words = kbQ.toLowerCase().split(/\s+/).filter(w => w.length > 1);
  const scored = D.kb.map(a => { const txt = (a.title + ' ' + a.category + ' ' + a.body).toLowerCase(); return [a, words.reduce((s, w) => s + (txt.includes(w) ? (a.title.toLowerCase().includes(w) ? 3 : 1) : 0), 0)]; });
  const rows = words.length ? scored.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]) : D.kb.slice().sort((a, b) => a.id - b.id);
  $('v-kb').innerHTML = `<div class="hd"><p class="lead" style="margin:0">${t('kbLead')}</p><label class="srch">⌕<input type="search" id="kbQ" placeholder="${t('ask')}" value="${esc(kbQ)}"></label></div>
  <div class="kbg" style="margin-top:12px">${rows.length ? rows.map(a => `<div class="kbc" dir="auto"><h4>📖<span>${esc(a.title)}</span><span class="tag" style="flex:none">${esc(a.lang || '')}</span></h4><div class="cat">${esc(a.category || '')}</div><p>${esc(a.body)}</p><div class="act"><button class="btn sm" data-edit="kb:${a.id}">${t('edit')}</button></div></div>`).join('') : `<div class="card empty">${INBOX}${t('none')}</div>`}</div>`;
  $('kbQ').oninput = e => { kbQ = e.target.value; renderKb(); const i = $('kbQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); };
}

// --- Qualité
function renderQuality() {
  const rows = D.quality;
  $('v-quality').innerHTML = `<p class="lead">${t('qaLead')}</p>
  <div class="k3"><div class="card kpi"><span>${t('evals')}</span><b class="n">${rows.length}</b></div><div class="card kpi"><span>${t('crit')}</span><b class="n">${rows.filter(r => r.critical).length}</b></div><div class="card kpi"><span>${t('ack')}</span><b class="n">${rows.filter(r => r.acknowledged).length}</b></div></div>
  <div class="card">${rows.length ? `<div class="scroll"><table class="t"><thead><tr><th>${t('callCol')}</th><th>${t('agent')}</th><th>${t('by')}</th><th class="r">${t('score')}</th><th class="r">${t('critical')}</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td class="n">${dt(r.created_at)} · ${esc(r.number || '—')}</td><td>${esc(r.agent || '')}</td><td><span class="tag auto">⚙ ${esc(r.reviewer || 'Automated')}</span></td><td class="r n"><b style="color:${r.score >= 80 ? 'var(--ok)' : r.score >= 50 ? 'var(--warn)' : 'var(--red)'}">${r.score}</b></td><td class="r">${r.critical ? '<span style="color:var(--red)">⊘</span>' : '—'}</td><td class="r">${r.acknowledged ? `<span class="tag ok">✓ ${t('ack')}</span>` : `<button class="btn sm" data-ack="${r.id}">${t('acknowledge')}</button>`}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">${INBOX}${t('none')}</div>`}</div>`;
}

// ---------------- formulaires ----------------
function dialog(title, fields, row, onSave, onDelete) {
  const f = fields.map(([k, label, type, opts]) => {
    const v = row?.[k] ?? (opts && opts.def) ?? '';
    if (type === 'select') return `<label>${label}<select name="${k}">${opts.list.map(o => `<option value="${esc(o[0])}" ${String(v) === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
    if (type === 'textarea') return `<label>${label}<textarea name="${k}" dir="auto">${esc(v)}</textarea></label>`;
    return `<label>${label}<input name="${k}" type="${type || 'text'}" ${opts?.list ? `list="dl-${k}"` : ''} ${opts?.req ? 'required' : ''} value="${esc(v)}" dir="auto">${opts?.list ? `<datalist id="dl-${k}">${opts.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}</label>`;
  }).join('');
  $('modal').innerHTML = `<div class="ov" id="ov"><form class="dlg fm" id="fm"><h3>${esc(title)}</h3>${f}<div class="row" style="margin-top:6px">${onDelete ? `<button type="button" class="btn" id="fDel" style="flex:none;color:var(--red)">${t('del')}</button>` : ''}<button type="button" class="btn" id="fCancel">${t('cancel')}</button><button class="btn dark">${t('save')}</button></div></form></div>`;
  const close = () => $('modal').innerHTML = '';
  $('fCancel').onclick = close;
  $('ov').onclick = e => { if (e.target.id === 'ov') close(); };
  if (onDelete) $('fDel').onclick = async () => { if ($('fDel').dataset.sure) { await onDelete(); close(); } else { $('fDel').dataset.sure = 1; $('fDel').textContent = t('yes'); } };
  $('fm').onsubmit = async e => { e.preventDefault(); const b = Object.fromEntries(new FormData(e.target)); try { await onSave(b); close(); toast(t('saved')); } catch (err) { toast(err.message); } };
  const first = $('fm').querySelector('input,select,textarea'); if (first) first.focus();
}
const byId = (tb, id) => D[tb].find(x => x.id === id);
function editCustomer(row) {
  dialog(t(row ? 'edit' : 'addCu'), [['name', t('name'), 'text', { req: 1 }], ['phone', t('phone'), 'tel', { req: 1 }], ['city', t('city'), 'text', { list: AREAS }], ['segment', t('segment'), 'text', { list: ['Particulier', 'Entreprise', 'VIP'] }], ['owner', t('owner'), 'text', { def: agentName() }], ['notes', t('notes').replace('…', ''), 'textarea']], row,
    b => { b.phone = clean(b.phone); return row ? upd('customers', row.id, b) : add('customers', b); }, row && (() => del('customers', row.id)));
}
function editTicket(row) {
  const pr = [['High', t('high')], ['Medium', t('medium')], ['Low', t('low')]], st = [['Open', t('open')], ['In progress', t('inprog')], ['Closed', t('closed')]];
  dialog(t(row ? 'edit' : 'newTicket'), [['subject', t('subject'), 'text', { req: 1 }], ['phone', t('phone'), 'tel'], ['priority', t('priority'), 'select', { list: pr, def: 'Medium' }], ['status', t('status'), 'select', { list: st, def: 'Open' }], ['source', t('source'), 'text', { def: 'Agent', list: ['Agent', 'Dropped call', 'CRM lookup failure', 'Voicemail'] }], ['notes', t('description'), 'textarea']], row,
    b => { b.phone = fmt(b.phone); if (!row) b.due_at = new Date(Date.now() + ({ High: 4, Medium: 24, Low: 72 }[b.priority]) * 3600e3).toISOString(); b.customer_id = findCustomer(b.phone)?.id || null; return row ? upd('tickets', row.id, b) : add('tickets', b); }, row && (() => del('tickets', row.id)));
}
function editComplaint(row, phone) {
  dialog(t(row ? 'edit' : 'record'), [['phone', t('phone'), 'tel', { def: phone || '' }], ['category', t('category'), 'select', { list: CATS.map(c => [c, c]), def: 'Network and data' }], ['area', t('area'), 'text', { list: AREAS }], ['channel', t('channel'), 'select', { list: [['Phone', 'Phone'], ['WhatsApp', 'WhatsApp'], ['Shop', 'Shop'], ['Email', 'Email']], def: 'Phone' }], ['description', t('description'), 'textarea']], row,
    b => { b.phone = fmt(b.phone); b.customer_id = findCustomer(b.phone)?.id || null; if (!row) b.status = 'Open'; return row ? upd('complaints', row.id, b) : add('complaints', b); }, row && (() => del('complaints', row.id)));
}
function editKb(row) {
  dialog(t(row ? 'edit' : 'newArt'), [['title', t('title'), 'text', { req: 1 }], ['category', t('category'), 'text', { list: ['Billing', 'Complaints', 'Offers', 'Services', 'Technical'] }], ['lang', t('lang'), 'select', { list: [['fr', 'fr'], ['ar', 'ar'], ['en', 'en']], def: 'fr' }], ['body', t('body'), 'textarea']], row,
    b => row ? upd('kb', row.id, b) : add('kb', b), row && (() => del('kb', row.id)));
}
async function settings() {
  const c = sipCfg();
  let mics = [];
  try { mics = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput'); } catch (e) {}
  $('modal').innerHTML = `<div class="ov" id="ov"><form class="dlg fm" id="fm"><h3>${t('sipTitle')}</h3>
    <p class="note">${t('sipNote')}${API.mode === 'local' ? '<br>' + t('demo') : ''}</p>
    <label>${t('wss')}<input name="wss" class="n" placeholder="wss://pbx.exemple.mr:8089/ws" value="${esc(c.wss || '')}"></label>
    <div class="two2"><label>${t('domain')}<input name="domain" class="n" placeholder="pbx.exemple.mr" value="${esc(c.domain || '')}"></label><label>${t('sipUser')}<input name="user" class="n" placeholder="1001" value="${esc(c.user || '')}"></label></div>
    <div class="two2"><label>${t('sipPass')}<input name="password" type="password" autocomplete="new-password" value="${esc(P.sip.password || '')}" placeholder="${SERVER_CFG?.sip?.password ? '••••••' : ''}"></label><label>${t('display')}<input name="display" value="${esc(c.display || agentName())}"></label></div>
    <label>${t('did')}<input name="did" class="n" value="${esc(c.did)}"></label>
    ${mics.length ? `<label>${t('mic')}<select name="mic">${mics.map(m => `<option value="${esc(m.deviceId)}">${esc(m.label || m.deviceId.slice(0, 8))}</option>`).join('')}</select></label>` : ''}
    <div class="row" style="margin-top:6px"><button type="button" class="btn" id="fCancel">${t('close')}</button><button class="btn dark">${t('save')}</button></div>
    <hr style="border:0;border-top:1px solid var(--line);width:100%">
    <label>${t('testFrom')}<input id="tFrom" class="n" inputmode="tel" value="+22220200107"></label>
    <button type="button" class="btn okb" id="tIn">✆ ${t('testIn')}</button>
  </form></div>`;
  const close = () => $('modal').innerHTML = '';
  $('fCancel').onclick = close;
  $('ov').onclick = e => { if (e.target.id === 'ov') close(); };
  const tf = $('tFrom'); $('tIn').onclick = async () => { const from = tf.value; close(); if (P.status !== 'av') await setStatus('av'); try { await API.simulate(from); } catch (e) { onIncoming({ from, simulated: true }); } };
  $('fm').onsubmit = e => { e.preventDefault(); const b = Object.fromEntries(new FormData(e.target)); delete b.mic; P.sip = b; savePrefs(); close(); toast(t('saved')); i18n(); connectSip(); };
}

let toastT = null;
function toast(msg) { let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); } el.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => el.remove(), 3500); }

// ---------------- navigation et événements ----------------
function show(v) {
  if (!VIEWS.includes(v)) v = 'workspace';
  VIEW = v;
  document.querySelectorAll('.nv').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  VIEWS.forEach(x => $('v-' + x).hidden = x !== v);
  if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
  renderAll();
}
const openDial = () => { show('workspace'); $('dialBox').hidden = false; $('dial').focus(); };
document.querySelectorAll('.nv').forEach(b => b.onclick = () => show(b.dataset.v));
document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { P.lang = b.dataset.l; savePrefs(); i18n(); });
$('stBtn').onclick = e => { e.stopPropagation(); $('stMenu').hidden = !$('stMenu').hidden; };
document.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { $('stMenu').hidden = true; await setStatus(b.dataset.s); if (b.dataset.s === 'av' && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {}); });
document.addEventListener('click', async e => {
  if (!e.target.closest('.stw')) $('stMenu').hidden = true;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.call) { show('workspace'); placeCall(b.dataset.call); }
  if (b.dataset.edit) { const [tb, id] = b.dataset.edit.split(':'); const row = byId(tb, +id); ({ customers: editCustomer, tickets: editTicket, complaints: editComplaint, kb: editKb })[tb](row); }
  if (b.dataset.res) { const c = byId('complaints', +b.dataset.res); await upd('complaints', c.id, c.status === 'Resolved' ? { status: 'Open', resolved_at: null } : { status: 'Resolved', resolved_at: nowIso() }); }
  if (b.dataset.ack) await upd('quality', +b.dataset.ack, { acknowledged: 1 });
});
$('newCall').onclick = openDial; $('dialBtn').onclick = openDial; $('prev').onclick = openDial;
$('go').onclick = () => placeCall($('dial').value);
$('dial').onkeydown = e => { if (e.key === 'Enter') placeCall($('dial').value); };
$('refresh').onclick = () => loadAll();
$('recon').onclick = () => { if (sipCfg().wss) connectSip(); else settings(); };
$('audio').onclick = settings;
document.addEventListener('keydown', e => { if (e.altKey && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); openDial(); } if (e.key === 'Escape') $('modal').innerHTML = ''; });
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
setInterval(() => { if (D.breaks.some(b => !b.ended_at)) renderWorkspace(); }, 1000);

// ---------------- démarrage ----------------
(async () => {
  try {
    const r = await fetch('/api/health', { cache: 'no-store' });
    if (!r.ok) throw 0;
    const j = await r.json(); if (!j.ok) throw 0;
    API = ServerApi;
    SERVER_CFG = await ServerApi.req('GET', '/api/config');
    const es = new EventSource('/api/events');
    es.addEventListener('incoming', e => onIncoming(JSON.parse(e.data)));
    es.addEventListener('change', e => { const d = JSON.parse(e.data); clearTimeout(es._t); es._t = setTimeout(() => loadAll(d.table), 150); });
  } catch (e) { API = LocalApi; }
  i18n();
  show(location.hash.slice(1) || 'workspace');
  await loadAll();
  connectSip();
})();
}
