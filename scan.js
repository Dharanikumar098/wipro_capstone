import fs from 'fs';
import path from 'path';

const srcDir = './src';

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      walkDir(dirPath, callback);
    } else {
      callback(dirPath);
    }
  });
}

const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{27BF}]|[\u{1F1E9}-\u{1F1F4}]|[\u{1F900}-\u{1F9FF}]|[\u{1F300}-\u{1F5FF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;

const filesReport = [];

walkDir(srcDir, (filePath) => {
  if (!filePath.endsWith('.jsx')) return;
  const content = fs.readFileSync(filePath, 'utf-8');
  const reports = [];

  // Check for lucide-react import
  if (content.includes('lucide-react')) {
    reports.push('Contains lucide-react import');
  }

  // Check for inline svg (case insensitive, but looking for tags)
  if (content.includes('<svg') && !filePath.includes('Leaflet') && !content.includes('Recharts')) {
    reports.push('Contains inline <svg> icon');
  }

  // Check for emojis
  const matches = content.match(emojiRegex);
  if (matches) {
    // Exclude common code characters or double check if they are emojis
    const uniqueEmojis = [...new Set(matches)];
    if (uniqueEmojis.length > 0) {
      reports.push(`Contains emojis: ${uniqueEmojis.join(', ')}`);
    }
  }

  if (reports.length > 0) {
    filesReport.push({ filePath, reports });
  }
});

console.log('--- SCAN RESULTS ---');
filesReport.forEach(r => {
  console.log(`\nFile: ${r.filePath}`);
  r.reports.forEach(rep => console.log(`  - ${rep}`));
});
console.log('--- END OF SCAN ---');
