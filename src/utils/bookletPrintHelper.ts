import {
  GRADE4_UNIT1_SUMMARIES,
  GRADE4_UNIT2_SUMMARIES,
  GRADE4_ICT_TERM1_BANK,
  Grade4LessonSummary
} from '../data/grade4IctTerm1';
import {
  PREP1_TERM1_SUMMARIES,
  PREP1_ICT_TERM1_BANK
} from '../data/prep1IctTerm1';
import {
  GRADE5_ICT_SUMMARIES,
  GRADE5_ICT_BANK,
  GRADE6_ICT_SUMMARIES,
  GRADE6_ICT_BANK,
  PREP3_ICT_2027_SUMMARIES,
  PREP3_ICT_2027_BANK
} from '../data/grades56Prep3IctBank';
import {
  SEC2_BILINGUAL_LESSON_SUMMARIES,
  SEC2_BACCALAUREATE_BANK
} from '../data/sec2BaccalaureateQuestionBank';
import {
  PREP2_ICT_TERM1_SUMMARIES,
  PREP2_ICT_TERM1_BANK
} from '../data/prep2IctTerm1';
import {
  SEC1_ICT_TERM1_SUMMARIES,
  SEC1_ICT_TERM1_BANK
} from '../data/sec1IctTerm1';

export type BookletPackId =
  | 'grade4_u1'
  | 'grade4_u2'
  | 'grade4_full'
  | 'grade5_full'
  | 'grade6_full'
  | 'prep1_full'
  | 'prep2_full'
  | 'prep3_full'
  | 'sec1_full'
  | 'sec2_full';

export interface BookletBuildOptions {
  packId: BookletPackId;
  includeAnswerKey: boolean;
  centerName?: string;
  authorName?: string;
  logoUrl?: string;
  academicYear?: string;
}

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const UNIT1_MINDMAP_SVG = `
<svg viewBox="0 0 760 230" width="100%" style="max-height:215px;display:block;margin:8px auto;" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="760" height="230" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <!-- Center Node -->
  <rect x="275" y="16" width="210" height="44" rx="10" fill="#1e40af"/>
  <text x="380" y="36" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="bold" font-family="Arial">Computer Processing Cycle</text>
  <text x="380" y="51" text-anchor="middle" fill="#dbeafe" font-size="10" font-family="Arial">دورة معالجة البيانات داخل الكمبيوتر</text>

  <!-- Step 1: Input -->
  <rect x="26" y="96" width="150" height="106" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="1.8"/>
  <text x="101" y="117" text-anchor="middle" fill="#065f46" font-size="12" font-weight="bold">1. Input (الإدخال)</text>
  <text x="101" y="137" text-anchor="middle" fill="#1e293b" font-size="10.5">Keyboard • Mouse</text>
  <text x="101" y="153" text-anchor="middle" fill="#1e293b" font-size="10.5">Microphone • Scanner</text>
  <text x="101" y="169" text-anchor="middle" fill="#1e293b" font-size="10.5">Touch Screen</text>
  <text x="101" y="189" text-anchor="middle" fill="#047857" font-size="9.5" font-weight="bold">Enters Raw Data</text>

  <!-- Arrow 1 -->
  <path d="M178 148 L212 148" stroke="#334155" stroke-width="2.2" marker-end="url(#arrowG4)"/>

  <!-- Step 2: OS -->
  <rect x="216" y="96" width="142" height="106" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.8"/>
  <text x="287" y="117" text-anchor="middle" fill="#1d4ed8" font-size="12" font-weight="bold">2. Operating System</text>
  <text x="287" y="136" text-anchor="middle" fill="#1e293b" font-size="10.5">Windows / macOS</text>
  <text x="287" y="152" text-anchor="middle" fill="#1e293b" font-size="10.5">Android / iOS</text>
  <text x="287" y="172" text-anchor="middle" fill="#1d4ed8" font-size="9.5">Sends data to CPU</text>
  <text x="287" y="189" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="bold">وسيط بين المستخدم والجهاز</text>

  <!-- Arrow 2 -->
  <path d="M360 148 L396 148" stroke="#334155" stroke-width="2.2"/>

  <!-- Step 3: CPU -->
  <rect x="400" y="96" width="148" height="106" rx="10" fill="#fffbeb" stroke="#d97706" stroke-width="1.8"/>
  <text x="474" y="117" text-anchor="middle" fill="#92400e" font-size="12" font-weight="bold">3. CPU (المعالج)</text>
  <text x="474" y="137" text-anchor="middle" fill="#1e293b" font-size="10.5">Central Processing Unit</text>
  <text x="474" y="155" text-anchor="middle" fill="#1e293b" font-size="10.5">Processes Data into</text>
  <text x="474" y="171" text-anchor="middle" fill="#1e293b" font-size="10.5">Useful Information</text>
  <text x="474" y="189" text-anchor="middle" fill="#b45309" font-size="9.5" font-weight="bold">Hardware Brain</text>

  <!-- Arrow 3 -->
  <path d="M550 148 L584 148" stroke="#334155" stroke-width="2.2"/>

  <!-- Step 4: Output -->
  <rect x="588" y="96" width="146" height="106" rx="10" fill="#fdf2f8" stroke="#db2777" stroke-width="1.8"/>
  <text x="661" y="117" text-anchor="middle" fill="#9d174d" font-size="12" font-weight="bold">4. Output (الإخراج)</text>
  <text x="661" y="137" text-anchor="middle" fill="#1e293b" font-size="10.5">Monitor (Screen)</text>
  <text x="661" y="153" text-anchor="middle" fill="#1e293b" font-size="10.5">Printer • Speakers</text>
  <text x="661" y="169" text-anchor="middle" fill="#1e293b" font-size="10.5">Braille Terminal</text>
  <text x="661" y="189" text-anchor="middle" fill="#be185d" font-size="9.5" font-weight="bold">Displays Result</text>

  <defs>
    <marker id="arrowG4" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="#334155" />
    </marker>
  </defs>
</svg>
`;

