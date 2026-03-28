// main.js - Logic xử lý chính
// API key được lấy từ biến môi trường Netlify qua config.js

'use strict';

// Khai báo biến toàn cục
let files = [];
let rows = [];
let API_CONFIG = {
    SMMRY_API_KEY: null,
    SMMRY_API_URL: "https://api.smmry.com/",
    MAX_SENTENCES: 5,
    REQUEST_DELAY_MS: 10000
};

// DOM elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const resultCard = document.getElementById('resultCard');
const tBody = document.getElementById('tBody');
const statText = document.getElementById('statText');
const countLabel = document.getElementById('countLabel');
const overlay = document.getElementById('overlay');
const overlayMsg = document.getElementById('overlayMsg');

// ==================== KHỞI TẠO ====================
async function init() {
    try {
        // Lấy API key từ window.APP_CONFIG (được tạo bởi build.js trên Netlify)
        if (window.APP_CONFIG && window.APP_CONFIG.SMMRY_API_KEY) {
            API_CONFIG.SMMRY_API_KEY = window.APP_CONFIG.SMMRY_API_KEY;
            API_CONFIG.SMMRY_API_URL = window.APP_CONFIG.SMMRY_API_URL;
            API_CONFIG.MAX_SENTENCES = window.APP_CONFIG.MAX_SENTENCES;
            API_CONFIG.REQUEST_DELAY_MS = window.APP_CONFIG.REQUEST_DELAY_MS;
            console.log('✅ Đã tải cấu hình từ Netlify');
            
            if (API_CONFIG.SMMRY_API_KEY && API_CONFIG.SMMRY_API_KEY !== "YOUR_API_KEY_HERE") {
                toast('✅ Đã kết nối SMMRY API', 'ok');
            } else {
                toast('💡 Để dùng tóm tắt AI, hãy cấu hình SMMRY_API_KEY trong Netlify Environment Variables', 'wrn');
            }
        } else {
            console.warn('⚠️ Không tìm thấy cấu hình, dùng chế độ fallback');
            toast('⚠️ Chưa cấu hình API key, chức năng tóm tắt sẽ dùng fallback', 'wrn');
        }
    } catch (err) {
        console.error('Lỗi khởi tạo:', err);
        toast('⚠️ Lỗi tải cấu hình', 'err');
    }
    
    setupEventListeners();
}

function setupEventListeners() {
    // Drag & drop
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('over'));
    dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.classList.remove('over');
        addFiles(e.dataTransfer.files);
    });
    fileInput.addEventListener('change', e => { addFiles(e.target.files); fileInput.value = ''; });
    
    // Buttons
    document.getElementById('clearAllBtn').addEventListener('click', () => clearAll());
    document.getElementById('processSummarizeBtn').addEventListener('click', () => processFiles(false));
    document.getElementById('processOriginalBtn').addEventListener('click', () => processFiles(true));
    document.getElementById('addRowBtn').addEventListener('click', () => addRow());
    document.getElementById('exportWordBtn').addEventListener('click', () => exportWord());
}

// ==================== XỬ LÝ FILE ====================
function addFiles(list) {
    let added = 0;
    Array.from(list).forEach(f => {
        const ext = f.name.split('.').pop().toLowerCase();
        if (ext !== 'docx') {
            toast(`"${f.name}" không được hỗ trợ — chỉ nhận .docx`, 'err');
            return;
        }
        if (files.find(x => x.name === f.name && x.size === f.size)) {
            toast(`"${f.name}" đã có`, 'wrn');
            return;
        }
        files.push(f);
        added++;
    });
    if (added) renderFileList();
}

function renderFileList() {
    fileList.innerHTML = '';
    files.forEach((f, i) => {
        const div = document.createElement('div');
        div.className = 'chip';
        div.innerHTML = `
            <span class="chip-ext">DOCX</span>
            <span class="chip-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span>
            <span class="chip-size">${formatSize(f.size)}</span>
            <button class="chip-del" data-index="${i}">✕</button>
        `;
        div.querySelector('.chip-del').addEventListener('click', () => removeFile(i));
        fileList.appendChild(div);
    });
    countLabel.textContent = files.length ? `${files.length} tệp` : '';
}

