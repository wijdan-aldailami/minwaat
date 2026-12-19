/* MINWAAT — source-grounded learning studio. */
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const STORE_KEY = 'minwaat-pro-v1';
const state = {
  uiLang: localStorage.getItem('minwaat-lang') || 'ar',
  learnLang: 'ar', sourceMode: 'pdf', file: null, extractedText: '', pdfPages: 0, pdfPageTexts: [],
  course: null, currentView: 'home', currentMode: 'read', section: 0,
  quizIndex: 0, answers: {}, quizDone: false, score: null,
  pdfLoading: false, audioBlob: null, audioUrl: null, recorder: null,
  renderFrame: 0, toastTimer: null, videoUrl: null, audioContext: null,
  audioLang: null, narrationAudio: null, narrationObjectUrl: null,
  mediaRecorder: null, videoStream: null, audioStream: null, audioSource: null,
  ttsAbortController: null, exportCancelled: false, exportId: null, activeUtterance: null,
  demo: false, lastScene: 0
};

const TEXT = {
 ar: {
  tagline:'من مصدرك، إلى تجربة تُفهم.',workspace:'مساحة العمل',navHome:'الرئيسية',navLearning:'رحلة التعلّم',navLibrary:'رحلاتي المحفوظة',navLibraryShort:'رحلاتي',navAbout:'عن مِنْواة',sidebarMotto:'كل مصدر يحمل عالماً. افتح بابه بطريقتك.',guestMode:'وضع الزائر',topKicker:'استوديو المعرفة التفاعلي',topHome:'ابدأ رحلة جديدة',install:'تثبيت التطبيق',
  heroEyebrow:'تعلّم يتشكل حول ما تريد فهمه',heroTitle:'لا تكتفِ بقراءة المعرفة.<br><em>ادخل إلى عالمها.</em>',heroText:'أضف كتاباً أو درساً أو مصدراً، ودع مِنْواة يحوّله إلى شرح مكتوب وصور ومجسمات ومشاهد فيديو تعليمية بصوت يشرح ما تراه.',chipSource:'مصدرُك',chipMethod:'طريقة تناسبه',chipUnderstand:'فهمٌ يمكن قياسه',startHere:'ابدأ من هنا',sourceTitle:'ما الذي تريد أن تفهمه؟',sourceSub:'اختر مصدراً واحداً. يتولى مِنْواة تنظيم بقية الرحلة.',sourceStep:'إضافة المصدر',tabPdf:'ملف PDF',tabText:'نص أو درس',tabUrl:'رابط تعليمي',dropTitle:'اسحب ملف المنهج هنا أو اختره',dropNote:'PDF حتى 8 ميغابايت و24 صفحة · قراءة النصوص والصفحات المصوّرة بعد موافقتك',browseFile:'اختيار ملف',pasteText:'الصق نص الدرس أو محتوى المصدر',textLimitNote:'حتى 24,000 حرف في النسخة الحالية.',sourceLink:'رابط الفيديو أو الصفحة التعليمية',transcriptLabel:'النص المصاحب أو تفريغ الفيديو',urlExplain:'يجلب مِنْواة نص الصفحات التعليمية العامة تلقائياً. روابط YouTube تحتاج إلى إرفاق التفريغ النصي للفيديو.',learnLanguage:'لغة التعلّم',createJourney:'حوّل مصدري إلى تجربة',consentText:'أوافق على إرسال النص إلى Gemini لتحليله وتوليد الصوت. في الخطة المجانية قد تُستخدم المدخلات لتحسين خدمات Google؛ لن أرفع معلومات سرية أو شخصية.',noAccount:'لا يلزم إنشاء حساب.',oneSource:'مصدر واحد في كل رحلة',discover:'اكتشف مِنْواة',demoHeading:'جرّب رحلة تعليمية جاهزة',demoText:'استكشف كيف يجمع مِنْواة بين الشرح المكتوب والمجسم العلمي والفيديو المروي والاختبار.',tryDemo:'ابدأ التجربة التفاعلية',scienceDemo:'تجربة علوم الأرض',earthDemo:'رحلة إلى باطن الأرض',footerTagline:'من مصدرك، إلى تجربة تُفهم.',
  backHome:'العودة إلى الاستوديو',journeyLabel:'رحلة التعلّم',mastery:'مؤشر الإتقان',lessonMap:'محطات الدرس',sourceUsed:'المصدر المستخدم',learningRoom:'مساحة التعلّم',modeRead:'اقرأ',modeVisual:'استكشف',modeVideo:'شاهد الفيديو',modeQuiz:'اختبر',journeyFoot:'كل شرح يستند إلى المصدر، وكل اختبار يقيس مفهوماً محدداً.',nextMode:'الانتقال إلى الخطوة التالية',
  busyKicker:'مِنْواة يجهّز رحلتك',busyTitle:'نقرأ المصدر ونرسم خريطة المعرفة…',busyText:'نستخرج المفاهيم، ونخطط أسلوب العرض، ونجهز أسئلة تقيس الفهم.',
  libraryLabel:'مكتبتك',libraryTitle:'رحلات التعلّم المحفوظة',libraryText:'تُحفظ الرحلات على هذا الجهاز في هذه النسخة دون إنشاء حساب.',newJourney:'إنشاء رحلة جديدة',aboutTitle:'من مصدرك، إلى تجربة تُفهم.',aboutBody:'مِنْواة مساحة تعلّم تحول المصدر الذي تختاره إلى طرق متعددة للفهم: شرح مكتوب، صور ومجسمات توضيحية، خرائط، وفيديوهات تعليمية مروية. بعد ذلك تقيس ما فهمته وتساعدك على مراجعة ما يحتاج إلى توضيح.',accuracyTitle:'الدقة والمصادر',accuracyBody:'يربط مِنْواة الشرح بالمقتطفات المتاحة من المصدر. وقد يخطئ نموذج الذكاء الاصطناعي؛ راجع المراجع ولا تعتمد على مشهد توضيحي بوصفه توثيقاً تاريخياً.',privacyTitle:'الخصوصية',privacyBody:'لا يتطلب النموذج حساباً. عند طلب التحليل أو توليد الصوت، يُرسل النص إلى مزود الذكاء الاصطناعي الذي أعدّه مالك التطبيق. لا ترفع معلومات سرية أو بيانات شخصية.',videoTitle:'الفيديو التعليمي',videoBody:'ينشئ مِنْواة مقطعاً تعليمياً من مشاهد مرسومة ومتحركة في المتصفح، مع مسار صوتي مولّد. صيغة التصدير تعتمد على دعم المتصفح؛ غالباً WebM في Chrome.',
  fileTooLarge:'حجم الملف أكبر من 8 ميغابايت.',pdfOnly:'يرجى اختيار ملف PDF.',pdfNoText:'لم أستطع استخراج نص من هذا الملف. قد يكون ممسوحاً ضوئياً؛ ألصق النص أو استخدم ملفاً قابلاً للنسخ.',pdfReadError:'تعذرت قراءة PDF. جرّب ملفاً آخر أو الصق النص.',pdfExtracting:'جارٍ فحص صفحات الملف محلياً…',pdfReady:'تم تجهيز الملف من',pdfLoaded:'تم تحميل الملف. سيقرأ مِنْواة النصوص والصفحات المصوّرة بعد موافقتك على الإرسال.',pdfVisualizing:'مِنْواة يقرأ صفحات الملف بصرياً…',pdfOcrProgress:'جارٍ فهم الصفحة المصوّرة',pdfMaxPages:'النسخة الحالية تدعم حتى 24 صفحة في الرحلة الواحدة. اختر ملفاً أقصر أو قسّم الكتاب إلى أجزاء.',pdfOcrError:'تعذرت قراءة صفحة من الملف بصرياً. لم نحذف الملف؛ حاول مرة أخرى أو استخدم نسخة أوضح.',pages:'صفحات',noText:'أضف نص المصدر أولاً.',urlRequired:'أدخل رابطاً صالحاً.',transcriptRequired:'أضف تفريغ الفيديو أو محتوى الصفحة؛ الرابط وحده لا يكفي للتحليل.',urlNeedsTranscript:'تعذر جلب نص هذا الفيديو تلقائياً. أرفق التفريغ النصي للمتابعة.',urlFetchFailed:'تعذر استخراج نص الصفحة من الرابط. تأكد أنه رابط عام يعمل، أو ألصق النص يدوياً.',consentRequired:'فعّل موافقة إرسال النص قبل طلب التحليل.',tooLong:'النص يتجاوز الحد المسموح (24,000 حرف).',tooShort:'المصدر قصير جداً. أضف نصاً لا يقل عن 100 حرف.',
  aiNotConfigured:'تحليل الذكاء الاصطناعي غير مفعّل بعد. يلزم إعداد GEMINI_API_KEY في Netlify.',aiError:'تعذر تحليل المصدر. تحقق من إعداد الخدمة أو جرّب نصاً أقصر.',aiBusy:'تواجه خدمة الذكاء الاصطناعي ضغطاً مؤقتاً أو تأخراً في الاستجابة. انتظر قليلاً ثم أعد المحاولة.',quotaError:'وصلت خدمة الذكاء الاصطناعي إلى حد الاستخدام المتاح حالياً. حاول لاحقاً.',
  demoSource:'درس تجريبي مدمج',demoTitle:'رحلة إلى باطن الأرض',demoSubject:'علوم الأرض · تجربة توضيحية',demoOverview:'اكتشف طبقات الأرض الأربع من القشرة التي نعيش عليها إلى اللب الداخلي. اقرأ الشرح، واستكشف مقطعاً تعليمياً ثلاثي الأبعاد بأسلوب توضيحي، ثم شاهد فيديو مروياً واختبر فهمك.',
  readNote:'شرح مكتوب مستند إلى المصدر',ideas:'الأفكار الأساسية',sourceEvidence:'الارتباط بالمصدر',illustrationNote:'إعادة بناء تعليمية توضيحية',notScale:'الأبعاد والألوان للتوضيح وليست مقياساً حقيقياً',visualNote:'اختر طبقة لإبرازها وقراءة وصفها.',videoIntro:'فيديو تعليمي مُنتَج من مشاهد مرئية وصوت شارح',videoBuild:'إنتاج فيديو بصوت شارح',videoBuildHelp:'يُنتج الصوت من خدمة TTS على الخادم، ثم يسجّل المتصفح المشاهد والصوت في ملف واحد.',videoPlay:'استمع إلى الشرح',videoStop:'إيقاف الصوت',videoExport:'تصدير الفيديو مع الصوت',videoPreparing:'نجهّز الصوت والمشاهد…',videoRecording:'جارٍ تسجيل الفيديو والصوت…',videoReady:'اكتمل الفيديو. شغّله أو نزّله.',videoNoSupport:'هذا المتصفح لا يدعم تسجيل الفيديو والصوت معاً. جرّب Chrome أو متصفحاً حديثاً.',videoAudioFail:'تعذر تجهيز مسار الصوت. تحقق من إعداد TTS في Netlify.',videoDownload:'تنزيل الفيديو',videoSourceNote:'المشاهد مبنية على نص الدرس وتوجيهات الإخراج. الصور تمثيلات تعليمية وليست توثيقاً فوتوغرافياً.',
  quizQuestion:'السؤال',quizNext:'التالي',quizFinish:'إنهاء الاختبار',quizBack:'السابق',chooseAnswer:'اختر إجابة أولاً.',quizResult:'نتيجة المحاولة',understood:'مفهوم متقن',review:'يحتاج إلى مراجعة',tryAgain:'أعد الاختبار',reviewLesson:'مراجعة الشرح',correct:'إجابة صحيحة',incorrect:'إجابة غير صحيحة',
  sourceFoot:'مراجع المصدر',pageLabel:'صفحة',noPage:'لم تتوفر أرقام صفحات دقيقة',recordSaved:'حُفظت الرحلة على هذا الجهاز.',open:'فتح',delete:'حذف',emptyLibrary:'لا توجد رحلات محفوظة بعد. أنشئ رحلتك الأولى.',
  installHelp:'في Chrome افتح القائمة ⋮ ثم «إضافة إلى الشاشة الرئيسية».',genericError:'حدث خطأ غير متوقع. حدّث الصفحة وحاول مرة أخرى.',
  arabicLayers:['القشرة الأرضية','الوشاح','اللب الخارجي','اللب الداخلي'],englishLayers:['Crust','Mantle','Outer core','Inner core'],layerDescriptions:['غلاف صخري خارجي رقيق نعيش على سطحه.','طبقة سميكة من صخور شديدة الحرارة تتحرك ببطء عبر الزمن الجيولوجي.','طبقة معدنية سائلة تحيط باللب الداخلي.','مركز صلب غني بالحديد والنيكل، ويبقى صلباً بفعل الضغط الهائل.'],
  conceptDemoTitle:'بصمة الفهم', conceptDemoText:'لا يكتفي مِنْواة بإعطاء درجة؛ بل يوضح المفاهيم التي تحتاج إلى مراجعة ويقترح العودة إلى الجزء المناسب من الدرس.'
 },
 en: {
  tagline:'From source to understanding.',workspace:'WORKSPACE',navHome:'Home',navLearning:'Learning journey',navLibrary:'Saved journeys',navLibraryShort:'Library',navAbout:'About Minwaat',sidebarMotto:'Every source holds a world. Open it your way.',guestMode:'Guest mode',topKicker:'INTERACTIVE KNOWLEDGE STUDIO',topHome:'Start a new journey',install:'Install app',
  heroEyebrow:'Learning shaped around what you want to understand',heroTitle:'Do more than read knowledge.<br><em>Step inside it.</em>',heroText:'Add a book, lesson, or source. Minwaat turns it into clear reading, illustrative images and models, maps, and narrated educational video scenes.',chipSource:'Your source',chipMethod:'A fitting method',chipUnderstand:'Measurable understanding',startHere:'START HERE',sourceTitle:'What would you like to understand?',sourceSub:'Choose one source. Minwaat organizes the rest of the journey.',sourceStep:'ADD SOURCE',tabPdf:'PDF file',tabText:'Text or lesson',tabUrl:'Learning link',dropTitle:'Drop your document here or browse',dropNote:'PDF up to 8 MB and 24 pages · text and scanned pages are read after your consent',browseFile:'Choose file',pasteText:'Paste lesson text or source content',textLimitNote:'Up to 24,000 characters in this version.',sourceLink:'Video or learning page URL',transcriptLabel:'Transcript or accompanying text',urlExplain:'Minwaat automatically extracts text from accessible public learning pages. YouTube videos still require a transcript.',learnLanguage:'LEARNING LANGUAGE',createJourney:'Turn my source into a journey',consentText:'I agree to send text to Gemini for analysis and voice generation. On the free tier, inputs may be used to improve Google services. I will not upload confidential or personal information.',noAccount:'No account required.',oneSource:'One source per journey',discover:'DISCOVER MINWAAT',demoHeading:'Try a ready-made learning journey',demoText:'See how Minwaat combines written explanation, a science model, narrated video, and a quiz.',tryDemo:'Start interactive demo',scienceDemo:'EARTH SCIENCE DEMO',earthDemo:'Journey into Earth',footerTagline:'From source to understanding.',
  backHome:'Back to studio',journeyLabel:'YOUR LEARNING JOURNEY',mastery:'MASTERY INDICATOR',lessonMap:'LESSON STEPS',sourceUsed:'SOURCE USED',learningRoom:'LEARNING SPACE',modeRead:'Read',modeVisual:'Explore',modeVideo:'Watch video',modeQuiz:'Test',journeyFoot:'Every explanation is grounded in the source. Every question checks a concept.',nextMode:'Move to the next step',
  busyKicker:'MINWAAT IS PREPARING YOUR JOURNEY',busyTitle:'Reading your source and mapping its knowledge…',busyText:'We identify concepts, plan the presentation style, and prepare questions that check understanding.',
  libraryLabel:'YOUR LIBRARY',libraryTitle:'Saved learning journeys',libraryText:'Journeys are stored on this device in this version, without an account.',newJourney:'Create a new journey',aboutTitle:'From source to understanding.',aboutBody:'Minwaat turns a chosen source into multiple ways to understand: written explanations, illustrative images and models, maps, and narrated educational videos. It then checks what you understood and helps you revisit what needs clarification.',accuracyTitle:'Accuracy and sources',accuracyBody:'Minwaat connects explanations to available source excerpts. AI can make mistakes; review references and do not treat an illustrative scene as historical documentation.',privacyTitle:'Privacy',privacyBody:'No account is required. When you request analysis or voice generation, text is sent to the AI provider configured by the app owner. Do not upload confidential or personal information.',videoTitle:'Educational video',videoBody:'Minwaat creates a video from drawn and animated browser scenes with a generated narration track. Export format depends on browser support; Chrome commonly supports WebM.',
  fileTooLarge:'The file is larger than 8 MB.',pdfOnly:'Please select a PDF file.',pdfNoText:'No readable text was extracted. The PDF may be scanned; paste its text or use a selectable-text PDF.',pdfReadError:'Could not read this PDF. Try another file or paste the text.',pdfExtracting:'Checking PDF pages locally…',pdfReady:'File prepared from',pdfLoaded:'File uploaded. Minwaat will read text and scanned pages after you consent to processing.',pdfVisualizing:'Minwaat is visually reading your PDF…',pdfOcrProgress:'Reading scanned page',pdfMaxPages:'This version supports up to 24 pages per journey. Choose a shorter file or split the book into parts.',pdfOcrError:'Could not visually read a page. Your file is retained; try again or use a clearer copy.',pages:'pages',noText:'Add source text first.',urlRequired:'Enter a valid URL.',transcriptRequired:'Add the video transcript or page content; a URL alone is not enough for analysis.',urlNeedsTranscript:'This video transcript could not be fetched automatically. Paste its transcript to continue.',urlFetchFailed:'Could not extract text from this page. Check that it is a working public page or paste its text manually.',consentRequired:'Enable consent before requesting AI analysis.',tooLong:'The source exceeds the 24,000-character limit.',tooShort:'The source is too short. Add at least 100 characters.',
  aiNotConfigured:'AI analysis is not configured. Set GEMINI_API_KEY in Netlify.',aiError:'Could not analyze the source. Check the service configuration or try shorter text.',aiBusy:'The AI service is temporarily busy or slow. Please wait briefly and try again.',quotaError:'The AI service has reached its current usage limit. Try again later.',
  demoSource:'Built-in demo lesson',demoTitle:'Journey into Earth',demoSubject:'Earth science · Demonstration',demoOverview:'Explore the four layers of Earth, from the crust beneath our feet to the inner core. Read the explanation, explore a 3D-style educational cutaway, watch a narrated video, then test your understanding.',
  readNote:'Written explanation grounded in the source',ideas:'KEY IDEAS',sourceEvidence:'SOURCE CONNECTION',illustrationNote:'Illustrative educational reconstruction',notScale:'Colors and sizes are illustrative, not to scale',visualNote:'Select a layer to highlight it and read its description.',videoIntro:'Educational video assembled from visual scenes and narrated audio',videoBuild:'Create narrated video',videoBuildHelp:'Narration is generated server-side, then the browser records visuals and sound into one file.',videoPlay:'Listen to narration',videoStop:'Stop narration',videoExport:'Export video with audio',videoPreparing:'Preparing narration and scenes…',videoRecording:'Recording video and audio…',videoReady:'Video is ready. Play or download it.',videoNoSupport:'This browser cannot record video and audio together. Try Chrome or a modern browser.',videoAudioFail:'Could not prepare the audio track. Check the Netlify TTS setup.',videoDownload:'Download video',videoSourceNote:'Scenes are based on lesson text and art direction. Images are educational representations, not photographic evidence.',
  quizQuestion:'Question',quizNext:'Next',quizFinish:'Finish quiz',quizBack:'Back',chooseAnswer:'Choose an answer first.',quizResult:'ATTEMPT RESULT',understood:'Understood',review:'Review needed',tryAgain:'Try again',reviewLesson:'Review lesson',correct:'Correct answer',incorrect:'Incorrect answer',
  sourceFoot:'SOURCE REFERENCES',pageLabel:'Page',noPage:'Exact page numbers unavailable',recordSaved:'Journey saved on this device.',open:'Open',delete:'Delete',emptyLibrary:'No saved journeys yet. Create your first one.',
  installHelp:'In Chrome, open the ⋮ menu and choose “Add to Home screen”.',genericError:'An unexpected error occurred. Refresh and try again.',
  arabicLayers:['Crust','Mantle','Outer core','Inner core'],englishLayers:['Crust','Mantle','Outer core','Inner core'],layerDescriptions:['A thin, solid outer rocky shell where we live.','A thick layer of very hot rock that moves slowly over geological time.','A liquid metallic layer surrounding the inner core.','A solid, iron-rich center that remains solid under immense pressure.'],
  conceptDemoTitle:'Understanding profile',conceptDemoText:'Minwaat does more than return a score: it identifies concepts to review and points back to the relevant lesson section.'
 }
};
const tx = key => TEXT[state.uiLang][key] ?? TEXT.ar[key] ?? key;
const loc = obj => (obj && typeof obj==='object') ? (obj[state.learnLang] ?? obj.ar ?? obj.en ?? '') : (obj ?? '');
const htmlSafe = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const DEMO = {
 title:{ar:'رحلة إلى باطن الأرض',en:'Journey into Earth'}, subject:{ar:'علوم الأرض · تجربة توضيحية',en:'Earth science · Demonstration'},
 overview:{ar:'اكتشف طبقات الأرض الأربع من القشرة التي نعيش عليها إلى اللب الداخلي. اقرأ الشرح، واستكشف مقطعاً تعليمياً ثلاثي الأبعاد بأسلوب توضيحي، ثم شاهد فيديو مروياً واختبر فهمك.',en:'Explore the four layers of Earth, from the crust beneath our feet to the inner core. Read the explanation, explore an educational cutaway, watch a narrated video, and test your understanding.'},
 recommendation:'visual', visualType:'earth', source:{name:{ar:'درس تجريبي مدمج',en:'Built-in demo lesson'},type:'demo',pages:0,text:''},
 sections:[
  {title:{ar:'القشرة الأرضية',en:'Earth’s crust'},explanation:{ar:'القشرة هي الطبقة الخارجية الصلبة للأرض. نعيش فوقها، وهي رقيقة مقارنة ببقية طبقات الكوكب. تضم القارات وقاع المحيطات، وتختلف سماكتها من مكان إلى آخر.',en:'The crust is Earth’s solid outer layer. We live on it, and it is thin compared with the planet’s other layers. It includes continents and ocean floors, and its thickness varies.'},bullets:{ar:['تمثل السطح الخارجي الصلب للأرض.','تضم القارات وقاع المحيطات.','تختلف سماكتها من مكان إلى آخر.'],en:['It forms Earth’s solid outer surface.','It includes continents and ocean floors.','Its thickness varies from place to place.']},evidence:{ar:'محتوى تعليمي تجريبي مدمج داخل مِنْواة، وليس مقتبساً من ملف مستخدم.',en:'Built-in demonstration content, not quoted from a user file.'},pages:[]},
  {title:{ar:'الوشاح',en:'The mantle'},explanation:{ar:'يقع الوشاح أسفل القشرة، وهو طبقة سميكة من الصخور الساخنة. تتحرك مواده ببطء شديد على مدى زمني طويل، وترتبط حركته بعمليات جيولوجية مهمة.',en:'The mantle lies beneath the crust. It is a thick layer of hot rock whose material moves very slowly over long periods and is linked to major geological processes.'},bullets:{ar:['يمتد أسفل القشرة.','صخوره ساخنة وتتحرك ببطء شديد عبر الزمن الجيولوجي.','ترتبط حركته بعمليات تكتونية مهمة.'],en:['It lies beneath the crust.','Its hot rock moves very slowly over geological time.','Its movement is linked to important tectonic processes.']},evidence:{ar:'محتوى تعليمي تجريبي مدمج داخل مِنْواة.',en:'Built-in demonstration content.'},pages:[]},
  {title:{ar:'اللب الخارجي',en:'The outer core'},explanation:{ar:'اللب الخارجي طبقة سائلة تقع حول اللب الداخلي، وتتكون أساساً من الحديد والنيكل.',en:'The outer core is a liquid layer surrounding the inner core. It is made mainly of iron and nickel.'},bullets:{ar:['حالته سائلة.','يتكون أساساً من الحديد والنيكل.','يحيط باللب الداخلي.'],en:['It is liquid.','It is made mainly of iron and nickel.','It surrounds the inner core.']},evidence:{ar:'محتوى تعليمي تجريبي مدمج داخل مِنْواة.',en:'Built-in demonstration content.'},pages:[]},
  {title:{ar:'اللب الداخلي',en:'The inner core'},explanation:{ar:'اللب الداخلي هو الجزء المركزي من الأرض. ورغم حرارته الشديدة، يبقى صلباً بفعل الضغط الهائل في مركز الكوكب.',en:'The inner core is Earth’s central region. Despite its very high temperature, it remains solid because of the immense pressure at the planet’s center.'},bullets:{ar:['يقع في مركز الأرض.','حالته صلبة.','يسهم الضغط الهائل في بقائه صلباً.'],en:['It lies at Earth’s center.','It is solid.','Immense pressure helps keep it solid.']},evidence:{ar:'محتوى تعليمي تجريبي مدمج داخل مِنْواة.',en:'Built-in demonstration content.'},pages:[]}
 ],
 scenes:[
  {title:{ar:'كوكب من طبقات',en:'A planet of layers'},narration:{ar:'تبدو الأرض من الخارج كأنها كتلة واحدة، لكن باطنها يتكون من طبقات تختلف في تركيبها وحالتها وخصائصها.',en:'Earth may look like one solid body from the outside, but its interior is made of layers with different compositions, states, and properties.'},visualType:'earth',visualDescription:{ar:'كرة أرضية مع نافذة مقطعية تكشف الطبقات الداخلية.',en:'A globe with a cutaway window revealing its internal layers.'},sourceEvidence:{ar:'درس تجريبي توضيحي.',en:'Demonstration lesson.'}},
  {title:{ar:'القشرة والوشاح',en:'Crust and mantle'},narration:{ar:'نبدأ بالقشرة الرقيقة التي نعيش عليها، ثم ننتقل إلى الوشاح السميك من الصخور الساخنة الذي يتحرك ببطء شديد عبر الزمن الجيولوجي.',en:'We begin with the thin crust where we live, then move into the thick mantle of hot rock that moves very slowly over geological time.'},visualType:'diagram',visualDescription:{ar:'إبراز القشرة الخارجية والوشاح أسفلها.',en:'Highlighting the crust and the mantle beneath it.'},sourceEvidence:{ar:'شرح القشرة والوشاح في الدرس التجريبي.',en:'Crust and mantle in the demo lesson.'}},
  {title:{ar:'اللب الخارجي والداخلي',en:'Outer and inner core'},narration:{ar:'في العمق نجد اللب الخارجي السائل، ثم اللب الداخلي الصلب في مركز الأرض. اختلاف الحالة بينهما مفتاح لفهم بنية الكوكب.',en:'Deeper inside are the liquid outer core and the solid inner core. Their different states are key to understanding the planet’s structure.'},visualType:'earth',visualDescription:{ar:'مقطع يوضح الطبقتين المركزيتين واختلاف حالتهما.',en:'A cutaway showing the two central layers and their different states.'},sourceEvidence:{ar:'شرح اللب الخارجي والداخلي في الدرس التجريبي.',en:'Outer and inner core in the demo lesson.'}},
  {title:{ar:'اربط الطبقات معاً',en:'Connect the layers'},narration:{ar:'من الخارج إلى المركز: القشرة، فالوشاح، فاللب الخارجي، ثم اللب الداخلي. تذكر ترتيبها وخصائص كل طبقة.',en:'From the outside to the center: crust, mantle, outer core, then inner core. Remember their order and the properties of each layer.'},visualType:'timeline',visualDescription:{ar:'ترتيب الطبقات الأربع في مشهد مراجعة واحد.',en:'All four layers shown together in one review scene.'},sourceEvidence:{ar:'ملخص الدرس التجريبي.',en:'Demo lesson summary.'}}
 ],
 quiz:[
  {question:{ar:'أي طبقة تمثل السطح الخارجي الصلب الذي نعيش عليه؟',en:'Which layer forms the solid outer surface where we live?'},options:{ar:['اللب الداخلي','القشرة الأرضية','اللب الخارجي','الوشاح'],en:['Inner core','Earth’s crust','Outer core','Mantle']},correctIndex:1,concept:{ar:'القشرة الأرضية',en:'Earth’s crust'},explanation:{ar:'القشرة هي الطبقة الخارجية الصلبة للأرض.',en:'The crust is Earth’s solid outer layer.'}},
  {question:{ar:'ما الوصف الأدق للوشاح؟',en:'Which description best fits the mantle?'},options:{ar:['طبقة سميكة من الصخور الساخنة','طبقة غازية','جزء سائل من الحديد فقط','السطح الخارجي الرقيق'],en:['A thick layer of hot rock','A gaseous layer','A liquid layer of iron only','The thin outer surface']},correctIndex:0,concept:{ar:'الوشاح',en:'The mantle'},explanation:{ar:'الوشاح طبقة سميكة من الصخور الساخنة تتحرك ببطء شديد.',en:'The mantle is a thick layer of hot rock whose material moves very slowly.'}},
  {question:{ar:'أي طبقة من طبقات الأرض سائلة؟',en:'Which of Earth’s layers is liquid?'},options:{ar:['القشرة','الوشاح','اللب الخارجي','اللب الداخلي'],en:['Crust','Mantle','Outer core','Inner core']},correctIndex:2,concept:{ar:'اللب الخارجي',en:'The outer core'},explanation:{ar:'اللب الخارجي طبقة سائلة تحيط باللب الداخلي.',en:'The outer core is liquid and surrounds the inner core.'}},
  {question:{ar:'لماذا يبقى اللب الداخلي صلباً رغم حرارته العالية؟',en:'Why does the inner core remain solid despite its high temperature?'},options:{ar:['لأنه قريب من القشرة','بسبب الضغط الهائل','لأنه مكوّن من غاز','لأنه أبرد من السطح'],en:['Because it is near the crust','Because of immense pressure','Because it is made of gas','Because it is colder than the surface']},correctIndex:1,concept:{ar:'حالة اللب الداخلي',en:'State of the inner core'},explanation:{ar:'الضغط الشديد في مركز الأرض يساعد على إبقاء اللب الداخلي صلباً.',en:'The immense pressure at Earth’s center helps keep the inner core solid.'}},
  {question:{ar:'ما الترتيب الصحيح من الخارج إلى المركز؟',en:'What is the correct order from the outside toward the center?'},options:{ar:['الوشاح، القشرة، اللب الداخلي، اللب الخارجي','القشرة، الوشاح، اللب الخارجي، اللب الداخلي','القشرة، اللب الخارجي، الوشاح، اللب الداخلي','اللب الداخلي، اللب الخارجي، الوشاح، القشرة'],en:['Mantle, crust, inner core, outer core','Crust, mantle, outer core, inner core','Crust, outer core, mantle, inner core','Inner core, outer core, mantle, crust']},correctIndex:1,concept:{ar:'ترتيب طبقات الأرض',en:'Order of Earth’s layers'},explanation:{ar:'نبدأ بالقشرة، يليها الوشاح، ثم اللب الخارجي، وفي المركز اللب الداخلي.',en:'From the outside: crust, mantle, outer core, then inner core.'}}
 ]
};

