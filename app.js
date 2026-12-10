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
en: { noProfile: 'Password accepted, but this account has no active employee profile. Ask the administrator.', showPw: 'Show', dbMissing: 'The database is not ready yet: run the SQL script in Supabase (SQL Editor), then reload this page.', sAdmin: 'ADMIN', users: 'Employees', signIn: 'Sign in', username: 'Username', password: 'Password', fullName: 'Full name', authH: 'Every call, <em>one console</em>.', authP: 'Calls, customers, tickets and complaints for every agent, with quality measured on every call.', authFt: 'Demo build — not the company production system.', tagSmall: 'AGENT CONSOLE · DEMO', setupNote: 'First use: create the administrator account. You will add employees after signing in.', createAdmin: 'Create administrator', demoLogin: 'Demo mode: accounts are kept in this browser only. Do not use real company passwords.', badLogin: 'Wrong username or password.', locked: 'Too many attempts. Try again in 15 minutes.', role: 'Role', admin: 'Administrator', supervisor: 'Supervisor', agentR: 'Agent', ext: 'Extension', extPass: 'Extension password', active: 'Active', disabled: 'Disabled', lastLogin: 'Last login', newUser: 'New employee', pwKeep: 'New password (leave empty to keep)', pwShort: 'Password must have at least 6 characters.', userTaken: 'This username is already used.', userBad: 'Username: 3 to 40 letters, digits, dot, dash or @.', usLead: 'Accounts of the employees who use this console. Each agent sees only their own calls, breaks and evaluations; supervisors and administrators see everyone.', myPw: 'Change my password', curPw: 'Current password', newPw: 'New password', wrongCur: 'The current password is wrong.', logoutT: 'Log out', selfErr: 'You cannot disable or delete your own account.', sWork: 'WORK', sDesign: 'DESIGN', sInsight: 'INSIGHT', workspace: 'Workspace', customers: 'Customers', tickets: 'Tickets', complaints: 'Complaints', kb: 'Knowledge base', quality: 'Quality', agent: 'Agent', AGENT: 'AGENT',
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
fr: { noProfile: 'Mot de passe accepté, mais ce compte n\'a pas de profil employé actif. Demandez à l\'administrateur.', showPw: 'Afficher', dbMissing: 'La base n\'est pas encore prête : lancez le script SQL dans Supabase (SQL Editor), puis rechargez la page.', sAdmin: 'ADMINISTRATION', users: 'Employés', signIn: 'Connexion', username: 'Nom d\'utilisateur', password: 'Mot de passe', fullName: 'Nom complet', authH: 'Chaque appel, <em>une seule console</em>.', authP: 'Appels, clients, tickets et réclamations pour chaque agent, avec la qualité mesurée sur chaque appel.', authFt: 'Version de démonstration — ce n\'est pas le système de production de la société.', tagSmall: 'CONSOLE AGENT · DÉMO', setupNote: 'Première utilisation : créez le compte administrateur. Vous ajouterez les employés après la connexion.', createAdmin: 'Créer l\'administrateur', demoLogin: 'Mode démo : les comptes restent dans ce navigateur. N\'utilisez pas de vrais mots de passe de la société.', badLogin: 'Nom d\'utilisateur ou mot de passe incorrect.', locked: 'Trop de tentatives. Réessayez dans 15 minutes.', role: 'Rôle', admin: 'Administrateur', supervisor: 'Superviseur', agentR: 'Agent', ext: 'Extension', extPass: 'Mot de passe de l\'extension', active: 'Actif', disabled: 'Désactivé', lastLogin: 'Dernière connexion', newUser: 'Nouvel employé', pwKeep: 'Nouveau mot de passe (vide = inchangé)', pwShort: 'Le mot de passe doit avoir au moins 6 caractères.', userTaken: 'Ce nom d\'utilisateur est déjà pris.', userBad: 'Nom d\'utilisateur : 3 à 40 lettres, chiffres, point, tiret ou @.', usLead: 'Comptes des employés qui utilisent la console. Chaque agent ne voit que ses appels, pauses et évaluations ; superviseurs et administrateurs voient tout.', myPw: 'Changer mon mot de passe', curPw: 'Mot de passe actuel', newPw: 'Nouveau mot de passe', wrongCur: 'Le mot de passe actuel est incorrect.', logoutT: 'Déconnexion', selfErr: 'Vous ne pouvez pas désactiver ou supprimer votre propre compte.', sWork: 'TRAVAIL', sDesign: 'CONCEPTION', sInsight: 'ANALYSE', workspace: 'Espace de travail', customers: 'Clients', tickets: 'Tickets', complaints: 'Réclamations', kb: 'Base de connaissances', quality: 'Qualité', agent: 'Agent', AGENT: 'AGENT',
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
ar: { noProfile: 'كلمة المرور صحيحة، لكن هذا الحساب ليس له ملف موظف نشط. راجع المدير.', showPw: 'إظهار', dbMissing: 'قاعدة البيانات غير جاهزة بعد: شغّل نص SQL في Supabase ‏(SQL Editor) ثم أعد تحميل الصفحة.', sAdmin: 'الإدارة', users: 'الموظفون', signIn: 'تسجيل الدخول', username: 'اسم المستخدم', password: 'كلمة المرور', fullName: 'الاسم الكامل', authH: 'كل مكالمة، <em>في شاشة واحدة</em>.', authP: 'المكالمات والعملاء والتذاكر والشكاوى لكل موظف، مع قياس الجودة في كل مكالمة.', authFt: 'نسخة تجريبية — ليست نظام الشركة الرسمي.', tagSmall: 'واجهة الموظف · تجريبية', setupNote: 'أول استعمال: أنشئ حساب المدير، ثم تضيف الموظفين بعد الدخول.', createAdmin: 'إنشاء حساب المدير', demoLogin: 'وضع تجريبي: الحسابات محفوظة في هذا المتصفح فقط. لا تستعمل كلمات مرور الشركة الحقيقية.', badLogin: 'اسم المستخدم أو كلمة المرور غير صحيحة.', locked: 'محاولات كثيرة. حاول بعد 15 دقيقة.', role: 'الدور', admin: 'مدير', supervisor: 'مشرف', agentR: 'موظف', ext: 'الرقم الداخلي', extPass: 'كلمة مرور الرقم الداخلي', active: 'نشط', disabled: 'معطّل', lastLogin: 'آخر دخول', newUser: 'موظف جديد', pwKeep: 'كلمة مرور جديدة (اتركها فارغة للإبقاء)', pwShort: 'كلمة المرور 6 أحرف على الأقل.', userTaken: 'اسم المستخدم مستعمل.', userBad: 'اسم المستخدم: من 3 إلى 40 حرفًا لاتينيًا أو رقمًا أو نقطة أو شرطة أو @.', usLead: 'حسابات الموظفين الذين يستعملون الواجهة. كل موظف يرى مكالماته واستراحاته وتقييماته فقط، والمشرف والمدير يريان الجميع.', myPw: 'تغيير كلمة المرور', curPw: 'كلمة المرور الحالية', newPw: 'كلمة المرور الجديدة', wrongCur: 'كلمة المرور الحالية غير صحيحة.', logoutT: 'تسجيل الخروج', selfErr: 'لا يمكنك تعطيل حسابك أو حذفه.', sWork: 'العمل', sDesign: 'التصميم', sInsight: 'التحليل', workspace: 'مساحة العمل', customers: 'العملاء', tickets: 'التذاكر', complaints: 'الشكاوى', kb: 'قاعدة المعرفة', quality: 'الجودة', agent: 'موظف', AGENT: 'موظف',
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
const PERSONAL = new Set(['calls', 'breaks', 'quality']);
let ME = null, USERS = [];
const isMgr = () => ME && (ME.role === 'admin' || ME.role === 'supervisor');
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
let API = null, SERVER_CFG = null;

const ServerApi = {
  mode: 'server',
  async req(method, url, body) {
    const r = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && url !== '/api/login' && url !== '/api/me') { showLogin(); }
    if (!r.ok) { const e = new Error(j.error || r.status); e.code = j.error; e.status = r.status; throw e; }
    return j;
  },
  login: (username, password) => ServerApi.req('POST', '/api/login', { username, password }),
  logout: () => ServerApi.req('POST', '/api/logout'),
  me: () => ServerApi.req('GET', '/api/me'),
  changePw: (current, password) => ServerApi.req('PATCH', '/api/me', { current, password }),
  needsSetup: async () => false,
  users: {
    list: () => ServerApi.req('GET', '/api/users'),
    create: b => ServerApi.req('POST', '/api/users', b),
    update: (id, b) => ServerApi.req('PATCH', '/api/users/' + id, b),
    remove: id => ServerApi.req('DELETE', '/api/users/' + id)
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
  async list(tb) {
    let rows = this.load()[tb].slice().sort((a, b) => b.id - a.id);
    if (PERSONAL.has(tb) && !isMgr()) rows = rows.filter(r => r.agent === ME.name);
    return rows;
  },
  async hash(pw, salt) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); },
  pub: u => u && ({ id: u.id, username: u.username, name: u.name, role: u.role, active: u.active, sip_user: u.sip_user, has_sip_password: !!u.sip_password, last_login: u.last_login, created_at: u.created_at }),
  async needsSetup() { return !(this.load().users || []).length; },
  async setup(b) { const db = this.load(); db.users = db.users || []; await this.users.create({ ...b, role: 'admin', sip_user: '1001' }); return this.login(b.username, b.password); },
  async login(username, password) {
    const db = this.load(), u = (db.users || []).find(x => x.username.toLowerCase() === String(username).trim().toLowerCase());
    if (!u || !u.active || u.pass_hash !== await this.hash(password, u.salt)) { const e = new Error('invalid'); e.code = 'invalid'; throw e; }
    u.last_login = nowIso(); this.persist();
    try { localStorage.setItem(LK + '-sid', String(u.id)); } catch (e) {}
    return this.pub(u);
  },
  async logout() { try { localStorage.removeItem(LK + '-sid'); } catch (e) {} return { ok: true }; },
  async me() { const id = +(localStorage.getItem(LK + '-sid') || 0), u = (this.load().users || []).find(x => x.id === id && x.active); if (!u) { const e = new Error('login'); e.status = 401; throw e; } return this.pub(u); },
  async changePw(current, password) {
    const u = this.load().users.find(x => x.id === ME.id);
    if (u.pass_hash !== await this.hash(current, u.salt)) { const e = new Error('current'); e.code = 'current'; throw e; }
    u.salt = Math.random().toString(36).slice(2); u.pass_hash = await this.hash(password, u.salt); this.persist(); return this.pub(u);
  },
  users: {
    async list() { return (LocalApi.load().users || []).map(LocalApi.pub); },
    async create(b) {
      const db = LocalApi.load(); db.users = db.users || [];
      checkUser(b, true);
      if (db.users.some(u => u.username.toLowerCase() === b.username.trim().toLowerCase())) { const e = new Error('username_taken'); e.code = 'username_taken'; throw e; }
      const salt = Math.random().toString(36).slice(2);
      const u = { id: ++db.seq, username: b.username.trim(), name: b.name.trim(), role: b.role || 'agent', salt, pass_hash: await LocalApi.hash(b.password, salt), active: b.active === 0 ? 0 : 1, sip_user: b.sip_user || '', sip_password: b.sip_password || '', created_at: nowIso() };
      db.users.push(u); LocalApi.persist(); return LocalApi.pub(u);
    },
    async update(id, b) {
      const db = LocalApi.load(), u = db.users.find(x => x.id === id);
      checkUser(b, false);
      if (b.username && db.users.some(x => x.id !== id && x.username.toLowerCase() === b.username.trim().toLowerCase())) { const e = new Error('username_taken'); e.code = 'username_taken'; throw e; }
      if (id === ME.id && b.active === 0) { const e = new Error('self'); e.code = 'self'; throw e; }
      for (const k of ['username', 'name', 'role', 'sip_user', 'active']) if (b[k] !== undefined) u[k] = b[k];
      if (b.sip_password) u.sip_password = b.sip_password;
      if (b.password) { u.salt = Math.random().toString(36).slice(2); u.pass_hash = await LocalApi.hash(b.password, u.salt); }
      LocalApi.persist(); return LocalApi.pub(u);
    },
    async remove(id) { if (id === ME.id) { const e = new Error('self'); e.code = 'self'; throw e; } const db = LocalApi.load(); db.users = db.users.filter(x => x.id !== id); LocalApi.persist(); return { ok: true }; }
  },
  async create(tb, b) {
    const db = this.load(), row = { ...b, id: ++db.seq, created_at: nowIso() };
    if (PERSONAL.has(tb)) row.agent = ME?.name || row.agent;
    if (tb === 'complaints' && !row.ref) row.ref = 'CMP-' + String(row.id).padStart(5, '0');
    db[tb].push(row);
    if (tb === 'calls' && row.status !== 'ringing') db.quality.push({ ...autoScore(row), id: ++db.seq, created_at: nowIso() });
    this.persist(); return row;
  },
  async update(tb, id, b) { const r = this.load()[tb].find(x => x.id === id); Object.assign(r, b); this.persist(); return r; },
  async remove(tb, id) { const db = this.load(); db[tb] = db[tb].filter(x => x.id !== id); this.persist(); return { ok: true }; },
  async simulate(from) { onIncoming({ from, simulated: true }); return { ok: true }; }
};

// ---------------- mode « cloud » : Supabase (comptes et données partagés entre appareils) ----------------
const SUPA = { url: window.__SUPA_URL || 'https://kjslowxlhibntvbwojst.supabase.co', key: 'sb_publishable_i33QyipBp9G73hxLE1ACdw_4wGNDJWA', domain: 'ipcc-agent.app' };
const SK = 'ipcc-supa-session-v1';
const toEmail = u => String(u).trim().toLowerCase() + '@' + SUPA.domain;
const supaErr = (j, status) => {
  const m = (j && (j.message || j.msg || j.error_description || j.error || j.hint)) || String(status);
  const code = /already_setup/.test(m) ? 'already_setup' : /username_taken|already registered|already been registered|duplicate key/.test(m) ? 'username_taken' : /password_short|weak|at least 6/i.test(m) ? 'password_short' : /self/.test(m) ? 'self' : /Invalid login|invalid_grant|invalid_credentials/i.test(m) ? 'invalid' : /admin_only/.test(m) ? 'admin_only' : '';
  const e = new Error(m); e.code = code; e.status = status; return e;
};
const SupaApi = {
  mode: 'cloud',
  sess: null,
  loadSess() { if (!this.sess) { try { this.sess = JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) {} } return this.sess; },
  saveSess(s) { this.sess = s; try { s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK); } catch (e) {} },
  async auth(path, body, token) {
    const r = await fetch(SUPA.url + '/auth/v1/' + path, { method: 'POST', headers: { apikey: SUPA.key, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw supaErr(j, r.status);
    return j;
  },
  keep(j) { this.saveSess({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user?.id }); },
  async token() {
    const s = this.loadSess();
    if (!s) { const e = new Error('login'); e.status = 401; throw e; }
    if (Date.now() > s.expires_at - 60e3) {
      try { this.keep(await this.auth('token?grant_type=refresh_token', { refresh_token: s.refresh_token })); }
      catch (e) { this.saveSess(null); e.status = 401; throw e; }
    }
    return this.sess.access_token;
  },
  async rest(method, path, body, extra) {
    const tk = await this.token();
    const r = await fetch(SUPA.url + '/rest/v1/' + path, { method, headers: { apikey: SUPA.key, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json', Prefer: 'return=representation', ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (r.status === 401) { this.saveSess(null); showLogin(); }
    if (!r.ok) throw supaErr(j, r.status);
    return j;
  },
  rpc(fn, args) { return this.rest('POST', 'rpc/' + fn, args || {}); },
  clean(tb, b) { const o = { ...b }; delete o.id; delete o.created_at; if (PERSONAL.has(tb)) { delete o.agent_id; } for (const k in o) if (o[k] === '') o[k] = null; return o; },
  async list(tb) { return (await this.rest('GET', tb + '?select=*&order=id.desc&limit=2000')) || []; },
  async create(tb, b) { const r = await this.rest('POST', tb, this.clean(tb, b)); return r && r[0]; },
  async update(tb, id, b) { const r = await this.rest('PATCH', tb + '?id=eq.' + id, this.clean(tb, b)); return r && r[0]; },
  async remove(tb, id) { await this.rest('DELETE', tb + '?id=eq.' + id, undefined, { Prefer: 'return=minimal' }); return { ok: true }; },
  seen: new Set(), lastIn: null, pollT: null,
  async simulate(from) {
    const r = await this.rest('POST', 'incoming', { from_number: from });
    if (r && r[0]) { this.seen.add(r[0].id); onIncoming({ from, simulated: true }); }
    return { ok: true };
  },
  startPolling() {
    clearInterval(this.pollT);
    this.lastIn = new Date(Date.now() - 5000).toISOString();
    let n = 0;
    this.pollT = setInterval(async () => {
      if (!ME) return;
      try {
        const rows = await this.rest('GET', 'incoming?select=*&created_at=gt.' + encodeURIComponent(this.lastIn) + '&order=id.asc&limit=20');
        for (const r of rows || []) { this.lastIn = r.created_at; if (this.seen.has(r.id)) continue; this.seen.add(r.id); onIncoming({ from: r.from_number, simulated: true }); }
        if (++n % 5 === 0 && !CALL && !$('modal').innerHTML) loadAll();   // données des autres appareils toutes les 15 s
      } catch (e) {}
    }, 3000);
  },
  stopPolling() { clearInterval(this.pollT); },
  async needsSetup() {
    const r = await fetch(SUPA.url + '/rest/v1/rpc/needs_setup', { method: 'POST', headers: { apikey: SUPA.key, 'Content-Type': 'application/json' }, body: '{}' });
    this.dbMissing = r.status === 404;
    return r.ok ? !!(await r.json()) : false;
  },
  async setup(b) {
    checkUser(b, true);
    const j = await this.auth('signup', { email: toEmail(b.username), password: b.password });
    if (!j.access_token) throw supaErr({ message: 'Confirm email' }, 400);
    this.keep(j);
    await this.rpc('bootstrap_admin', { p_username: b.username.trim(), p_name: b.name.trim() });
    return this.me();
  },
  async login(username, password) {
    const j = await this.auth('token?grant_type=password', { email: toEmail(username), password });
    this.keep(j);
    try { await this.me(); } catch (e) { this.saveSess(null); const x = new Error('noprofile'); x.code = 'noprofile'; throw x; }
    this.rpc('touch_login').catch(() => {});
    return this.me();
  },
  async logout() { this.stopPolling(); try { await this.auth('logout', {}, this.sess?.access_token); } catch (e) {} this.saveSess(null); return { ok: true }; },
  pub: u => u && ({ id: u.id, username: u.username, name: u.name, role: u.role, active: u.active ? 1 : 0, sip_user: u.sip_user, has_sip_password: !!u.sip_password, last_login: u.last_login, created_at: u.created_at }),
  async me() {
    await this.token();
    const r = await this.rest('GET', 'profiles?select=*&id=eq.' + this.sess.uid);
    if (!r || !r[0] || !r[0].active) { const e = new Error('login'); e.status = 401; throw e; }
    return this.pub(r[0]);
  },
  async changePw(current, password) {
    if (!password || password.length < 6) { const e = new Error('password_short'); e.code = 'password_short'; throw e; }
    try { await this.auth('token?grant_type=password', { email: toEmail(ME.username), password: current }); } catch (e) { const x = new Error('current'); x.code = 'current'; throw x; }
    const tk = await this.token();
    const r = await fetch(SUPA.url + '/auth/v1/user', { method: 'PUT', headers: { apikey: SUPA.key, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    if (!r.ok) throw supaErr(await r.json().catch(() => ({})), r.status);
    return ME;
  },
  users: {
    async list() { return ((await SupaApi.rest('GET', 'profiles?select=*&order=created_at.asc')) || []).map(SupaApi.pub); },
    async save(id, b) {
      await SupaApi.rpc('admin_save_user', { p_id: id, p_username: b.username.trim(), p_name: b.name.trim(), p_role: b.role || 'agent', p_active: b.active !== 0, p_sip_user: b.sip_user || '', p_sip_password: b.sip_password || '', p_password: b.password || '', p_email_domain: SUPA.domain });
    },
    async create(b) {
      checkUser(b, true);
      const all = await this.list();
      if (all.some(u => u.username === b.username.trim().toLowerCase())) { const e = new Error('username_taken'); e.code = 'username_taken'; throw e; }
      const j = await SupaApi.auth('signup', { email: toEmail(b.username), password: b.password });   // la session de l'admin n'est pas remplacée
      const id = j.user?.id || j.id;
      if (!id) throw supaErr(j, 400);
      await this.save(id, { ...b, password: '' });
      return { id };
    },
    async update(id, b) { checkUser(b, false); const cur = (await this.list()).find(u => u.id === id); await this.save(id, { ...cur, ...b }); return { id }; },
    async remove(id) { await SupaApi.rpc('admin_delete_user', { p_id: id }); return { ok: true }; }
  }
};

function checkUser(b, isNew) {
  const bad = c => { const e = new Error(c); e.code = c; throw e; };
  if (b.username !== undefined && !/^[A-Za-z0-9._@-]{3,40}$/.test(String(b.username).trim())) bad('username');
  if (isNew && (!b.name || !b.password)) bad('required');
  if (b.password && String(b.password).length < 6) bad('password_short');
}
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
const agentName = () => ME?.name || '';
const STC = { off: '#9a8b83', av: '#1f9d55', br: '#f2a31b', tech: '#d64545' };
const STK = { off: 'offline', av: 'available', br: 'break', tech: 'tech' };
async function setStatus(v) {
  const now = nowIso(), open = D.breaks.find(b => !b.ended_at && (!ME || b.agent === ME.name));
  if (open) await API.update('breaks', open.id, { ended_at: now });
  if (v === 'br' || v === 'tech') await API.create('breaks', { kind: v === 'tech' ? 'tech' : 'break', started_at: now, agent: agentName() });
  P.status = v; savePrefs();
  await loadAll('breaks');
}

// ---------------- softphone (JsSIP) ----------------
let UA = null, spState = 'none', spReason = '';
const sipCfg = () => {
  const s = SERVER_CFG?.sip || (ME ? { user: ME.sip_user || '', display: ME.name } : {});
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
const VIEWS = ['workspace', 'customers', 'tickets', 'complaints', 'kb', 'quality', 'users'];
function i18n() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  document.querySelectorAll('[data-l]').forEach(b => b.classList.toggle('on', b.dataset.l === S.lang));
  $('authH').innerHTML = t('authH'); $('logout').title = t('logoutT');
  if (typeof authLabels === 'function' && !$('auth').hidden) authLabels();
  $('dial').placeholder = sipCfg().did;
  renderSp(); renderCall(); renderAll();
}
function renderAll() {
  const n = agentName();
  ['meName', 'agName', 'profName'].forEach(id => $(id).textContent = n);
  ['meAv', 'bigAv'].forEach(id => $(id).textContent = initials(n));
  if (ME) $('meRole').textContent = t(ME.role === 'agent' ? 'agentR' : ME.role);
  if (ME) $('agRole').textContent = ME.role === 'agent' ? t('AGENT') : t(ME.role).toUpperCase();
  $('adminNav').hidden = !(ME && ME.role === 'admin');
  $('stDot').style.background = STC[P.status]; $('stTxt').textContent = t(STK[P.status]);
  $('ttl').textContent = t(VIEW);
  renderTopAction();
  renderWorkspace();
  if (VIEW === 'customers') renderCustomers();
  if (VIEW === 'tickets') renderTickets();
  if (VIEW === 'complaints') renderComplaints();
  if (VIEW === 'kb') renderKb();
  if (VIEW === 'quality') renderQuality();
  if (VIEW === 'users') renderUsers();
}
function renderTopAction() {
  const a = { customers: ['addCu', () => editCustomer()], tickets: ['newTicket', () => editTicket()], complaints: ['record', () => editComplaint()], kb: isMgr() ? ['newArt', () => editKb()] : null, users: ['newUser', () => editUser()] }[VIEW];
  $('topAction').innerHTML = a ? `<button class="btn red" id="topBtn">+ ${t(a[0])}</button>` : '';
  if (a) $('topBtn').onclick = a[1];
}
function renderProfile() {
  $('profP').textContent = CALL ? t(CALL.phase === 'ringing' ? 'ringing' : 'onCall') + ' · ' + (fmt(CALL.number) || '—') : t('noAct');
  $('pDot').style.background = STC[P.status]; $('pTxt').textContent = t(STK[P.status]);
}
function renderWorkspace() {
  const mine = x => !ME || x.agent === ME.name;
  const cs = D.calls.filter(c => isToday(c.created_at) && mine(c)), a = cs.filter(c => c.status === 'answered');
  const avg = mmss(a.length ? a.reduce((s, c) => s + (c.duration || 0), 0) / a.length : 0);
  $('h1').textContent = $('h2').textContent = a.length;
  $('m1').textContent = $('m2').textContent = cs.filter(c => c.status === 'missed').length;
  $('a1').textContent = $('a2').textContent = avg;
  $('cn').className = 'cn ' + (P.status === 'av' ? 'ok' : P.status === 'off' ? 'off' : '');
  $('cnT').textContent = '● ' + t(STK[P.status]);
  const lbl = c => c.status === 'answered' ? t('answered') : t('missedS');
  $('hist').innerHTML = cs.length ? cs.slice(0, 50).map(c => `<li>${PH}<div><span class="n">${esc(c.number || '—')}</span><small>${lbl(c)} · <span class="n">${hm(c.created_at)}</span></small></div></li>`).join('') : `<li class="empty" style="display:block">${t('none')}</li>`;
  $('recent').innerHTML = cs.length ? cs.slice(0, 5).map(c => `<div class="rc">${PH}<span class="n">${esc(c.number || '—')}</span><span class="r">${lbl(c)} <span class="n">${hm(c.created_at)}</span></span></div>`).join('') : `<div class="empty">${t('none')}</div>`;
  const bs = D.breaks.filter(b => isToday(b.started_at) && mine(b)).sort((x, y) => x.id - y.id), now = Date.now();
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
  <div class="kbg" style="margin-top:12px">${rows.length ? rows.map(a => `<div class="kbc" dir="auto"><h4>📖<span>${esc(a.title)}</span><span class="tag" style="flex:none">${esc(a.lang || '')}</span></h4><div class="cat">${esc(a.category || '')}</div><p>${esc(a.body)}</p>${isMgr() ? `<div class="act"><button class="btn sm" data-edit="kb:${a.id}">${t('edit')}</button></div>` : ''}</div>`).join('') : `<div class="card empty">${INBOX}${t('none')}</div>`}</div>`;
  $('kbQ').oninput = e => { kbQ = e.target.value; renderKb(); const i = $('kbQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); };
}

// --- Qualité
function renderQuality() {
  const rows = D.quality;
  $('v-quality').innerHTML = `<p class="lead">${t('qaLead')}</p>
  <div class="k3"><div class="card kpi"><span>${t('evals')}</span><b class="n">${rows.length}</b></div><div class="card kpi"><span>${t('crit')}</span><b class="n">${rows.filter(r => r.critical).length}</b></div><div class="card kpi"><span>${t('ack')}</span><b class="n">${rows.filter(r => r.acknowledged).length}</b></div></div>
  <div class="card">${rows.length ? `<div class="scroll"><table class="t"><thead><tr><th>${t('callCol')}</th><th>${t('agent')}</th><th>${t('by')}</th><th class="r">${t('score')}</th><th class="r">${t('critical')}</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td class="n">${dt(r.created_at)} · ${esc(r.number || '—')}</td><td>${esc(r.agent || '')}</td><td><span class="tag auto">⚙ ${esc(r.reviewer || 'Automated')}</span></td><td class="r n"><b style="color:${r.score >= 80 ? 'var(--ok)' : r.score >= 50 ? 'var(--warn)' : 'var(--red)'}">${r.score}</b></td><td class="r">${r.critical ? '<span style="color:var(--red)">⊘</span>' : '—'}</td><td class="r">${r.acknowledged ? `<span class="tag ok">✓ ${t('ack')}</span>` : `<button class="btn sm" data-ack="${r.id}">${t('acknowledge')}</button>`}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">${INBOX}${t('none')}</div>`}</div>`;
}

// --- Employés (administrateur)
async function renderUsers() {
  if (!ME || ME.role !== 'admin') { $('v-users').innerHTML = ''; return; }
  try { USERS = await API.users.list(); } catch (e) { USERS = []; }
  const roleT = r => t(r === 'agent' ? 'agentR' : r);
  $('v-users').innerHTML = `<p class="lead">${t('usLead')}</p><div class="card"><div class="scroll"><table class="t"><thead><tr><th>${t('fullName')}</th><th>${t('username')}</th><th>${t('role')}</th><th>${t('ext')}</th><th>${t('status')}</th><th>${t('lastLogin')}</th><th></th></tr></thead><tbody>${USERS.map(u => `<tr><td><span class="row" style="flex-wrap:nowrap;align-items:center"><span class="av" style="background:var(--side);color:#f6a46e">${esc(initials(u.name))}</span><b>${esc(u.name)}</b></span></td><td class="n">${esc(u.username)}</td><td><span class="tag ${u.role === 'admin' ? 'auto' : ''}">${roleT(u.role)}</span></td><td class="n">${esc(u.sip_user || '—')}</td><td><span class="tag ${u.active ? 'ok' : 'bad'}">${u.active ? t('active') : t('disabled')}</span></td><td class="n">${dt(u.last_login)}</td><td><button class="btn sm" data-user="${u.id}">${t('edit')}</button></td></tr>`).join('')}</tbody></table></div></div>`;
}
const errMsg = e => ({ noprofile: t('noProfile'), invalid: t('badLogin'), locked: t('locked'), password_short: t('pwShort'), username_taken: t('userTaken'), username: t('userBad'), current: t('wrongCur'), self: t('selfErr'), required: t('fullName') + ' / ' + t('password') }[e.code] || e.message);
function editUser(u) {
  const roles = [['agent', t('agentR')], ['supervisor', t('supervisor')], ['admin', t('admin')]];
  dialog(u ? u.name : t('newUser'), [
    ['name', t('fullName'), 'text', { req: 1 }],
    ['username', t('username'), 'text', { req: 1 }],
    ['password', u ? t('pwKeep') : t('password'), 'password', u ? {} : { req: 1 }],
    ['role', t('role'), 'select', { list: roles, def: 'agent' }],
    ['sip_user', t('ext'), 'text', { def: '' }],
    ['sip_password', t('extPass') + (u?.has_sip_password ? ' (••••••)' : ''), 'password', {}],
    ['active', t('status'), 'select', { list: [['1', t('active')], ['0', t('disabled')]], def: '1' }]
  ], u ? { ...u, password: '', sip_password: '', active: String(u.active) } : null,
  async b => {
    b.active = +b.active;
    if (!b.password) delete b.password;
    if (!b.sip_password) delete b.sip_password;
    try { u ? await API.users.update(u.id, b) : await API.users.create(b); }
    catch (e) { throw new Error(errMsg(e)); }
    if (u && u.id === ME.id) ME = await API.me();
    renderAll();
  }, u && u.id !== ME.id && (async () => { await API.users.remove(u.id); renderAll(); }));
}
function changeMyPw() {
  dialog(t('myPw'), [['current', t('curPw'), 'password', { req: 1 }], ['password', t('newPw'), 'password', { req: 1 }]], null,
    async b => { try { await API.changePw(b.current, b.password); } catch (e) { throw new Error(errMsg(e)); } });
}

// ---------------- formulaires ----------------
function dialog(title, fields, row, onSave, onDelete) {
  const f = fields.map(([k, label, type, opts]) => {
    const v = row?.[k] ?? (opts && opts.def) ?? '';
    if (type === 'select') return `<label>${label}<select name="${k}">${opts.list.map(o => `<option value="${esc(o[0])}" ${String(v) === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
    if (type === 'textarea') return `<label>${label}<textarea name="${k}" dir="auto">${esc(v)}</textarea></label>`;
    return `<label>${label}<input name="${k}" type="${type || 'text'}" ${type === 'password' ? 'autocomplete="new-password"' : ''} ${opts?.list ? `list="dl-${k}"` : ''} ${opts?.req ? 'required' : ''} value="${esc(v)}" dir="auto">${opts?.list ? `<datalist id="dl-${k}">${opts.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}</label>`;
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
    b => { b.phone = fmt(b.phone); if (!row) b.due_at = new Date(Date.now() + ({ High: 4, Medium: 24, Low: 72 }[b.priority]) * 3600e3).toISOString(); b.customer_id = findCustomer(b.phone)?.id || null; return row ? upd('tickets', row.id, b) : add('tickets', b); }, row && isMgr() && (() => del('tickets', row.id)));
}
function editComplaint(row, phone) {
  dialog(t(row ? 'edit' : 'record'), [['phone', t('phone'), 'tel', { def: phone || '' }], ['category', t('category'), 'select', { list: CATS.map(c => [c, c]), def: 'Network and data' }], ['area', t('area'), 'text', { list: AREAS }], ['channel', t('channel'), 'select', { list: [['Phone', 'Phone'], ['WhatsApp', 'WhatsApp'], ['Shop', 'Shop'], ['Email', 'Email']], def: 'Phone' }], ['description', t('description'), 'textarea']], row,
    b => { b.phone = fmt(b.phone); b.customer_id = findCustomer(b.phone)?.id || null; if (!row) b.status = 'Open'; return row ? upd('complaints', row.id, b) : add('complaints', b); }, row && isMgr() && (() => del('complaints', row.id)));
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
  if (!VIEWS.includes(v) || (v === 'users' && ME?.role !== 'admin')) v = 'workspace';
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
  if (b.dataset.user) editUser(USERS.find(u => String(u.id) === b.dataset.user));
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

// ---------------- connexion ----------------
let SETUP = false, booted = false;
async function showLogin() {
  ME = null;
  if (UA) { try { UA.stop(); } catch (e) {} UA = null; }
  $('app').hidden = true; $('auth').hidden = false; $('modal').innerHTML = '';
  SETUP = await API.needsSetup();
  $('setupNote').hidden = !SETUP; $('lName').hidden = !SETUP;
  $('lName').querySelector('input').required = SETUP;
  authLabels();
  $('loginForm').elements.password.autocomplete = SETUP ? 'new-password' : 'current-password';
  $('demoNote').hidden = API.mode !== 'local';
  $('authErr').textContent = API.dbMissing ? t('dbMissing') : '';
  setTimeout(() => $('loginForm').querySelector(SETUP ? '[name=name]' : '[name=username]').focus(), 50);
}
function authLabels() { $('authTitle').textContent = SETUP ? t('createAdmin') : t('signIn'); $('authGo').textContent = SETUP ? t('createAdmin') : t('signIn'); }
$('loginForm').onsubmit = async e => {
  e.preventDefault();
  const f = e.target.elements, go = $('authGo');
  $('authErr').textContent = ''; go.disabled = true;
  try {
    const un = f.username.value.trim(), pw = f.password.value.trim();
    if (SETUP) await API.setup({ name: f.name.value.trim(), username: un, password: pw });
    else await API.login(un, pw);
    f.password.value = '';
    await enter();
  } catch (err) { $('authErr').textContent = errMsg(err); }
  go.disabled = false;
};
async function enter() {
  ME = await API.me();
  if (API.mode === 'server') SERVER_CFG = await ServerApi.req('GET', '/api/config');
  $('auth').hidden = true; $('app').hidden = false;
  if (!booted && API.mode === 'server') {
    booted = true;
    const es = new EventSource('/api/events');
    es.addEventListener('incoming', ev => onIncoming(JSON.parse(ev.data)));
    es.addEventListener('change', ev => { const d = JSON.parse(ev.data); clearTimeout(es._t); es._t = setTimeout(() => loadAll(d.table), 150); });
  }
  i18n();
  show(location.hash.slice(1) || 'workspace');
  await loadAll();
  if (API.mode === 'cloud') SupaApi.startPolling();
  connectSip();
}
$('logout').onclick = async () => {
  if (CALL) return toast(t('onCall'));
  if (P.status !== 'off') await setStatus('off');
  try { await API.logout(); } catch (e) {}
  showLogin();
};
$('meBtn').onclick = changeMyPw;
$('pwEye').onclick = () => { const i = $('loginForm').elements.password; i.type = i.type === 'password' ? 'text' : 'password'; $('pwEye').textContent = i.type === 'password' ? '👁' : '🙈'; };
$('agName').parentElement.onclick = changeMyPw; $('agName').parentElement.style.cursor = 'pointer';

// ---------------- démarrage ----------------
(async () => {
  try {
    const r = await fetch('/api/health', { cache: 'no-store' });
    if (!r.ok) throw 0;
    const j = await r.json(); if (!j.ok) throw 0;
    API = ServerApi;
  } catch (e) {
    API = LocalApi;
    if (SUPA.url && SUPA.key) { try { await SupaApi.needsSetup(); API = SupaApi; } catch (x) { /* Supabase injoignable : mode démo local */ } }
  }
  i18n();
  try { await enter(); } catch (e) { showLogin(); }
})();
}