function removeFile(i) { files.splice(i, 1); renderFileList(); }

function clearAll() { 
    if (files.length && !confirm('Xóa tất cả file đã tải lên?')) return;
    files = []; 
    rows = []; 
    renderFileList(); 
    resultCard.style.display = 'none'; 
    tBody.innerHTML = '';
    toast('Đã xóa tất cả', 'ok');
}

// Đọc file DOCX
function readDocx(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = e => {
            mammoth.extractRawText({ arrayBuffer: e.target.result })
                .then(r => resolve(cleanText(r.value)))
                .catch(() => reject(new Error('Không đọc được file')));
        };
        reader.readAsArrayBuffer(file);
    });
}

function cleanText(t) {
    if (!t) return '';
    return t.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
            .replace(/[ \t]+/g, ' ')
            .replace(/\n{4,}/g, '\n\n')
            .trim();
}

// Tóm tắt bằng SMMRY API
async function summarizeText(text, maxSentences = 5) {
    if (!text || text.length < 100) return text;
    
    // Kiểm tra API key
    if (!API_CONFIG.SMMRY_API_KEY || API_CONFIG.SMMRY_API_KEY === "YOUR_API_KEY_HERE") {
        // Fallback: lấy 2-3 câu đầu
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
        const preview = sentences.slice(0, 3).join('. ') + (sentences.length > 3 ? '...' : '');
        return preview || text.substring(0, 300) + '...';
    }
    
    try {
        const formData = new URLSearchParams();
        formData.append('sm_api_input', text);
        formData.append('sm_api_key', API_CONFIG.SMMRY_API_KEY);
        formData.append('sm_length', maxSentences);
        formData.append('sm_keyword_count', '3');
        
        const response = await fetch(API_CONFIG.SMMRY_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString()
        });
        
        const data = await response.json();
        
        if (data.sm_api_error) {
            console.warn('SMMRY Error:', data);
            return text.substring(0, 500) + (text.length > 500 ? '...' : '');
        }
        
        return data.sm_api_content || text.substring(0, 400);
    } catch (err) {
        console.error('Summarize error:', err);
        return text.substring(0, 400) + (text.length > 400 ? '...' : '');
    }
}

// Phân tích cấu trúc văn bản
function parseSections(text) {
    const lines = text.split(/\r?\n/);
    const sections = [];
    let cur = null;
    
    const L1 = /^(I{1,3}|IV|VI{0,3}|V|IX|XI{0,3}|X)\s*\./i;
    const L2 = /^\d+\s*\./;
    const L3 = /^[a-zđ]\s*\)/i;
    
    lines.forEach(raw => {
        const line = raw.trim();
        if (!line) return;
        
        let lv = 0;
        if (L1.test(line)) lv = 1;
        else if (L2.test(line)) lv = 2;
        else if (L3.test(line)) lv = 3;
        
        if (lv > 0) {
            cur = { id: uid(), level: lv, header: line, content: '' };
            sections.push(cur);
        } else {
            if (!cur) {
                cur = { id: uid(), level: 0, header: 'MỞ ĐẦU', content: '' };
                sections.unshift(cur);
            }
            cur.content += (cur.content ? '\n' : '') + line;
        }
    });
    return sections;
}