function setLanguage(lang){const changed=state.uiLang!==lang;state.uiLang=lang;localStorage.setItem('minwaat-lang',lang);if(changed)setLearnLanguage(lang,false);document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';document.body.classList.toggle('ltr',lang==='en');$$('[data-i18n]').forEach(el=>el.textContent=TEXT[lang][el.dataset.i18n]??el.textContent);$$('[data-i18n-html]').forEach(el=>el.innerHTML=TEXT[lang][el.dataset.i18nHtml]??el.innerHTML);$('#languageToggle').innerHTML=lang==='ar'?'EN <span>↗</span>':'عربي <span>↗</span>';$('#sourceText').placeholder=lang==='ar'?'الصق هنا نصاً تعليمياً أو فصلاً من كتاب…':'Paste a lesson or a book section here…';$('#sourceTranscript').placeholder=lang==='ar'?'ألصق تفريغ الفيديو أو نص الصفحة هنا…':'Paste the video transcript or page text here…';$('#sourceUrl').placeholder='https://…';if(state.course)renderJourney();}
function showToast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),3400);}
function setBusy(show,title=null,text=null){$('#busyOverlay').hidden=!show;if(title)$('#busyTitle').textContent=title;if(text)$('#busyText').textContent=text;}
function setSourceMode(mode){state.sourceMode=mode;$$('[data-source]').forEach(b=>b.classList.toggle('selected',b.dataset.source===mode));['pdf','text','url'].forEach(k=>$('#panel'+k[0].toUpperCase()+k.slice(1)).classList.toggle('active',k===mode));}
function setLearnLanguage(lang,redraw=true){
  if(!['ar','en'].includes(lang))return;
  const changed=state.learnLang!==lang;
  if(changed){
    stopNarration();
    state.audioBlob=null;state.audioLang=null;
    if(state.videoUrl){URL.revokeObjectURL(state.videoUrl);state.videoUrl=null;}
    const output=$('#videoOutput');if(output){output.innerHTML='';output.classList.remove('show');}
  }
  state.learnLang=lang;
  $$('[data-language]').forEach(b=>b.classList.toggle('active',b.dataset.language===lang));
  if(changed&&redraw&&state.course&&state.currentView==='journey')renderJourney();
}
function switchView(view){stopNarration();state.currentView=view;$$('.screen').forEach(s=>s.classList.remove('active'));const map={home:'homeScreen',journey:'journeyScreen',library:'libraryScreen',about:'aboutScreen'};$('#'+map[view]).classList.add('active');$$('[data-nav]').forEach(b=>{b.classList.toggle('active',b.dataset.nav===view);if(b.dataset.nav==='journey')b.disabled=!state.course;});if(view==='library')renderLibrary();const labels={home:tx('topHome'),journey:tx('navLearning'),library:tx('navLibrary'),about:tx('navAbout')};$('#topContext').textContent=labels[view];window.scrollTo({top:0,behavior:'smooth'});}
function clearVideo(){stopNarration();if(state.videoUrl)URL.revokeObjectURL(state.videoUrl);state.videoUrl=null;state.audioBlob=null;state.audioLang=null;const output=$('#videoOutput');if(output){output.innerHTML='';output.classList.remove('show');}}
function stopNarration(){
  // Stop every possible audio path: generated TTS, native browser speech, and exported media.
  if(state.ttsAbortController){try{state.ttsAbortController.abort();}catch{}state.ttsAbortController=null;setBusy(false);}
  if('speechSynthesis'in window){try{window.speechSynthesis.cancel();}catch{}}
  state.activeUtterance=null;
  if(state.narrationAudio){try{state.narrationAudio.pause();state.narrationAudio.removeAttribute('src');state.narrationAudio.load();}catch{}state.narrationAudio=null;}
  if(state.narrationObjectUrl){URL.revokeObjectURL(state.narrationObjectUrl);state.narrationObjectUrl=null;}
  if(state.animationFrame){cancelAnimationFrame(state.animationFrame);state.animationFrame=null;}
  if(state.exportId){state.exportCancelled=true;state.exportId=null;}
  if(state.mediaRecorder&&state.mediaRecorder.state!=='inactive'){
    state.exportCancelled=true;
    try{state.mediaRecorder.stop();}catch{}
  }
  if(state.audioSource){try{state.audioSource.onended=null;state.audioSource.stop();}catch{}state.audioSource=null;}
  [state.videoStream,state.audioStream].forEach(stream=>{if(stream)stream.getTracks().forEach(track=>{try{track.stop();}catch{}});});
  state.videoStream=null;state.audioStream=null;
  if(state.audioContext&&state.audioContext.state!=='closed'){try{state.audioContext.close();}catch{}}
  state.audioContext=null;
  // Also pause any exported HTML video/audio currently mounted in the app.
  document.querySelectorAll('audio,video').forEach(media=>{try{media.pause();media.currentTime=0;}catch{}});
}