const UNIT2_MINDMAP_SVG = `
<svg viewBox="0 0 760 215" width="100%" style="max-height:200px;display:block;margin:8px auto;" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="760" height="215" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="255" y="14" width="250" height="42" rx="10" fill="#0f766e"/>
  <text x="380" y="34" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="bold">Digital Safety &amp; Smart Search</text>
  <text x="380" y="48" text-anchor="middle" fill="#ccfbf1" font-size="10">خريطة الأمان الرقمي والبحث الآمن</text>

  <rect x="22" y="82" width="222" height="112" rx="10" fill="#ffffff" stroke="#0284c7" stroke-width="1.6"/>
  <text x="133" y="104" text-anchor="middle" fill="#0369a1" font-size="12" font-weight="bold">Trusted Sources &amp; Domains</text>
  <text x="133" y="124" text-anchor="middle" fill="#1e293b" font-size="10.5">• Egyptian Knowledge Bank (EKB)</text>
  <text x="133" y="142" text-anchor="middle" fill="#1e293b" font-size="10.5">• .edu (Education) • .gov (Government)</text>
  <text x="133" y="160" text-anchor="middle" fill="#1e293b" font-size="10.5">• .org (Non-profit) • .com (Commercial)</text>
  <text x="133" y="180" text-anchor="middle" fill="#0284c7" font-size="10" font-weight="bold">Check Author &amp; Date</text>

  <rect x="268" y="82" width="222" height="112" rx="10" fill="#ffffff" stroke="#7c3aed" stroke-width="1.6"/>
  <text x="379" y="104" text-anchor="middle" fill="#5b21b6" font-size="12" font-weight="bold">Smart Search Operators</text>
  <text x="379" y="126" text-anchor="middle" fill="#1e293b" font-size="10.5">• "exact phrase" → Exact match</text>
  <text x="379" y="145" text-anchor="middle" fill="#1e293b" font-size="10.5">• + word → Include required word</text>
  <text x="379" y="164" text-anchor="middle" fill="#1e293b" font-size="10.5">• - word → Exclude unwanted word</text>
  <text x="379" y="182" text-anchor="middle" fill="#6d28d9" font-size="10" font-weight="bold">Child-safe search engines</text>

  <rect x="514" y="82" width="224" height="112" rx="10" fill="#ffffff" stroke="#e11d48" stroke-width="1.6"/>
  <text x="626" y="104" text-anchor="middle" fill="#9f1239" font-size="12" font-weight="bold">Anti-Bullying &amp; Password</text>
  <text x="626" y="126" text-anchor="middle" fill="#1e293b" font-size="10.5">• Strong Password: 8+ mixed chars</text>
  <text x="626" y="145" text-anchor="middle" fill="#1e293b" font-size="10.5">• Cyberbullying: Block + Tell Adult</text>
  <text x="626" y="164" text-anchor="middle" fill="#1e293b" font-size="10.5">• Ask permission before Tagging</text>
  <text x="626" y="182" text-anchor="middle" fill="#be123c" font-size="10" font-weight="bold">Use Antivirus Protection</text>
</svg>
`;

const PREP1_MINDMAP_SVG = `
<svg viewBox="0 0 760 215" width="100%" style="max-height:200px;display:block;margin:8px auto;" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="760" height="215" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="245" y="14" width="270" height="42" rx="10" fill="#6d28d9"/>
  <text x="380" y="34" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="bold">Prep 1 ICT — Core Pillars Map</text>
  <text x="380" y="48" text-anchor="middle" fill="#ede9fe" font-size="10">ملخص الخريطة الذهنية — الصف الأول الإعدادي</text>

  <rect x="20" y="82" width="170" height="114" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="1.5"/>
  <text x="105" y="104" text-anchor="middle" fill="#065f46" font-size="11.5" font-weight="bold">Green Tech &amp; Egypt</text>
  <text x="105" y="124" text-anchor="middle" fill="#1e293b" font-size="10">Solar • Wind • Geo</text>
  <text x="105" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Sensors • Compost</text>
  <text x="105" y="158" text-anchor="middle" fill="#1e293b" font-size="10">InstaPay • Meeza</text>
  <text x="105" y="175" text-anchor="middle" fill="#047857" font-size="9.5" font-weight="bold">Digital Egypt</text>

  <rect x="204" y="82" width="170" height="114" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
  <text x="289" y="104" text-anchor="middle" fill="#1e40af" font-size="11.5" font-weight="bold">OS &amp; Peripherals</text>
  <text x="289" y="124" text-anchor="middle" fill="#1e293b" font-size="10">PC / Mobile / Embedded</text>
  <text x="289" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Tizen (TV) • Servers</text>
  <text x="289" y="158" text-anchor="middle" fill="#1e293b" font-size="10">SETUP.EXE • Extract</text>
  <text x="289" y="175" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="bold">Plug &amp; Play / Drivers</text>

  <rect x="388" y="82" width="170" height="114" rx="10" fill="#fffbeb" stroke="#d97706" stroke-width="1.5"/>
  <text x="473" y="104" text-anchor="middle" fill="#92400e" font-size="11.5" font-weight="bold">Email &amp; Cloud</text>
  <text x="473" y="124" text-anchor="middle" fill="#1e293b" font-size="10">user@domain.com</text>
  <text x="473" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Drive • Data Centers</text>
  <text x="473" y="158" text-anchor="middle" fill="#1e293b" font-size="10">Meet: Present Now</text>
  <text x="473" y="175" text-anchor="middle" fill="#b45309" font-size="9.5" font-weight="bold">Viewer / Editor</text>

  <rect x="572" y="82" width="170" height="114" rx="10" fill="#fdf2f8" stroke="#db2777" stroke-width="1.5"/>
  <text x="657" y="104" text-anchor="middle" fill="#9d174d" font-size="11.5" font-weight="bold">Access Databases</text>
  <text x="657" y="124" text-anchor="middle" fill="#1e293b" font-size="10">Column = Field</text>
  <text x="657" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Row = Record</text>
  <text x="657" y="158" text-anchor="middle" fill="#1e293b" font-size="10">Primary Key = Unique</text>
  <text x="657" y="175" text-anchor="middle" fill="#be185d" font-size="9.5" font-weight="bold">Query: Criteria + Run</text>
</svg>
`;

const GRADE56_MINDMAP_SVG = `
<svg viewBox="0 0 760 215" width="100%" style="max-height:200px;display:block;margin:8px auto;" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="760" height="215" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="235" y="14" width="290" height="42" rx="10" fill="#0284c7"/>
  <text x="380" y="34" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="bold">Networks, Emerging Tech &amp; HTML</text>
  <text x="380" y="48" text-anchor="middle" fill="#e0f2fe" font-size="10">خريطة الشبكات والذكاء الاصطناعي ووسوم الويب</text>

  <rect x="22" y="82" width="222" height="114" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="1.6"/>
  <text x="133" y="104" text-anchor="middle" fill="#065f46" font-size="12" font-weight="bold">Hardware &amp; Data Units</text>
  <text x="133" y="124" text-anchor="middle" fill="#1e293b" font-size="10.5">• Modem • Switch • Router • HDMI</text>
  <text x="133" y="143" text-anchor="middle" fill="#1e293b" font-size="10.5">• Bit &lt; Byte (8) &lt; KB &lt; MB &lt; GB &lt; TB</text>
  <text x="133" y="162" text-anchor="middle" fill="#1e293b" font-size="10.5">• Internet (Public) vs Intranet (Private)</text>
  <text x="133" y="181" text-anchor="middle" fill="#047857" font-size="10" font-weight="bold">Speed: Mbps / GHz</text>

  <rect x="268" y="82" width="222" height="114" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.6"/>
  <text x="379" y="104" text-anchor="middle" fill="#1e40af" font-size="12" font-weight="bold">AI, AR, VR &amp; HTML</text>
  <text x="379" y="124" text-anchor="middle" fill="#1e293b" font-size="10.5">• VR: Full 3D Virtual Headset</text>
  <text x="379" y="143" text-anchor="middle" fill="#1e293b" font-size="10.5">• AR: Digital Overlay on Real World</text>
  <text x="379" y="162" text-anchor="middle" fill="#1e293b" font-size="10.5">• HTML: &lt;h1&gt;, &lt;p&gt;, &lt;strong&gt;, &lt;a&gt;</text>
  <text x="379" y="181" text-anchor="middle" fill="#1d4ed8" font-size="10" font-weight="bold">Open Source (Linux) vs Windows</text>

  <rect x="514" y="82" width="224" height="114" rx="10" fill="#fdf2f8" stroke="#db2777" stroke-width="1.6"/>
  <text x="626" y="104" text-anchor="middle" fill="#9d174d" font-size="12" font-weight="bold">Cybersecurity &amp; Cloud</text>
  <text x="626" y="124" text-anchor="middle" fill="#1e293b" font-size="10.5">• MFA: Password + OTP Code</text>
  <text x="626" y="143" text-anchor="middle" fill="#1e293b" font-size="10.5">• Phishing / Smishing / Ransomware</text>
  <text x="626" y="162" text-anchor="middle" fill="#1e293b" font-size="10.5">• Copyright &amp; Public Domain</text>
  <text x="626" y="181" text-anchor="middle" fill="#be123c" font-size="10" font-weight="bold">Cloud: OneDrive &amp; Drive</text>
</svg>
`;