// Merge các section, tóm tắt nội dung trùng lặp
async function mergeWithSummarize(newSections, useSummarize) {
    for (const ns of newSections) {
        const existing = rows.find(r => r.header.toLowerCase() === ns.header.toLowerCase());
        
        if (existing) {
            if (ns.content.trim()) {
                existing.fullContent += (existing.fullContent ? '\n\n' : '') + ns.content.trim();
            }
        } else {
            rows.push({
                id: ns.id,
                level: ns.level,
                header: ns.header,
                fullContent: ns.content || '',
                summary: ''
            });
        }
    }
    
    if (useSummarize) {
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            if (row.fullContent && row.fullContent.length > 150) {
                overlayMsg.textContent = `Đang tóm tắt: ${row.header.substring(0, 50)}...`;
                row.summary = await summarizeText(row.fullContent, API_CONFIG.MAX_SENTENCES);
                // Chờ theo cấu hình
                await new Promise(r => setTimeout(r, API_CONFIG.REQUEST_DELAY_MS || 10000));
            } else {
                row.summary = row.fullContent || '(Không có nội dung)';
            }
        }
    } else {
        rows.forEach(row => {
            row.summary = row.fullContent || '(Không có nội dung)';
        });
    }
}

// Xử lý chính
async function processFiles(noSummarize = false) {
    if (!files.length) {
        toast('Vui lòng tải lên ít nhất 1 tệp .docx', 'err');
        return;
    }
    
    setLoading(true, 'Đang đọc file...');
    rows = [];
    const allSections = [];
    
    try {
        for (let i = 0; i < files.length; i++) {
            const f = files[i];
            setLoading(true, `Đang đọc (${i+1}/${files.length}): ${f.name}`);
            const text = await readDocx(f);
            if (!text.trim()) {
                toast(`⚠️ "${f.name}" không có nội dung`, 'wrn');
                continue;
            }
            const sections = parseSections(text);
            allSections.push(...sections);
        }
        
        if (allSections.length === 0) {
            toast('Không tìm thấy nội dung nào từ các file', 'err');
            return;
        }
        
        setLoading(true, noSummarize ? 'Đang tổng hợp...' : 'Đang tổng hợp & tóm tắt bằng AI...');
        
        await mergeWithSummarize(allSections, !noSummarize);
        
        rows.sort((a, b) => a.level - b.level);
        
        renderTable();
        resultCard.style.display = 'block';
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        
        const summaryMsg = noSummarize ? 'tổng hợp gốc' : 'tóm tắt AI (SMMRY)';
        toast(`✅ Hoàn thành — ${rows.length} mục từ ${files.length} tệp (${summaryMsg})`, 'ok');
        
    } catch (err) {
        console.error(err);
        toast('❌ Lỗi: ' + err.message, 'err');
    } finally {
        setLoading(false);
    }
}

function renderTable() {
    tBody.innerHTML = '';
    statText.textContent = `${rows.length} mục`;
    
    rows.forEach((row, idx) => {
        const lvClass = ['lv0', 'lv1', 'lv2', 'lv3'][row.level] ?? 'lv0';
        const lvLabel = ['MĐ', 'I', 'II', 'III'][row.level] ?? '—';
        
        const tr = document.createElement('tr');
        tr.dataset.id = row.id;
        tr.innerHTML = `
            <td class="c-stt">${idx + 1}</td>
            <td class="c-lv"><span class="lv-badge ${lvClass}">${lvLabel}</span></td>
            <td class="c-title" contenteditable="true">${escapeHtml(row.header)}</td>
            <td class="c-summary" contenteditable="true" style="background: #fef9e3;">${escapeHtml(row.summary || '')}</td>
            <td class="c-full" contenteditable="true">${escapeHtml(row.fullContent || '')}</td>
            <td class="c-del"><button class="del-btn" data-id="${row.id}">✕</button></td>
        `;
        tr.querySelector('.del-btn').addEventListener('click', () => deleteRow(row.id));
        tBody.appendChild(tr);
    });
}

function addRow() {
    rows.push({ id: uid(), level: 2, header: 'Tiêu đề mới', fullContent: '', summary: '' });
    renderTable();
    const last = tBody.lastElementChild;
    if (last) last.querySelector('.c-title').focus();
}

function deleteRow(id) {
    if (!confirm('Xóa dòng này?')) return;
    rows = rows.filter(r => String(r.id) !== String(id));
    renderTable();
}