async function loadPdfJs(){
  const pdfjs=await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
  return pdfjs;
}

let minwaatTesseractPromise=null;
async function loadLocalOcr(){
  if(window.Tesseract?.createWorker)return window.Tesseract;
  if(!minwaatTesseractPromise){
    minwaatTesseractPromise=new Promise((resolve,reject)=>{
      let script=document.querySelector('script[data-minwaat-tesseract]');
      if(script)script.remove();
      script=document.createElement('script');
        script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
        script.async=true;
      script.dataset.minwaatTesseract='1';
      const timer=setTimeout(()=>reject(new Error('LOCAL_OCR_LOAD_TIMEOUT')),45000);
      script.addEventListener('load',()=>{
        clearTimeout(timer);
        if(window.Tesseract?.createWorker)resolve(window.Tesseract);
        else reject(new Error('LOCAL_OCR_LIBRARY_UNAVAILABLE'));
      },{once:true});
      script.addEventListener('error',()=>{
        clearTimeout(timer);
        reject(new Error('LOCAL_OCR_CDN_UNAVAILABLE'));
      },{once:true});
      document.head.appendChild(script);
      if(window.Tesseract?.createWorker){
        clearTimeout(timer);
        resolve(window.Tesseract);
      }
    }).catch(error=>{
      minwaatTesseractPromise=null;
      throw error;
    });
  }
  return minwaatTesseractPromise;
}