const PREP3_MINDMAP_SVG = `
<svg viewBox="0 0 760 215" width="100%" style="max-height:200px;display:block;margin:8px auto;" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="760" height="215" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="210" y="14" width="340" height="42" rx="10" fill="#0f766e"/>
  <text x="380" y="34" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="bold">Prep 3 (2026/2027) — AI &amp; Python Architecture</text>
  <text x="380" y="48" text-anchor="middle" fill="#ccfbf1" font-size="10">التفكير الحاسوبي وتعلم الآلة ولغة بايثون</text>

  <rect x="20" y="82" width="170" height="114" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
  <text x="105" y="104" text-anchor="middle" fill="#1e40af" font-size="11.5" font-weight="bold">Computational Pillars</text>
  <text x="105" y="124" text-anchor="middle" fill="#1e293b" font-size="10">1. Decomposition</text>
  <text x="105" y="141" text-anchor="middle" fill="#1e293b" font-size="10">2. Pattern Recognition</text>
  <text x="105" y="158" text-anchor="middle" fill="#1e293b" font-size="10">3. Abstraction</text>
  <text x="105" y="175" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="bold">4. Algorithms</text>

  <rect x="204" y="82" width="170" height="114" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="1.5"/>
  <text x="289" y="104" text-anchor="middle" fill="#065f46" font-size="11.5" font-weight="bold">AI &amp; Data Sets</text>
  <text x="289" y="124" text-anchor="middle" fill="#1e293b" font-size="10">Training Dataset</text>
  <text x="289" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Validation Dataset</text>
  <text x="289" y="158" text-anchor="middle" fill="#1e293b" font-size="10">Testing Dataset</text>
  <text x="289" y="175" text-anchor="middle" fill="#047857" font-size="9.5" font-weight="bold">Classification vs Regression</text>

  <rect x="388" y="82" width="170" height="114" rx="10" fill="#fffbeb" stroke="#d97706" stroke-width="1.5"/>
  <text x="473" y="104" text-anchor="middle" fill="#92400e" font-size="11.5" font-weight="bold">Python Data &amp; Def</text>
  <text x="473" y="124" text-anchor="middle" fill="#1e293b" font-size="10">word[0] (0-Index)</text>
  <text x="473" y="141" text-anchor="middle" fill="#1e293b" font-size="10">list.append() / len()</text>
  <text x="473" y="158" text-anchor="middle" fill="#1e293b" font-size="10">def fn(x): return y</text>
  <text x="473" y="175" text-anchor="middle" fill="#b45309" font-size="9.5" font-weight="bold">try / except ValueError</text>

  <rect x="572" y="82" width="170" height="114" rx="10" fill="#fdf2f8" stroke="#db2777" stroke-width="1.5"/>
  <text x="657" y="104" text-anchor="middle" fill="#9d174d" font-size="11.5" font-weight="bold">AI Ethics &amp; IP</text>
  <text x="657" y="124" text-anchor="middle" fill="#1e293b" font-size="10">Intellectual Property</text>
  <text x="657" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Verify Deepfakes</text>
  <text x="657" y="158" text-anchor="middle" fill="#1e293b" font-size="10">Cite &amp; Respect Copyright</text>
  <text x="657" y="175" text-anchor="middle" fill="#be185d" font-size="9.5" font-weight="bold">Responsible AI Use</text>
</svg>
`;

const SEC2_MINDMAP_SVG = `
<svg viewBox="0 0 760 215" width="100%" style="max-height:200px;display:block;margin:8px auto;" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="760" height="215" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="200" y="14" width="360" height="42" rx="10" fill="#1e3a8a"/>
  <text x="380" y="34" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="bold">Sec 2 Baccalaureate (2026/2027) — Programming &amp; AI</text>
  <text x="380" y="48" text-anchor="middle" fill="#dbeafe" font-size="10">ملخص الوحدات الأربع للثاني الثانوي بكالوريا</text>

  <rect x="20" y="82" width="170" height="114" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
  <text x="105" y="104" text-anchor="middle" fill="#1e40af" font-size="11.5" font-weight="bold">Unit 1: IT &amp; AI</text>
  <text x="105" y="124" text-anchor="middle" fill="#1e293b" font-size="10">Moore's Law &amp; Qubits</text>
  <text x="105" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Edge vs Cloud Computing</text>
  <text x="105" y="158" text-anchor="middle" fill="#1e293b" font-size="10">AI &gt; ML &gt; DL &gt; GenAI</text>
  <text x="105" y="175" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="bold">AI Ethics &amp; Bias</text>

  <rect x="204" y="82" width="170" height="114" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="1.5"/>
  <text x="289" y="104" text-anchor="middle" fill="#065f46" font-size="11.5" font-weight="bold">Unit 2: Cybersecurity</text>
  <text x="289" y="124" text-anchor="middle" fill="#1e293b" font-size="10">AES vs RSA &amp; Hashing</text>
  <text x="289" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Zero Trust &amp; Firewall</text>
  <text x="289" y="158" text-anchor="middle" fill="#1e293b" font-size="10">Incident Response Plan</text>
  <text x="289" y="175" text-anchor="middle" fill="#047857" font-size="9.5" font-weight="bold">Risk Management</text>

  <rect x="388" y="82" width="170" height="114" rx="10" fill="#fffbeb" stroke="#d97706" stroke-width="1.5"/>
  <text x="473" y="104" text-anchor="middle" fill="#92400e" font-size="11.5" font-weight="bold">Unit 3: Web Apps</text>
  <text x="473" y="124" text-anchor="middle" fill="#1e293b" font-size="10">Client / Server / DB</text>
  <text x="473" y="141" text-anchor="middle" fill="#1e293b" font-size="10">HTTP / HTTPS / REST API</text>
  <text x="473" y="158" text-anchor="middle" fill="#1e293b" font-size="10">HTML / CSS / JS DOM</text>
  <text x="473" y="175" text-anchor="middle" fill="#b45309" font-size="9.5" font-weight="bold">Frontend Architecture</text>

  <rect x="572" y="82" width="170" height="114" rx="10" fill="#fdf2f8" stroke="#db2777" stroke-width="1.5"/>
  <text x="657" y="104" text-anchor="middle" fill="#9d174d" font-size="11.5" font-weight="bold">Unit 4: UI/UX Media</text>
  <text x="657" y="124" text-anchor="middle" fill="#1e293b" font-size="10">Media &amp; Accessibility</text>
  <text x="657" y="141" text-anchor="middle" fill="#1e293b" font-size="10">Information Design</text>
  <text x="657" y="158" text-anchor="middle" fill="#1e293b" font-size="10">Usability Testing</text>
  <text x="657" y="175" text-anchor="middle" fill="#be185d" font-size="9.5" font-weight="bold">Iterative Improvement</text>
</svg>
`;

