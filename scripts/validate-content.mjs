import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {basename, dirname, extname, isAbsolute, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docsRoot = join(projectRoot, 'docs', 'published');
const staticRoot = join(projectRoot, 'static');
const requiredFields = ['title', 'description', 'draft'];
const ambiguousImageName = /^(?:pasted image|image(?: \(\d+\))?|img-\d{4}|截圖|螢幕快照)/i;
const imageExtensions = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp']);

const errors = [];
const warnings = [];

function walkMarkdownFiles(directory) {
  return readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return walkMarkdownFiles(path);
    return entry.isFile() && ['.md', '.mdx'].includes(extname(entry.name))
      ? [path]
      : [];
  });
}

function report(collection, file, line, message) {
  collection.push(`${relative(projectRoot, file)}:${line} ${message}`);
}

function parseFrontMatter(file, source) {
  const lines = source.split(/\r?\n/);
  if (lines[0] !== '---') {
    report(errors, file, 1, '檔案第一行必須是 frontmatter 開頭 `---`。');
    return {body: source, bodyStartLine: 1};
  }

  const endIndex = lines.findIndex((line, index) => index > 0 && line === '---');
  if (endIndex === -1) {
    report(errors, file, 1, '找不到 frontmatter 結尾 `---`。');
    return {body: '', bodyStartLine: lines.length};
  }

  const fields = new Map();
  for (let index = 1; index < endIndex; index += 1) {
    const match = lines[index].match(/^([A-Za-z_][\w-]*):(?:\s*(.*))?$/);
    if (!match) continue;
    const [, key, rawValue = ''] = match;
    if (fields.has(key)) {
      report(errors, file, index + 1, `frontmatter 欄位 \`${key}\` 重複。`);
    }
    fields.set(key, {value: rawValue.trim(), line: index + 1});
  }

  for (const field of requiredFields) {
    const entry = fields.get(field);
    if (!entry) {
      report(errors, file, 1, `frontmatter 缺少必要欄位 \`${field}\`。`);
    } else if (!entry.value) {
      report(errors, file, entry.line, `frontmatter 欄位 \`${field}\` 不可為空。`);
    }
  }

  const draft = fields.get('draft');
  if (draft && !/^(?:true|false)$/.test(draft.value)) {
    report(errors, file, draft.line, '`draft` 必須是 boolean：`true` 或 `false`。');
  }

  if (lines[endIndex + 1] !== '') {
    report(errors, file, endIndex + 2, 'frontmatter 結束後必須保留一個空行。');
  }

  return {
    body: lines.slice(endIndex + 1).join('\n'),
    bodyStartLine: endIndex + 2,
  };
}

function stripFencedCode(body) {
  let fence;
  return body
    .split('\n')
    .map((line) => {
      const match = line.match(/^\s*(```+|~~~+)/);
      if (match) {
        if (!fence) fence = match[1][0];
        else if (match[1][0] === fence) fence = undefined;
        return '';
      }
      return fence ? '' : line;
    })
    .join('\n');
}

function lineAt(source, index, offset) {
  return offset + source.slice(0, index).split('\n').length - 1;
}

function resolveLocalImage(file, target) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(target)) return undefined;

  let decodedTarget;
  try {
    decodedTarget = decodeURIComponent(target.split(/[?#]/, 1)[0]);
  } catch {
    return {error: `圖片路徑無法解析：\`${target}\`。`};
  }

  const imagePath = decodedTarget.startsWith('/')
    ? resolve(staticRoot, `.${decodedTarget}`)
    : resolve(dirname(file), decodedTarget);
  const relativePath = relative(projectRoot, imagePath);

  if (isAbsolute(relativePath) || relativePath.startsWith('..')) {
    return {error: `圖片路徑超出 repository：\`${target}\`。`};
  }
  return {imagePath, relativePath};
}

function validateImage(file, body, bodyStartLine, match, alt, target) {
  const line = lineAt(body, match.index, bodyStartLine);
  if (!alt?.trim()) {
    report(warnings, file, line, `圖片缺少替代文字：\`${target}\`。`);
  }

  const resolvedImage = resolveLocalImage(file, target);
  if (!resolvedImage) return;
  if (resolvedImage.error) {
    report(errors, file, line, resolvedImage.error);
    return;
  }
  if (!existsSync(resolvedImage.imagePath)) {
    report(errors, file, line, `找不到本機圖片 \`${target}\`。`);
    return;
  }
  if (!imageExtensions.has(extname(resolvedImage.imagePath).toLowerCase())) {
    report(warnings, file, line, `引用的檔案不像圖片：\`${target}\`。`);
  }
  if (ambiguousImageName.test(basename(resolvedImage.imagePath))) {
    report(
      warnings,
      file,
      line,
      `圖片名稱用途不明，建議重新命名並放入主題資料夾：\`${resolvedImage.relativePath}\`。`,
    );
  }
}

function validateImages(file, rawBody, bodyStartLine) {
  const body = stripFencedCode(rawBody);
  const markdownImage = /!\[([^\]]*)\]\((?:<([^>]+)>|([^\s)]+))(?:\s+["'][^"']*["'])?\)/g;
  for (const match of body.matchAll(markdownImage)) {
    validateImage(file, body, bodyStartLine, match, match[1], match[2] ?? match[3]);
  }

  const htmlImage = /<img\b[^>]*>/g;
  for (const match of body.matchAll(htmlImage)) {
    const source = match[0].match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!source) continue;
    const alt = match[0].match(/\balt\s*=\s*["']([^"']*)["']/i)?.[1];
    validateImage(file, body, bodyStartLine, match, alt, source);
  }
}

const markdownFiles = walkMarkdownFiles(docsRoot);
for (const file of markdownFiles) {
  const source = readFileSync(file, 'utf8');
  const {body, bodyStartLine} = parseFrontMatter(file, source);
  validateImages(file, body, bodyStartLine);
}

for (const warning of warnings) console.warn(`WARN  ${warning}`);
for (const error of errors) console.error(`ERROR ${error}`);

console.log(
  `\n已檢查 ${markdownFiles.length} 篇文章：${errors.length} 個錯誤，${warnings.length} 個警告。`,
);

if (errors.length > 0) process.exitCode = 1;