async function extractPdfWithLocalOcr(file,pageTexts,onProgress){
  const Tesseract=await loadLocalOcr();
  const pdfjs=await loadPdfJs();
  const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;
  if(pdf.numPages>24)throw new Error(tx('pdfMaxPages'));
  let worker=null;
  const extracted=[];
  try{
    worker=await Tesseract.createWorker('ara+eng',1,{
      workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',
      langPath:'https://tessdata.projectnaptha.com/4.0.0',
      corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.0.0',
      logger:message=>{
        if(message?.status==='recognizing text'&&onProgress){
          onProgress(message.progress||0,pdf.numPages,'ocr');
        }
      }
    });
    for(let n=1;n<=pdf.numPages;n++){
      if(onProgress)onProgress(n,pdf.numPages,'page');
      const native=String(pageTexts?.[n-1]||'').trim();
      if(native.length>=80){
        extracted.push('[صفحة '+n+']\n'+native);
        continue;
      }
      const page=await pdf.getPage(n);
      let image='';
      try{image=await renderPdfPageJpeg(page);}
      finally{page.cleanup();}
      if(!image)continue;
      const result=await worker.recognize('data:image/jpeg;base64,'+image);
      const text=String(result?.data?.text||'').replace(/[ \t]+/g,' ').trim();
      if(text.length>=15)extracted.push('[صفحة '+n+' — نص مستخرج محلياً وقد يحتاج إلى مراجعة]\n'+text);
    }
  }finally{
    if(worker){try{await worker.terminate();}catch{}}
  }
  const output=extracted.join('\n\n').slice(0,24000);
  if(output.replace(/\s/g,'').length<100)throw new Error('LOCAL_OCR_NO_READABLE_TEXT');
  return output;
}

async function extractPdf(file){
  if(file.size>8*1024*1024)throw new Error(tx('fileTooLarge'));
  if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf'))throw new Error(tx('pdfOnly'));
  const pdfjs=await loadPdfJs();
  const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;
  if(pdf.numPages>24)throw new Error(tx('pdfMaxPages'));
  const pageTexts=[];let totalChars=0;
  for(let n=1;n<=pdf.numPages;n++){
    const page=await pdf.getPage(n);
    const content=await page.getTextContent();
    const text=content.items.map(item=>item.str||'').join(' ').replace(/\s+/g,' ').trim();
    pageTexts.push(text);
    totalChars+=text.length;
    page.cleanup();
  }
  return {text:pageTexts.map((text,i)=>text?`[صفحة ${i+1}] ${text}`:'').filter(Boolean).join('\n').slice(0,24000),pages:pdf.numPages,pageTexts};
}

async function renderPdfPageJpeg(page){
  const original=page.getViewport({scale:1});
  let scale=Math.min(1.45,1300/original.width,1750/original.height);
  let quality=0.68;
  let canvas=document.createElement('canvas');
  let dataUrl='';
  for(let attempt=0;attempt<3;attempt++){
    const viewport=page.getViewport({scale});
    canvas.width=Math.max(1,Math.floor(viewport.width));
    canvas.height=Math.max(1,Math.floor(viewport.height));
    const context=canvas.getContext('2d',{alpha:false});
    context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);
    await page.render({canvasContext:context,viewport}).promise;
    dataUrl=canvas.toDataURL('image/jpeg',quality);
    if(dataUrl.length<=950000)break;
    scale*=0.78;quality=Math.max(0.48,quality-0.08);
  }
  canvas.width=0;canvas.height=0;
  if(dataUrl.length>1100000)throw new Error(tx('pdfOcrError'));
  return dataUrl.slice(dataUrl.indexOf(',')+1);
}

function aiFailureMessage(payload,response,fallback){
  const code=payload?.code||'';
  const status=Number(payload?.providerStatus||response?.status||0);
  const ar=state.uiLang==='ar';
  const models=Array.isArray(payload?.modelsTried)?[...new Set(payload.modelsTried)].join(' → '):'';
  const stage=payload?.stage?String(payload.stage):'';
  const reason=typeof payload?.error==='string'?payload.error:'';
  if(code==='AI_NOT_CONFIGURED'||payload?.error==='AI_NOT_CONFIGURED')return tx('aiNotConfigured');
  if(code==='URL_TRANSCRIPT_REQUIRED')return tx('urlNeedsTranscript');
  if(code==='URL_FETCH_FAILED')return tx('urlFetchFailed');
  if(code==='APP_RATE_LIMIT')return ar?'وصل مِنْواة إلى حد الطلبات المؤقت. انتظري عشر دقائق ثم أعيدي المحاولة.':'MINWAAT reached its temporary request limit. Wait ten minutes and retry.';
  if(code==='AI_RATE_LIMIT'||(response?.status===429&&!code)){
    const detail=[models?'النماذج: '+models:'',status?'HTTP '+status:'',reason].filter(Boolean).join(' · ');
    return (ar?'وصلت خدمة Gemini إلى حد الاستخدام أو الحصة المتاحة. ':'Gemini usage quota or rate limit was reached. ')+detail;
  }
  if(code==='AI_INVALID_RESPONSE'){
    return (ar?'وصل رد غير مكتمل من النموذج في مرحلة ':'The model returned an invalid or incomplete response during ')+(stage||'processing')+'. '+(reason||fallback);
  }
  if(code==='AI_TEMPORARILY_BUSY'){
    const detail=[models?'النماذج: '+models:'',stage?'المرحلة: '+stage:'',status?'HTTP '+status:'',reason].filter(Boolean).join(' · ');
    return (ar?'تعذّر إكمال طلب الذكاء الاصطناعي بعد المحاولات المحدودة. ':'The AI request failed after bounded retries. ')+detail;
  }
  if(code==='AI_PROVIDER_ERROR'){
    const detail=[models?'النماذج: '+models:'',status?'HTTP '+status:'',reason].filter(Boolean).join(' · ');
    return (ar?'رفض مزوّد الذكاء الاصطناعي الطلب. ':'The AI provider rejected the request. ')+detail;
  }
  if(response?.status>=500){
    const message=ar
      ?'خادم مِنْواة لم يُرجع استجابة تشخيصية سليمة. رمز الخادم: HTTP '+(response.status||'unknown')+'. هذا لا يثبت أن Google مزدحمة؛ راجعي سجلات Netlify Function وتأكدي من إعداد GEMINI_API_KEY في بيئة النشر الحالية.'
      :'MINWAAT did not return a structured diagnostic response. Server status: HTTP '+(response.status||'unknown')+'. This does not prove Google is overloaded; check Netlify Function logs and confirm GEMINI_API_KEY is configured for the current deploy context.';
    return message;
  }
  return reason||fallback;
}

async function requestPdfOcrBatch(batch){
  const body=JSON.stringify({action:'extract',language:state.learnLang,consent:true,pages:batch});
  if(body.length>4700000&&batch.length>1){
    const middle=Math.ceil(batch.length/2);
    const first=await requestPdfOcrBatch(batch.slice(0,middle));
    const second=await requestPdfOcrBatch(batch.slice(middle));
    return [...first,...second];
  }
  if(body.length>4700000)throw new Error(tx('pdfOcrError'));
  const response=await fetch('/.netlify/functions/analyze',{
    method:'POST',headers:{'Content-Type':'application/json'},body
  });
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(aiFailureMessage(payload,response,tx('pdfOcrError')));
  if(!Array.isArray(payload.pages))throw new Error(tx('pdfOcrError'));
  return payload.pages;
}