const renderLessonCards = (
  lessons: Array<{
    titleEn: string;
    titleAr: string;
    keyPointsEn: string[];
    keyPointsAr: string[];
  }>
) =>
  lessons
    .map(
      (lesson) => `
      <div class="lesson-card">
        <div class="lesson-head">
          <span class="lesson-title-en">${escapeHtml(lesson.titleEn)}</span>
          <span class="lesson-title-ar" dir="rtl">${escapeHtml(lesson.titleAr)}</span>
        </div>
        <div class="lesson-cols">
          <div class="col-en" dir="ltr">
            <ul>
              ${lesson.keyPointsEn.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
            </ul>
          </div>
          <div class="col-ar" dir="rtl">
            <ul>
              ${lesson.keyPointsAr.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>`
    )
    .join('');

export function buildRevisionBookletHtml(opts: BookletBuildOptions): string {
  const centerName = escapeHtml(opts.centerName || 'مركز النجاح للتدريب والاستشارات');
  const authorName = escapeHtml(opts.authorName || 'د. محمد رمضان بخيت');
  const academicYear = escapeHtml(opts.academicYear || '2026 / 2027');
  const logoImg = opts.logoUrl
    ? `<img src="${escapeHtml(opts.logoUrl)}" alt="Logo" style="height:44px;width:44px;object-fit:contain;" />`
    : `<div style="height:42px;width:42px;border-radius:10px;background:#1e3a8a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:15px;">N</div>`;

  let titleEn = 'Grade 4 ICT — Illustrated Final Review Booklet';
  let titleAr = 'مذكرة المراجعة النهائية المصورة — الصف الرابع الابتدائي (لغات)';
  let bodyPages = '';

  if (opts.packId === 'grade4_u1' || opts.packId === 'grade4_full') {
    bodyPages += `
      <section class="booklet-section">
        <div class="section-banner blue">
          <span>Unit 1: Role of ICT in Our Lives</span>
          <span dir="rtl">الوحدة الأولى: دور تكنولوجيا المعلومات في حياتنا</span>
        </div>
        ${UNIT1_MINDMAP_SVG}
        ${renderLessonCards(GRADE4_UNIT1_SUMMARIES)}
        <div class="comparison-box">
          <div class="comp-title">Quick Comparison Tables · جداول المقارنة السريعة (الوحدة الأولى)</div>
          <table>
            <thead>
              <tr><th>Explorer Tool / Device</th><th>Function (English)</th><th dir="rtl">الوظيفة بالعربية</th></tr>
            </thead>
            <tbody>
              <tr><td><strong>GPS</strong> (Satellite)</td><td>Determines exact places &amp; locations on Earth</td><td dir="rtl">تحديد الأماكن والمواقع عبر الأقمار الصناعية</td></tr>
              <tr><td><strong>GPR</strong> (Radar)</td><td>Finds buried non-metallic objects underground</td><td dir="rtl">اكتشاف الأجسام المدفونة تحت سطح الأرض</td></tr>
              <tr><td><strong>Magnetometer</strong></td><td>Measures magnetic field to detect underground metals</td><td dir="rtl">قياس المجال المغناطيسي لاكتشاف المعادن</td></tr>
              <tr><td><strong>Ctrl + Alt + Del</strong></td><td>Unfreezes a frozen computer screen via Task Manager</td><td dir="rtl">إعادة استجابة الشاشة عند توقفها عن العمل</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  if (opts.packId === 'grade4_u2' || opts.packId === 'grade4_full') {
    if (opts.packId === 'grade4_u2') {
      titleEn = 'Grade 4 ICT — Unit 2: Digital Safety & Security Booklet';
      titleAr = 'مذكرة الوحدة الثانية المصورة — السلامة الرقمية (الصف الرابع)';
    }
    bodyPages += `
      <section class="booklet-section ${opts.packId === 'grade4_full' ? 'page-break' : ''}">
        <div class="section-banner teal">
          <span>Unit 2: Digital Safety &amp; Security</span>
          <span dir="rtl">الوحدة الثانية: احتياطات السلامة الرقمية</span>
        </div>
        ${UNIT2_MINDMAP_SVG}
        ${renderLessonCards(GRADE4_UNIT2_SUMMARIES)}
      </section>
    `;
  }

  if (opts.packId === 'prep1_full') {
    titleEn = 'First Preparatory ICT — Final Review & Database Guide';
    titleAr = 'مذكرة المراجعة النهائية — الصف الأول الإعدادي (لغات)';
    bodyPages += `
      <section class="booklet-section">
        <div class="section-banner purple">
          <span>Lessons 1 – 10: Core Summary &amp; Mind Map</span>
          <span dir="rtl">ملخص الدروس من 1 إلى 10 — الصف الأول الإعدادي</span>
        </div>
        ${PREP1_MINDMAP_SVG}
        ${PREP1_TERM1_SUMMARIES.map(
          (l) => `
          <div class="lesson-card">
            <div class="lesson-head">
              <span class="lesson-title-en">${escapeHtml(l.titleEn)}</span>
              <span class="lesson-title-ar" dir="rtl">${escapeHtml(l.titleAr)}</span>
            </div>
            <div class="lesson-cols">
              <div class="col-en" dir="ltr"><ul>${l.keyPointsEn.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul></div>
              <div class="col-ar" dir="rtl"><ul>${l.keyPointsAr.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul></div>
            </div>
          </div>`
        ).join('')}
      </section>
    `;
  }

  if (opts.packId === 'grade5_full') {
    titleEn = 'Grade 5 ICT — Final Review & Networks Guide';
    titleAr = 'مذكرة المراجعة النهائية — الصف الخامس الابتدائي (لغات)';
    bodyPages += `
      <section class="booklet-section">
        <div class="section-banner blue">
          <span>Term 1 Core Summaries &amp; Mind Map</span>
          <span dir="rtl">ملخص دروس الشبكات ووحدات القياس والأمان — الصف الخامس</span>
        </div>
        ${GRADE56_MINDMAP_SVG}
        ${renderLessonCards(GRADE5_ICT_SUMMARIES)}
      </section>
    `;
  }

  if (opts.packId === 'grade6_full') {
    titleEn = 'Grade 6 ICT — Networks, AI & HTML Final Review Booklet';
    titleAr = 'مذكرة المراجعة النهائية — الصف السادس الابتدائي (لغات)';
    bodyPages += `
      <section class="booklet-section">
        <div class="section-banner teal">
          <span>Networks, AI, VR/AR &amp; HTML Review</span>
          <span dir="rtl">ملخص الشبكات والذكاء الاصطناعي ووسوم HTML — الصف السادس</span>
        </div>
        ${GRADE56_MINDMAP_SVG}
        ${renderLessonCards(GRADE6_ICT_SUMMARIES)}
      </section>
    `;
  }

  if (opts.packId === 'prep3_full') {
    titleEn = 'Prep 3 (2026/2027) — AI Algorithms & Python Review Booklet';
    titleAr = 'مذكرة المراجعة النهائية 2027 — الصف الثالث الإعدادي (الذكاء الاصطناعي وبايثون)';
    bodyPages += `
      <section class="booklet-section">
        <div class="section-banner purple">
          <span>Unit 1 &amp; Unit 2 · Computational Thinking, AI &amp; Python</span>
          <span dir="rtl">منهج الثالث الإعدادي الحديث 2027 — التفكير الحاسوبي وبايثون</span>
        </div>
        ${PREP3_MINDMAP_SVG}
        ${renderLessonCards(PREP3_ICT_2027_SUMMARIES)}
      </section>
    `;
  }

  if (opts.packId === 'sec2_full') {
    titleEn = 'Sec 2 Baccalaureate (2026/2027) — Programming & AI Bilingual Revision Guide';
    titleAr = 'مذكرة المراجعة النهائية (ثنائية اللغة سطراً بسطر) — الثاني الثانوي بكالوريا';
    const sec2BilingualCardsHtml = SEC2_BILINGUAL_LESSON_SUMMARIES.map((lesson) => `
      <div class="lesson-card">
        <div class="lesson-head">
          <span>${escapeHtml(lesson.titleEn)} (${escapeHtml(lesson.pages)})</span>
          <span class="lesson-title-ar" dir="rtl">${escapeHtml(lesson.titleAr)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;">
          ${lesson.lines
            .map(
              (line) => `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;border-bottom:1px dashed #e2e8f0;padding-bottom:3px;">
              <div dir="ltr" style="font-size:10px;color:#0f172a;text-align:left;">• ${escapeHtml(line.en)}</div>
              <div dir="rtl" style="font-size:10px;color:#1e3a8a;text-align:right;font-weight:600;">• ${escapeHtml(line.ar)}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `).join('');
    bodyPages += `
      <section class="booklet-section">
        <div class="section-banner blue">
          <span>Units 1 – 4 Official Baccalaureate Bilingual Blueprint (14 Lessons)</span>
          <span dir="rtl">ملخص الوحدات الأربع (14 درساً) — إنجليزي + ترجمة عربية سطراً بسطر</span>
        </div>
        ${SEC2_MINDMAP_SVG}
        ${sec2BilingualCardsHtml}
      </section>
    `;
  }

  if (opts.packId === 'prep2_full') {
    titleEn = 'Prep 2 ICT — Smart Systems, Big Data, AI & Web Design (HTML/CSS)';
    titleAr = 'مذكرة المراجعة النهائية — الصف الثاني الإعدادي (الأنظمة الذكية والبيانات الضخمة وHTML/CSS)';
    bodyPages += `
      <section class="booklet-section">
        <div class="section-banner purple">
          <span>Unit 1 &amp; Unit 2 · Smart Systems, Cyber Threats, Big Data, UI/UX &amp; HTML/CSS (7 Lessons)</span>
          <span dir="rtl">ملخص الترم الأول الكامل (7 دروس) — الصف الثاني الإعدادي</span>
        </div>
        ${renderLessonCards(PREP2_ICT_TERM1_SUMMARIES)}
      </section>
    `;
  }

  if (opts.packId === 'sec1_full') {
    titleEn = 'Sec 1 (2026/2027) — Programming, Binary/Hex, Security & AI Revision Booklet';
    titleAr = 'مذكرة المراجعة النهائية — الصف الأول الثانوي (البرمجة والذكاء الاصطناعي)';
    bodyPages += `
      <section class="booklet-section">
        <div class="section-banner blue">
          <span>Unit 1 &amp; Unit 2 · Information Ethics, CIA Security, Binary/Hex, LLMs &amp; Python (12 Lessons)</span>
          <span dir="rtl">ملخص الترم الأول الكامل (12 درساً) — الصف الأول الثانوي</span>
        </div>
        ${renderLessonCards(SEC1_ICT_TERM1_SUMMARIES)}
      </section>
    `;
  }

  // Practice Questions Sheet + Answer Key Sheet
  const targetQuestions =
    opts.packId === 'prep1_full'
      ? PREP1_ICT_TERM1_BANK.slice(0, 16)
      : opts.packId === 'prep2_full'
      ? PREP2_ICT_TERM1_BANK.slice(0, 18)
      : opts.packId === 'grade5_full'
      ? GRADE5_ICT_BANK
      : opts.packId === 'grade6_full'
      ? GRADE6_ICT_BANK
      : opts.packId === 'prep3_full'
      ? PREP3_ICT_2027_BANK
      : opts.packId === 'sec1_full'
      ? SEC1_ICT_TERM1_BANK.slice(0, 18)
      : opts.packId === 'sec2_full'
      ? SEC2_BACCALAUREATE_BANK.filter((_, idx) => idx % 6 === 0).slice(0, 18)
      : opts.packId === 'grade4_u1'
      ? GRADE4_ICT_TERM1_BANK.filter((q) => q.unitNumber === 1).slice(0, 16)
      : opts.packId === 'grade4_u2'
      ? GRADE4_ICT_TERM1_BANK.filter((q) => q.unitNumber === 2).slice(0, 14)
      : GRADE4_ICT_TERM1_BANK.slice(0, 16);

  const practiceHtml = `
    <section class="booklet-section page-break">
      <div class="section-banner dark">
        <span>Practice Checkpoint Questions</span>
        <span dir="rtl">تدريبات تطبيقية شاملة للمذكرة</span>
      </div>
      <div class="questions-grid">
        ${targetQuestions
          .map(
            (q, i) => `
          <div class="q-item">
            <div class="q-line"><strong>Q${i + 1}.</strong> ${escapeHtml(q.questionText)}</div>
            ${
              q.options && q.options.length > 0
                ? `<div class="q-opts">${q.options.map((o, oi) => `<span>(${String.fromCharCode(97 + oi)}) ${escapeHtml(o)}</span>`).join('')}</div>`
                : '<div class="q-blank">Answer: ....................................................................................</div>'
            }
          </div>`
          )
          .join('')}
      </div>
    </section>
  `;

  const answerKeyHtml = opts.includeAnswerKey
    ? `
    <section class="booklet-section page-break">
      <div class="section-banner emerald">
        <span>Official Model Answer Key</span>
        <span dir="rtl">نموذج الإجابة المعتمد للمذكرة</span>
      </div>
      <div class="answers-list">
        ${targetQuestions
          .map(
            (q, i) => `
          <div class="ans-row">
            <span class="ans-num">Q${i + 1}:</span>
            <span class="ans-val">${escapeHtml(q.correctAnswer)}</span>
            <span class="ans-exp">— ${escapeHtml(q.explanation)}</span>
          </div>`
          )
          .join('')}
      </div>
    </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(titleEn)}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #0f172a; background: #ffffff; font-size: 11px; line-height: 1.45; }
    .header-bar { display: flex; align-items: center; justify-content: space-between; border: 2px solid #1e3a8a; border-radius: 12px; padding: 10px 14px; margin-bottom: 12px; background: #f8fafc; }
    .header-center { text-align: center; flex: 1; padding: 0 12px; }
    .header-center h1 { margin: 0; font-size: 16px; color: #1e3a8a; font-weight: 800; }
    .header-center h2 { margin: 2px 0 0; font-size: 13px; color: #334155; font-weight: 700; }
    .header-meta { margin-top: 4px; font-size: 10px; color: #475569; font-weight: 600; }
    .section-banner { display: flex; justify-content: space-between; align-items: center; padding: 7px 12px; border-radius: 8px; color: #fff; font-weight: 800; font-size: 12px; margin-bottom: 8px; }
    .section-banner.blue { background: #1d4ed8; }
    .section-banner.teal { background: #0f766e; }
    .section-banner.purple { background: #6d28d9; }
    .section-banner.dark { background: #1e293b; }
    .section-banner.emerald { background: #047857; }
    .lesson-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 7px 10px; margin-bottom: 7px; break-inside: avoid; background: #ffffff; }
    .lesson-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 5px; font-weight: 800; color: #0f172a; font-size: 11px; }
    .lesson-title-ar { color: #1e40af; }
    .lesson-cols { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 10px; }
    .lesson-cols ul { margin: 0; padding-inline-start: 16px; }
    .lesson-cols li { margin-bottom: 2px; font-size: 10px; }
    .comparison-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; margin-top: 8px; break-inside: avoid; }
    .comp-title { font-weight: 800; font-size: 11px; color: #1e3a8a; margin-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th, td { border: 1px solid #cbd5e1; padding: 4px 7px; text-align: left; }
    th { background: #eff6ff; color: #1e3a8a; font-weight: 700; }
    .page-break { page-break-before: always; break-before: page; }
    .questions-grid { display: grid; grid-template-columns: 1fr; gap: 6px; }
    .q-item { border: 1px solid #e2e8f0; border-radius: 7px; padding: 6px 9px; break-inside: avoid; }
    .q-line { font-size: 10.5px; margin-bottom: 3px; }
    .q-opts { display: flex; flex-wrap: wrap; gap: 14px; font-size: 10px; color: #334155; }
    .q-blank { font-size: 10px; color: #64748b; margin-top: 3px; }
    .answers-list { display: grid; grid-template-columns: 1fr; gap: 5px; }
    .ans-row { border-bottom: 1px dashed #cbd5e1; padding: 4px 0; font-size: 10px; break-inside: avoid; }
    .ans-num { font-weight: 800; color: #047857; margin-right: 6px; }
    .ans-val { font-weight: 700; color: #0f172a; }
    .ans-exp { color: #475569; margin-left: 4px; }
    .footer-sign { margin-top: 10px; border-top: 1px solid #cbd5e1; padding-top: 6px; display: flex; justify-content: space-between; font-size: 10px; color: #475569; }
  </style>
</head>
<body>
  <div class="header-bar">
    ${logoImg}
    <div class="header-center">
      <h1>${escapeHtml(titleEn)}</h1>
      <h2 dir="rtl">${escapeHtml(titleAr)}</h2>
      <div class="header-meta">${centerName} · إعداد: ${authorName} · العام الدراسي ${academicYear}</div>
    </div>
    ${logoImg}
  </div>
  ${bodyPages}
  ${practiceHtml}
  ${answerKeyHtml}
  <div class="footer-sign">
    <span>Prepared by ${authorName}</span>
    <span dir="rtl">${centerName} — بوابة المراجعة والتفوق</span>
  </div>
</body>
</html>`;
}

/**
 * Measures the real rendered A4 page count after browser layout (never guesses by character count).
 */
export function measureRenderedA4PageCount(htmlContent: string): Promise<number> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(1);
      return;
    }
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed';
    frame.style.top = '-99999px';
    frame.style.left = '-99999px';
    frame.style.width = '210mm';
    frame.style.height = '297mm';
    frame.style.border = 'none';
    frame.style.visibility = 'hidden';
    document.body.appendChild(frame);

    const cleanup = () => {
      if (frame.parentNode) frame.parentNode.removeChild(frame);
    };

    const doc = frame.contentWindow?.document;
    if (!doc) {
      cleanup();
      resolve(1);
      return;
    }

    doc.open();
    doc.write(htmlContent);
    doc.close();

    setTimeout(() => {
      try {
        const body = doc.body;
        const explicitPages = doc.querySelectorAll('.pg, .wb-page, .print-page');
        if (explicitPages.length > 0) {
          resolve(explicitPages.length);
          return;
        }
        // Standard A4 usable height (~277mm at 96dpi ≈ 1047px)
        const a4ContentHeightPx = 1047;
        const totalHeight = Math.max(body?.scrollHeight || 0, doc.documentElement?.scrollHeight || 0);
        const breaks = doc.querySelectorAll('.page-break').length;
        const computed = Math.max(1, Math.ceil(totalHeight / a4ContentHeightPx), breaks + 1);
        resolve(computed);
      } catch {
        resolve(1);
      } finally {
        cleanup();
      }
    }, 120);
  });
}

