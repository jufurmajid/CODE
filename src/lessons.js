export const worlds = [
  { title: 'بوابة البرمجة', subtitle: 'أساسيات Python', icon: '⌘', lessons: [
    { title: 'أول أمر برمجي', description: 'اطبع العبارة المطلوبة باستخدام print().', expected: 'Hello World', starter: 'print("Hello World")', hint: 'استخدم print() وضع النص بين علامتي اقتباس.' },
    { title: 'اطبع اسمك', description: 'اطبع اسمك باللغة العربية.', expected: 'جعفر', starter: 'print("جعفر")', hint: 'غيّر النص داخل print إلى الاسم المطلوب.' },
    { title: 'الأرقام والحساب', description: 'اطبع ناتج جمع 7 و8.', expected: '15', starter: 'print(7 + 8)', hint: 'استخدم علامة + داخل print().' },
    { title: 'المتغير الأول', description: 'أنشئ متغيراً اسمه age وقيمته 20 ثم اطبعه.', expected: '20', starter: 'age = 20\nprint(age)', hint: 'خزّن القيمة باستخدام = ثم اطبع اسم المتغير.' },
    { title: 'قرار ذكي', description: 'إذا كان 10 أكبر من 5 اطبع YES.', expected: 'YES', starter: 'if 10 > 5:\n    print("YES")', hint: 'اكتب if ثم الشرط، وأنهِ السطر بنقطتين واستخدم مسافة بادئة.' }
  ]},
  { title: 'مختبر المتغيرات', subtitle: 'Variables & Data Types', icon: '◇', lessons: [] },
  { title: 'محطة الإدخال', subtitle: 'Input & Output', icon: '⇥', lessons: [] },
  { title: 'متاهة الشروط', subtitle: 'if / elif / else', icon: '⌁', lessons: [] },
  { title: 'حلقة التكرار', subtitle: 'for & while', icon: '⟳', lessons: [] },
  { title: 'حديقة البيانات', subtitle: 'Lists, Tuples & Sets', icon: '▤', lessons: [] },
  { title: 'قاموس الأسرار', subtitle: 'Dictionaries & Strings', icon: '▧', lessons: [] },
  { title: 'ورشة الدوال', subtitle: 'Functions', icon: 'ƒ', lessons: [] },
  { title: 'أرشيف الملفات', subtitle: 'Files & Exceptions', icon: '▣', lessons: [] },
  { title: 'مدينة الكائنات', subtitle: 'Object-Oriented Python', icon: '⬡', lessons: [] },
  { title: 'مكتبة الأدوات', subtitle: 'Modules, JSON & APIs', icon: '⚙', lessons: [] },
  { title: 'المشروع الكبير', subtitle: 'مشاريع تطبيقية', icon: '✦', lessons: [] }
];