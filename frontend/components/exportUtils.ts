export interface ExportData {
  title: string;
  transcript: string;
  diarizedText?: string;
  summary?: string;
  aiResults?: Record<string, string>;
  createdAt?: string;
}

export function exportToTXT(data: ExportData) {
  let content = `${data.title.toUpperCase()}\nDate: ${data.createdAt || new Date().toLocaleString()}\n`;
  content += `${'='.repeat(50)}\n\n`;

  if (data.summary) {
    content += `SUMMARY:\n${data.summary}\n\n${'-'.repeat(50)}\n\n`;
  }

  if (data.diarizedText) {
    content += `SPEAKER TRANSCRIPT:\n${data.diarizedText}\n\n${'-'.repeat(50)}\n\n`;
  } else {
    content += `TRANSCRIPT:\n${data.transcript}\n\n${'-'.repeat(50)}\n\n`;
  }

  if (data.aiResults && Object.keys(data.aiResults).length > 0) {
    content += `AI ENHANCEMENTS & ANALYSIS:\n`;
    for (const [key, value] of Object.entries(data.aiResults)) {
      content += `\n--- ${key.toUpperCase()} ---\n${value}\n`;
    }
  }

  downloadBlob(new Blob([content], { type: 'text/plain;charset=utf-8' }), `${slugify(data.title)}.txt`);
}

export function exportToMarkdown(data: ExportData) {
  let md = `# ${data.title}\n\n**Generated on:** ${data.createdAt || new Date().toLocaleString()}\n\n---\n\n`;

  if (data.summary) {
    md += `## 📌 Summary\n\n${data.summary}\n\n---\n\n`;
  }

  md += `## 📝 Full Transcript\n\n${data.diarizedText || data.transcript}\n\n`;

  if (data.aiResults && Object.keys(data.aiResults).length > 0) {
    md += `---\n\n## 🤖 AI Enhancements\n\n`;
    for (const [key, value] of Object.entries(data.aiResults)) {
      md += `### ${formatKey(key)}\n\n${value}\n\n`;
    }
  }

  downloadBlob(new Blob([md], { type: 'text/markdown;charset=utf-8' }), `${slugify(data.title)}.md`);
}

export function exportToDOCX(data: ExportData) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${data.title}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; color: #1e293b; line-height: 1.6; }
        h1 { color: #0f766e; border-bottom: 2px solid #14b8a6; padding-bottom: 10px; }
        h2 { color: #0f766e; margin-top: 30px; }
        .meta { color: #64748b; font-size: 14px; margin-bottom: 20px; }
        .box { background: #f0fdf4; border-left: 4px solid #10b981; padding: 15px; margin-bottom: 20px; }
        .transcript { background: #f8fafc; padding: 20px; border-radius: 8px; font-size: 15px; white-space: pre-wrap; }
      </style>
    </head>
    <body>
      <h1>${data.title}</h1>
      <div class="meta">Exported from SpeakApp AI on ${data.createdAt || new Date().toLocaleString()}</div>
      
      ${data.summary ? `<div class="box"><h2>Executive Summary</h2><p>${escapeHTML(data.summary).replace(/\n/g, '<br/>')}</p></div>` : ''}

      <h2>Transcript</h2>
      <div class="transcript">${escapeHTML(data.diarizedText || data.transcript).replace(/\n/g, '<br/>')}</div>

      ${data.aiResults && Object.keys(data.aiResults).length > 0 ? `
        <h2>AI Enhancements</h2>
        ${Object.entries(data.aiResults).map(([key, val]) => `
          <h3>${formatKey(key)}</h3>
          <div class="transcript">${escapeHTML(val).replace(/\n/g, '<br/>')}</div>
        `).join('')}
      ` : ''}
    </body>
    </html>
  `;

  downloadBlob(new Blob(['\ufeff' + htmlContent], { type: 'application/msword' }), `${slugify(data.title)}.docx`);
}

export function exportToPDF(data: ExportData) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${data.title}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #0f172a; line-height: 1.6; }
        h1 { color: #0d9488; font-size: 24px; margin-bottom: 8px; }
        .meta { color: #64748b; font-size: 13px; margin-bottom: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; }
        .section-title { font-size: 18px; font-weight: 600; color: #0f766e; margin-top: 24px; margin-bottom: 12px; }
        .content-box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px; white-space: pre-wrap; font-size: 14px; }
        .summary-box { background: #ecfdf5; border-left: 4px solid #10b981; padding: 16px; margin-bottom: 20px; font-size: 14px; }
        @media print {
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <h1>${data.title}</h1>
      <div class="meta">Exported on ${data.createdAt || new Date().toLocaleString()} • Powered by SpeakApp AI</div>
      
      ${data.summary ? `
        <div class="section-title">📌 Executive Summary</div>
        <div class="summary-box">${escapeHTML(data.summary).replace(/\n/g, '<br/>')}</div>
      ` : ''}

      <div class="section-title">📝 Transcript</div>
      <div class="content-box">${escapeHTML(data.diarizedText || data.transcript).replace(/\n/g, '<br/>')}</div>

      ${data.aiResults && Object.keys(data.aiResults).length > 0 ? `
        ${Object.entries(data.aiResults).map(([k, v]) => `
          <div class="section-title">🤖 ${formatKey(k)}</div>
          <div class="content-box">${escapeHTML(v).replace(/\n/g, '<br/>')}</div>
        `).join('')}
      ` : ''}

      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

export function copyToClipboard(text: string): Promise<boolean> {
  return navigator.clipboard.writeText(text)
    .then(() => true)
    .catch(() => false);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
}

function formatKey(key: string) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function escapeHTML(str: string) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}