export function printHtmlAsA4Iframe(htmlContent: string, docTitle?: string) {
  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'fixed';
  printFrame.style.top = '-99999px';
  printFrame.style.left = '-99999px';
  printFrame.style.width = '210mm';
  printFrame.style.height = '297mm';
  printFrame.style.border = 'none';
  printFrame.style.visibility = 'hidden';
  document.body.appendChild(printFrame);

  const doc = printFrame.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(printFrame);
    return;
  }

  doc.open();
  doc.write(htmlContent);
  doc.close();
  if (docTitle && doc.title !== docTitle) {
    try {
      doc.title = docTitle;
    } catch {}
  }

  setTimeout(() => {
    try {
      printFrame.contentWindow?.focus();
      printFrame.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (printFrame.parentNode) {
          printFrame.parentNode.removeChild(printFrame);
        }
      }, 1500);
    }
  }, 350);
}

export interface StudentBookletProfile {
  packId: BookletPackId;
  gradeLabelAr: string;
  gradeLabelEn: string;
  bookletTitleAr: string;
  bookletMetaAr: string;
  examModel1LabelAr: string;
  examModel2LabelAr: string;
}

export function detectBookletPackForStudent(entity?: {
  grade?: string;
  stage?: string;
  schoolGrade?: string;
  courseName?: string;
  groupName?: string;
  code?: string;
} | null): StudentBookletProfile {
  const codeTrim = String(entity?.code || '').trim().toUpperCase();
  const txt = `${entity?.grade || ''} ${entity?.stage || ''} ${entity?.schoolGrade || ''} ${entity?.courseName || ''} ${entity?.groupName || ''} ${codeTrim}`
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

  // 1. Sec 2 Baccalaureate (Code prefix H)
  if (
    /\bs2\b|sec\s*2|الثاني\s*الثانوي|ثاني\s*ثانوي|تانيه\s*ثانوي|ثانيه\s*ثانوي|بكالوريا|baccalaureate/.test(txt) ||
    /^H\d+/.test(codeTrim)
  ) {
    return {
      packId: 'sec2_full',
      gradeLabelAr: 'الصف الثاني الثانوي (بكالوريا)',
      gradeLabelEn: 'Sec 2 Baccalaureate',
      bookletTitleAr: 'مذكرة المراجعة النهائية — الصف الثاني الثانوي (بكالوريا)',
      bookletMetaAr: '14 درساً · الوحدات 1–4 + أسئلة ونموذج إجابة',
      examModel1LabelAr: 'نموذج امتحان 1 — تانية ثانوي بكالوريا (16 سؤال)',
      examModel2LabelAr: 'نموذج امتحان 2 — تانية ثانوي بكالوريا (15 سؤال)'
    };
  }

  // 2. Sec 1 (Code prefix G)
  if (
    /\bs1\b|sec\s*1|الاول\s*الثانوي|اول\s*ثانوي|اولي\s*ثانوي|1\s*ثانوي/.test(txt) ||
    /^G\d+/.test(codeTrim)
  ) {
    return {
      packId: 'sec1_full',
      gradeLabelAr: 'الصف الأول الثانوي',
      gradeLabelEn: 'Sec 1 Programming & AI',
      bookletTitleAr: 'مذكرة المراجعة النهائية — الصف الأول الثانوي (البرمجة والذكاء الاصطناعي)',
      bookletMetaAr: '12 درساً · أمن المعلومات والنظام الثنائي وبايثون + نموذج إجابة',
      examModel1LabelAr: 'نموذج امتحان 1 — أولى ثانوي (16 سؤال)',
      examModel2LabelAr: 'نموذج امتحان 2 — أولى ثانوي (15 سؤال)'
    };
  }

  // 3. Prep 3 (Code prefix F)
  if (
    /\bp3\b|prep\s*3|\bg9\b|الثالث\s*الاعدادي|ثالث\s*اعدادي|تالته\s*اعدادي|ثالثه\s*اعدادي|3\s*اعدادي|3ع/.test(txt) ||
    /^F\d+/.test(codeTrim)
  ) {
    return {
      packId: 'prep3_full',
      gradeLabelAr: 'الصف الثالث الإعدادي',
      gradeLabelEn: 'Prep 3',
      bookletTitleAr: 'مذكرة المراجعة النهائية — الصف الثالث الإعدادي',
      bookletMetaAr: 'الذكاء الاصطناعي والخوارزميات وبايثون + نموذج إجابة',
      examModel1LabelAr: 'نموذج امتحان 1 — تالتة إعدادي (16 سؤال)',
      examModel2LabelAr: 'نموذج امتحان 2 — تالتة إعدادي (15 سؤال)'
    };
  }

  // 4. Prep 2 (Code prefix E — Sunday Exam Priority!)
  if (
    /\bp2\b|prep\s*2|\bg8\b|الثاني\s*الاعدادي|ثاني\s*اعدادي|تانيه\s*اعدادي|ثانيه\s*اعدادي|2\s*اعدادي|2ع/.test(txt) ||
    /^E\d+/.test(codeTrim)
  ) {
    return {
      packId: 'prep2_full',
      gradeLabelAr: 'الصف الثاني الإعدادي',
      gradeLabelEn: 'Prep 2 ICT & Web Design',
      bookletTitleAr: 'مذكرة المراجعة النهائية — الصف الثاني الإعدادي (الترم الأول كامل)',
      bookletMetaAr: '7 دروس كاملة · الأنظمة الذكية والبيانات الضخمة وHTML/CSS + نموذج إجابة',
      examModel1LabelAr: 'نموذج امتحان 1 — تانية إعدادي (16 سؤال · 4 أقسام)',
      examModel2LabelAr: 'نموذج امتحان 2 — تانية إعدادي (15 سؤال · 4 أقسام)'
    };
  }

  // 5. Prep 1 (Code prefix D — Saturday Exam Priority!)
  if (
    /\bp1\b|prep\s*1|\bg7\b|الاول\s*الاعدادي|اول\s*اعدادي|اولي\s*اعدادي|1\s*اعدادي|1ع/.test(txt) ||
    /^D\d+/.test(codeTrim)
  ) {
    return {
      packId: 'prep1_full',
      gradeLabelAr: 'الصف الأول الإعدادي',
      gradeLabelEn: 'Prep 1',
      bookletTitleAr: 'مذكرة المراجعة النهائية — الصف الأول الإعدادي (الترم الأول كامل)',
      bookletMetaAr: '10 دروس كاملة + خريطة ذهنية + أسئلة ونموذج إجابة',
      examModel1LabelAr: 'نموذج امتحان 1 — أولى إعدادي (16 سؤال · 4 أقسام)',
      examModel2LabelAr: 'نموذج امتحان 2 — أولى إعدادي (15 سؤال · 4 أقسام)'
    };
  }

  // 6. Grade 6 (Code prefix C)
  if (/ict\s*6|\bg6\b|grade\s*6|السادس|سادس|ساته|سادسه|6\s*ابتدائي/.test(txt) || /^C\d+/.test(codeTrim)) {
    return {
      packId: 'grade6_full',
      gradeLabelAr: 'الصف السادس الابتدائي',
      gradeLabelEn: 'Grade 6',
      bookletTitleAr: 'مذكرة المراجعة النهائية — الصف السادس الابتدائي (الترم الأول كامل)',
      bookletMetaAr: 'الشبكات والذكاء الاصطناعي ووسوم HTML + نموذج إجابة',
      examModel1LabelAr: 'نموذج امتحان 1 — الصف السادس (16 سؤال · 4 أقسام)',
      examModel2LabelAr: 'نموذج امتحان 2 — الصف السادس (15 سؤال · 4 أقسام)'
    };
  }

  // 7. Grade 5 (Code prefix B)
  if (/ict\s*5|\bg5\b|grade\s*5|الخامس|خامس|خامسه|5\s*ابتدائي/.test(txt) || /^B\d+/.test(codeTrim)) {
    return {
      packId: 'grade5_full',
      gradeLabelAr: 'الصف الخامس الابتدائي',
      gradeLabelEn: 'Grade 5',
      bookletTitleAr: 'مذكرة المراجعة النهائية — الصف الخامس الابتدائي (الترم الأول كامل)',
      bookletMetaAr: 'الشبكات ووحدات القياس والأمان الرقمي + نموذج إجابة',
      examModel1LabelAr: 'نموذج امتحان 1 — الصف الخامس (16 سؤال · 4 أقسام)',
      examModel2LabelAr: 'نموذج امتحان 2 — الصف الخامس (15 سؤال · 4 أقسام)'
    };
  }

  return {
    packId: 'grade4_full',
    gradeLabelAr: 'الصف الرابع الابتدائي',
    gradeLabelEn: 'Grade 4',
    bookletTitleAr: 'مذكرة المراجعة النهائية — الصف الرابع الابتدائي (الترم الأول كامل)',
    bookletMetaAr: 'الوحدتان 1 و 2 + خرائط ذهنية + أسئلة ونموذج إجابة',
    examModel1LabelAr: 'نموذج امتحان 1 — الصف الرابع (16 سؤال · 4 أقسام)',
    examModel2LabelAr: 'نموذج امتحان 2 — الصف الرابع (15 سؤال · 4 أقسام)'
  };
}