async function extractPdfWithGemini(file,pageTexts,onProgress){
  const pdfjs=await loadPdfJs();
  const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;
  if(pdf.numPages>24)throw new Error(tx('pdfMaxPages'));
  const all=Array.from({length:pdf.numPages},(_,index)=>({page:index+1,additionalText:'',visualNotes:''}));
  let batch=[];let batchSize=0;
  const flush=async()=>{
    if(!batch.length)return;
    const completed=await requestPdfOcrBatch(batch);
    for(const item of completed)all[item.page-1]=item;
    batch=[];batchSize=0;
  };
  for(let n=1;n<=pdf.numPages;n++){
    if(onProgress)onProgress(n,pdf.numPages);
    const nativeText=(pageTexts?.[n-1]||'').slice(0,5000);
    // Text-rich pages are already readable locally; send only scanned or nearly empty pages to Gemini.
    if(nativeText.trim().length>=80)continue;
    const page=await pdf.getPage(n);
    const imageBase64=await renderPdfPageJpeg(page);
    page.cleanup();
    const item={page:n,imageBase64,nativeText};
    const itemSize=imageBase64.length+nativeText.length+1000;
    if(batch.length>=2||batchSize+itemSize>3000000)await flush();
    batch.push(item);batchSize+=itemSize;
  }
  await flush();
  const text=all.map((item,index)=>{
    const native=(pageTexts?.[index]||'').trim();
    const extra=String(item?.additionalText||'').trim();
    const visual=String(item?.visualNotes||'').trim();
    const parts=['[صفحة '+(index+1)+']'];
    if(native)parts.push(native);
    if(extra)parts.push('[نص إضافي مقروء من الصفحة] '+extra);
    if(visual)parts.push('[وصف بصري لعناصر الصفحة، وليس اقتباساً حرفياً] '+visual);
    if(!native&&!extra&&!visual)parts.push('[لم يتسنّ التعرف على محتوى الصفحة بوضوح]');
    return parts.join('\n');
  }).join('\n\n').slice(0,24000);
  if(text.replace(/\s/g,'').length<100)throw new Error(tx('pdfOcrError'));
  return text;
}
function sourcePayload(){
  let text='',name='',type=state.sourceMode,url='';
  if(type==='pdf'){
    if(!state.file)throw new Error(tx('noText'));
    text=state.extractedText||'';
    name=state.file.name.replace(/\.pdf$/i,'').trim()||state.file.name;
  }else if(type==='text'){
    text=$('#sourceText').value.trim();
    name=state.uiLang==='ar'?'نص مضاف يدوياً':'Pasted lesson';
    if(text.length<100)throw new Error(tx('tooShort'));
  }else{
    url=$('#sourceUrl').value.trim();
    let parsed;
    try{parsed=new URL(url);}catch{throw new Error(tx('urlRequired'));}
    if(parsed.protocol!=='https:')throw new Error(tx('urlRequired'));
    text=$('#sourceTranscript').value.trim();
    name=url;
  }
  if(text.length>24000)throw new Error(tx('tooLong'));
  if(!$('#aiConsent').checked)throw new Error(tx('consentRequired'));
  return {text,sourceName:name,sourceType:type,url,pages:type==='pdf'?(state.pdfPages||0):0,language:state.learnLang,consent:true};
}
function normalizeCourse(raw,source){const bilingual=v=>typeof v==='string'?{ar:v,en:v}:v;const safeTitle=source.sourceType==='pdf'?(source.sourceName||raw.title): (raw.title||source.sourceName);return {id:crypto.randomUUID(),title:bilingual(safeTitle),subject:bilingual(raw.subject||''),level:raw.level||'',overview:bilingual(raw.overview||''),recommendation:['read','visual','video'].includes(raw.recommendation)?raw.recommendation:'read',visualType:raw.visualType||'diagram',sections:(raw.sections||[]).slice(0,7).map(s=>({...s,title:bilingual(s.title),explanation:bilingual(s.explanation),bullets:bilingual(s.bullets||[]),evidence:bilingual(s.evidence||''),pages:Array.isArray(s.pages)?s.pages:[]})),scenes:(raw.scenes||[]).slice(0,7).map(s=>({...s,title:bilingual(s.title),narration:bilingual(s.narration),visualDescription:bilingual(s.visualDescription),sourceEvidence:bilingual(s.sourceEvidence||''),visualType:s.visualType||raw.visualType||'diagram',pages:Array.isArray(s.pages)?s.pages:[]})),quiz:(raw.quiz||[]).slice(0,10).map(q=>({...q,question:bilingual(q.question),options:bilingual(q.options),concept:bilingual(q.concept),explanation:bilingual(q.explanation),pages:Array.isArray(q.pages)?q.pages:[]})),source:{name:source.sourceName,type:source.sourceType,pages:source.pages||0,url:source.url||'',language:state.learnLang,text:source.text.slice(0,24000)},generatedLanguage:state.learnLang,isDemo:false,localFallback:raw.localFallback===true};}
async function analyzeSource(){
  let source;
  try{source=sourcePayload();}catch(e){showToast(e.message);return;}
  setBusy(true);
  try{
    if(source.sourceType==='url'&&source.text.length<100){
      $('#busyTitle').textContent=tx('busyTitle');
      $('#busyText').textContent=tx('busyText');
      const extractResponse=await fetch('/.netlify/functions/analyze',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'fetch_url',url:source.url,consent:source.consent})
      });
      const extracted=await extractResponse.json().catch(()=>({}));
      if(!extractResponse.ok)throw new Error(aiFailureMessage(extracted,extractResponse,tx('urlFetchFailed')));
      source.text=String(extracted.text||'').trim();
      if(source.text.length<100)throw new Error(tx('urlFetchFailed'));
      if(extracted.title)source.sourceName=String(extracted.title).slice(0,180);
    }
    if(source.sourceType==='pdf'){
      if(!state.file)throw new Error(tx('noText'));
      $('#busyTitle').textContent=tx('pdfVisualizing');
      try{
        source.text=await extractPdfWithGemini(state.file,state.pdfPageTexts,(current,total)=>{
          $('#busyText').textContent=tx('pdfOcrProgress')+' '+current+' / '+total;
        });
      }catch(ocrError){
        const nativePages=(state.pdfPageTexts||[]).map((page,index)=>'[صفحة '+(index+1)+']\n'+String(page||'')).join('\n\n');
        try{
          // Retry unreadable/scanned pages locally, even when other pages had selectable text.
          source.text=await extractPdfWithLocalOcr(state.file,state.pdfPageTexts,(current,total,phase)=>{
            $('#busyText').textContent=phase==='ocr'
              ? (state.uiLang==='ar'?'القراءة المحلية للصفحات المصوّرة':'Reading scanned pages locally')+' '+Math.round(current*100)+'%'
              : (state.uiLang==='ar'?'قراءة الصفحة':'Reading page')+' '+current+' / '+total;
          });
          source.localOcrFallback=true;
          showToast(state.uiLang==='ar'
            ?'تعذرت خدمة قراءة PDF الخارجية؛ استخرج مِنْواة الصفحات المصوّرة محلياً على جهازك.'
            :'Remote PDF reading failed; MINWAAT OCR-read the scanned pages locally on your device.');
        }catch(localOcrError){
          console.error('MINWAAT local PDF OCR failed:',localOcrError);
          if(nativePages.replace(/\s/g,'').length>=100){
            source.text=nativePages.slice(0,24000);
            source.localOcrFallback=true;
            showToast(state.uiLang==='ar'
              ?'تعذرت قراءة بعض الصفحات المصوّرة؛ استخدمت النص الأصلي القابل للاستخراج فقط.'
              :'Scanned-page OCR was unavailable; only selectable PDF text was used.');
          }else{
            throw new Error(state.uiLang==='ar'
              ?'تعذرت قراءة النص من هذا الملف. تحققي من وضوح الصفحات واتصال الإنترنت لأول تنزيل لمحرك القراءة المحلي.'
              :'This PDF could not be read. Check page clarity and the internet connection required for the first local OCR download.');
          }
        }
      }
      if(source.text.length<100)throw new Error(tx('pdfOcrError'));
      source.text=source.text.slice(0,24000);
    }
    $('#busyTitle').textContent=tx('busyTitle');
    $('#busyText').textContent=tx('busyText');
    const response=await fetch('/.netlify/functions/analyze',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(source)
    });
    const payload=await response.json().catch(()=>({}));
    const fallbackCodes=['AI_NOT_CONFIGURED','AI_PROVIDER_ERROR','AI_RATE_LIMIT','AI_TEMPORARILY_BUSY','AI_INVALID_RESPONSE'];
    let rawCourse=payload.course||payload;
    if(!response.ok){
      const canFallback=source.text.length>=100&&(fallbackCodes.includes(payload.code)||response.status>=500);
      if(!canFallback||!window.MinwaatLocalBuilder)throw new Error(aiFailureMessage(payload,response,tx('aiError')));
      rawCourse=window.MinwaatLocalBuilder.build(source,state.learnLang);
      showToast(state.uiLang==='ar'?'تعذر التحليل الذكي؛ جهّز مِنْواة رحلة محلية من نص المصدر دون إضافة معلومات خارجية.':'AI analysis was unavailable; MINWAAT built a local journey from the source text without adding outside facts.');
    }
    let course=normalizeCourse(rawCourse,source);
    if(course.sections.length<2||course.quiz.length<2){
      if(!course.localFallback&&source.text.length>=100&&window.MinwaatLocalBuilder){
        course=normalizeCourse(window.MinwaatLocalBuilder.build(source,state.learnLang),source);
        showToast(state.uiLang==='ar'?'استُخدم الوضع المحلي لأن نتيجة التحليل لم تكن مكتملة.':'Local mode was used because the analysis result was incomplete.');
      }else throw new Error(tx('aiError'));
    }
    setBusy(false);
    openJourney(course);
  }catch(e){
    setBusy(false);
    // Never strand a readable source because the remote AI provider failed.
    // Fall back locally for provider, network, OCR, and malformed-response errors.
    if(source&&String(source.text||'').trim().length>=100&&window.MinwaatLocalBuilder){
      try{
        const fallbackSource={
          ...source,
          sourceName:source.sourceName|| (state.uiLang==='ar'?'مصدر تعليمي':'Learning source')
        };
        const localCourse=normalizeCourse(
          window.MinwaatLocalBuilder.build(fallbackSource,state.learnLang),
          fallbackSource
        );
        localCourse.localFallback=true;
        setBusy(false);
        showToast(state.uiLang==='ar'
          ?'تعذر التحليل الذكي؛ أنشأت مِنْواة رحلة محلية من نص مصدرك. لم تُضف معلومات من خارجه.'
          :'AI analysis failed; MINWAAT built a local journey from your source text without adding outside facts.');
        openJourney(localCourse);
        return;
      }catch(localError){
        console.error('MINWAAT local fallback failed:',localError);
      }
    }
    console.error('MINWAAT source processing failed:',e);
    showToast(e.message||tx('aiError'));
  }
}
function openDemo(){const course=structuredClone(DEMO);course.isDemo=true;course.generatedLanguage=state.learnLang;state.demo=true;course.source={...DEMO.source,name:loc(DEMO.source.name),language:state.learnLang};openJourney(course);}
function openJourney(course){stopNarration();state.demo=!!course.isDemo;state.course=course;state.section=0;state.currentMode=course.recommendation||'read';state.quizIndex=0;state.answers={};state.quizDone=false;state.score=null;switchView('journey');renderJourney();saveJourneyMeta(course);}
function saveJourneyMeta(course){const list=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');const item={id:course.id,title:loc(course.title),overview:loc(course.overview),source:course.source?.name||'',savedAt:new Date().toISOString(),mastery:null,course:trimCourseForStorage(course)};const next=[item,...list.filter(x=>x.id!==item.id)].slice(0,20);localStorage.setItem(STORE_KEY,JSON.stringify(next));}
function trimCourseForStorage(course){return {id:course.id,title:course.title,subject:course.subject,overview:course.overview,recommendation:course.recommendation,visualType:course.visualType,sections:course.sections,scenes:course.scenes,quiz:course.quiz,source:{name:course.source?.name,type:course.source?.type,pages:course.source?.pages,url:course.source?.url,language:course.source?.language},generatedLanguage:course.generatedLanguage,isDemo:course.isDemo};}
function updateSavedMastery(percent){const list=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');const item=list.find(x=>x.id===state.course.id);if(item){item.mastery=percent;item.lastTest=new Date().toISOString();localStorage.setItem(STORE_KEY,JSON.stringify(list));}}
function renderJourney(){const c=state.course;if(!c)return;$('#lessonTitle').textContent=loc(c.title);$('#lessonOverview').textContent=loc(c.overview);$('#journeySource').textContent=c.source?.name||tx('demoSource');$('#journeyLanguage').textContent=state.learnLang==='ar'?'العربية':'English';$('#railSourceName').textContent=c.source?.name||tx('demoSource');$('#railPageCount').textContent=c.source?.pages?`${c.source.pages} ${tx('pages')}`:'';const result=localStorage.getItem('minwaat-score-'+c.id);const score=result?Number(result):null;$('#masteryValue').textContent=score===null?'—':`${score}%`;$('#masteryBar').style.width=score===null?'0%':`${score}%`;
  $('#sectionCount').textContent=`${String(state.section+1).padStart(2,'0')} / ${String(c.sections.length).padStart(2,'0')}`;$('#sectionList').innerHTML=c.sections.map((s,i)=>`<button class="section-choice ${i===state.section?'active':''}" data-section="${i}" type="button"><span class="num">${String(i+1).padStart(2,'0')}</span><span><strong>${htmlSafe(loc(s.title))}</strong><small>${htmlSafe((loc(s.explanation)||'').slice(0,50))}</small></span></button>`).join('');$$('[data-section]').forEach(b=>b.addEventListener('click',()=>{stopNarration();state.section=Number(b.dataset.section);renderJourney();}));$$('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.currentMode));$('#currentTopic').textContent=state.currentMode==='quiz'?tx('modeQuiz'):loc(c.sections[state.section]?.title||c.title);renderMode();}
function setMode(mode){stopNarration();state.currentMode=mode;if(mode==='quiz'){state.quizIndex=0;state.answers={};state.quizDone=false;}renderJourney();}
function renderMode(){const c=state.course,s=c.sections[state.section]||c.sections[0];if(!s)return;const target=$('#learningContent');if(state.currentMode==='read')renderRead(target,s);else if(state.currentMode==='visual')renderVisual(target,s);else if(state.currentMode==='video')renderVideo(target);else renderQuiz(target);}
function pageCitation(section){const pages=section.pages||[];if(pages.length)return `${tx('pageLabel')} ${pages.join('، ')}`;return state.course.source?.type==='demo'?tx('demoSource'):tx('noPage');}
function renderRead(target,s){const bullets=loc(s.bullets)||[];target.innerHTML=`<div class="reader-grid"><div><span class="content-eyebrow">${tx('readNote')}</span><h2 class="lesson-title">${htmlSafe(loc(s.title))}</h2><p class="lesson-explanation">${htmlSafe(loc(s.explanation))}</p><div class="key-list"><strong style="font-size:10px">${tx('ideas')}</strong>${bullets.map((x,i)=>`<div class="key-item"><span class="index">${String(i+1).padStart(2,'0')}</span><p>${htmlSafe(x)}</p></div>`).join('')}</div></div><aside><div class="evidence-card"><h3>${tx('sourceEvidence')}</h3><p>${htmlSafe(loc(s.evidence)||tx('noPage'))}</p><span class="page-reference">${htmlSafe(pageCitation(s))}</span></div><div class="evidence-card dark"><h3>${tx('conceptDemoTitle')}</h3><p>${tx('conceptDemoText')}</p></div></aside></div>`;}
function renderEarthSVG(lang,active=0){const labels=lang==='ar'?['القشرة الأرضية','الوشاح','اللب الخارجي','اللب الداخلي']:['Crust','Mantle','Outer core','Inner core'];const short=lang==='ar'?['غلاف صخري خارجي','صخور ساخنة لدنة','حديد ونيكل سائلان','حديد ونيكل صلبان']:['Thin rocky shell','Hot slowly flowing rock','Liquid iron and nickel','Solid iron and nickel'];return `<svg class="earth-graphic" viewBox="0 0 980 570" role="img" aria-label="${lang==='ar'?'مقطع توضيحي لبنية الأرض':'Earth internal structure cross-section'}"><defs><radialGradient id="ocean" cx="34%" cy="25%"><stop offset="0" stop-color="#77aeb5"/><stop offset=".54" stop-color="#256277"/><stop offset="1" stop-color="#102b3b"/></radialGradient><radialGradient id="crust" cx="30%" cy="20%"><stop offset="0" stop-color="#f3d49b"/><stop offset="1" stop-color="#b97842"/></radialGradient><radialGradient id="mantle" cx="30%" cy="25%"><stop offset="0" stop-color="#ffbd69"/><stop offset="1" stop-color="#cd603b"/></radialGradient><radialGradient id="outercore" cx="30%" cy="25%"><stop offset="0" stop-color="#ffd17d"/><stop offset="1" stop-color="#d78a3b"/></radialGradient><radialGradient id="innercore" cx="35%" cy="25%"><stop offset="0" stop-color="#fff1ae"/><stop offset="1" stop-color="#f0bf5a"/></radialGradient><linearGradient id="land" x2="1" y2="1"><stop stop-color="#b6b98d"/><stop offset="1" stop-color="#667d68"/></linearGradient><clipPath id="globeClip"><circle cx="365" cy="270" r="190"/></clipPath><clipPath id="cutaway"><path d="M365 270 L540 196 A190 190 0 0 1 540 344 Z"/></clipPath><filter id="shadow"><feGaussianBlur stdDeviation="12"/></filter></defs><rect width="980" height="570" rx="22" fill="#172b35"/><text x="44" y="47" fill="#c8d3ce" font-size="17">${lang==='ar'?'مقطع تعليمي لبنية الأرض':'EDUCATIONAL EARTH CROSS-SECTION'}</text><ellipse cx="365" cy="477" rx="183" ry="22" fill="#000" opacity=".25" filter="url(#shadow)"/><circle cx="365" cy="270" r="190" fill="url(#ocean)" stroke="#d8d0b7" stroke-width="5"/><g clip-path="url(#globeClip)" fill="url(#land)" opacity=".94"><path d="M205 160 l30 -30 35 8 20 30 -19 24 -13 36 -35 -10 -11 -27 -30 -5z"/><path d="M278 225 l36 -20 25 26 -4 38 -20 27 -10 48 -21 15 -20 -38 -4 -47z"/><path d="M367 126 l43 -18 47 15 30 32 -21 20 -39 -5 -19 23 -37 -9 -17 -29z"/><path d="M405 210 l51 -22 37 23 23 37 -28 39 -35 24 -30 -13 -23 -42z"/><path d="M470 329 l29 -20 39 10 21 42 -27 26 -34 -7 -24 -25z"/><path d="M225 353 l24 -12 16 23 -15 30 -28 -4z"/></g><g clip-path="url(#globeClip)" opacity=".14" stroke="#fff" fill="none"><path d="M175 270 Q365 190 555 270"/><path d="M175 270 Q365 350 555 270"/><path d="M365 80 Q290 270 365 460"/><path d="M365 80 Q440 270 365 460"/></g><g clip-path="url(#cutaway)"><circle cx="365" cy="270" r="190" fill="url(#crust)"/><circle cx="365" cy="270" r="168" fill="url(#mantle)"/><circle cx="365" cy="270" r="112" fill="url(#outercore)"/><circle cx="365" cy="270" r="57" fill="url(#innercore)"/><circle cx="365" cy="270" r="190" fill="none" stroke="#fff0c8" stroke-width="3"/><circle cx="365" cy="270" r="168" fill="none" stroke="#ffdca6" stroke-width="2"/><circle cx="365" cy="270" r="112" fill="none" stroke="#ffe3a9" stroke-width="2"/><circle cx="365" cy="270" r="57" fill="none" stroke="#fff0be" stroke-width="2"/></g><path d="M365 270 L540 196 M365 270 L540 344" fill="none" stroke="#f5e4c5" stroke-width="4"/><g font-size="18" fill="#f8ead4" stroke="#d6b77f" stroke-width="1.4"><path d="M520 178 L610 108 H660" fill="none"/><path d="M500 215 L610 198 H660" fill="none"/><path d="M468 252 L610 288 H660" fill="none"/><path d="M423 270 L610 378 H660" fill="none"/></g><g font-size="18" font-weight="600" fill="#f6e7ce"><text x="680" y="112">${labels[0]}</text><text x="680" y="202">${labels[1]}</text><text x="680" y="292">${labels[2]}</text><text x="680" y="382">${labels[3]}</text></g><g font-size="13" fill="#c6d0ca"><text x="680" y="135">${short[0]}</text><text x="680" y="225">${short[1]}</text><text x="680" y="315">${short[2]}</text><text x="680" y="405">${short[3]}</text></g><g opacity="${active===0?1:.45}"><circle cx="365" cy="270" r="190" fill="none" stroke="#fff2cb" stroke-width="7"/></g><g opacity="${active===1?1:.35}"><circle cx="365" cy="270" r="168" fill="none" stroke="#fff2cb" stroke-width="7"/></g><g opacity="${active===2?1:.35}"><circle cx="365" cy="270" r="112" fill="none" stroke="#fff2cb" stroke-width="7"/></g><g opacity="${active===3?1:.35}"><circle cx="365" cy="270" r="57" fill="none" stroke="#fff2cb" stroke-width="7"/></g><text x="44" y="530" font-size="13" fill="#93a8a5">MINWAAT · ${lang==='ar'?'مقطع توضيحي غير مقياسي':'ILLUSTRATIVE — NOT TO SCALE'}</text></svg>`;}
function renderVisual(target,s){if(state.course.isDemo||state.course.visualType==='earth'){const labels=state.learnLang==='ar'?TEXT.ar.arabicLayers:TEXT.en.englishLayers;const descriptions=TEXT[state.learnLang].layerDescriptions;target.innerHTML=`<div class="visual-grid"><div><div class="earth-panel">${renderEarthSVG(state.learnLang,0)}</div><p class="visual-description">${tx('illustrationNote')} · ${tx('notScale')}</p></div><div><div class="evidence-card"><h3>${tx('visualNote')}</h3><p>${htmlSafe(loc(s.explanation))}</p></div><div style="margin-top:10px">${labels.map((name,i)=>`<button class="earth-layer-button ${i===0?'active':''}" data-earth-layer="${i}" type="button"><b>0${i+1} · ${name}</b><small>${descriptions[i]}</small></button>`).join('')}</div><div class="visual-description">${tx('sourceEvidence')}: ${htmlSafe(loc(s.evidence)||tx('noPage'))}</div></div></div>`;
  $$('.earth-layer-button').forEach(b=>b.addEventListener('click',()=>{$$('.earth-layer-button').forEach(x=>x.classList.toggle('active',x===b));$('.earth-panel').innerHTML=renderEarthSVG(state.learnLang,Number(b.dataset.earthLayer));}));
 }else{const bullets=loc(s.bullets)||[];target.innerHTML=`<div class="visual-grid"><div class="earth-panel concept-stage"><svg viewBox="0 0 800 440" class="earth-graphic" role="img" aria-label="Concept map"><defs><radialGradient id="conceptBg"><stop stop-color="#33515b"/><stop offset="1" stop-color="#172833"/></radialGradient></defs><rect width="800" height="440" rx="20" fill="url(#conceptBg)"/><circle cx="400" cy="220" r="90" fill="#5a1a21" stroke="#d1ad77" stroke-width="3"/><text x="400" y="227" text-anchor="middle" fill="#fff4e1" font-size="24">${htmlSafe(loc(s.title)).slice(0,30)}</text>${bullets.slice(0,4).map((b,i)=>{const x=[180,620,180,620][i],y=[110,110,330,330][i];return `<path d="M400 220 L${x} ${y}" stroke="#c7a777" stroke-width="2" stroke-dasharray="6 6"/><rect x="${x-115}" y="${y-35}" width="230" height="70" rx="14" fill="#ffffff14" stroke="#d9c296"/><text x="${x}" y="${y+5}" text-anchor="middle" fill="#f8eedf" font-size="17">${htmlSafe(b).slice(0,35)}</text>`}).join('')}</svg></div><div><div class="evidence-card"><h3>${tx('visualNote')}</h3><p>${htmlSafe(loc(s.explanation))}</p></div><p class="visual-description">${tx('illustrationNote')} · ${tx('notScale')}</p></div></div>`;}}

function drawText(ctx,text,x,y,maxWidth,lineHeight,maxLines=2){const words=String(text||'').split(/\s+/);let line='',lines=[];for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;if(lines.length>=maxLines)break;}else line=test;}if(line&&lines.length<maxLines)lines.push(line);lines.forEach((l,i)=>ctx.fillText(l,x,y+i*lineHeight));}
function drawEarthCanvas(ctx,focus,lang){const cx=390,cy=350,r=205;
  ctx.save();ctx.shadowColor='#0009';ctx.shadowBlur=28;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle='#12364b';ctx.fill();ctx.restore();
  const ocean=ctx.createRadialGradient(cx-65,cy-85,10,cx,cy,r);ocean.addColorStop(0,'#77a8ae');ocean.addColorStop(.48,'#286b80');ocean.addColorStop(1,'#0c263b');ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle=ocean;ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();ctx.fillStyle='#9eaa80';
  ctx.beginPath();ctx.moveTo(250,205);ctx.bezierCurveTo(270,155,330,148,350,188);ctx.lineTo(337,224);ctx.lineTo(312,240);ctx.lineTo(295,280);ctx.lineTo(265,265);ctx.lineTo(245,230);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(323,272);ctx.bezierCurveTo(370,240,410,272,406,318);ctx.lineTo(390,370);ctx.lineTo(365,422);ctx.lineTo(339,398);ctx.lineTo(325,340);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(365,170);ctx.bezierCurveTo(420,145,485,165,520,205);ctx.lineTo(494,240);ctx.lineTo(454,230);ctx.lineTo(423,252);ctx.lineTo(390,220);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(441,270);ctx.bezierCurveTo(478,240,528,275,535,315);ctx.lineTo(510,350);ctx.lineTo(465,355);ctx.lineTo(441,320);ctx.closePath();ctx.fill();ctx.restore();
  // The cutaway wedge reveals four concentric internal layers.
  ctx.save();ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,-Math.PI/2,Math.PI/2);ctx.closePath();ctx.clip();
  const layers=[{r:205,c:'#e9c58a'},{r:185,c:'#ce7442'},{r:137,c:'#e78e40'},{r:78,c:'#f7d57d'}];
  layers.forEach((layer,i)=>{const grad=ctx.createRadialGradient(cx-30,cy-40,2,cx,cy,layer.r);if(i===0){grad.addColorStop(0,'#f4dfae');grad.addColorStop(1,'#ad7044');}else if(i===1){grad.addColorStop(0,'#ffd18b');grad.addColorStop(1,'#bc5637');}else if(i===2){grad.addColorStop(0,'#ffca74');grad.addColorStop(1,'#cc7038');}else{grad.addColorStop(0,'#fff0ae');grad.addColorStop(1,'#e9b64d');}ctx.beginPath();ctx.arc(cx,cy,layer.r,0,Math.PI*2);ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle='#fff0c9';ctx.lineWidth=2.2;ctx.stroke();});ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle='#f4dfb7';ctx.lineWidth=5;ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx,cy-r);ctx.moveTo(cx,cy);ctx.lineTo(cx,cy+r);ctx.strokeStyle='#f7e5c8';ctx.lineWidth=3;ctx.stroke();
  const names=lang==='ar'?['القشرة الأرضية','الوشاح','اللب الخارجي','اللب الداخلي']:['Crust','Mantle','Outer core','Inner core'];const desc=lang==='ar'?['غلاف صخري رقيق','صخور حارة لدنة','حديد ونيكل سائلان','حديد ونيكل صلبان']:['Thin rocky shell','Hot flowing rock','Liquid iron & nickel','Solid iron & nickel'];
  const y=[190,290,390,490];names.forEach((n,i)=>{const active=focus===i;ctx.strokeStyle=active?'#ffe3aa':'#b9c2bd';ctx.lineWidth=active?4:1.5;ctx.beginPath();ctx.moveTo(585,y[i]);ctx.lineTo(700,y[i]);ctx.stroke();ctx.fillStyle=active?'#f4ce8e':'#d9e0dc';ctx.font=`${active?'700':'500'} 24px ${lang==='ar'?"'IBM Plex Sans Arabic'":"'DM Sans'"}`;ctx.textAlign=lang==='ar'?'right':'left';ctx.fillText(n,lang==='ar'?1190:710,y[i]-4);ctx.fillStyle='#b5c4c3';ctx.font=`15px ${lang==='ar'?"'IBM Plex Sans Arabic'":"'DM Sans'"}`;ctx.fillText(desc[i],lang==='ar'?1190:710,y[i]+22);});}
