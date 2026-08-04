import {
  AlignmentType,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  PageNumber,
  Table,
  TableCell,
  TableRow,
  TableOfContents,
  TextRun,
  WidthType,
} from 'docx'
import { readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const docs = join(process.cwd(), 'docs')
const shots = join(docs, 'user-manual', 'screenshots')
const output = join(
  docs,
  'Smart_Hospital_Monitoring_System_Complete_User_Manual.docx',
)
const imageNames = (await readdir(shots))
  .filter((name) => name.endsWith('.png'))
  .sort()
const accent = '1768C5'

function pngDimensions(data) {
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
}

const title = (text, level = HeadingLevel.HEADING_1) =>
  new Paragraph({
    text,
    heading: level,
    spacing: { before: 240, after: 100 },
  })
const body = (text) =>
  new Paragraph({ text, spacing: { after: 100 }, style: 'Normal' })
const note = (label, text) =>
  new Paragraph({
    shading: { fill: 'EAF4FF' },
    border: { left: { color: accent, size: 12, style: 'single' } },
    children: [
      new TextRun({ text: `${label}: `, bold: true, color: accent }),
      new TextRun(text),
    ],
    spacing: { before: 80, after: 120 },
  })

const sections = [
  [
    '1. Introduction',
    'This guide explains the Smart Hospital Monitoring System, a local educational demonstration platform for synthetic monitoring workflows. It is not a clinical device, medical record system, or clinical decision-support product.',
  ],
  [
    '2. System Architecture Overview',
    'The React frontend communicates with Firebase Authentication, Firestore, and Cloud Functions through the local Firebase Emulator Suite. Reports are created by trusted server functions and PDF files are downloaded without persistent browser storage.',
  ],
  [
    '3. User Roles',
    'Administrator, Doctor, and Nurse accounts receive role-aware workspaces. Administrators manage users and may receive operational user totals; Doctors and Nurses do not receive those metrics.',
  ],
  [
    '4. System Requirements',
    'Use Windows 11, Node.js 22, npm 10, Java JDK 17, Git, the project-local Firebase CLI, and a modern browser.',
  ],
  [
    '5. Project Setup',
    "Open PowerShell, run Set-Location 'G:\\Smart-Hospital-Monitoring-System', then run npm.cmd run install:all when dependencies are missing and npm.cmd run validate:env.",
  ],
  [
    '6. Starting the Project',
    'Terminal 1: npm.cmd run emulators. Terminal 2: npm.cmd run dev:frontend. Open http://localhost:5173. Emulator UI is http://localhost:4000; Functions, Firestore, Authentication, and Storage use ports 5001, 8080, 9099, and 9199.',
  ],
  [
    '7. Stopping the Project',
    'Press Ctrl+C in each terminal. Confirm the expected local ports are free before the next run.',
  ],
  [
    '8. Authentication',
    'Open the login page and use only seeded synthetic local accounts. The password visibility control improves entry accuracy. Sign out from the compact top-right action. Never use real credentials.',
  ],
  [
    '9. Application Layout',
    'The application has a role-aware sidebar, compact top bar, local synthetic-data badge, skip link, responsive mobile drawer, and visible keyboard focus.',
  ],
  [
    '10. Dashboard',
    'Choose a monitoring range and refresh bounded synthetic summary data. KPI cards, distributions, contextual alert information, and administrator-only totals are presentation aids, not clinical guidance.',
  ],
  [
    '11. Patient Management',
    'Search and filter synthetic records, add or edit only when your role permits it, review the synthetic patient context, and use archive or restore actions with care.',
  ],
  [
    '12. Vital Signs',
    'Select a synthetic patient, filter history, review the latest reading, record a manual synthetic reading when permitted, and void a reading only when authorized.',
  ],
  [
    '13. Alerts',
    'Use status, severity, and rule filters. Acknowledge alerts when permitted; Administrators and Doctors may resolve them with an optional safe resolution note.',
  ],
  [
    '14. Simulation',
    'Choose a synthetic scenario and patient, then start controlled simulation ticks. Generated readings and alerts remain synthetic demonstration content.',
  ],
  [
    '15. Reports',
    'Select a server-authorized report, apply its accepted filters, explicitly preview, then generate a PDF. Truncation notices indicate bounded results. Generated filenames are safe and role restrictions are enforced server-side.',
  ],
  [
    '16. User Management',
    'Administrators can list users, create synthetic accounts, change roles, and activate or deactivate accounts. Last-administrator protections remain enforced by trusted services.',
  ],
  [
    '17. Settings and System Status',
    'Settings are local placeholders. System Status shows safe emulator health information and never exposes secrets.',
  ],
  [
    '18. Notifications and Feedback',
    'Toast notifications confirm safe actions such as PDF download. Inline messages explain loading, empty, warning, and retry states near the affected feature.',
  ],
  [
    '19. Mobile and Tablet Usage',
    'Use the menu button to open the responsive navigation drawer. Tables remain contained and important actions stay reachable on touch devices.',
  ],
  [
    '20. Troubleshooting',
    'If port 8080 is occupied, identify the known local listener with Get-NetTCPConnection and stop only that process. For emulator startup, Java, dependency, authentication, blank frontend, PDF, or PowerShell issues, follow docs/LOCAL_DEVELOPMENT_GUIDE.md.',
  ],
  [
    '21. Security and Data Safety',
    'Use synthetic data only. Do not connect a real Firebase project, deploy, store PDFs/Base64 in browser storage, or use the application for real clinical decisions.',
  ],
  [
    '22. Daily Startup Quick Guide',
    'Start emulators, start Vite, open the local frontend, seed synthetic accounts when needed, and stop both terminals when finished.',
  ],
  [
    '23. Keyboard and Accessibility Guide',
    'Use Tab, Shift+Tab, Enter, Space, and Escape. Focus rings are visible; the mobile drawer closes with Escape; reduced motion is respected.',
  ],
  [
    '24. FAQ',
    'Common questions: use only local accounts; empty records are expected until synthetic records are created; report availability depends on active claims and emulator health; PDF download is explicit.',
  ],
  [
    '25. Conclusion',
    'The system demonstrates secure role-aware hospital monitoring workflows with a premium local user interface and no real patient data.',
  ],
]

const children = [
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 1800, after: 180 },
    children: [
      new TextRun({
        text: 'Smart Hospital Monitoring System',
        bold: true,
        size: 36,
        color: accent,
      }),
    ],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [
      new TextRun({
        text: 'Complete User Manual and System Operation Guide',
        size: 24,
      }),
    ],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 500 },
    text: 'Version: Corrective Phase 11 | Date: 26 July 2026 | Prepared by: Smart Hospital Monitoring Team',
  }),
  note(
    'Synthetic-data statement',
    'This manual and all figures use local synthetic demonstration data only. The system is not for patient care or clinical decision-making.',
  ),
  title('Table of Contents'),
  new TableOfContents('Contents', {
    hyperlink: true,
    headingStyleRange: '1-3',
  }),
  body(
    'Word users can update the Table of Contents field after opening this document. Sections are structured with heading levels for automatic navigation and TOC generation.',
  ),
  ...sections.flatMap(([heading, text]) => [
    title(heading),
    body(text),
    note(
      'Note',
      'Use only the controls permitted by your active role. Messages and results remain synthetic and non-clinical.',
    ),
  ]),
  title('26. Appendix'),
  body(
    'Local URLs: frontend http://localhost:5173; Emulator UI http://localhost:4000; Functions 5001; Firestore 8080; Authentication 9099; Storage 9199.',
  ),
  title('Role Permission Matrix', HeadingLevel.HEADING_2),
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      ['Capability', 'Administrator', 'Doctor', 'Nurse'],
      ['Dashboard / patients / vitals / alerts / reports', 'Yes', 'Yes', 'Yes'],
      ['Simulation controls', 'Yes', 'View only', 'Yes'],
      ['User management', 'Yes', 'No', 'No'],
      ['Operational user metrics', 'Yes', 'No', 'No'],
    ].map(
      (row) =>
        new TableRow({
          children: row.map(
            (value) => new TableCell({ children: [body(value)] }),
          ),
        }),
    ),
  }),
  title('Screenshot Index', HeadingLevel.HEADING_2),
]

let figure = 1
for (const name of imageNames) {
  const data = await readFile(join(shots, name))
  const dimensions = pngDimensions(data)
  const scale = Math.min(560 / dimensions.width, 500 / dimensions.height)
  children.push(
    new Paragraph({
      children: [
        new ImageRun({
          data,
          type: 'png',
          transformation: {
            width: Math.round(dimensions.width * scale),
            height: Math.round(dimensions.height * scale),
          },
        }),
      ],
    }),
  )
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `Figure ${figure++}. ${name.replace(/[-_]/g, ' ').replace('.png', '')}`,
          italics: true,
        }),
      ],
    }),
  )
}

const document = new Document({
  sections: [
    {
      properties: {},
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              text: 'Smart Hospital Monitoring System | Complete User Manual',
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun('Synthetic demonstration manual | Page '),
                new TextRun({ children: [PageNumber.CURRENT] }),
              ],
            }),
          ],
        }),
      },
      children,
    },
  ],
  styles: { default: { document: { run: { font: 'Inter', size: 22 } } } },
})
await writeFile(output, await Packer.toBuffer(document))
const outputStats = await stat(output)
console.log(
  JSON.stringify({
    output,
    screenshots: imageNames.length,
    bytes: outputStats.size,
  }),
)