export function buildGradeMatchedPaperExamHtml(opts: {
  packId: BookletPackId;
  model: 'model1' | 'model2';
  studentName?: string;
  includeAnswerKey?: boolean;
  centerName?: string;
  authorName?: string;
  logoUrl?: string;
}): string {
  const bank: Array<{
    questionText: string;
    questionType?: string;
    options?: string[];
    correctAnswer: string;
    explanation?: string;
  }> =
    opts.packId === 'prep1_full'
      ? PREP1_ICT_TERM1_BANK
      : opts.packId === 'grade5_full'
      ? GRADE5_ICT_BANK
      : opts.packId === 'grade6_full'
      ? GRADE6_ICT_BANK
      : opts.packId === 'prep3_full'
      ? PREP3_ICT_2027_BANK
      : opts.packId === 'sec2_full'
      ? SEC2_BACCALAUREATE_BANK
      : GRADE4_ICT_TERM1_BANK;

  const gradeTitleEn =
    opts.packId === 'prep1_full'
      ? 'Prep 1 (ICT)'
      : opts.packId === 'grade5_full'
      ? 'Grade 5 (ICT)'
      : opts.packId === 'grade6_full'
      ? 'Grade 6 (ICT)'
      : opts.packId === 'prep3_full'
      ? 'Prep 3 (ICT & Python)'
      : opts.packId === 'sec2_full'
      ? 'Sec 2 Baccalaureate (Programming & AI)'
      : 'Grade 4 (ICT)';

  const gradeTitleAr =
    opts.packId === 'prep1_full'
      ? 'الصف الأول الإعدادي'
      : opts.packId === 'grade5_full'
      ? 'الصف الخامس الابتدائي'
      : opts.packId === 'grade6_full'
      ? 'الصف السادس الابتدائي'
      : opts.packId === 'prep3_full'
      ? 'الصف الثالث الإعدادي'
      : opts.packId === 'sec2_full'
      ? 'الصف الثاني الثانوي (بكالوريا)'
      : 'الصف الرابع الابتدائي';

  const count = opts.model === 'model1' ? 16 : 15;
  const shifted = opts.model === 'model2' && bank.length > count ? [...bank.slice(Math.floor(bank.length / 3)), ...bank.slice(0, Math.floor(bank.length / 3))] : bank;
  const picked = shifted.slice(0, Math.min(count, shifted.length));

  const fillQs = picked.filter((q) => q.questionType === 'fill_blanks');
  const tfQs = picked.filter((q) => q.questionType === 'true_false');
  const mcqQs = picked.filter((q) => q.questionType === 'mcq');
  const shortQs = picked.filter((q) => q.questionType === 'short_answer' || (!q.questionType && !q.options?.length));

  const centerName = escapeHtml(opts.centerName || 'مركز النجاح للتدريب والاستشارات');
  const authorName = escapeHtml(opts.authorName || 'د. محمد رمضان بخيت');
  const studentLine = opts.studentName ? escapeHtml(opts.studentName) : '........................................';
  const modelTitle = opts.model === 'model1' ? 'Model (1) — Term 1 Exam' : 'Model (2) — Term 1 Exam';
  const logoImg = opts.logoUrl
    ? `<img src="${escapeHtml(opts.logoUrl)}" alt="Logo" style="height:44px;width:44px;object-fit:contain;" />`
    : `<div style="height:42px;width:42px;border-radius:10px;background:#1e3a8a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:15px;">N</div>`;

  const renderSection = (title: string, items: typeof picked, startNum: number, kind: 'fill' | 'tf' | 'mcq' | 'short') => {
    if (items.length === 0) return '';
    return `
      <div class="exam-sec">
        <div class="sec-head">${escapeHtml(title)}</div>
        ${kind === 'fill' ? `<div class="word-bank"><strong>Word Bank:</strong> ${items.map((x) => `<span class="wb-chip">${escapeHtml(x.correctAnswer)}</span>`).join(' ')}</div>` : ''}
        ${items
          .map((q, idx) => {
            const num = startNum + idx;
            const optsHtml =
              kind === 'tf'
                ? `<span class="tf-box">( &nbsp; True &nbsp; / &nbsp; False &nbsp; )</span>`
                : kind === 'mcq' && Array.isArray(q.options) && q.options.length > 0
                ? `<div class="mcq-grid">${q.options.map((o, oi) => `<span>${String.fromCharCode(65 + oi)}) ${escapeHtml(o)}</span>`).join('')}</div>`
                : kind === 'short'
                ? `<div class="ans-line">Answer: ............................................................................................................</div>`
                : '';
            return `<div class="ex-q"><strong>${num}.</strong> ${escapeHtml(q.questionText)} ${optsHtml}</div>`;
          })
          .join('')}
      </div>
    `;
  };

  let curNum = 1;
  const sFill = renderSection('Section A: Complete the following using the Word Bank', fillQs, curNum, 'fill');
  curNum += fillQs.length;
  const sTf = renderSection('Section B: Put (True) or (False)', tfQs, curNum, 'tf');
  curNum += tfQs.length;
  const sMcq = renderSection('Section C: Choose the correct answer', mcqQs, curNum, 'mcq');
  curNum += mcqQs.length;
  const sShort = renderSection('Section D: Answer the following questions', shortQs, curNum, 'short');

  const answerKeyHtml = opts.includeAnswerKey
    ? `
    <div style="page-break-before:always;break-before:page;padding-top:8px;">
      <div class="sec-head" style="background:#047857;">Model Answer Key — نموذج الإجابة المعتمد (${escapeHtml(gradeTitleAr)})</div>
      ${picked
        .map(
          (q, idx) => `
        <div class="ak-row">
          <strong>${idx + 1}.</strong> <span style="color:#047857;font-weight:800;">${escapeHtml(q.correctAnswer)}</span>
          ${q.explanation ? `<span style="color:#475569;"> — ${escapeHtml(q.explanation)}</span>` : ''}
        </div>`
        )
        .join('')}
    </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(gradeTitleEn)} — ${escapeHtml(modelTitle)}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #0f172a; font-size: 11px; line-height: 1.5; }
    .hdr { display: flex; align-items: center; justify-content: space-between; border: 2px solid #1e3a8a; border-radius: 10px; padding: 8px 12px; background: #f8fafc; margin-bottom: 10px; }
    .hdr-mid { text-align: center; flex: 1; padding: 0 10px; }
    .hdr-mid h1 { margin: 0; font-size: 15px; color: #1e3a8a; }
    .hdr-mid p { margin: 2px 0 0; font-size: 11px; color: #334155; font-weight: 700; }
    .meta-strip { display: flex; justify-content: space-between; gap: 12px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 10px; margin-bottom: 10px; font-weight: 700; background: #fff; }
    .exam-sec { margin-bottom: 10px; }
    .sec-head { background: #1e3a8a; color: #fff; padding: 5px 10px; border-radius: 6px; font-weight: 800; font-size: 11.5px; margin-bottom: 6px; }
    .word-bank { border: 1.5px dashed #2563eb; background: #eff6ff; padding: 6px 10px; border-radius: 8px; margin-bottom: 7px; font-size: 10.5px; }
    .wb-chip { display: inline-block; background: #fff; border: 1px solid #93c5fd; padding: 1px 7px; border-radius: 5px; margin: 2px 4px 2px 0; font-weight: 700; color: #1e3a8a; }
    .ex-q { border-bottom: 1px solid #e2e8f0; padding: 5px 4px; break-inside: avoid; }
    .tf-box { float: right; font-weight: 700; color: #334155; }
    .mcq-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 3px 16px; margin-top: 3px; padding-left: 14px; color: #1e293b; }
    .ans-line { margin-top: 5px; color: #64748b; padding-left: 14px; }
    .ak-row { border-bottom: 1px dashed #cbd5e1; padding: 4px 2px; font-size: 10.5px; break-inside: avoid; }
    .ftr { margin-top: 10px; border-top: 1px solid #cbd5e1; padding-top: 5px; display: flex; justify-content: space-between; font-size: 10px; color: #475569; }
  </style>
</head>
<body>
  <div class="hdr">
    ${logoImg}
    <div class="hdr-mid">
      <h1>${escapeHtml(gradeTitleEn)} — ${escapeHtml(modelTitle)}</h1>
      <p dir="rtl">${centerName} · امتحان تدريبي موحد — ${escapeHtml(gradeTitleAr)} (الترم الأول)</p>
    </div>
    ${logoImg}
  </div>
  <div class="meta-strip">
    <span>Name: ${studentLine}</span>
    <span>Grade: ${escapeHtml(gradeTitleEn)}</span>
    <span>Score: ______ / ${picked.length}</span>
  </div>
  ${sFill}
  ${sTf}
  ${sMcq}
  ${sShort}
  <div class="ftr">
    <span>Prepared by ${authorName}</span>
    <span dir="rtl">${centerName} — بالتوفيق والتفوق</span>
  </div>
  ${answerKeyHtml}
</body>
</html>`;
}

