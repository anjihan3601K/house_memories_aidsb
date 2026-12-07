import fs from 'node:fs/promises';
import path from 'node:path';

const CLASSMATES = [
  { regNo: '23B91A5473', name: 'Javvadi Satya Siva Durga Pavan' },
  { regNo: '23B91A5474', name: 'Jayavarapu Likhitha Swapna' },
  { regNo: '23B91A5475', name: 'Jonnalagadda Jai Sree Renuka' },
  { regNo: '23B91A5476', name: 'Joudula Rishitha Raj' },
  { regNo: '23B91A5477', name: 'Kadime Dileep' },
  { regNo: '23B91A5478', name: 'Kalapala Jessi' },
  { regNo: '23B91A5479', name: 'Kaligotla H V S Karthikeya' },
  { regNo: '23B91A5480', name: 'Kalluri Dwigun Phanindra' },
  { regNo: '23B91A5481', name: 'Kambham Varshitha' },
  { regNo: '23B91A5482', name: 'Kanamarlapudi V Siva Naga Sai Anjani Kumar' },
  { regNo: '23B91A5483', name: 'Kanduri Sai Krishna Teja' },
  { regNo: '23B91A5484', name: 'Kavuru Kesava Kumar' },
  { regNo: '23B91A5485', name: 'Kedarisetty Chandini' },
  { regNo: '23B91A5486', name: 'Kodamanchili Bhanu Jahnavi' },
  { regNo: '23B91A5487', name: 'Kodi Prabhu Kumar' },
  { regNo: '23B91A5488', name: 'Kollati Bhaskara Sri Karthikeya' },
  { regNo: '23B91A5489', name: 'Kommi Dhanush Kumar' },
  { regNo: '23B91A5490', name: 'Kona Rushitha' },
  { regNo: '23B91A5491', name: 'Konala Anudeep' },
  { regNo: '23B91A5492', name: 'Korupolu Sneha Madhuri' },
  { regNo: '23B91A5493', name: 'Kosana Tanuja' },
  { regNo: '23B91A5494', name: 'Kote Rana Deep' },
  { regNo: '23B91A5495', name: 'Kuntam Keerthisri' },
  { regNo: '23B91A5496', name: 'Kunuku Girisha Prathima' },
  { regNo: '23B91A5498', name: 'Madala Meghana' },
  { regNo: '23B91A5499', name: 'Maddirala Ajith Kumar' },
  { regNo: '23B91A54A0', name: 'Madineni Hanumantha Rao' },
  { regNo: '23B91A54A1', name: 'Mallipudi Hema' },
  { regNo: '23B91A54A2', name: 'Mandadapu Lokesh' },
  { regNo: '23B91A54A3', name: 'Marrapu Yaswanth' },
  { regNo: '23B91A54A4', name: 'Martha Venkata Harish' },
  { regNo: '23B91A54A5', name: 'Mathangi Harshavardhan' },
  { regNo: '23B91A54A6', name: 'Medam Pavan Kumar Reddy' },
  { regNo: '23B91A54A7', name: 'Medicharla Adi V Narasimha Sai Krishna' },
  { regNo: '23B91A54A8', name: 'Merajyoth Sevalal Naik' },
  { regNo: '23B91A54A9', name: 'Midde Nava Deepika Lakshmi' },
  { regNo: '23B91A54B0', name: 'Modalavalasa Sai Kumar' },
  { regNo: '23B91A54B1', name: 'Mohammad Habibunnisa' },
  { regNo: '23B91A54B2', name: 'Mohammed Ameen Ul Hasan' },
  { regNo: '23B91A54B3', name: 'Mullapudi Sai Nikhil' },
  { regNo: '23B91A54B4', name: 'Murahari Phanendra Venkata Manikanta' },
  { regNo: '23B91A54B5', name: 'Mylabathula Chiranjeevi Raju' },
  { regNo: '23B91A54B6', name: 'Nadakuditi Mahitha' },
  { regNo: '23B91A54B7', name: 'Nadapana Mohana Sravya' },
  { regNo: '23B91A54B8', name: 'Nageru Sai Baba' },
  { regNo: '23B91A54B9', name: 'Nagidi Lokesh' },
  { regNo: '23B91A54C0', name: 'Nagireddy Leela Purna Sai Lakshmi Bhargavi' },
  { regNo: '23B91A54C1', name: 'Nethi Sai Satya Satwik' },
  { regNo: '23B91A54C2', name: 'Nimmala Chinmayi Durga Kasturi' },
  { regNo: '23B91A54C3', name: 'Obulapuram Sai' },
  { regNo: '23B91A54C4', name: 'Padala Veera Babu' },
  { regNo: '23B91A54C5', name: 'Paidi Kumar Sai' },
  { regNo: '23B91A54C6', name: 'Pakalapati Keerthi Aishwarya' },
  { regNo: '23B91A54C7', name: 'Palaparthi Shanmuka Pavan S S B P Raju' },
  { regNo: '23B91A54C8', name: 'Palaparthi Vamsikrishna' },
  { regNo: '23B91A54C9', name: 'Pandi Surya Kumara Swamy' },
  { regNo: '23B91A54D0', name: 'Pasam Venkata Brahmendra' },
  { regNo: '23B91A54D1', name: 'Pasumarthi Bhavya Sree' },
  { regNo: '23B91A54D2', name: 'Patapalla Thoran Mani Sangeeth' },
  { regNo: '23B91A54D3', name: 'Peela Yesaswi Sushma' },
  { regNo: '23B91A54D4', name: 'Penmetsa Satya Sai Nagendra Pavan Teja' },
  { regNo: '23B91A54D5', name: 'Perni Balaji' },
  { regNo: '23B91A54D6', name: 'Pilli Manoj Sai' },
  { regNo: '23B91A54D7', name: 'Pittu Kalyan Kumar' },
  { regNo: '23B91A54D8', name: 'Pothanaboyena Pavan' },
  { regNo: '23B91A54D9', name: 'Potupireddy Rohith Kumar' },
  { regNo: '23B91A54E0', name: 'Pudi S V V Pradeep' },
  { regNo: '23B91A54E1', name: 'Pudindi Sruthi' },
  { regNo: '23B91A54E2', name: 'Puppala Venkata Subbarao Sai Karthikeya' },
  { regNo: '23B91A54E3', name: 'Pushpala Kavya Varshitha' },
  { regNo: '23B91A54E4', name: 'Rachuri Kowshik Sri Abhnaw' },
];