function syncRows() {
    const updated = [];
    tBody.querySelectorAll('tr').forEach((tr, i) => {
        const tds = tr.querySelectorAll('td');
        if (tds.length < 5) return;
        updated.push({
            id: rows[i]?.id ?? uid(),
            level: guessLevel(tds[2].innerText),
            header: tds[2].innerText.trim(),
            summary: tds[3].innerText.trim(),
            fullContent: tds[4].innerText.trim()
        });
    });
    if (updated.length) rows = updated;
}

function guessLevel(t) {
    if (/^(I{1,3}|IV|V)\s*\./i.test(t)) return 1;
    if (/^\d+\s*\./.test(t)) return 2;
    if (/^[a-z]\s*\)/i.test(t)) return 3;
    return 2;
}

// Xuất Word
async function exportWord() {
    syncRows();
    setLoading(true, 'Đang xuất file Word...');
    try {
        const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = docx;
        
        const children = [
            new Paragraph({
                text: 'TỔNG HỢP VĂN BẢN (CÓ TÓM TẮT)',
                heading: HeadingLevel.TITLE,
                alignment: AlignmentType.CENTER,
                spacing: { after: 400 }
            })
        ];
        
        rows.forEach(item => {
            const lvMap = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2 };
            const headingLevel = lvMap[item.level];
            const indent = { 1: 0, 2: 720, 3: 1440 }[item.level] ?? 720;
            
            children.push(new Paragraph({
                children: [new TextRun({ text: item.header, bold: true, size: 26 })],
                heading: headingLevel,
                indent: { left: indent },
                spacing: { after: 120 }
            }));
            
            if (item.summary && item.summary !== item.fullContent) {
                children.push(new Paragraph({
                    children: [new TextRun({ text: '📌 TÓM TẮT:', bold: true, color: '2563eb', size: 22 })],
                    indent: { left: indent + 360 }
                }));
                children.push(new Paragraph({
                    children: [new TextRun({ text: item.summary, italics: true, size: 23 })],
                    alignment: AlignmentType.JUSTIFIED,
                    indent: { left: indent + 360 },
                    spacing: { after: 80 }
                }));
            }
            
            if (item.fullContent) {
                children.push(new Paragraph({
                    children: [new TextRun({ text: '📄 NỘI DUNG:', bold: true, color: '475569', size: 22 })],
                    indent: { left: indent + 360 }
                }));
                const paras = item.fullContent.split(/\n\n+/);
                paras.forEach(para => {
                    if (!para.trim()) return;
                    children.push(new Paragraph({
                        children: [new TextRun({ text: para.trim(), size: 23 })],
                        alignment: AlignmentType.JUSTIFIED,
                        indent: { left: indent + 360 },
                        spacing: { after: 120 }
                    }));
                });
            }
            
            children.push(new Paragraph({ text: '', spacing: { after: 200 } }));
        });
        
        const doc = new Document({ sections: [{ properties: {}, children }] });
        const blob = await Packer.toBlob(doc);
        const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        saveAs(blob, `TongHop_TomTat_${ts}.docx`);
        toast('✅ Đã xuất file Word thành công!', 'ok');
    } catch (e) {
        console.error(e);
        toast('❌ Lỗi xuất file: ' + e.message, 'err');
    } finally {
        setLoading(false);
    }
}

// Helper functions
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function escapeHtml(s) { return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function formatSize(b) {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
}
function setLoading(on, msg = '') {
    overlay.style.display = on ? 'flex' : 'none';
    if (msg) overlayMsg.textContent = msg;
}
function toast(msg, type = 'info') {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    const icon = { ok: '✅', err: '⚠️', wrn: '⚡' }[type] || 'ℹ️';
    t.innerHTML = `<span>${icon}</span><span>${msg}</span>`;
    document.getElementById('toasts').appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3500);
}

// Khởi động
init();