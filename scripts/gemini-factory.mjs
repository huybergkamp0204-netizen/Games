import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-pro';
const PIPELINE_PATH = 'scripts/pipeline.json';
const LEDGER_PATH = 'docs/04_STATE_LEDGER.md';
const MAX_RETRIES = 3;

if (!API_KEY) throw new Error('Thiếu secret GEMINI_API_KEY trong GitHub Actions.');

function readSafe(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content.endsWith('\n') ? content : `${content}\n`, 'utf8');
}

function stripComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function runStaticGuard(files) {
  const errors = [];
  for (const f of files) {
    const lines = f.content.split('\n').length;
    const clean = f.path.endsWith('.js') ? stripComments(f.content) : f.content;
    if (f.path.startsWith('src/') && lines > 180) {
      errors.push(`${f.path} vượt trần 180 LOC (${lines} dòng). Hãy rút gọn dưới 180 dòng.`);
    }
    if (f.path.startsWith('src/core/')) {
      if (/\bMath\.random\s*\(/.test(clean)) errors.push(`${f.path} cấm dùng Math.random().`);
      if (/\bDate\.now\s*\(/.test(clean)) errors.push(`${f.path} cấm dùng Date.now().`);
      if (/\b(window|document|localStorage)\b/.test(clean)) {
        errors.push(`${f.path} phải 100% Headless, cấm gọi DOM/Web API.`);
      }
    }
    if (f.path === 'src/render/renderer2D.js' && /shadowBlur/.test(clean)) {
      errors.push(`${f.path} cấm dùng shadowBlur trong vòng lặp kết xuất.`);
    }
  }
  return errors;
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          files: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                path: { type: 'STRING' },
                content: { type: 'STRING' }
              },
              required: ['path', 'content']
            }
          },
          ledgerNote: { type: 'STRING' }
        },
        required: ['files', 'ledgerNote']
      }
    }
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`Gemini API ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error('Gemini trả về phản hồi rỗng.');
  return JSON.parse(raw);
}

function buildPrompt(step, lastError) {
  const ctxFiles = ['docs/00_CONSTITUTION.md', ...step.readFiles];
  const uniqueCtx = [...new Set(ctxFiles)];
  const bundle = uniqueCtx
    .map((p) => `=== FILE: ${p} ===\n${readSafe(p)}`)
    .join('\n\n');

  const testRule = step.writeFiles.includes('tests/core.test.js')
    ? 'Giữ nguyên toàn bộ ca kiểm thử cũ trong tests/core.test.js và bổ sung ca kiểm thử mới cho phiên này.'
    : 'KHÔNG sửa tests/core.test.js trong phiên này.';

  return [
    `Bạn là Kỹ sư Lõi tự hành của dự án Vortex Reflect (Zero-Build Native ES Modules, 0 thư viện ngoài).`,
    `NHIỆM VỤ PHIÊN ${step.id} (${step.phase}): ${step.goal}`,
    `CHỈ ĐƯỢC XUẤT ĐÚNG CÁC TỆP SAU: ${step.writeFiles.join(', ')}.`,
    `Luật cứng: mỗi tệp trong src/ tối đa 180 dòng, 0 cấp phát rác trong vòng lặp nóng, giữ đúng chữ ký hàm xuất trong docs/03_MODULE_MAP.md. ${testRule}`,
    lastError ? `\nLỖI TỪ LẦN THỬ TRƯỚC CẦN SỬA TRIỆT ĐỂ:\n${lastError}\n` : '',
    `\nNGỮ CẢNH ĐƯỢC CẤP PHÉP:\n${bundle}`
  ].join('\n');
}

function setOutput(key, value) {
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  }
}

async function main() {
  const pipeline = JSON.parse(readSafe(PIPELINE_PATH));
  const step = pipeline.steps.find((s) => !s.done);
  if (!step) {
    console.log('Tất cả 18 phiên đã hoàn tất. Sẵn sàng đóng gói.');
    setOutput('status', 'ALL_DONE');
    return;
  }

  console.log(`>>> Bắt đầu phiên tự động: ${step.id} — ${step.goal}`);
  let lastError = '';

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    console.log(`--- Gọi Gemini (${MODEL}) lần ${attempt}/${MAX_RETRIES} ---`);
    const result = await callGemini(buildPrompt(step, lastError));
    const allowed = new Set(step.writeFiles);
    const badPath = result.files.find((f) => !allowed.has(f.path));
    if (badPath) {
      lastError = `Tệp không thuộc phạm vi phiên: ${badPath.path}. Chỉ được xuất: ${step.writeFiles.join(', ')}`;
      continue;
    }

    const missing = step.writeFiles.filter((p) => !result.files.some((f) => f.path === p));
    if (missing.length > 0) {
      lastError = `Thiếu tệp bắt buộc của phiên: ${missing.join(', ')}`;
      continue;
    }

    const guardErrors = runStaticGuard(result.files);
    if (guardErrors.length > 0) {
      lastError = `Vi phạm Hiến pháp Kiến trúc:\n- ${guardErrors.join('\n- ')}`;
      continue;
    }

    for (const f of result.files) writeFileEnsureDir(f.path, f.content);

    try {
      for (const f of result.files) {
        if (f.path.endsWith('.js')) {
          execSync(`node --check "${f.path}"`, { encoding: 'utf8', stdio: 'pipe' });
        }
      }
      const out = execSync('node --test tests/core.test.js', { encoding: 'utf8', stdio: 'pipe' });
      console.log(out);
      step.done = true;
      step.completedAt = new Date().toISOString();
      writeFileEnsureDir(PIPELINE_PATH, JSON.stringify(pipeline, null, 2));
      const note = `- [${step.id}] PASS (auto, attempt ${attempt}): ${result.ledgerNote}\n`;
      fs.appendFileSync(LEDGER_PATH, note, 'utf8');
      setOutput('status', pipeline.steps.every((s) => s.done) ? 'ALL_DONE' : 'STEP_DONE');
      setOutput('step_id', step.id);
      return;
    } catch (err) {
      lastError = `${err.stdout || ''}\n${err.stderr || err.message}`.slice(-2500);
      console.error(`Kiểm thử thất bại lần ${attempt}:\n${lastError}`);
    }
  }

  throw new Error(`Phiên ${step.id} thất bại sau ${MAX_RETRIES} lần tự sửa.\n${lastError}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