function drawSceneCanvas(canvas,sceneIndex,progress,course){if(window.MinwaatMotionEngine&&typeof window.MinwaatMotionEngine.render==='function'){window.MinwaatMotionEngine.render(canvas,sceneIndex,progress,course,state.learnLang);return;}const ctx=canvas.getContext('2d');const w=canvas.width,h=canvas.height;const scenes=course.scenes||[];const scene=scenes[sceneIndex]||scenes[0]||{};const lang=state.learnLang;const title=loc(scene.title)||loc(course.title);const narration=loc(scene.narration)||loc(course.overview);const type=scene.visualType||course.visualType||'diagram';
  const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#101f29');bg.addColorStop(.56,'#243d48');bg.addColorStop(1,'#101b25');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  // Soft atmospheric light and fine technical grid.
  const glow=ctx.createRadialGradient(410,320,10,410,320,510);glow.addColorStop(0,'#b98a5540');glow.addColorStop(1,'#b98a5500');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#ffffff0a';ctx.lineWidth=1;for(let x=0;x<w;x+=50){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=0;y<h;y+=50){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  ctx.fillStyle='#d7b783';ctx.font="600 16px 'DM Sans'";ctx.textAlign='left';ctx.fillText('MINWAAT  /  LEARNING FILM',55,55);
  ctx.textAlign=lang==='ar'?'right':'left';ctx.fillStyle='#fff2dc';ctx.font=`700 36px ${lang==='ar'?"'IBM Plex Sans Arabic'":"'DM Sans'"}`;drawText(ctx,title,lang==='ar'?1190:55,115,lang==='ar'?640:760,48,2);
  if(type==='earth'||course.isDemo){drawEarthCanvas(ctx,Math.min(3,Math.floor(progress*4)),lang);}
  else if(type==='map'||type==='battle-map'){
    // Schematic route/map visual. It is explicitly not a geographically accurate map unless source coordinates exist.
    ctx.save();ctx.translate(260,195);ctx.strokeStyle='#d0b17d';ctx.lineWidth=2;for(let i=0;i<8;i++){ctx.beginPath();ctx.ellipse(200,150,150+i*23,58+i*19,(i%2?-.2:.16),0,Math.PI*2);ctx.stroke();}ctx.restore();
    const pts=[[180,460],[400,335],[650,405],[865,255],[1050,330]];ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle='#efc37d';ctx.lineWidth=5;ctx.setLineDash([10,10]);ctx.stroke();ctx.setLineDash([]);pts.forEach((p,i)=>{ctx.beginPath();ctx.arc(p[0],p[1],12,0,Math.PI*2);ctx.fillStyle=i===Math.floor(progress*(pts.length-1))?'#ffe1a1':'#8ea69a';ctx.fill();ctx.strokeStyle='#fff1d2';ctx.lineWidth=2;ctx.stroke();});ctx.fillStyle='#e5d4b5';ctx.font="16px 'IBM Plex Sans Arabic'";ctx.textAlign='left';ctx.fillText(lang==='ar'?'مخطط مسار توضيحي — ليس خريطة مقياسية':'Illustrative route schematic — not to scale',75,660);
  } else if(type==='timeline'){
    const y=355;ctx.strokeStyle='#c59a62';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(125,y);ctx.lineTo(1120,y);ctx.stroke();const nodes=[160,405,650,895,1110];nodes.forEach((x,i)=>{ctx.beginPath();ctx.arc(x,y,20,0,Math.PI*2);ctx.fillStyle=i/4<=progress?'#e2bd7e':'#455d62';ctx.fill();ctx.strokeStyle='#f5dfb8';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#e8d7bc';ctx.font="18px 'DM Sans'";ctx.fillText(`0${i+1}`,x-9,y-40);});
  } else if(type==='documentary'||type==='environment'||type==='symbolic'){
    // Stylized anonymous landscape: no faces or identifiable people.
    const sky=ctx.createLinearGradient(0,140,0,600);sky.addColorStop(0,'#788d92');sky.addColorStop(1,'#26383c');ctx.fillStyle=sky;ctx.fillRect(70,160,1140,450);ctx.fillStyle='#d8b47a';ctx.beginPath();ctx.arc(280,255,58,0,Math.PI*2);ctx.fill();ctx.fillStyle='#52655a';ctx.beginPath();ctx.moveTo(70,490);ctx.lineTo(280,280);ctx.lineTo(430,470);ctx.lineTo(635,260);ctx.lineTo(900,500);ctx.lineTo(1210,360);ctx.lineTo(1210,610);ctx.lineTo(70,610);ctx.closePath();ctx.fill();ctx.fillStyle='#36453f';ctx.beginPath();ctx.moveTo(70,555);ctx.quadraticCurveTo(450,450,750,555);ctx.quadraticCurveTo(930,650,1210,520);ctx.lineTo(1210,610);ctx.lineTo(70,610);ctx.fill();
  } else {
    // Concept diagram with four labeled nodes.
    const cx=650,cy=380;ctx.beginPath();ctx.arc(cx,cy,92,0,Math.PI*2);ctx.fillStyle='#5a1a21';ctx.fill();ctx.strokeStyle='#d1ad77';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff1d6';ctx.font="700 23px 'IBM Plex Sans Arabic'";ctx.textAlign='center';drawText(ctx,title,cx,cy-6,145,29,2);const bullets=loc(course.sections?.[Math.min(sceneIndex,course.sections.length-1)]?.bullets)||[];const positions=[[300,230],[1000,230],[300,530],[1000,530]];bullets.slice(0,4).forEach((b,i)=>{const [x,y]=positions[i];ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);ctx.strokeStyle='#c6a878';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x-128,y-43,256,86,16);else ctx.rect(x-128,y-43,256,86);ctx.fillStyle='#ffffff18';ctx.fill();ctx.strokeStyle='#cfb381';ctx.stroke();ctx.fillStyle='#f7ecd9';ctx.font="17px 'IBM Plex Sans Arabic'";ctx.textAlign='center';drawText(ctx,b,x,y-3,220,22,3);});
  }
  // Subtle moving particles keep static diagram and documentary scenes visibly animated.
  if(type!=='earth'&&type!=='map'&&type!=='battle-map'&&type!=='timeline'){
    const motionClock=performance.now()/1000;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<7;i++){
      const x=95+((motionClock*48+i*157)%1080);
      const y=205+(i%4)*78+Math.sin(motionClock*1.35+i)*15;
      ctx.globalAlpha=0.18+(Math.sin(motionClock*2+i)*0.5+0.5)*0.18;
      ctx.fillStyle='#edc98d';
      ctx.beginPath();
      ctx.arc(x,y,2.5+(i%3),0,Math.PI*2);
      ctx.fill();
    }
    if(type==='diagram'){
      const pulse=3+Math.sin(motionClock*2.2)*3;
      ctx.globalAlpha=0.42;
      ctx.strokeStyle='#e4bf84';
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.arc(650,380,104+pulse,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Narration caption and progress.
  ctx.fillStyle='#0a131bbf';ctx.fillRect(40,585,1200,93);ctx.fillStyle='#e9d3af';ctx.font=`15px ${lang==='ar'?"'IBM Plex Sans Arabic'":"'DM Sans'"}`;ctx.textAlign=lang==='ar'?'right':'left';drawText(ctx,narration,lang==='ar'?1200:65,620,1100,25,2);
  ctx.fillStyle='#ffffff22';ctx.fillRect(55,695,1170,5);ctx.fillStyle='#d2a76c';ctx.fillRect(55,695,1170*Math.max(0,Math.min(1,progress)),5);
  ctx.fillStyle='#b6c0bc';ctx.font="11px 'DM Sans'";ctx.textAlign='left';ctx.fillText(`${String(sceneIndex+1).padStart(2,'0')} / ${String(scenes.length).padStart(2,'0')}`,58,570);
}
function narrativeText(){const scenes=state.course.scenes||[];let text=scenes.map(s=>loc(s.narration)).filter(Boolean).join('\n\n');if(!text)text=(state.course.sections||[]).map(s=>loc(s.explanation)).filter(Boolean).join('\n\n');return text.slice(0,950);}
function narrationSourceLanguage(text){if(state.course?.isDemo)return state.learnLang;if(['ar','en'].includes(state.course?.generatedLanguage))return state.course.generatedLanguage;const arabic=(text.match(/[\u0600-\u06FF]/g)||[]).length;const latin=(text.match(/[A-Za-z]/g)||[]).length;if(arabic>latin)return 'ar';if(latin>arabic)return 'en';return state.course?.source?.language||state.learnLang;}
function renderVideo(target){const scenes=state.course.scenes||[];target.innerHTML=`<span class="content-eyebrow">${tx('videoIntro')}</span><h2 class="scene-section-title">${htmlSafe(loc(state.course.title))}</h2><div class="movie-stage"><canvas class="movie-canvas" id="videoCanvas" width="1280" height="720"></canvas><div class="movie-progress"><i id="movieProgress"></i></div><div class="movie-toolbar"><button id="previewNarration" type="button" aria-label="Play narration">▶</button><div class="movie-title"><strong>${htmlSafe(loc(scenes[0]?.title)||loc(state.course.title))}</strong><small>${tx('videoIntro')}</small></div><span id="sceneCounter" class="movie-title"><small>01 / ${String(scenes.length).padStart(2,'0')}</small></span></div><p id="narrationCaption" class="narration-text">${htmlSafe(loc(scenes[0]?.narration)||'')}</p></div><div class="movie-actions"><button class="primary" id="exportVideo" type="button">${tx('videoExport')}</button><button id="listenNative" type="button">${tx('videoPlay')}</button></div><p class="movie-note">${tx('videoBuildHelp')} ${tx('videoSourceNote')}</p><div id="videoOutput" class="video-output"></div>`;
  const canvas=$('#videoCanvas');drawSceneCanvas(canvas,0,0,state.course);
  $('#exportVideo').addEventListener('click',exportNarratedVideo);$('#listenNative').addEventListener('click',playNativeNarration);$('#previewNarration').addEventListener('click',playNativeNarration);
}
function sceneTiming(totalDuration){const scenes=state.course.scenes||[];const weights=scenes.map(s=>Math.max(35,loc(s.narration).length));const sum=weights.reduce((a,b)=>a+b,0)||1;let acc=0;return weights.map(w=>{const start=acc/sum*totalDuration;acc+=w;return {start,end:acc/sum*totalDuration};});}
function updateVideoUI(index,progress){const scenes=state.course.scenes||[];const scene=scenes[index];if($('#narrationCaption'))$('#narrationCaption').textContent=loc(scene?.narration)||'';if($('#sceneCounter'))$('#sceneCounter').innerHTML=`<small>${String(index+1).padStart(2,'0')} / ${String(scenes.length).padStart(2,'0')}</small>`;if($('#movieProgress'))$('#movieProgress').style.width=`${Math.round(progress*100)}%`;if($('.movie-title strong'))$('.movie-title strong').textContent=loc(scene?.title)||loc(state.course.title);}
async function generateTTS(){
  if(state.audioBlob&&state.audioLang===state.learnLang)return state.audioBlob;
  const text=narrativeText();if(text.length<30)throw new Error(tx('videoAudioFail'));
  const requestedLanguage=state.learnLang;const controller=new AbortController();state.ttsAbortController=controller;
  setBusy(true,tx('videoPreparing'),'');
  try{
    const response=await fetch('/.netlify/functions/narrate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,language:requestedLanguage,sourceLanguage:narrationSourceLanguage(text)}),signal:controller.signal});
    const payload=await response.json().catch(()=>({}));
    if(requestedLanguage!==state.learnLang)throw new DOMException('Narration language changed.','AbortError');
    if(!response.ok)throw new Error(aiFailureMessage(payload,response,tx('videoAudioFail')));if(!payload.audioBase64)throw new Error(tx('videoAudioFail'));
    const raw=atob(payload.audioBase64);const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    state.audioBlob=new Blob([bytes],{type:payload.mimeType||'audio/wav'});state.audioLang=requestedLanguage;return state.audioBlob;
  } finally {if(state.ttsAbortController===controller)state.ttsAbortController=null;setBusy(false);}
}
async function playNativeNarration(){
  stopNarration();
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx){showToast(tx('videoAudioFail'));return;}
  let audioCtx=null;
  try{
    // Unlock the audio context synchronously from the user's tap, before the network request.
    audioCtx=new AudioCtx();
    state.audioContext=audioCtx;
    const resumePromise=audioCtx.resume();
    if(!state.audioBlob||state.audioLang!==state.learnLang)await generateTTS();
    await resumePromise;
    if(state.audioContext!==audioCtx)throw new DOMException('Narration cancelled.','AbortError');
    if(audioCtx.state!=='running')throw new Error(tx('videoAudioFail'));
    if(!state.audioBlob||state.audioLang!==state.learnLang)throw new Error(tx('videoAudioFail'));
    const audioBuffer=await audioCtx.decodeAudioData(await state.audioBlob.arrayBuffer());
    if(state.audioContext!==audioCtx)throw new DOMException('Narration cancelled.','AbortError');
    const source=audioCtx.createBufferSource();
    source.buffer=audioBuffer;
    source.connect(audioCtx.destination);
    state.audioSource=source;
    const duration=audioBuffer.duration;
    const timing=sceneTiming(duration);
    let ix=0;
    const audioStart=audioCtx.currentTime;
    const paint=()=>{
      if(state.audioSource!==source||audioCtx.state!=='running')return;
      const elapsed=Math.min(duration,audioCtx.currentTime-audioStart);
      while(ix<timing.length-1&&elapsed>timing[ix].end)ix++;
      const progress=duration?Math.min(1,elapsed/duration):1;
      const segment=timing[ix]||{start:0,end:duration};const sceneProgress=Math.max(0,Math.min(1,(elapsed-segment.start)/Math.max(0.001,segment.end-segment.start)));drawSceneCanvas($('#videoCanvas'),ix,sceneProgress,state.course);
      updateVideoUI(ix,progress);
      state.animationFrame=requestAnimationFrame(paint);
    };
    source.onended=()=>{if(state.audioSource===source)stopNarration();};
    source.start(0);
    state.animationFrame=requestAnimationFrame(paint);
  }catch(e){
    if(e?.name!=='AbortError')showToast(e.message||tx('videoAudioFail'));
    if(state.audioContext===audioCtx)stopNarration();
  }
}
function chooseVideoMime(){if(typeof MediaRecorder.isTypeSupported!=='function')return '';const types=['video/mp4;codecs=h264,aac','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];return types.find(type=>MediaRecorder.isTypeSupported(type))||'';}
async function exportNarratedVideo(){
  const btn=$('#exportVideo');
  if(!('MediaRecorder'in window)||!HTMLCanvasElement.prototype.captureStream){showToast(tx('videoNoSupport'));return;}
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx){showToast(tx('videoAudioFail'));return;}
  stopNarration();
  state.exportCancelled=false;
  const exportId=window.crypto&&typeof window.crypto.randomUUID==='function'
    ?window.crypto.randomUUID()
    :('minwaat-'+Date.now()+'-'+Math.random().toString(36).slice(2));
  state.exportId=exportId;
  const exportLanguage=state.learnLang;
  btn.disabled=true;
  btn.textContent=tx('videoPreparing');
  let audioCtx=null;
  try{
    // Resume audio while the click gesture is still active; waiting for TTS first can
    // cause mobile browsers to suspend the context and export a silent video.
    audioCtx=new AudioCtx();
    state.audioContext=audioCtx;
    const resumePromise=audioCtx.resume();
    const blob=await generateTTS();
    await resumePromise;
    if(exportLanguage!==state.learnLang||state.exportId!==exportId||state.exportCancelled)throw new DOMException('Export cancelled.','AbortError');
    if(audioCtx.state!=='running')throw new Error(tx('videoAudioFail'));
    const arrayBuffer=await blob.arrayBuffer();
    const audioBuffer=await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    if(state.exportId!==exportId||state.exportCancelled)throw new DOMException('Export cancelled.','AbortError');
    const source=audioCtx.createBufferSource();
    state.audioSource=source;
    source.buffer=audioBuffer;
    const destination=audioCtx.createMediaStreamDestination();
    source.connect(destination);
    source.connect(audioCtx.destination);
    state.audioStream=destination.stream;
    const canvas=$('#videoCanvas');
    if(!canvas)throw new Error(tx('videoAudioFail'));
    const videoStream=canvas.captureStream(30);
    state.videoStream=videoStream;
    const combined=new MediaStream([...videoStream.getVideoTracks(),...destination.stream.getAudioTracks()]);
    const mime=chooseVideoMime();
    if(!mime)throw new Error(tx('videoNoSupport'));
    const recorder=new MediaRecorder(combined,{mimeType:mime,videoBitsPerSecond:3500000,audioBitsPerSecond:128000});
    state.mediaRecorder=recorder;
    const chunks=[];
    recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
    const duration=audioBuffer.duration;
    const timing=sceneTiming(duration);
    let raf=0;
    let index=0;
    let audioStart=0;
    function cleanup(){
      if(raf)cancelAnimationFrame(raf);
      [videoStream,destination.stream].forEach(stream=>stream.getTracks().forEach(track=>{try{track.stop();}catch{}}));
      try{source.disconnect();}catch{}
      try{destination.disconnect();}catch{}
      if(audioCtx.state!=='closed')audioCtx.close().catch(()=>{});
      if(state.mediaRecorder===recorder)state.mediaRecorder=null;
      if(state.audioSource===source)state.audioSource=null;
      if(state.audioContext===audioCtx)state.audioContext=null;
      state.videoStream=null;
      state.audioStream=null;
    }
    function paint(){
      const elapsed=Math.min(duration,audioCtx.currentTime-audioStart);
      while(index<timing.length-1&&elapsed>timing[index].end)index++;
      const progress=duration?elapsed/duration:1;
      const segment=timing[index]||{start:0,end:duration};const sceneProgress=Math.max(0,Math.min(1,(elapsed-segment.start)/Math.max(0.001,segment.end-segment.start)));drawSceneCanvas(canvas,index,sceneProgress,state.course);
      updateVideoUI(index,progress);
      if(recorder.state==='recording')raf=requestAnimationFrame(paint);
    }
    recorder.onstop=()=>{
      cleanup();
      const cancelled=state.exportCancelled||state.exportId!==exportId;
      if(state.exportId===exportId){state.exportCancelled=false;state.exportId=null;}
      if(cancelled)return;
      const out=new Blob(chunks,{type:mime.split(';')[0]||'video/webm'});
      if(state.videoUrl)URL.revokeObjectURL(state.videoUrl);
      state.videoUrl=URL.createObjectURL(out);
      const container=$('#videoOutput');
      if(container){
        container.classList.add('show');
        const ext=out.type.includes('mp4')?'mp4':'webm';
        container.innerHTML=`<video controls playsinline src="${state.videoUrl}"></video><a href="${state.videoUrl}" download="minwaat-learning-film.${ext}">↓ ${tx('videoDownload')} (${ext.toUpperCase()})</a>`;
      }
      const liveButton=$('#exportVideo');
      if(liveButton){liveButton.disabled=false;liveButton.textContent=tx('videoExport');}
      showToast(tx('videoReady'));
    };
    recorder.onerror=()=>{
      state.exportCancelled=true;
      cleanup();
      const liveButton=$('#exportVideo');
      if(liveButton){liveButton.disabled=false;liveButton.textContent=tx('videoExport');}
      showToast(tx('videoAudioFail'));
    };
    recorder.start(250);
    audioStart=audioCtx.currentTime;
    drawSceneCanvas(canvas,0,0,state.course);
    updateVideoUI(0,0);
    raf=requestAnimationFrame(paint);
    source.onended=()=>{
      if(state.exportId===exportId&&state.mediaRecorder===recorder&&recorder.state!=='inactive')recorder.stop();
    };
    source.start(0);
  }catch(e){
    stopNarration();
    setBusy(false);
    const liveButton=$('#exportVideo');
    if(liveButton){liveButton.disabled=false;liveButton.textContent=tx('videoExport');}
    if(e?.name!=='AbortError')showToast(e.message||tx('videoAudioFail'));
  }
}
function renderQuiz(target){const quiz=state.course.quiz||[];if(!quiz.length){target.innerHTML='<p class="lesson-explanation">—</p>';return;}if(state.quizDone){renderQuizResults(target);return;}const q=quiz[state.quizIndex],opts=loc(q.options)||[];target.innerHTML=`<div class="quiz-wrap"><div class="quiz-meta"><span>${tx('quizQuestion')} ${state.quizIndex+1} / ${quiz.length}</span><span>${htmlSafe(loc(q.concept))}</span></div><h2 class="quiz-question">${htmlSafe(loc(q.question))}</h2><div>${opts.map((o,i)=>`<button type="button" class="quiz-answer ${state.answers[state.quizIndex]===i?'selected':''}" data-option="${i}"><span class="letter">${String.fromCharCode(65+i)}</span><span>${htmlSafe(o)}</span></button>`).join('')}</div><div class="quiz-controls"><button class="prev" id="quizPrev" ${state.quizIndex===0?'disabled':''}>${tx('quizBack')}</button><button class="next" id="quizNext">${state.quizIndex===quiz.length-1?tx('quizFinish'):tx('quizNext')}</button></div></div>`;$$('[data-option]').forEach(b=>b.addEventListener('click',()=>{state.answers[state.quizIndex]=Number(b.dataset.option);renderMode();}));$('#quizPrev').addEventListener('click',()=>{state.quizIndex=Math.max(0,state.quizIndex-1);renderMode();});$('#quizNext').addEventListener('click',()=>{if(state.answers[state.quizIndex]===undefined){showToast(tx('chooseAnswer'));return;}if(state.quizIndex<quiz.length-1){state.quizIndex++;renderMode();}else{state.quizDone=true;renderMode();}});}
function renderQuizResults(target){const quiz=state.course.quiz;let correct=0;const concepts={};quiz.forEach((q,i)=>{const name=loc(q.concept)||'Concept';concepts[name]??={ok:0,total:0};concepts[name].total++;if(state.answers[i]===q.correctIndex){correct++;concepts[name].ok++;}});const percent=Math.round(correct/quiz.length*100);state.score=percent;localStorage.setItem('minwaat-score-'+state.course.id,String(percent));updateSavedMastery(percent);$('#masteryValue').textContent=percent+'%';$('#masteryBar').style.width=percent+'%';target.innerHTML=`<div class="results-screen"><span class="content-eyebrow">${tx('quizResult')}</span><div class="result-percent">${percent}%</div><p class="lesson-explanation">${correct} / ${quiz.length} · ${percent>=80?(state.uiLang==='ar'?'نتيجة جيدة. استمر في تطبيق المفاهيم.':'Good work. Keep applying the concepts.'):tx('review')}</p><h3 style="font-size:11px;margin-top:22px">${tx('conceptDemoTitle')}</h3><div class="result-concepts">${Object.entries(concepts).map(([name,v])=>`<div class="result-node"><b>${htmlSafe(name)}</b><small>${v.ok} / ${v.total}</small><em>${v.ok===v.total?tx('understood'):tx('review')}</em></div>`).join('')}</div><div class="movie-actions" style="justify-content:center"><button class="primary" id="retryQuiz">${tx('tryAgain')}</button><button id="reviewQuiz">${tx('reviewLesson')}</button></div></div>`;$('#retryQuiz').addEventListener('click',()=>{state.quizIndex=0;state.answers={};state.quizDone=false;renderMode();});$('#reviewQuiz').addEventListener('click',()=>setMode('read'));}
function renderLibrary(){const list=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');const root=$('#savedJourneys');if(!list.length){root.innerHTML=`<div class="empty-library">${tx('emptyLibrary')}</div>`;return;}root.innerHTML=list.map(item=>`<article class="saved-card"><h3>${htmlSafe(item.title)}</h3><p>${htmlSafe(item.overview||'')}</p><p>${htmlSafe(item.source||'')} · ${item.mastery===null?'—':item.mastery+'%'}</p><div style="display:flex;gap:7px"><button data-open-saved="${item.id}">${tx('open')}</button><button data-delete-saved="${item.id}">${tx('delete')}</button></div></article>`).join('');$$('[data-open-saved]').forEach(b=>b.addEventListener('click',()=>{const found=list.find(x=>x.id===b.dataset.openSaved);if(found){state.demo=!!found.course?.isDemo;openJourney(found.course);}}));$$('[data-delete-saved]').forEach(b=>b.addEventListener('click',()=>{const next=list.filter(x=>x.id!==b.dataset.deleteSaved);localStorage.setItem(STORE_KEY,JSON.stringify(next));renderLibrary();}));}

// UI interactions
$('#languageToggle').addEventListener('click',()=>setLanguage(state.uiLang==='ar'?'en':'ar'));
$$('[data-nav]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.nav==='journey'&&!state.course)return;switchView(b.dataset.nav);}));
$$('[data-view]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();switchView(b.dataset.view);}));
$$('[data-source]').forEach(b=>b.addEventListener('click',()=>setSourceMode(b.dataset.source)));
$$('[data-language]').forEach(b=>b.addEventListener('click',()=>setLearnLanguage(b.dataset.language)));
$('#pdfInput').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;state.file=f;setSourceMode('pdf');state.extractedText='';state.pdfPageTexts=[];state.pdfPages=0;$('#fileName').textContent=f.name;$('#fileRow').hidden=false;$('#dropArea').style.display='none';$('#pdfStatus').textContent=tx('pdfExtracting');try{const result=await extractPdf(f);state.extractedText=result.text;state.pdfPageTexts=result.pageTexts;state.pdfPages=result.pages;$('#pdfStatus').textContent=`${tx('pdfLoaded')} (${result.pages} ${tx('pages')}).`; }catch(err){state.file=null;state.extractedText='';state.pdfPageTexts=[];state.pdfPages=0;$('#pdfStatus').textContent=err.message||tx('pdfReadError');$('#fileRow').hidden=true;$('#dropArea').style.display='flex';}});
$('#removeFile').addEventListener('click',()=>{state.file=null;state.extractedText='';state.pdfPageTexts=[];state.pdfPages=0;$('#pdfInput').value='';$('#fileRow').hidden=true;$('#dropArea').style.display='flex';$('#pdfStatus').textContent='';});
$('#dropArea').addEventListener('dragover',e=>{e.preventDefault();$('#dropArea').classList.add('dragover');});$('#dropArea').addEventListener('dragleave',()=>$('#dropArea').classList.remove('dragover'));$('#dropArea').addEventListener('drop',e=>{e.preventDefault();$('#dropArea').classList.remove('dragover');const f=e.dataTransfer.files?.[0];if(f){const dt=new DataTransfer();dt.items.add(f);$('#pdfInput').files=dt.files;$('#pdfInput').dispatchEvent(new Event('change'));}});
$('#sourceText').addEventListener('input',()=>$('#charCount').textContent=`${$('#sourceText').value.length.toLocaleString()} / 24,000`);
$('#createJourney').addEventListener('click',analyzeSource);$('#openDemo').addEventListener('click',openDemo);$('#demoTile').addEventListener('click',openDemo);$('#backHome').addEventListener('click',()=>switchView('home'));$('#modeTabs').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b)setMode(b.dataset.mode);});
$('#continueJourney').addEventListener('click',()=>{const order=['read','visual','video','quiz'];const next=order[(order.indexOf(state.currentMode)+1)%order.length];setMode(next);});
$('#newFromLibrary').addEventListener('click',()=>switchView('home'));
$('#installButton').addEventListener('click',async()=>{if(state.installPrompt){state.installPrompt.prompt();await state.installPrompt.userChoice;state.installPrompt=null;}else showToast(tx('installHelp'));});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();state.installPrompt=e;});window.addEventListener('appinstalled',()=>showToast(state.uiLang==='ar'?'تم تثبيت مِنْواة.':'Minwaat has been installed.'));
setLanguage(state.uiLang);setLearnLanguage(state.uiLang);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

// Safety stop: never let narration continue after leaving or backgrounding the learning screen.
window.addEventListener('pagehide',stopNarration);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopNarration();});