const BATCHES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const BG_COLORS = ['#ffd93b', '#3ed48c', '#ff86b8', '#8fb8ff', '#ff8a3d', '#c8b6ff', '#a8e6cf'];

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function splitNameLines(name) {
  const words = name.trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= 18) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function makeNameRegCardSvg(name, regNo, idx) {
  const bg = BG_COLORS[idx % BG_COLORS.length];
  const lines = splitNameLines(name);
  const startY = lines.length === 1 ? 140 : lines.length === 2 ? 126 : 112;

  const textSpans = lines
    .map(
      (line, i) =>
        `<text x="120" y="${startY + i * 24}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="16" fill="#0e0e2c">${escapeXml(line)}</text>`,
    )
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300">
  <rect width="240" height="300" fill="${bg}"/>
  <rect x="14" y="14" width="212" height="272" rx="18" fill="#fff8ec" stroke="#0e0e2c" stroke-width="5"/>
  <circle cx="120" cy="58" r="22" fill="${bg}" stroke="#0e0e2c" stroke-width="4"/>
  <path d="M108 62 Q120 71 132 62" fill="none" stroke="#0e0e2c" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="112" cy="53" r="2.8" fill="#0e0e2c"/>
  <circle cx="128" cy="53" r="2.8" fill="#0e0e2c"/>
  ${textSpans}
  <rect x="34" y="218" width="172" height="36" rx="12" fill="${bg}" stroke="#0e0e2c" stroke-width="4"/>
  <text x="120" y="242" text-anchor="middle" font-family="monospace" font-weight="800" font-size="15" fill="#0e0e2c">${escapeXml(regNo)}</text>
</svg>`;
}

async function clearDirectory(dir) {
  await fs.mkdir(dir, { recursive: true });
  const existing = await fs.readdir(dir);
  for (const file of existing) {
    if (file.endsWith('.svg')) {
      await fs.unlink(path.join(dir, file));
    }
  }
}

async function run() {
  const thumbDir = path.resolve('public/photos/members/thumbnails');
  const fullDir = path.resolve('public/photos/members/full');
  await clearDirectory(thumbDir);
  await clearDirectory(fullDir);

  const members = [];
  for (let i = 0; i < CLASSMATES.length; i++) {
    const { regNo, name } = CLASSMATES[i];
    const batch = BATCHES[Math.floor((i * 7) / CLASSMATES.length)];
    const svg = makeNameRegCardSvg(name, regNo, i);

    await fs.writeFile(path.join(thumbDir, `${regNo}.svg`), svg, 'utf8');
    await fs.writeFile(path.join(fullDir, `${regNo}.svg`), svg, 'utf8');

    members.push({
      regNo,
      name,
      batch,
      photo: {
        thumbnail: `/photos/members/thumbnails/${regNo}.svg`,
        full: `/photos/members/full/${regNo}.svg`,
      },
    });
  }

  await fs.writeFile(
    path.resolve('src/data/members.ts'),
    `import type { Member } from '@/types';\n\nexport const MEMBERS: Member[] = ${JSON.stringify(members, null, 2)};\n`,
    'utf8',
  );

  // Keep CRs empty until actual CR names & photos are provided
  await fs.writeFile(
    path.resolve('src/data/crs.ts'),
    `import type { ClassRepresentative } from '@/types';\n\nexport const CLASS_REPRESENTATIVES: ClassRepresentative[] = [];\n`,
    'utf8',
  );

  console.log(`Imported ${members.length} classmates (23B91A5473 to 23B91A54E4, excluding 23B91A5497 not present in PDF).`);
}

run();
