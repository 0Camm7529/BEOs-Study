/* Ngân hàng đầy đủ Toán 12 – Chương I & II từ 11 file đề + SVG helpers chuẩn */
(function () {
    'use strict';

    let _svgSeq = 0;

    function escSvg(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    /**
     * Bảng biến thiên / bảng xét dấu SVG căn thẳng tuyệt đối theo từng cột.
     * - cols: mảng nhãn hàng x (VD: ['-∞', '-3', '-1', '1', '+∞'])
     * - ypMarks: mảng tại các mốc x (length = cols.length): '0', '', 'dbar' (|| qua cả y' và y), 'ypdbar' (|| chỉ ở y')
     * - ypSigns: mảng dấu giữa các mốc (length = cols.length - 1): '+', '-', ''
     * - yNodes: [{ col, side: 'c'|'l'|'r', v, lv: 'top'|'mid'|'bot' }]
     * - segs: [[fromIdx, toIdx], ...]
     * - signOnly: true nếu chỉ có 2 hàng x và f'(x)
     */
    function bbtSVG(cfg) {
        const arrId = 'bbtArr' + (++_svgSeq);
        const xLabel = cfg.xLabel || 'x';
        const ypLabel = cfg.ypLabel || "y'";
        const yLabel = cfg.yLabel || 'y';
        const cols = cfg.cols || [];
        const n = cols.length;
        const labelW = cfg.labelW || 56;
        const padL = 24;
        const padR = 24;
        const colW = cfg.colW || (n >= 6 ? 62 : n === 5 ? 72 : n === 4 ? 88 : 104);
        const cx = cols.map((_, i) => labelW + padL + i * colW);
        const W = labelW + padL + (n - 1) * colW + padR;
        const hX = 36;
        const hYp = 36;
        const hY = cfg.signOnly ? 0 : 96;
        const H = hX + hYp + hY;
        const yLevel = {
            top: hX + hYp + 21,
            mid: hX + hYp + 49,
            bot: hX + hYp + 78
        };
        const marks = cfg.ypMarks || [];
        const signs = cfg.ypSigns || [];

        const strokeGrid = 'rgba(148,163,184,0.42)';
        const strokeBar = 'rgba(203,213,225,0.82)';
        const txtMain = '#f1f5f9';
        const txtAccent = '#93c5fd';
        const txtSign = '#e2e8f0';

        let out = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${Math.max(W, 380)}px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bảng biến thiên">`;
        out += `<defs><marker id="${arrId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#60a5fa"/></marker></defs>`;

        // Outer frame & header column tint
        out += `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="8" fill="#060f1f" stroke="${strokeGrid}" stroke-width="1.2"/>`;
        out += `<path d="M 8 0.75 L ${labelW} 0.75 L ${labelW} ${H - 0.75} L 8 ${H - 0.75} Q 0.75 ${H - 0.75} 0.75 ${H - 8} L 0.75 8 Q 0.75 0.75 8 0.75 Z" fill="rgba(30,58,138,0.34)"/>`;

        // Horizontal lines
        out += `<line x1="0.75" y1="${hX}" x2="${W - 0.75}" y2="${hX}" stroke="${strokeGrid}" stroke-width="1.15"/>`;
        if (!cfg.signOnly) {
            out += `<line x1="0.75" y1="${hX + hYp}" x2="${W - 0.75}" y2="${hX + hYp}" stroke="${strokeGrid}" stroke-width="1.15"/>`;
        }
        // Vertical separator after label column
        out += `<line x1="${labelW}" y1="0.75" x2="${labelW}" y2="${H - 0.75}" stroke="${strokeGrid}" stroke-width="1.15"/>`;

        // Row labels
        out += `<text x="${labelW / 2}" y="${hX / 2 + 5.5}" fill="${txtAccent}" font-size="16" font-style="italic" text-anchor="middle">${escSvg(xLabel)}</text>`;
        out += `<text x="${labelW / 2}" y="${hX + hYp / 2 + 5.5}" fill="${txtAccent}" font-size="15.5" font-style="italic" text-anchor="middle">${escSvg(ypLabel)}</text>`;
        if (!cfg.signOnly) {
            out += `<text x="${labelW / 2}" y="${hX + hYp + hY / 2 + 5.5}" fill="${txtAccent}" font-size="15.5" font-style="italic" text-anchor="middle">${escSvg(yLabel)}</text>`;
        }

        // Optional shaded region (domain exclusion)
        if (cfg.shade) {
            const x1 = cx[cfg.shade[0]];
            const x2 = cx[cfg.shade[1]];
            out += `<rect x="${x1}" y="${hX}" width="${x2 - x1}" height="${H - hX - 0.75}" fill="rgba(100,116,139,0.22)"/>`;
        }

        // x row values + yp marks + double bars
        for (let i = 0; i < n; i++) {
            const x = cx[i];
            out += `<text x="${x}" y="${hX / 2 + 5.5}" fill="${txtMain}" font-size="15.5" text-anchor="middle">${escSvg(cols[i])}</text>`;
            const mk = marks[i] || '';
            if (mk === 'dbar') {
                out += `<line x1="${x - 2.6}" y1="${hX}" x2="${x - 2.6}" y2="${H - 0.75}" stroke="${strokeBar}" stroke-width="1.25"/>`;
                out += `<line x1="${x + 2.6}" y1="${hX}" x2="${x + 2.6}" y2="${H - 0.75}" stroke="${strokeBar}" stroke-width="1.25"/>`;
            } else if (mk === 'ypdbar') {
                out += `<line x1="${x - 2.6}" y1="${hX}" x2="${x - 2.6}" y2="${hX + hYp}" stroke="${strokeBar}" stroke-width="1.25"/>`;
                out += `<line x1="${x + 2.6}" y1="${hX}" x2="${x + 2.6}" y2="${hX + hYp}" stroke="${strokeBar}" stroke-width="1.25"/>`;
            } else if (mk === 'sbar') {
                out += `<line x1="${x}" y1="${hX}" x2="${x}" y2="${H - 0.75}" stroke="${strokeGrid}" stroke-width="1.1"/>`;
            } else if (mk) {
                out += `<text x="${x}" y="${hX + hYp / 2 + 5.5}" fill="${txtSign}" font-size="15.5" text-anchor="middle">${escSvg(mk)}</text>`;
            }
        }

        // Interval signs
        for (let i = 0; i < n - 1; i++) {
            const sg = signs[i] || '';
            if (!sg) continue;
            const mx = (cx[i] + cx[i + 1]) / 2;
            out += `<text x="${mx}" y="${hX + hYp / 2 + 6}" fill="${txtSign}" font-size="17" font-weight="600" text-anchor="middle">${escSvg(sg)}</text>`;
        }

        // y nodes & variation arrows
        if (!cfg.signOnly && Array.isArray(cfg.yNodes)) {
            const coords = cfg.yNodes.map((nd) => {
                let x = cx[nd.col];
                if (nd.side === 'l') x -= (nd.dx || 20);
                if (nd.side === 'r') x += (nd.dx || 20);
                const y = yLevel[nd.lv || 'mid'];
                return { x, y, v: String(nd.v) };
            });

            if (Array.isArray(cfg.segs)) {
                for (const [a, b] of cfg.segs) {
                    const p = coords[a], q = coords[b];
                    if (!p || !q) continue;
                    const dx = q.x - p.x;
                    const dy = q.y - p.y;
                    const len = Math.hypot(dx, dy) || 1;
                    const ux = dx / len, uy = dy / len;
                    const padA = p.v.length > 2 ? 18 : 14;
                    const padB = q.v.length > 2 ? 19 : 15;
                    const x1 = p.x + ux * padA;
                    const y1 = p.y + uy * padA;
                    const x2 = q.x - ux * padB;
                    const y2 = q.y - uy * padB;
                    out += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#60a5fa" stroke-width="1.9" stroke-linecap="round" marker-end="url(#${arrId})"/>`;
                }
            }

            for (const c of coords) {
                out += `<text x="${c.x.toFixed(1)}" y="${(c.y + 5.2).toFixed(1)}" fill="${txtMain}" font-size="15.5" font-weight="600" text-anchor="middle">${escSvg(c.v)}</text>`;
            }
        }

        out += `</svg>`;
        return out;
    }

    function plotFnSVG(cfg) {
        const W = cfg.w || 300, H = cfg.h || 225;
        const padL = cfg.padL || 28, padR = cfg.padR || 22, padT = cfg.padT || 20, padB = cfg.padB || 20;
        const [xMin, xMax] = cfg.xDomain;
        const [yMin, yMax] = cfg.yDomain;
        const tx = x => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR);
        const ty = y => padT + ((yMax - y) / (yMax - yMin)) * (H - padT - padB);
        const ox = tx(0), oy = ty(0);
        let out = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;height:auto;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">`;
        out += `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="#060f1f" stroke="rgba(96,165,250,0.2)"/>`;
        out += `<line x1="${padL - 8}" y1="${oy.toFixed(1)}" x2="${W - padR + 8}" y2="${oy.toFixed(1)}" stroke="#94a3b8" stroke-width="1.2"/>`;
        out += `<polygon points="${W - padR + 10},${oy.toFixed(1)} ${W - padR + 4},${(oy - 3.5).toFixed(1)} ${W - padR + 4},${(oy + 3.5).toFixed(1)}" fill="#94a3b8"/>`;
        out += `<text x="${W - padR + 11}" y="${(oy + 4).toFixed(1)}" fill="#cbd5e1" font-size="11.5" font-style="italic">x</text>`;
        out += `<line x1="${ox.toFixed(1)}" y1="${H - padB + 8}" x2="${ox.toFixed(1)}" y2="${padT - 8}" stroke="#94a3b8" stroke-width="1.2"/>`;
        out += `<polygon points="${ox.toFixed(1)},${padT - 10} ${(ox - 3.5).toFixed(1)},${padT - 4} ${(ox + 3.5).toFixed(1)},${padT - 4}" fill="#94a3b8"/>`;
        out += `<text x="${(ox + 6).toFixed(1)}" y="${padT - 5}" fill="#cbd5e1" font-size="11.5" font-style="italic">y</text>`;
        out += `<text x="${(ox - 10).toFixed(1)}" y="${(oy + 12).toFixed(1)}" fill="#94a3b8" font-size="10.5" font-style="italic">O</text>`;

        (cfg.asymV || []).forEach(xv => {
            const px = tx(xv).toFixed(1);
            out += `<line x1="${px}" y1="${padT - 4}" x2="${px}" y2="${H - padB + 4}" stroke="#f59e0b" stroke-width="1.15" stroke-dasharray="4,3"/>`;
        });
        (cfg.asymH || []).forEach(yv => {
            const py = ty(yv).toFixed(1);
            out += `<line x1="${padL - 4}" y1="${py}" x2="${W - padR + 4}" y2="${py}" stroke="#f59e0b" stroke-width="1.15" stroke-dasharray="4,3"/>`;
        });
        (cfg.asymLine || []).forEach(ln => {
            out += `<line x1="${tx(ln.x1).toFixed(1)}" y1="${ty(ln.y1).toFixed(1)}" x2="${tx(ln.x2).toFixed(1)}" y2="${ty(ln.y2).toFixed(1)}" stroke="#f59e0b" stroke-width="1.15" stroke-dasharray="4,3"/>`;
        });
        (cfg.guides || []).forEach(g => {
            const px = tx(g.x).toFixed(1), py = ty(g.y).toFixed(1);
            out += `<line x1="${px}" y1="${oy.toFixed(1)}" x2="${px}" y2="${py}" stroke="rgba(148,163,184,0.55)" stroke-width="0.95" stroke-dasharray="3,3"/>`;
            out += `<line x1="${ox.toFixed(1)}" y1="${py}" x2="${px}" y2="${py}" stroke="rgba(148,163,184,0.55)" stroke-width="0.95" stroke-dasharray="3,3"/>`;
        });

        const drawSeg = (xa, xb) => {
            const steps = 160;
            const d = [];
            let pen = false;
            for (let i = 0; i <= steps; i++) {
                const x = xa + ((xb - xa) * i) / steps;
                const y = cfg.fn(x);
                if (!Number.isFinite(y) || y < yMin - 0.5 || y > yMax + 0.5) { pen = false; continue; }
                d.push(`${pen ? 'L' : 'M'}${tx(x).toFixed(1)},${ty(y).toFixed(1)}`);
                pen = true;
            }
            if (d.length) out += `<path d="${d.join(' ')}" fill="none" stroke="${cfg.color || '#60a5fa'}" stroke-width="2.2" stroke-linecap="round"/>`;
        };
        if (cfg.breaks && cfg.breaks.length) {
            const pts = [xMin, ...cfg.breaks, xMax];
            for (let i = 0; i < pts.length - 1; i++) drawSeg(pts[i] + (i > 0 ? 0.02 : 0), pts[i + 1] - (i < pts.length - 2 ? 0.02 : 0));
        } else {
            drawSeg(cfg.curveX ? cfg.curveX[0] : xMin, cfg.curveX ? cfg.curveX[1] : xMax);
        }

        (cfg.xTicks || []).forEach(t => {
            const px = tx(t.v);
            out += `<line x1="${px.toFixed(1)}" y1="${(oy - 2.5).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(oy + 2.5).toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>`;
            out += `<text x="${(px + (t.dx || 0)).toFixed(1)}" y="${(oy + (t.dy || 13)).toFixed(1)}" fill="#e2e8f0" font-size="10.5" text-anchor="middle">${escSvg(t.label ?? t.v)}</text>`;
        });
        (cfg.yTicks || []).forEach(t => {
            const py = ty(t.v);
            out += `<line x1="${(ox - 2.5).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(ox + 2.5).toFixed(1)}" y2="${py.toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>`;
            out += `<text x="${(ox + (t.dx || -9)).toFixed(1)}" y="${(py + (t.dy || 3.5)).toFixed(1)}" fill="#e2e8f0" font-size="10.5" text-anchor="${t.anchor || 'end'}">${escSvg(t.label ?? t.v)}</text>`;
        });
        (cfg.points || []).forEach(p => {
            out += `<circle cx="${tx(p.x).toFixed(1)}" cy="${ty(p.y).toFixed(1)}" r="3.2" fill="#fbbf24" stroke="#060f1f" stroke-width="1"/>`;
        });
        if (cfg.label) {
            out += `<text x="${tx(cfg.label.x).toFixed(1)}" y="${ty(cfg.label.y).toFixed(1)}" fill="#93c5fd" font-size="11.5" font-style="italic">${escSvg(cfg.label.text)}</text>`;
        }
        return out + '</svg>';
    }

    function boxSVG(labels) {
        const L = labels || ["A", "B", "C", "D", "A'", "B'", "C'", "D'"];
        const pts = { A:[62,118], B:[194,118], C:[226,154], D:[94,154], Ap:[62,36], Bp:[194,36], Cp:[226,72], Dp:[94,72] };
        const ln = (a,b,dash,col='#93c5fd') => `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="${col}" stroke-width="1.5"${dash?' stroke-dasharray="4,3"':''}/>`;
        return `<svg viewBox="0 0 280 176" style="width:100%;max-width:265px;height:auto;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">`+
            `<rect width="280" height="176" rx="10" fill="#060f1f" stroke="rgba(96,165,250,0.2)"/>`+
            ln('A','B',1)+ln('A','D',1)+ln('A','Ap',1)+
            ln('B','C')+ln('C','D')+ln('Ap','Bp')+ln('Bp','Cp')+ln('Cp','Dp')+ln('Dp','Ap')+
            ln('B','Bp')+ln('C','Cp')+ln('D','Dp')+
            `<text x="48" y="122" fill="#e2e8f0" font-size="12" font-style="italic">${L[0]}</text>`+
            `<text x="200" y="120" fill="#e2e8f0" font-size="12" font-style="italic">${L[1]}</text>`+
            `<text x="232" y="160" fill="#e2e8f0" font-size="12" font-style="italic">${L[2]}</text>`+
            `<text x="80" y="162" fill="#e2e8f0" font-size="12" font-style="italic">${L[3]}</text>`+
            `<text x="45" y="34" fill="#e2e8f0" font-size="12" font-style="italic">${L[4]}</text>`+
            `<text x="200" y="34" fill="#e2e8f0" font-size="12" font-style="italic">${L[5]}</text>`+
            `<text x="232" y="75" fill="#e2e8f0" font-size="12" font-style="italic">${L[6]}</text>`+
            `<text x="76" y="77" fill="#e2e8f0" font-size="12" font-style="italic">${L[7]}</text></svg>`;
    }

    function prismSVG(right) {
        return `<svg viewBox="0 0 260 176" style="width:100%;max-width:245px;height:auto;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">`+
            `<rect width="260" height="176" rx="10" fill="#060f1f" stroke="rgba(96,165,250,0.2)"/>`+
            `<line x1="65" y1="128" x2="195" y2="128" stroke="#93c5fd" stroke-width="1.4" stroke-dasharray="4,3"/>`+
            `<line x1="65" y1="128" x2="132" y2="156" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="132" y1="156" x2="195" y2="128" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="65" y1="38" x2="195" y2="38" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="65" y1="38" x2="132" y2="66" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="132" y1="66" x2="195" y2="38" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="65" y1="38" x2="65" y2="128" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="132" y1="66" x2="132" y2="156" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="195" y1="38" x2="195" y2="128" stroke="#93c5fd" stroke-width="1.5"/>`+
            (right ? `<polyline points="75,128 75,132 68,130" fill="none" stroke="#fbbf24" stroke-width="1"/>` : '')+
            `<text x="50" y="132" fill="#e2e8f0" font-size="12" font-style="italic">A</text>`+
            `<text x="128" y="170" fill="#e2e8f0" font-size="12" font-style="italic">B</text>`+
            `<text x="200" y="132" fill="#e2e8f0" font-size="12" font-style="italic">C</text>`+
            `<text x="46" y="36" fill="#e2e8f0" font-size="12" font-style="italic">A'</text>`+
            `<text x="128" y="56" fill="#e2e8f0" font-size="12" font-style="italic">B'</text>`+
            `<text x="200" y="36" fill="#e2e8f0" font-size="12" font-style="italic">C'</text></svg>`;
    }

    function pyramidOxyzSVG() {
        return `<svg viewBox="0 0 280 182" style="width:100%;max-width:265px;height:auto;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">`+
            `<rect width="280" height="182" rx="10" fill="#060f1f" stroke="rgba(96,165,250,0.2)"/>`+
            `<line x1="112" y1="126" x2="48" y2="162" stroke="#64748b" stroke-width="1.2"/>`+
            `<line x1="112" y1="126" x2="250" y2="126" stroke="#64748b" stroke-width="1.2"/>`+
            `<line x1="112" y1="126" x2="112" y2="16" stroke="#64748b" stroke-width="1.2"/>`+
            `<line x1="112" y1="126" x2="72" y2="148" stroke="#93c5fd" stroke-width="1.5" stroke-dasharray="4,3"/>`+
            `<line x1="112" y1="126" x2="206" y2="126" stroke="#93c5fd" stroke-width="1.5" stroke-dasharray="4,3"/>`+
            `<line x1="72" y1="148" x2="166" y2="148" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="166" y1="148" x2="206" y2="126" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="112" y1="36" x2="112" y2="126" stroke="#93c5fd" stroke-width="1.5" stroke-dasharray="4,3"/>`+
            `<line x1="112" y1="36" x2="72" y2="148" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="112" y1="36" x2="166" y2="148" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="112" y1="36" x2="206" y2="126" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<text x="118" y="34" fill="#e2e8f0" font-size="12" font-style="italic">S</text>`+
            `<text x="118" y="121" fill="#e2e8f0" font-size="11.5" font-style="italic">A≡O</text>`+
            `<text x="58" y="152" fill="#e2e8f0" font-size="12" font-style="italic">B</text>`+
            `<text x="168" y="164" fill="#e2e8f0" font-size="12" font-style="italic">C</text>`+
            `<text x="210" y="121" fill="#e2e8f0" font-size="12" font-style="italic">D</text>`+
            `<text x="38" y="170" fill="#cbd5e1" font-size="11" font-style="italic">x</text>`+
            `<text x="255" y="130" fill="#cbd5e1" font-size="11" font-style="italic">y</text>`+
            `<text x="100" y="20" fill="#cbd5e1" font-size="11" font-style="italic">z</text></svg>`;
    }

    function tetSVG() {
        return `<svg viewBox="0 0 240 164" style="width:100%;max-width:225px;height:auto;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">`+
            `<rect width="240" height="164" rx="10" fill="#060f1f" stroke="rgba(96,165,250,0.2)"/>`+
            `<line x1="120" y1="26" x2="54" y2="122" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="120" y1="26" x2="126" y2="146" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="120" y1="26" x2="192" y2="122" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="54" y1="122" x2="126" y2="146" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="126" y1="146" x2="192" y2="122" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="54" y1="122" x2="192" y2="122" stroke="#93c5fd" stroke-width="1.4" stroke-dasharray="4,3"/>`+
            `<text x="116" y="19" fill="#e2e8f0" font-size="12" font-style="italic">S</text>`+
            `<text x="40" y="126" fill="#e2e8f0" font-size="12" font-style="italic">A</text>`+
            `<text x="122" y="159" fill="#e2e8f0" font-size="12" font-style="italic">B</text>`+
            `<text x="197" y="126" fill="#e2e8f0" font-size="12" font-style="italic">C</text></svg>`;
    }

    function tripodSVG() {
        return `<svg viewBox="0 0 260 175" style="width:100%;max-width:240px;height:auto;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">`+
            `<rect width="260" height="175" rx="10" fill="#060f1f" stroke="rgba(96,165,250,0.2)"/>`+
            `<line x1="130" y1="132" x2="130" y2="18" stroke="#64748b" stroke-width="1.1"/>`+
            `<line x1="130" y1="132" x2="55" y2="164" stroke="#64748b" stroke-width="1.1"/>`+
            `<line x1="130" y1="132" x2="225" y2="132" stroke="#64748b" stroke-width="1.1"/>`+
            `<line x1="130" y1="42" x2="72" y2="152" stroke="#60a5fa" stroke-width="2"/>`+
            `<line x1="130" y1="42" x2="166" y2="148" stroke="#60a5fa" stroke-width="2"/>`+
            `<line x1="130" y1="42" x2="142" y2="112" stroke="#60a5fa" stroke-width="1.7" stroke-dasharray="3,3"/>`+
            `<circle cx="130" cy="42" r="3.5" fill="#fbbf24"/>`+
            `<text x="137" y="42" fill="#e2e8f0" font-size="12" font-style="italic">S(0;0;20)</text>`+
            `<text x="48" y="160" fill="#cbd5e1" font-size="11" font-style="italic">A</text>`+
            `<text x="172" y="152" fill="#cbd5e1" font-size="11" font-style="italic">B</text>`+
            `<text x="148" y="114" fill="#cbd5e1" font-size="11" font-style="italic">C</text>`+
            `<text x="135" y="128" fill="#94a3b8" font-size="11" font-style="italic">O</text>`+
            `<text x="118" y="22" fill="#cbd5e1" font-size="11" font-style="italic">z</text></svg>`;
    }

    function riverBridgeSVG(aLabel, bLabel, distLabel) {
        return `<svg viewBox="0 0 300 155" style="width:100%;max-width:290px;height:auto;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">`+
            `<rect width="300" height="155" rx="10" fill="#060f1f" stroke="rgba(96,165,250,0.2)"/>`+
            `<rect x="12" y="62" width="276" height="32" fill="rgba(37,99,235,0.28)" stroke="rgba(96,165,250,0.45)"/>`+
            `<circle cx="62" cy="26" r="3.2" fill="#fbbf24"/><text x="54" y="18" fill="#e2e8f0" font-size="11.5" font-weight="700">A</text>`+
            `<circle cx="238" cy="134" r="3.2" fill="#fbbf24"/><text x="245" y="138" fill="#e2e8f0" font-size="11.5" font-weight="700">B</text>`+
            `<line x1="62" y1="26" x2="62" y2="62" stroke="#94a3b8" stroke-dasharray="3,2"/>`+
            `<line x1="238" y1="94" x2="238" y2="134" stroke="#94a3b8" stroke-dasharray="3,2"/>`+
            `<polyline points="62,26 126,62 126,94 238,134" fill="none" stroke="#60a5fa" stroke-width="2.1"/>`+
            `<text x="67" y="48" fill="#cbd5e1" font-size="10.5">${aLabel}</text>`+
            `<text x="243" y="118" fill="#cbd5e1" font-size="10.5">${bLabel}</text>`+
            `<text x="150" y="82" fill="#93c5fd" font-size="10.5" text-anchor="middle">${distLabel}</text>`+
            `<text x="126" y="57" fill="#fbbf24" font-size="10" text-anchor="middle">E</text>`+
            `<text x="126" y="106" fill="#fbbf24" font-size="10" text-anchor="middle">F</text></svg>`;
    }

    function bookSVG() {
        return `<svg viewBox="0 0 210 158" style="width:100%;max-width:200px;height:auto;display:block;margin:0 auto;" xmlns="http://www.w3.org/2000/svg">`+
            `<rect width="210" height="158" rx="10" fill="#060f1f" stroke="rgba(96,165,250,0.2)"/>`+
            `<rect x="44" y="16" width="122" height="126" fill="rgba(148,163,184,0.08)" stroke="#94a3b8" stroke-width="1.3"/>`+
            `<rect x="64" y="40" width="82" height="78" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1.5"/>`+
            `<text x="105" y="32" fill="#cbd5e1" font-size="10" text-anchor="middle">Lề trên 3 cm</text>`+
            `<text x="105" y="135" fill="#cbd5e1" font-size="10" text-anchor="middle">Lề dưới 3 cm</text>`+
            `<text x="28" y="82" fill="#cbd5e1" font-size="9.5" text-anchor="middle">2cm</text>`+
            `<text x="182" y="82" fill="#cbd5e1" font-size="9.5" text-anchor="middle">2cm</text>`+
            `<text x="105" y="83" fill="#e0f2fe" font-size="10.5" text-anchor="middle">Phần in chữ</text></svg>`;
    }

    window.TOAN_SVG = { bbtSVG, plotFnSVG, boxSVG, prismSVG, pyramidOxyzSVG, tetSVG, tripodSVG, riverBridgeSVG, bookSVG };

    window.BANK_MCQ_CH1 = [
        // --- KON TUM 2024–2025 ---
        {
            id: 'kt_m1_1', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Đường tiệm cận xiên của đồ thị hàm số $y = x - 5 + \\dfrac{1}{x+2}$ là đường thẳng có phương trình',
            options: ['$y = x + 2$', '$y = x + 5$', '$y = x - 2$', '$y = x - 5$'],
            answer: 3, cols2: true,
            sol: 'Vì $\\lim_{x\\to\\pm\\infty} [y - (x - 5)] = \\lim_{x\\to\\pm\\infty} \\dfrac{1}{x+2} = 0$ nên tiệm cận xiên là $y = x - 5$.'
        },
        {
            id: 'kt_m1_2', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Giá trị lớn nhất của hàm số $y = x^3 - 3x^2 + 2$ trên đoạn $[1;4]$ bằng',
            options: ['$18$', '$2$', '$-2$', '$0$'],
            answer: 0, cols2: true,
            sol: '$y\'=3x^2-6x=0\\Rightarrow x=2\\in[1;4]$. Tính $y(1)=0$, $y(2)=-2$, $y(4)=18$. Vậy GTLN là $18$.'
        },
        {
            id: 'kt_m1_3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số đã cho đồng biến trên khoảng nào dưới đây?',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
                cols: ['-∞', '-1', '0', '1', '+∞'],
                ypMarks: ['', '0', '0', '0', ''],
                ypSigns: ['-', '+', '-', '+'],
                yNodes: [
                    { col: 0, v: '+∞', lv: 'top' },
                    { col: 1, v: '-4', lv: 'bot' },
                    { col: 2, v: '3', lv: 'top' },
                    { col: 3, v: '-4', lv: 'bot' },
                    { col: 4, v: '+∞', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[2,3],[3,4]]
            }),
            options: ['$(-1;0)$', '$(-\\infty;3)$', '$(0;1)$', '$(-1;1)$'],
            answer: 0, cols2: true,
            sol: 'Từ bảng biến thiên, $f\'(x) > 0$ trên $(-1;0)$ và $(1;+\\infty)$ nên hàm số đồng biến trên $(-1;0)$.'
        },
        {
            id: 'kt_m1_4', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Tâm đối xứng của đồ thị hàm số $y = \\dfrac{x-2}{x+1}$ có tọa độ là',
            options: ['$(-1;1)$', '$(-2;1)$', '$(1;-2)$', '$(1;-1)$'],
            answer: 0, cols2: true,
            sol: 'Tiệm cận đứng $x=-1$, tiệm cận ngang $y=1$ nên tâm đối xứng là $I(-1;1)$.'
        },
        {
            id: 'kt_m1_5', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = ax^3 + bx^2 + cx + d$ có đồ thị như hình vẽ. Giá trị cực đại của hàm số là',
            diagram: plotFnSVG({
                xDomain: [-2.5, 2.5], yDomain: [-3.2, 3.2],
                fn: x => x*x*x - 3*x,
                guides: [{x:-1,y:2},{x:1,y:-2}],
                xTicks: [{v:-1},{v:1}], yTicks: [{v:2},{v:-2}],
                points: [{x:-1,y:2},{x:1,y:-2}]
            }),
            options: ['$y = 2$', '$x = -1$', '$x = 1$', '$y = -2$'],
            answer: 0, cols2: true,
            sol: 'Đồ thị đạt cực đại tại điểm $(-1;2)$ nên giá trị cực đại là $y_{\\text{CĐ}} = 2$.'
        },
        {
            id: 'kt_m1_6', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Đường tiệm cận đứng của đồ thị hàm số $y = \\dfrac{2x-1}{x+1}$ là đường thẳng có phương trình',
            options: ['$x = 2$', '$x = -1$', '$y = 2$', '$y = -1$'],
            answer: 1, cols2: true,
            sol: 'Mẫu số $x + 1 = 0 \\Leftrightarrow x = -1$ (tử số khác $0$ tại $x=-1$) nên tiệm cận đứng là $x = -1$.'
        },
        {
            id: 'kt_m1_7', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Đường tiệm cận ngang của đồ thị hàm số $y = \\dfrac{x+1}{2x-1}$ là đường thẳng có phương trình',
            options: ['$y = -1$', '$x = \\dfrac{1}{2}$', '$y = \\dfrac{1}{2}$', '$x = -1$'],
            answer: 2, cols2: true,
            sol: '$\\lim_{x\\to\\pm\\infty} \\dfrac{x+1}{2x-1} = \\dfrac{1}{2}$ nên tiệm cận ngang là $y = \\dfrac{1}{2}$.'
        },
        {
            id: 'kt_m1_8', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Đường cong trong hình bên là đồ thị của hàm số nào dưới đây?',
            diagram: plotFnSVG({
                xDomain: [-3.5, 2.5], yDomain: [-4, 6],
                fn: x => (x*x + x - 1)/(x + 1),
                breaks: [-1], asymV: [-1],
                asymLine: [{x1:-3.5,y1:-3.5,x2:2.5,y2:2.5}],
                xTicks: [{v:-1,dx:-6}], yTicks: [{v:-1,dx:-9}]
            }),
            options: [
                '$y = \\dfrac{x^2+x-1}{x+1}$',
                '$y = \\dfrac{x^2-x+1}{x-1}$',
                '$y = x^3 - 3x + 1$',
                '$y = \\dfrac{x-1}{x+1}$'
            ],
            answer: 0, cols2: true,
            sol: 'Đồ thị có tiệm cận đứng $x=-1$ và tiệm cận xiên $y=x$, cắt $Oy$ tại $(0;-1)$ nên ứng với $y = \\dfrac{x^2+x-1}{x+1}$.'
        },

        // --- CẦN THƠ 2025–2026 ---
        {
            id: 'ct_m1_1', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ liên tục trên $[-1;3]$ có bảng biến thiên như sau. Gọi $M, m$ lần lượt là giá trị lớn nhất và nhỏ nhất trên $[-1;3]$. Giá trị $M - m$ bằng',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
                cols: ['-1', '0', '2', '3'],
                ypMarks: ['', '0', '0', ''],
                ypSigns: ['+', '-', '+'],
                yNodes: [
                    { col: 0, v: '0', lv: 'bot' },
                    { col: 1, v: '5', lv: 'top' },
                    { col: 2, v: '1', lv: 'mid' },
                    { col: 3, v: '4', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[2,3]]
            }),
            options: ['$4$', '$5$', '$2$', '$1$'],
            answer: 1, cols2: true,
            sol: 'Trên $[-1;3]$: $M = 5$ (tại $x=0$), $m = 0$ (tại $x=-1$) nên $M - m = 5$.'
        },
        {
            id: 'ct_m1_2', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Đường tiệm cận ngang của đồ thị hàm số đã cho có phương trình là',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "y'", yLabel: 'y',
                cols: ['-∞', '1', '3', '+∞'],
                ypMarks: ['', 'dbar', '0', ''],
                ypSigns: ['+', '+', '-'],
                yNodes: [
                    { col: 0, v: '-1', lv: 'bot' },
                    { col: 1, side: 'l', v: '+∞', lv: 'top' },
                    { col: 1, side: 'r', v: '-∞', lv: 'bot' },
                    { col: 2, v: '2', lv: 'top' },
                    { col: 3, v: '-∞', lv: 'bot' }
                ],
                segs: [[0,1],[2,3],[3,4]]
            }),
            options: ['$y = -1$', '$y = 2$', '$x = 1$', '$y = 1$'],
            answer: 0, cols2: true,
            sol: 'Vì $\\lim_{x\\to -\\infty} f(x) = -1$ (còn $\\lim_{x\\to +\\infty} f(x) = -\\infty$) nên tiệm cận ngang là $y = -1$.'
        },
        {
            id: 'ct_m1_3', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Giá trị nhỏ nhất của hàm số $y = x^3 + 3x^2 - 1$ trên đoạn $[-1;2]$ bằng',
            options: ['$-1$', '$1$', '$19$', '$-5$'],
            answer: 0, cols2: true,
            sol: '$y\'=3x^2+6x=0\\Rightarrow x=0\\in[-1;2]$. Tính $y(-1)=1$, $y(0)=-1$, $y(2)=19$. Vậy GTNN là $-1$.'
        },
        {
            id: 'ct_m1_4', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số đạt cực tiểu tại điểm nào dưới đây?',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
                cols: ['-∞', '0', '2', '+∞'],
                ypMarks: ['', '0', '0', ''],
                ypSigns: ['+', '-', '+'],
                yNodes: [
                    { col: 0, v: '-∞', lv: 'bot' },
                    { col: 1, v: '3', lv: 'top' },
                    { col: 2, v: '-1', lv: 'bot' },
                    { col: 3, v: '+∞', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[2,3]]
            }),
            options: ['$x = 0$', '$x = 2$', '$y = -1$', '$y = 3$'],
            answer: 1, cols2: true,
            sol: '$f\'(x)$ đổi dấu từ $-$ sang $+$ qua $x = 2$ nên hàm số đạt cực tiểu tại điểm $x = 2$.'
        },
        {
            id: 'ct_m1_5', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = \\dfrac{2x-1}{x+1}$. Khẳng định nào sau đây là đúng?',
            options: [
                'Hàm số đồng biến trên $(-\\infty;-1)$ và $(-1;+\\infty)$',
                'Hàm số nghịch biến trên $(-\\infty;-1)$ và $(-1;+\\infty)$',
                'Hàm số đồng biến trên $\\mathbb{R}$',
                'Hàm số có $1$ điểm cực trị'
            ],
            answer: 0,
            sol: '$y\' = \\dfrac{3}{(x+1)^2} > 0,\\ \\forall x \\neq -1$ nên hàm số đồng biến trên từng khoảng $(-\\infty;-1)$ và $(-1;+\\infty)$.'
        },
        {
            id: 'ct_m1_6', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Đường tiệm cận đứng của đồ thị hàm số $y = \\dfrac{x^2+x+1}{x-2}$ là',
            options: ['$x = 2$', '$x = -2$', '$y = 2$', '$y = x + 3$'],
            answer: 0, cols2: true,
            sol: 'Nghiệm mẫu là $x = 2$, tử số tại $x=2$ bằng $7 \\neq 0$ nên tiệm cận đứng là $x = 2$.'
        },
        {
            id: 'ct_m1_7', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đạo hàm $f\'(x) = x(x-1)^2(x+2)$ với mọi $x \\in \\mathbb{R}$. Số điểm cực trị của hàm số là',
            options: ['$1$', '$2$', '$3$', '$0$'],
            answer: 1, cols2: true,
            sol: '$f\'(x)$ chỉ đổi dấu qua hai nghiệm bội lẻ $x = 0$ và $x = -2$ (không đổi dấu qua $x=1$ bội chẵn) nên có $2$ điểm cực trị.'
        },

        // --- HÀ NỘI 2026–2027 ---
        {
            id: 'hn_m1_1', ch: 1, src: 'Sở GD&ĐT Hà Nội 2026–2027',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như hình dưới đây. Giá trị cực tiểu của hàm số đã cho bằng',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
                cols: ['-∞', '-3', '-1', '1', '+∞'],
                ypMarks: ['', '0', 'dbar', '0', ''],
                ypSigns: ['+', '-', '-', '+'],
                yNodes: [
                    { col: 0, v: '-∞', lv: 'bot' },
                    { col: 1, v: '-5', lv: 'top' },
                    { col: 2, side: 'l', v: '-∞', lv: 'bot' },
                    { col: 2, side: 'r', v: '+∞', lv: 'top' },
                    { col: 3, v: '3', lv: 'bot' },
                    { col: 4, v: '+∞', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[3,4],[4,5]]
            }),
            options: ['$3$', '$-5$', '$1$', '$-3$'],
            answer: 0, cols2: true,
            sol: 'Tại $x = 1$, $f\'(x)$ đổi dấu từ $-$ sang $+$ nên giá trị cực tiểu của hàm số bằng $f(1) = 3$.'
        },
        {
            id: 'hn_m1_2', ch: 1, src: 'Sở GD&ĐT Hà Nội 2026–2027',
            q: 'Cho hàm số $y = \\dfrac{ax+b}{cx+d}\\ (c\\neq 0,\\ ad-bc\\neq 0)$ có đồ thị như hình vẽ. Tiệm cận đứng và tiệm cận ngang lần lượt là',
            diagram: plotFnSVG({
                xDomain: [-4.5, 2.5], yDomain: [-3.5, 5.5],
                fn: x => (x - 1)/(x + 1),
                breaks: [-1], asymV: [-1], asymH: [1],
                xTicks: [{v:-1,dx:-6},{v:1}], yTicks: [{v:1,dy:-4},{v:-1}]
            }),
            options: [
                '$x = -1$ và $y = 1$',
                '$x = 1$ và $y = -1$',
                '$x = -1$ và $y = -1$',
                '$x = 1$ và $y = 1$'
            ],
            answer: 0, cols2: true,
            sol: 'Đường tiệm cận đứng (nét đứt dọc) đi qua $x = -1$, đường tiệm cận ngang (nét đứt ngang) đi qua $y = 1$.'
        },
        {
            id: 'hn_m1_3', ch: 1, src: 'Sở GD&ĐT Hà Nội 2026–2027',
            q: 'Tâm đối xứng của đồ thị hàm số $y = \\dfrac{2x-3}{x-1}$ có tọa độ là',
            options: ['$(1;2)$', '$(2;1)$', '$(-1;2)$', '$(1;-2)$'],
            answer: 0, cols2: true,
            sol: 'Tiệm cận đứng $x=1$ và tiệm cận ngang $y=2$ cắt nhau tại tâm đối xứng $I(1;2)$.'
        },
        {
            id: 'hn_m1_4', ch: 1, src: 'Sở GD&ĐT Hà Nội 2026–2027',
            q: 'Hàm số $y = -x^3 + 3x^2 - 1$ nghịch biến trên khoảng nào dưới đây?',
            options: ['$(0;2)$', '$(-\\infty;0)$', '$(2;+\\infty)$', '$(-2;0)$'],
            answer: 2, cols2: true,
            sol: '$y\' = -3x^2 + 6x = -3x(x-2) < 0$ khi $x < 0$ hoặc $x > 2$. Vậy hàm số nghịch biến trên $(2;+\\infty)$.'
        },

        // --- BÌNH MINH – VĨNH LONG 2025–2026 ---
        {
            id: 'bm_m1_1', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Đồ thị hàm số $y = \\dfrac{2x+1}{x}$ có tiệm cận ngang là đường thẳng',
            options: ['$y = 2$', '$x = 0$', '$y = 1$', '$x = 2$'],
            answer: 0, cols2: true,
            sol: '$\\lim_{x\\to\\pm\\infty} \\dfrac{2x+1}{x} = 2$ nên đường tiệm cận ngang là $y = 2$.'
        },
        {
            id: 'bm_m1_2', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đạo hàm $f\'(x) = (x+1)(x-2)^2(3-x)$ với mọi $x\\in\\mathbb{R}$. Hàm số đồng biến trên khoảng nào dưới đây?',
            options: ['$(-1;3)$', '$(-\\infty;-1)$', '$(3;+\\infty)$', '$(-2;0)$'],
            answer: 0, cols2: true,
            sol: 'Vì $(x-2)^2 \\ge 0$ nên $f\'(x) \\ge 0 \\Leftrightarrow (x+1)(3-x) \\ge 0 \\Leftrightarrow -1 \\le x \\le 3$. Hàm số đồng biến trên $(-1;3)$.'
        },

        // --- LÊ HỒNG PHONG – ĐẮK LẮK 2025–2026 ---
        {
            id: 'dl_m1_1', ch: 1, src: 'THPT số 1 Lê Hồng Phong – Đắk Lắk 2025–2026',
            q: 'Giá trị nhỏ nhất của hàm số $y = \\dfrac{x-1}{x+1}$ trên đoạn $[0;3]$ là',
            options: ['$-1$', '$\\dfrac{1}{2}$', '$0$', '$1$'],
            answer: 0, cols2: true,
            sol: '$y\' = \\dfrac{2}{(x+1)^2} > 0$ trên $[0;3]$ nên hàm số đồng biến; GTNN là $y(0) = -1$.'
        },
        {
            id: 'dl_m1_2', ch: 1, src: 'THPT số 1 Lê Hồng Phong – Đắk Lắk 2025–2026',
            q: 'Cho hàm số $y = f(x)$ liên tục trên $\\mathbb{R}$ có bảng xét dấu đạo hàm như sau. Số điểm cực trị của hàm số là',
            diagram: bbtSVG({
                signOnly: true,
                xLabel: 'x', ypLabel: "f'(x)",
                cols: ['-∞', '-2', '0', '2', '4', '+∞'],
                ypMarks: ['', '0', '0', '0', '0', ''],
                ypSigns: ['+', '-', '+', '+', '-']
            }),
            options: ['$1$', '$2$', '$3$', '$4$'],
            answer: 2, cols2: true,
            sol: '$f\'(x)$ đổi dấu $3$ lần tại $x=-2$, $x=0$ và $x=4$ (không đổi dấu tại $x=2$) nên có $3$ điểm cực trị.'
        },

        // --- PT THỰC HÀNH SƯ PHẠM – ĐỒNG NAI 2024–2025 ---
        {
            id: 'dn_m1_1', ch: 1, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có đạo hàm trên $\\mathbb{R}$. Đồ thị hàm số $y = f\'(x)$ như hình vẽ. Hàm số $y = f(x)$ nghịch biến trên khoảng nào dưới đây?',
            diagram: plotFnSVG({
                xDomain: [-3.5, 6.2], yDomain: [-4.5, 4.5],
                fn: x => 0.1*(x+2)*(x-2)*(x-5),
                xTicks: [{v:-2},{v:2},{v:5}],
                label: { x: 4.3, y: 3.1, text: "y = f'(x)" }
            }),
            options: ['$(-\\infty;0)$', '$(0;5)$', '$(-3;-2)$', '$(5;+\\infty)$'],
            answer: 2, cols2: true,
            sol: 'Từ đồ thị $f\'(x)$, ta có $f\'(x) < 0$ trên $(-\\infty;-2)$ và $(2;5)$. Vì $(-3;-2) \\subset (-\\infty;-2)$ nên chọn $(-3;-2)$.'
        },
        {
            id: 'dn_m1_2', ch: 1, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Hàm số nào dưới đây có bảng biến thiên như sau?',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "y'", yLabel: 'y',
                cols: ['-∞', '-1', '1', '+∞'],
                ypMarks: ['', '0', '0', ''],
                ypSigns: ['-', '+', '-'],
                yNodes: [
                    { col: 0, v: '+∞', lv: 'top' },
                    { col: 1, v: '-2', lv: 'bot' },
                    { col: 2, v: '2', lv: 'top' },
                    { col: 3, v: '-∞', lv: 'bot' }
                ],
                segs: [[0,1],[1,2],[2,3]]
            }),
            options: ['$y = x^3 - 3x$', '$y = -x^3 + 3x$', '$y = -x^2 + 2x$', '$y = x^2 - 2x$'],
            answer: 1, cols2: true,
            sol: 'Hàm bậc ba có $\\lim_{x\\to+\\infty} y = -\\infty \\Rightarrow a < 0$, nên chọn $y = -x^3 + 3x$.'
        },
        {
            id: 'dn_m1_3', ch: 1, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số đã cho nghịch biến trên khoảng nào dưới đây?',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
                cols: ['-∞', '1', '3', '+∞'],
                ypMarks: ['', '0', '0', ''],
                ypSigns: ['+', '-', '+'],
                yNodes: [
                    { col: 0, v: '-∞', lv: 'bot' },
                    { col: 1, v: '2', lv: 'top' },
                    { col: 2, v: '0', lv: 'bot' },
                    { col: 3, v: '+∞', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[2,3]]
            }),
            options: ['$(0;2)$', '$(3;+\\infty)$', '$(1;3)$', '$(-\\infty;1)$'],
            answer: 2, cols2: true,
            sol: 'Trên khoảng $(1;3)$ có $f\'(x) < 0$ nên hàm số nghịch biến trên $(1;3)$.'
        },
        {
            id: 'dn_m1_4', ch: 1, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Giá trị cực tiểu của hàm số đã cho bằng',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
                cols: ['-∞', '0', '3', '+∞'],
                ypMarks: ['', '0', '0', ''],
                ypSigns: ['+', '-', '+'],
                yNodes: [
                    { col: 0, v: '-∞', lv: 'bot' },
                    { col: 1, v: '2', lv: 'top' },
                    { col: 2, v: '-4', lv: 'bot' },
                    { col: 3, v: '+∞', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[2,3]]
            }),
            options: ['$-4$', '$3$', '$0$', '$2$'],
            answer: 0, cols2: true,
            sol: 'Theo BBT, hàm số đạt cực tiểu tại $x=3$ với giá trị cực tiểu $y_{\\text{CT}} = -4$.'
        },
        {
            id: 'dn_m1_5', ch: 1, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Cho hàm số $f(x)$ liên tục trên $[-1;5]$ và có đồ thị trên đoạn $[-1;5]$ như hình vẽ. Tổng giá trị lớn nhất và giá trị nhỏ nhất của $f(x)$ trên $[0;5]$ bằng',
            diagram: plotFnSVG({
                xDomain: [-1.5, 5.6], yDomain: [-2.8, 3.8],
                fn: x => -0.25*(x+0.3)*(x-2)*(x-5.2) + 0.35,
                curveX: [-1, 5],
                guides: [{x:5,y:3}],
                xTicks: [{v:-1},{v:2},{v:5}], yTicks: [{v:3},{v:1},{v:-2}]
            }),
            options: ['$-1$', '$1$', '$4$', '$2$'],
            answer: 1, cols2: true,
            sol: 'Trên $[0;5]$: $M = 3$, $m = -2 \\Rightarrow M + m = 3 + (-2) = 1$.'
        },
        {
            id: 'dn_m1_6', ch: 1, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Hàm số nào trong các hàm số sau có đồ thị như hình vẽ bên dưới?',
            diagram: plotFnSVG({
                xDomain: [-4, 3], yDomain: [-5, 6],
                fn: x => (x*x + x + 2)/(x + 1),
                breaks: [-1], asymV: [-1],
                asymLine: [{x1:-4,y1:-4,x2:3,y2:3}],
                xTicks: [{v:-1,dx:-6},{v:1}], yTicks: [{v:2,dx:-8}]
            }),
            options: [
                '$y = x^3 - 3x + 2$',
                '$y = \\dfrac{x+2}{x+1}$',
                '$y = \\dfrac{x^2+2}{x+1}$',
                '$y = \\dfrac{x^2+x+2}{x+1}$'
            ],
            answer: 3, cols2: true,
            sol: 'Đồ thị có TCĐ $x=-1$, không cắt $Ox$ (tử vô nghiệm) và TCX $y=x$ nên là $y = \\dfrac{x^2+x+2}{x+1}$.'
        },
        {
            id: 'dn_m1_7', ch: 1, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Tiệm cận ngang của đồ thị hàm số $y = \\dfrac{1+4x}{x-1}$ là',
            options: ['$y = 1$', '$y = 4$', '$y = -1$', '$y = -4$'],
            answer: 1, cols2: true,
            sol: '$\\lim_{x\\to\\pm\\infty} \\dfrac{1+4x}{x-1} = 4$ nên tiệm cận ngang là $y = 4$.'
        },

        // --- KIÊN GIANG 2024–2025 ---
        {
            id: 'kg_m1_1', ch: 1, src: 'Sở GD&ĐT Kiên Giang 2024–2025',
            q: 'Giá trị lớn nhất của hàm số $f(x) = x^3 + 3x^2 - 9x + 5$ trên đoạn $[0;2]$ bằng',
            options: ['$5$', '$0$', '$7$', '$9$'],
            answer: 2, cols2: true,
            sol: '$f\'(x)=3x^2+6x-9=0 \\Rightarrow x=1\\in[0;2]$. Tính $f(0)=5,\\ f(1)=0,\\ f(2)=7$. Vậy GTLN là $7$.'
        },
        {
            id: 'kg_m1_2', ch: 1, src: 'Sở GD&ĐT Kiên Giang 2024–2025',
            q: 'Tiệm cận xiên của đồ thị hàm số $y = \\dfrac{x^2 + 3x + 5}{x + 2}$ là đường thẳng có phương trình',
            options: ['$y = x + 1$', '$y = x - 1$', '$y = x + 3$', '$y = x + 5$'],
            answer: 0, cols2: true,
            sol: 'Chia đa thức: $y = x + 1 + \\dfrac{3}{x+2}$, do đó tiệm cận xiên là $y = x + 1$.'
        },
        {
            id: 'kg_m1_3', ch: 1, src: 'Sở GD&ĐT Kiên Giang 2024–2025',
            q: 'Hàm số $y = \\dfrac{2x-1}{x+2}$ có bao nhiêu đường tiệm cận?',
            options: ['$1$', '$2$', '$3$', '$0$'],
            answer: 1, cols2: true,
            sol: 'Đồ thị có $1$ tiệm cận đứng $x=-2$ và $1$ tiệm cận ngang $y=2$, tổng cộng $2$ đường tiệm cận.'
        },

        // --- CHUYÊN LÊ HỒNG PHONG – TP.HCM 2024–2025 ---
        {
            id: 'lhp_m1_1', ch: 1, src: 'Chuyên Lê Hồng Phong – TP.HCM 2024–2025',
            q: 'Giá trị nhỏ nhất của hàm số $y = x^4 - 2x^2 + 3$ trên đoạn $[0;\\sqrt{3}]$ bằng',
            options: ['$2$', '$3$', '$6$', '$0$'],
            answer: 0, cols2: true,
            sol: '$y\'=4x^3-4x=0 \\Rightarrow x=0$ hoặc $x=1$. Tính $y(0)=3,\\ y(1)=2,\\ y(\\sqrt{3})=6$. GTNN là $2$.'
        },

        // --- MẠC ĐĨNH CHI – TP.HCM 2025–2026 ---
        {
            id: 'mdc_m1_1', ch: 1, src: 'THPT Mạc Đĩnh Chi – TP.HCM 2025–2026',
            q: 'Hàm số nào trong các hàm số sau có đồ thị có tiệm cận đứng $x=1$, tiệm cận xiên $y=x-2$ và cắt $Oy$ tại $(0;-3)$?',
            options: [
                '$y = \\dfrac{x^2-3x+3}{x-1}$',
                '$y = \\dfrac{x^2-x+1}{x-1}$',
                '$y = \\dfrac{x^2-3x+1}{x-1}$',
                '$y = \\dfrac{x^2+x-3}{x-1}$'
            ],
            answer: 0, cols2: true,
            sol: 'Ta có $\\dfrac{x^2-3x+3}{x-1} = x - 2 + \\dfrac{1}{x-1}$: TCĐ $x=1$, TCX $y=x-2$ và $y(0)=-3$.'
        },

        // --- SỞ VĨNH LONG 2024–2025 ---
        {
            id: 'vl_m1_1', ch: 1, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Đồ thị hàm số $y = x + 2 + \\dfrac{1}{x-1}$ có tâm đối xứng là',
            options: ['$I(-1;1)$', '$I(3;1)$', '$I(1;3)$', '$I(-1;3)$'],
            answer: 2, cols2: true,
            sol: 'TCĐ $x = 1$, TCX $y = x + 2$. Tại $x = 1$, $y = 3$ nên tâm đối xứng là $I(1;3)$.'
        },
        {
            id: 'vl_m1_2', ch: 1, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Một vật được ném thẳng đứng từ độ cao $3\\text{ m}$ với vận tốc ban đầu $20\\text{ m/s}$ có phương trình $h(t) = 3 + 20t - 4{,}9t^2$. Vận tốc của vật sau $2$ giây là',
            options: ['$0{,}8\\text{ m/s}$', '$0{,}4\\text{ m/s}$', '$0{,}2\\text{ m/s}$', '$0{,}1\\text{ m/s}$'],
            answer: 1, cols2: true,
            sol: '$v(t) = h\'(t) = 20 - 9{,}8t \\Rightarrow v(2) = 20 - 19{,}6 = 0{,}4\\text{ m/s}$.'
        },
        {
            id: 'vl_m1_3', ch: 1, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ. Đường tiệm cận đứng của đồ thị hàm số đã cho là',
            diagram: plotFnSVG({
                xDomain: [-3, 4], yDomain: [-4, 5],
                fn: x => (x + 2)/(1 - x),
                breaks: [1], asymV: [1], asymH: [-1],
                xTicks: [{v:1,dx:6}], yTicks: [{v:-1,dx:-10},{v:2,dx:-8}]
            }),
            options: ['$x = 0$', '$y = 1$', '$x = 1$', '$x = -1$'],
            answer: 2, cols2: true,
            sol: 'Từ đồ thị, nhánh đồ thị tiến sát đường thẳng đứng $x = 1$ nên TCĐ là $x = 1$.'
        },
        {
            id: 'vl_m1_4', ch: 1, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Giá trị cực đại của hàm số $y = f(x)$ là',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
                cols: ['-∞', '2', '3', '+∞'],
                ypMarks: ['', '0', '0', ''],
                ypSigns: ['-', '+', '-'],
                yNodes: [
                    { col: 0, v: '+∞', lv: 'top' },
                    { col: 1, v: '-1', lv: 'bot' },
                    { col: 2, v: '2', lv: 'top' },
                    { col: 3, v: '-∞', lv: 'bot' }
                ],
                segs: [[0,1],[1,2],[2,3]]
            }),
            options: ['$x = 2$', '$x = 3$', '$y = -1$', '$y = 2$'],
            answer: 3, cols2: true,
            sol: 'Hàm số đạt cực đại tại $x=3$ với giá trị cực đại $y = 2$.'
        },
        {
            id: 'vl_m1_5', ch: 1, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Hàm số $y = -x^4 + 8x^2 + 6$ đồng biến trên khoảng nào dưới đây?',
            options: ['$(-2;0)$ và $(2;+\\infty)$', '$(-\\infty;-2)$ và $(0;2)$', '$(-\\infty;-2)$ và $(2;+\\infty)$', '$(-2;2)$'],
            answer: 1,
            sol: '$y\' = -4x^3 + 16x = -4x(x^2-4) > 0 \\Leftrightarrow x\\in(-\\infty;-2)\\cup(0;2)$.'
        },
        {
            id: 'vl_m1_6', ch: 1, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Tìm giá trị nhỏ nhất của hàm số $y = \\dfrac{x^3}{3} + 2x^2 - 5x + 1$ trên đoạn $[-1;3]$.',
            options: ['$13$', '$-\\dfrac{5}{3}$', '$\\dfrac{23}{3}$', '$\\dfrac{5}{3}$'],
            answer: 1, cols2: true,
            sol: '$y\'=x^2+4x-5=0 \\Rightarrow x=1\\in[-1;3]$. Tính $y(-1)=\\dfrac{23}{3}$, $y(1)=-\\dfrac{5}{3}$, $y(3)=13$. Vậy GTNN là $-\\dfrac{5}{3}$.'
        },

        // --- ÔN TẬP KTCK1 – TOÁN 12 ---
        {
            id: 'ot_m1_1', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Đường tiệm cận đứng của đồ thị hàm số $y = \\dfrac{x-1}{x+2}$ là',
            options: ['$x = -2$', '$x = 1$', '$x = 2$', '$x = -1$'],
            answer: 0, cols2: true,
            sol: 'Mẫu số $x+2=0 \\Leftrightarrow x=-2$ (tử số khác $0$) nên TCĐ là $x = -2$.'
        },
        {
            id: 'ot_m1_2', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Đồ thị của hàm số nào dưới đây có dạng như đường cong trong hình vẽ?',
            diagram: plotFnSVG({
                xDomain: [-2.4, 2.4], yDomain: [-3, 5],
                fn: x => x*x*x - 3*x + 1,
                xTicks: [{v:-1},{v:1}], yTicks: [{v:1},{v:3},{v:-1}]
            }),
            options: ['$y = -x^4 + 2x^2 + 1$', '$y = -x^3 + 3x + 1$', '$y = x^3 + 3x + 1$', '$y = x^3 - 3x + 1$'],
            answer: 3, cols2: true,
            sol: 'Hàm bậc ba có nhánh phải đi lên ($a>0$) và có $2$ cực trị tại $x=\\pm 1$ nên là $y = x^3 - 3x + 1$.'
        },
        {
            id: 'ot_m1_3', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Giá trị cực tiểu của hàm số bằng',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "y'", yLabel: 'y',
                cols: ['-∞', '-1', '3', '+∞'],
                ypMarks: ['', '0', '0', ''],
                ypSigns: ['+', '-', '+'],
                yNodes: [
                    { col: 0, v: '-∞', lv: 'bot' },
                    { col: 1, v: '5', lv: 'top' },
                    { col: 2, v: '1', lv: 'bot' },
                    { col: 3, v: '+∞', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[2,3]]
            }),
            options: ['$1$', '$5$', '$-1$', '$3$'],
            answer: 0, cols2: true,
            sol: 'Tại $x=3$, $y\'$ đổi dấu từ $-$ sang $+$ nên giá trị cực tiểu là $y = 1$.'
        },
        {
            id: 'ot_m1_4', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Một doanh nghiệp dự kiến lợi nhuận khi sản xuất $x$ sản phẩm ($0 \\le x \\le 300$) là $y = -x^3 + 300x^2$ (đồng). Hỏi cần sản xuất bao nhiêu sản phẩm để lợi nhuận cao nhất?',
            options: ['$200$', '$250$', '$100$', '$150$'],
            answer: 0, cols2: true,
            sol: '$y\' = -3x^2 + 600x = 0 \\Rightarrow x = 200 \\in [0;300]$. Tại $x=200$ lợi nhuận đạt GTLN.'
        },
        {
            id: 'ot_m1_5', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $y = f(x)$ có đạo hàm $f\'(x) = (x-2)^2(1-x)$ với mọi $x\\in\\mathbb{R}$. Hàm số đã cho đồng biến trên khoảng nào dưới đây?',
            options: ['$(1;+\\infty)$', '$(-\\infty;1)$', '$(2;+\\infty)$', '$(1;2)$'],
            answer: 1, cols2: true,
            sol: 'Vì $(x-2)^2 \\ge 0$ nên $f\'(x) \\ge 0 \\Leftrightarrow 1-x \\ge 0 \\Leftrightarrow x \\le 1$. Đồng biến trên $(-\\infty;1)$.'
        },
        {
            id: 'ot_m1_6', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $y = f(x)$ liên tục trên $\\mathbb{R}$, có đạo hàm $f\'(x) = (x+1)(x-1)^2(x-2)^3$. Số điểm cực trị của hàm số $y = f(x)$ là',
            options: ['$2$', '$0$', '$3$', '$1$'],
            answer: 0, cols2: true,
            sol: '$f\'(x)$ chỉ đổi dấu qua các nghiệm bội lẻ $x = -1$ và $x = 2$ nên có $2$ điểm cực trị.'
        },
        {
            id: 'ot_m1_7', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Tiệm cận ngang của đồ thị hàm số $y = \\dfrac{4x+1}{x-1}$ là',
            options: ['$y = \\dfrac{1}{4}$', '$y = -1$', '$y = 4$', '$y = 1$'],
            answer: 2, cols2: true,
            sol: '$\\lim_{x\\to\\pm\\infty} \\dfrac{4x+1}{x-1} = 4$ nên TCN là $y = 4$.'
        },
        {
            id: 'ot_m1_8', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số đã cho nghịch biến trên khoảng nào dưới đây?',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "y'", yLabel: 'y',
                cols: ['-∞', '-1', '0', '1', '+∞'],
                ypMarks: ['', '0', '0', '0', ''],
                ypSigns: ['-', '+', '-', '+'],
                yNodes: [
                    { col: 0, v: '+∞', lv: 'top' },
                    { col: 1, v: '-2', lv: 'bot' },
                    { col: 2, v: '3', lv: 'top' },
                    { col: 3, v: '-2', lv: 'bot' },
                    { col: 4, v: '+∞', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[2,3],[3,4]]
            }),
            options: ['$(1;+\\infty)$', '$(-1;0)$', '$(-\\infty;0)$', '$(0;1)$'],
            answer: 3, cols2: true,
            sol: 'Từ bảng biến thiên, $y\' < 0$ trên $(-\\infty;-1)$ và $(0;1)$ nên chọn $(0;1)$.'
        },
        {
            id: 'ot_m1_9', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như hình vẽ. Tổng số đường tiệm cận đứng và tiệm cận ngang của đồ thị hàm số là',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "y'", yLabel: 'y',
                cols: ['-∞', '0', '1', '+∞'],
                ypMarks: ['', 'dbar', '0', ''],
                ypSigns: ['-', '-', '+'],
                yNodes: [
                    { col: 0, v: '2', lv: 'top' },
                    { col: 1, side: 'l', v: '-4', lv: 'bot' },
                    { col: 1, side: 'r', v: '+∞', lv: 'top' },
                    { col: 2, v: '-2', lv: 'bot' },
                    { col: 3, v: '+∞', lv: 'top' }
                ],
                segs: [[0,1],[2,3],[3,4]]
            }),
            options: ['$1$', '$2$', '$3$', '$4$'],
            answer: 1, cols2: true,
            sol: 'TCN duy nhất: $y = 2$ (khi $x\\to-\\infty$). TCĐ duy nhất: $x = 0$ (vì $\\lim_{x\\to 0^+} y = +\\infty$). Tổng cộng $2$ đường.'
        },
        {
            id: 'ot_m1_10', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Giá trị lớn nhất của hàm số $f(x) = x^3 - 3x + 2$ trên đoạn $[-3;3]$ bằng',
            options: ['$4$', '$-16$', '$20$', '$0$'],
            answer: 2, cols2: true,
            sol: '$f\'(x)=3x^2-3=0\\Rightarrow x=\\pm 1$. Tính $f(-3)=-16,\\ f(-1)=4,\\ f(1)=0,\\ f(3)=20$. GTLN là $20$.'
        },
        {
            id: 'ot_m1_11', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $f(x)$ liên tục trên đoạn $[-2;3]$ có đồ thị như hình vẽ. Gọi $m, M$ là GTNN và GTLN trên $[-2;3]$. Giá trị $m + M$ bằng',
            diagram: plotFnSVG({
                xDomain: [-2.5, 3.6], yDomain: [-3.8, 4.8],
                fn: x => 0.35*(x+2)*(x-1)*(x-3) + 0.5,
                curveX: [-2, 3],
                guides: [{x:-1,y:4},{x:2,y:-3}],
                xTicks: [{v:-2},{v:-1},{v:1},{v:3}], yTicks: [{v:4},{v:-3}]
            }),
            options: ['$7$', '$1$', '$3$', '$5$'],
            answer: 1, cols2: true,
            sol: 'Từ đồ thị: $M = 4$, $m = -3$ nên $m + M = -3 + 4 = 1$.'
        },
        {
            id: 'ot_m1_12', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $f(x)$ có bảng xét dấu của $f\'(x)$ như sau. Số điểm cực trị của hàm số đã cho là',
            diagram: bbtSVG({
                signOnly: true,
                xLabel: 'x', ypLabel: "f'(x)",
                cols: ['-∞', '-1', '0', '1', '+∞'],
                ypMarks: ['', '0', '0', '0', ''],
                ypSigns: ['+', '-', '-', '+']
            }),
            options: ['$0$', '$2$', '$1$', '$3$'],
            answer: 1, cols2: true,
            sol: '$f\'(x)$ đổi dấu tại $x = -1$ ($+$ sang $-$) và $x = 1$ ($-$ sang $+$) nên có $2$ điểm cực trị.'
        },
        {
            id: 'ot_m1_13', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Tiệm cận đứng của đồ thị hàm số $y = \\dfrac{3x+2}{x-2}$ là đường thẳng có phương trình',
            options: ['$x = 3$', '$y = 2$', '$x = 2$', '$y = 3$'],
            answer: 2, cols2: true,
            sol: 'Mẫu số bằng $0$ khi $x = 2$, tử số khác $0$ nên TCĐ là $x = 2$.'
        },
        {
            id: 'ot_m1_14', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $y = f(x)$ liên tục và có bảng biến thiên trên đoạn $[-1;3]$ như hình vẽ. GTLN và GTNN là $M, m$. Tính $M - 2m$.',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "y'", yLabel: 'y',
                cols: ['-1', '0', '2', '3'],
                ypMarks: ['', '0', '0', ''],
                ypSigns: ['+', '-', '+'],
                yNodes: [
                    { col: 0, v: '0', lv: 'bot' },
                    { col: 1, v: '5', lv: 'top' },
                    { col: 2, v: '1', lv: 'mid' },
                    { col: 3, v: '4', lv: 'top' }
                ],
                segs: [[0,1],[1,2],[2,3]]
            }),
            options: ['$2$', '$3$', '$5$', '$4$'],
            answer: 2, cols2: true,
            sol: 'Từ BBT trên $[-1;3]$: $M = 5,\\ m = 0 \\Rightarrow M - 2m = 5$.'
        },
        {
            id: 'ot_m1_15', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Giá trị cực đại của hàm số $y = f(x)$ bằng',
            diagram: bbtSVG({
                xLabel: 'x', ypLabel: "y'", yLabel: 'y',
                cols: ['-∞', '-3', '-2', '1', '+∞'],
                ypMarks: ['', '0', 'dbar', '0', ''],
                ypSigns: ['-', '+', '+', '-'],
                yNodes: [
                    { col: 0, v: '+∞', lv: 'top' },
                    { col: 1, v: '5', lv: 'bot' },
                    { col: 2, side: 'l', v: '+∞', lv: 'top' },
                    { col: 2, side: 'r', v: '-∞', lv: 'bot' },
                    { col: 3, v: '0', lv: 'top' },
                    { col: 4, v: '-∞', lv: 'bot' }
                ],
                segs: [[0,1],[1,2],[3,4],[4,5]]
            }),
            options: ['$1$', '$5$', '$-3$', '$0$'],
            answer: 3, cols2: true,
            sol: 'Tại $x=1$, $y\'$ đổi dấu từ $+$ sang $-$ nên giá trị cực đại là $y_{\\text{CĐ}} = 0$.'
        },
        {
            id: 'ot_m1_16', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Đồ thị hàm số $y = \\dfrac{1-2x}{x+1}$ có tâm đối xứng là điểm nào sau đây?',
            options: ['$P(1;-1)$', '$M(-1;1)$', '$I(-1;-2)$', '$I(-2;-1)$'],
            answer: 2, cols2: true,
            sol: 'TCĐ $x = -1$, TCN $y = -2$ nên tâm đối xứng là $I(-1;-2)$.'
        },
        {
            id: 'ot_m1_17', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $f(x) = ax^3 + bx^2 + cx + d$ có đồ thị như hình vẽ. Hàm số đạt cực tiểu tại:',
            diagram: plotFnSVG({
                xDomain: [-1.5, 3.3], yDomain: [-2.8, 3.2],
                fn: x => x*x*x - 3*x*x + 2,
                guides: [{x:2,y:-2}],
                xTicks: [{v:-1},{v:2},{v:3}], yTicks: [{v:2},{v:-2}]
            }),
            options: ['$x = 0$', '$y = 0$', '$x = 2$', '$y = -2$'],
            answer: 2, cols2: true,
            sol: 'Điểm cực tiểu của đồ thị là $(2;-2)$ nên hàm số đạt cực tiểu tại $x = 2$.'
        },
        {
            id: 'ot_m1_18', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Đường cong trong hình vẽ là đồ thị của hàm số nào dưới đây?',
            diagram: plotFnSVG({
                xDomain: [-3.5, 3.5], yDomain: [-4.5, 4.5],
                fn: x => (x - 1)/(x + 1),
                breaks: [-1], asymV: [-1], asymH: [1],
                xTicks: [{v:-1,dx:-6},{v:1}], yTicks: [{v:1,dy:-4},{v:-1}]
            }),
            options: [
                '$y = \\dfrac{x^2+3x+1}{x+3}$',
                '$y = \\dfrac{-2x+1}{2x+2}$',
                '$y = \\dfrac{x-1}{x+1}$',
                '$y = x^3 - 3x^2$'
            ],
            answer: 2, cols2: true,
            sol: 'Đồ thị có TCĐ $x = -1$, TCN $y = 1$ và cắt trục hoành tại $(1;0)$ nên là $y = \\dfrac{x-1}{x+1}$.'
        },
        {
            id: 'ot_m1_19', ch: 1, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ. Hàm số $y = f(x)$ nghịch biến trên khoảng nào dưới đây?',
            diagram: plotFnSVG({
                xDomain: [-1.4, 3.6], yDomain: [-2.8, 3.6],
                fn: x => -x*x*x + 3*x*x - 2,
                guides: [{x:2,y:2}],
                xTicks: [{v:1},{v:2},{v:3}], yTicks: [{v:2},{v:-2}]
            }),
            options: ['$(-1;2)$', '$(2;3)$', '$(-2;2)$', '$(1;+\\infty)$'],
            answer: 1, cols2: true,
            sol: 'Đồ thị đi xuống trên khoảng $(2;+\\infty)$, trong đó chứa $(2;3)$ nên hàm số nghịch biến trên $(2;3)$.'
        }
    ];

    window.BANK_MCQ_CH2 = [
        // --- KON TUM 2024–2025 (121 & 122) ---
        {
            id: 'kt_m2_1', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{a}=(2;-3;3)$ và $\\vec{b}=(0;2;-1)$. Tọa độ của vectơ $\\vec{u}=2\\vec{a}+3\\vec{b}$ bằng',
            options: ['$(4;1;3)$', '$(4;0;3)$', '$(4;3;3)$', '$(4;0;-3)$'],
            answer: 1, cols2: true,
            sol: '$2\\vec{a}=(4;-6;6),\\; 3\\vec{b}=(0;6;-3) \\Rightarrow \\vec{u}=(4;0;3)$.'
        },
        {
            id: 'kt_m2_2', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(2;-1;-3)$ và $\\vec{v}=(1;3;-2)$. Tích vô hướng $\\vec{u}\\cdot\\vec{v}$ bằng',
            options: ['$7$', '$-5$', '$5$', '$-7$'],
            answer: 2, cols2: true,
            sol: '$\\vec{u}\\cdot\\vec{v} = 2\\cdot 1 + (-1)\\cdot 3 + (-3)\\cdot(-2) = 2 - 3 + 6 = 5$.'
        },
        {
            id: 'kt_m2_3', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(3;1;-1)$ và $B(-1;5;7)$. Tọa độ trung điểm của đoạn thẳng $AB$ bằng',
            options: ['$(2;6;6)$', '$(-4;4;8)$', '$(-1;3;-3)$', '$(1;3;3)$'],
            answer: 3, cols2: true,
            sol: '$M\\left(\\dfrac{3+(-1)}{2};\\dfrac{1+5}{2};\\dfrac{-1+7}{2}\\right) = (1;3;3)$.'
        },
        {
            id: 'kt_m2_4', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$ (tham khảo hình vẽ). Khẳng định nào sau đây là đúng?',
            diagram: boxSVG(),
            options: [
                '$\\overrightarrow{BA}+\\overrightarrow{BD}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$',
                '$\\overrightarrow{BA\'}+\\overrightarrow{BC}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$',
                '$\\overrightarrow{AB}+\\overrightarrow{CB}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$',
                '$\\overrightarrow{BA}+\\overrightarrow{BC}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$'
            ],
            answer: 3, cols2: false,
            sol: 'Áp dụng quy tắc hình hộp tại đỉnh $B$: $\\overrightarrow{BA}+\\overrightarrow{BC}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$.'
        },
        {
            id: 'kt_m2_5', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(-1;0;3)$ và $B(1;4;5)$. Tọa độ trung điểm của đoạn thẳng $AB$ bằng',
            options: ['$(0;2;4)$', '$(0;4;8)$', '$(2;4;2)$', '$(-2;-4;-2)$'],
            answer: 0, cols2: true,
            sol: 'Trung điểm $M\\left(\\dfrac{-1+1}{2};\\dfrac{0+4}{2};\\dfrac{3+5}{2}\\right)=(0;2;4)$.'
        },
        {
            id: 'kt_m2_6', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(1;-2;-3)$ và $\\vec{v}=(1;3;-2)$. Tích vô hướng $\\vec{u}\\cdot\\vec{v}$ bằng',
            options: ['$-1$', '$5$', '$1$', '$-5$'],
            answer: 2, cols2: true,
            sol: '$\\vec{u}\\cdot\\vec{v}=1\\cdot 1 + (-2)\\cdot 3 + (-3)\\cdot(-2) = 1 - 6 + 6 = 1$.'
        },
        {
            id: 'kt_m2_7', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{a}=(2;-3;3)$ và $\\vec{b}=(0;2;-1)$. Tọa độ của vectơ $\\vec{u}=3\\vec{a}+2\\vec{b}$ bằng',
            options: ['$(6;-5;-7)$', '$(6;-4;7)$', '$(6;-5;7)$', '$(6;5;7)$'],
            answer: 2, cols2: true,
            sol: '$3\\vec{a}=(6;-9;9),\\; 2\\vec{b}=(0;4;-2) \\Rightarrow \\vec{u}=(6;-5;7)$.'
        },
        {
            id: 'kt_m2_8', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$ (tham khảo hình vẽ). Khẳng định nào sau đây là đúng?',
            diagram: boxSVG(),
            options: [
                '$\\overrightarrow{CB}+\\overrightarrow{CD\'}+\\overrightarrow{CC\'}=\\overrightarrow{CA\'}$',
                '$\\overrightarrow{CA}+\\overrightarrow{CD}+\\overrightarrow{CC\'}=\\overrightarrow{CA\'}$',
                '$\\overrightarrow{CB}+\\overrightarrow{CD}+\\overrightarrow{CB\'}=\\overrightarrow{CA\'}$',
                '$\\overrightarrow{CB}+\\overrightarrow{CD}+\\overrightarrow{CC\'}=\\overrightarrow{CA\'}$'
            ],
            answer: 3, cols2: false,
            sol: 'Áp dụng quy tắc hình hộp tại đỉnh $C$: $\\overrightarrow{CB}+\\overrightarrow{CD}+\\overrightarrow{CC\'}=\\overrightarrow{CA\'}$.'
        },

        // --- CẦN THƠ THPT & GDTX 2025–2026 ---
        {
            id: 'ct_m2_1', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$. Vectơ $\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AA\'}$ bằng',
            diagram: boxSVG(),
            options: ['$\\overrightarrow{AC}$', '$\\overrightarrow{AD\'}$', '$\\overrightarrow{AC\'}$', '$\\overrightarrow{AB\'}$'],
            answer: 2, cols2: true,
            sol: 'Áp dụng quy tắc hình hộp tại đỉnh $A$: $\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AA\'}=\\overrightarrow{AC\'}$.'
        },
        {
            id: 'ct_m2_2', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=-2\\vec{i}+\\vec{j}+3\\vec{k}$. Tọa độ của vectơ $\\vec{a}$ là',
            options: ['$(0;-2;3)$', '$(2;1;3)$', '$(-2;1;3)$', '$(-2;3;0)$'],
            answer: 2, cols2: true,
            sol: 'Từ biểu diễn theo các vectơ đơn vị $\\vec{i},\\vec{j},\\vec{k}$ suy ra $\\vec{a}=(-2;1;3)$.'
        },
        {
            id: 'ct_m2_3', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=(2;-1;3)$ và $\\vec{b}=(1;0;-2)$. Tọa độ của vectơ $\\vec{a}-2\\vec{b}$ là',
            options: ['$(1;-1;5)$', '$(4;-1;-1)$', '$(3;-1;1)$', '$(0;-1;7)$'],
            answer: 3, cols2: true,
            sol: '$2\\vec{b}=(2;0;-4) \\Rightarrow \\vec{a}-2\\vec{b}=(2-2;-1-0;3-(-4))=(0;-1;7)$.'
        },
        {
            id: 'ct_m2_4', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hình bình hành $ABCD$ với $A(1;-1;2),\\; B(3;3;3),\\; C(-1;-2;2)$. Tọa độ điểm $D$ là',
            options: ['$(3;-6;1)$', '$(3;-6;-1)$', '$(-3;-6;1)$', '$(-3;-6;-1)$'],
            answer: 2, cols2: true,
            sol: '$\\overrightarrow{AD}=\\overrightarrow{BC}=(-4;-5;-1) \\Rightarrow D=(1-4;-1-5;2-1)=(-3;-6;1)$.'
        },
        {
            id: 'ct_m2_5', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho tứ diện đều $ABCD$ có cạnh bằng $a$. Tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{AC}$ bằng',
            options: ['$\\dfrac{\\sqrt{3}a^2}{2}$', '$\\dfrac{a^2}{2}$', '$-\\dfrac{\\sqrt{3}a^2}{2}$', '$-\\dfrac{a^2}{2}$'],
            answer: 1, cols2: true,
            sol: '$\\triangle ABC$ đều cạnh $a \\Rightarrow \\overrightarrow{AB}\\cdot\\overrightarrow{AC}=a^2\\cos 60^\\circ=\\dfrac{a^2}{2}$.'
        },
        {
            id: 'ct_m2_6', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trên phần mềm mô phỏng điều khiển drone trong $Oxyz$, ba drone đang ở tọa độ $A(1;1;1),\\; B(5;7;9),\\; C(9;11;14)$. Gọi $d_1,d_2,d_3$ là khoảng cách giữa từng cặp drone. Giá trị $d_1+d_2+d_3$ bằng (làm tròn hàng phần chục)',
            options: ['$40{,}5$', '$37{,}1$', '$36{,}6$', '$30{,}1$'],
            answer: 2, cols2: true,
            sol: '$AB=2\\sqrt{29},\\; BC=\\sqrt{57},\\; CA=3\\sqrt{37} \\Rightarrow AB+BC+CA \\approx 36{,}6$.'
        },
        {
            id: 'ct_m2_7', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=(2;-1;3)$ và $\\vec{b}=(1;0;-2)$. Tọa độ của vectơ $\\vec{a}+\\vec{b}$ là',
            options: ['$(4;-1;-1)$', '$(1;-1;5)$', '$(3;-1;1)$', '$(1;-1;-5)$'],
            answer: 2, cols2: true,
            sol: '$\\vec{a}+\\vec{b}=(2+1;-1+0;3+(-2))=(3;-1;1)$.'
        },
        {
            id: 'ct_m2_8', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hai vectơ $\\vec{a},\\vec{b}$ thỏa mãn $|\\vec{a}|=|\\vec{b}|=4$ và $(\\vec{a},\\vec{b})=60^\\circ$. Tích vô hướng $\\vec{a}\\cdot\\vec{b}$ bằng',
            options: ['$-8\\sqrt{3}$', '$8$', '$-8$', '$8\\sqrt{3}$'],
            answer: 1, cols2: true,
            sol: '$\\vec{a}\\cdot\\vec{b}=4\\cdot 4\\cdot\\cos 60^\\circ = 8$.'
        },
        {
            id: 'ct_m2_9', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trên phần mềm mô phỏng điều khiển drone trong $Oxyz$, ba drone ở tọa độ $A(1;1;2),\\; B(6;7;9),\\; C(8;11;14)$. Tổng khoảng cách giữa mỗi cặp drone $d_1+d_2+d_3$ bằng (làm tròn hàng phần chục)',
            options: ['$34{,}3$', '$37{,}1$', '$36{,}6$', '$35{,}4$'],
            answer: 0, cols2: true,
            sol: '$AB=\\sqrt{110},\\; AC=\\sqrt{293},\\; BC=\\sqrt{45} \\Rightarrow AB+AC+BC \\approx 34{,}31 \\approx 34{,}3$.'
        },

        // --- BÌNH MINH – VĨNH LONG 2025–2026 ---
        {
            id: 'bm_m2_1', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Trong không gian $Oxyz$, cho vectơ $\\vec{u}=\\vec{j}-4\\vec{k}$. Tọa độ của vectơ $\\vec{u}$ là',
            options: ['$(0;-1;4)$', '$(0;1;-4)$', '$(1;-4;0)$', '$(1;0;-4)$'],
            answer: 1, cols2: true,
            sol: '$\\vec{u}=0\\vec{i}+1\\vec{j}-4\\vec{k} \\Rightarrow \\vec{u}=(0;1;-4)$.'
        },
        {
            id: 'bm_m2_2', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Chọn mệnh đề sai. Trong không gian, cho hình hộp $ABCD.A\'B\'C\'D\'$.',
            diagram: boxSVG(),
            options: [
                '$\\overrightarrow{CA\'}=\\overrightarrow{CB}+\\overrightarrow{CD}+\\overrightarrow{CC\'}$',
                '$\\overrightarrow{AC\'}=\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AA\'}$',
                '$\\overrightarrow{BD}=\\overrightarrow{BA}+\\overrightarrow{BC}+\\overrightarrow{BB\'}$',
                '$\\overrightarrow{C\'A\'}=\\overrightarrow{C\'B\'}+\\overrightarrow{C\'D\'}$'
            ],
            answer: 2, cols2: false,
            sol: 'Theo quy tắc hình hộp tại $B$, $\\overrightarrow{BA}+\\overrightarrow{BC}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}\\ne\\overrightarrow{BD}$.'
        },
        {
            id: 'bm_m2_3', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Cho hình lập phương $ABCD.A\'B\'C\'D\'$. Khẳng định nào sau đây là sai?',
            diagram: boxSVG(),
            options: [
                '$(\\overrightarrow{AB};\\overrightarrow{A\'D\'})=90^\\circ$',
                '$(\\overrightarrow{AC};\\overrightarrow{B\'D\'})=90^\\circ$',
                '$(\\overrightarrow{A\'A};\\overrightarrow{CB\'})=45^\\circ$',
                '$(\\overrightarrow{AB};\\overrightarrow{A\'C\'})=45^\\circ$'
            ],
            answer: 2, cols2: true,
            sol: 'Vì $\\overrightarrow{A\'A}=\\overrightarrow{B\'B}$ nên $(\\overrightarrow{A\'A};\\overrightarrow{CB\'})=(\\overrightarrow{B\'B};\\overrightarrow{CB\'})=180^\\circ-45^\\circ=135^\\circ\\ne 45^\\circ$.'
        },

        // --- SỐ 1 LÊ HỒNG PHONG – ĐẮK LẮK 2025–2026 ---
        {
            id: 'dl_m2_1', ch: 2, src: 'THPT số 1 Lê Hồng Phong – Đắk Lắk 2025–2026',
            q: 'Cho hình lập phương $ABCD.A\'B\'C\'D\'$. Vectơ bằng vectơ $\\overrightarrow{AD}$ là',
            diagram: boxSVG(),
            options: ['$\\overrightarrow{B\'C\'}$', '$\\overrightarrow{DA}$', '$\\overrightarrow{CB}$', '$\\overrightarrow{AB}$'],
            answer: 0, cols2: true,
            sol: 'Hai vectơ $\\overrightarrow{AD}$ và $\\overrightarrow{B\'C\'}$ cùng hướng và có độ dài bằng nhau.'
        },
        {
            id: 'dl_m2_2', ch: 2, src: 'THPT số 1 Lê Hồng Phong – Đắk Lắk 2025–2026',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=(1;2;-3)$ và $\\vec{b}=(-2;2;0)$. Tọa độ vectơ $\\vec{c}=\\vec{a}-\\vec{b}$ là',
            options: ['$(-3;0;3)$', '$(3;0;3)$', '$(3;0;-3)$', '$(-1;4;-3)$'],
            answer: 2, cols2: true,
            sol: '$\\vec{c}=(1-(-2);2-2;-3-0)=(3;0;-3)$.'
        },
        {
            id: 'dl_m2_3', ch: 2, src: 'THPT số 1 Lê Hồng Phong – Đắk Lắk 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hai điểm $M(2;1;2)$ và $N(4;5;-6)$. Tọa độ trung điểm $I$ của đoạn thẳng $MN$ là',
            options: ['$I(6;6;-4)$', '$I(3;3;-2)$', '$I(-2;-4;8)$', '$I(3;-3;2)$'],
            answer: 1, cols2: true,
            sol: '$I\\left(\\dfrac{2+4}{2};\\dfrac{1+5}{2};\\dfrac{2-6}{2}\\right)=(3;3;-2)$.'
        },
        {
            id: 'dl_m2_4', ch: 2, src: 'THPT số 1 Lê Hồng Phong – Đắk Lắk 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(3;1;1)$ và $\\vec{v}=(1;2;-2)$. Vectơ $\\vec{w}$ (khác $\\vec{0}$) vuông góc với cả hai vectơ $\\vec{u},\\vec{v}$ là',
            options: ['$(4;7;5)$', '$(4;-7;5)$', '$(-4;5;7)$', '$(-4;7;5)$'],
            answer: 3, cols2: true,
            sol: 'Tích có hướng $[\\vec{u},\\vec{v}] = (1(-2)-1\\cdot 2;\\; 1\\cdot 1 - 3(-2);\\; 3\\cdot 2 - 1\\cdot 1) = (-4;7;5)$.'
        },

        // --- KIÊN GIANG 2024–2025 ---
        {
            id: 'kg_m2_1', ch: 2, src: 'Sở GD&ĐT Kiên Giang 2024–2025',
            q: 'Cho hình hộp $ABCD.EFGH$. Tổng $\\overrightarrow{GC}+\\overrightarrow{GH}+\\overrightarrow{GF}$ bằng',
            diagram: boxSVG(['A','B','C','D','E','F','G','H']),
            options: ['$\\overrightarrow{GA}$', '$\\overrightarrow{GE}$', '$\\overrightarrow{GB}$', '$\\overrightarrow{GD}$'],
            answer: 0, cols2: true,
            sol: 'Áp dụng quy tắc hình hộp tại đỉnh $G$: $\\overrightarrow{GC}+\\overrightarrow{GH}+\\overrightarrow{GF}=\\overrightarrow{GA}$.'
        },
        {
            id: 'kg_m2_2', ch: 2, src: 'Sở GD&ĐT Kiên Giang 2024–2025',
            q: 'Trong không gian $Oxyz$, tích vô hướng của hai vectơ $\\vec{a}=(1;-2;3)$ và $\\vec{b}=(-2;1;2)$ bằng',
            options: ['$3$', '$10$', '$2$', '$0$'],
            answer: 2, cols2: true,
            sol: '$\\vec{a}\\cdot\\vec{b}=1(-2)+(-2)(1)+3(2)=-2-2+6=2$.'
        },
        {
            id: 'kg_m2_3', ch: 2, src: 'Sở GD&ĐT Kiên Giang 2024–2025',
            q: 'Trong không gian $Oxyz$, tọa độ của vectơ $\\vec{u}=2\\vec{i}+\\vec{j}+3\\vec{k}$ là',
            options: ['$(1;3;2)$', '$(2;1;3)$', '$(1;2;3)$', '$(2;0;3)$'],
            answer: 1, cols2: true,
            sol: 'Theo định nghĩa tọa độ vectơ: $\\vec{u}=(2;1;3)$.'
        },

        // --- CHUYÊN LÊ HỒNG PHONG – TP.HCM 2024–2025 ---
        {
            id: 'lhp_m2_1', ch: 2, src: 'Chuyên Lê Hồng Phong – TP.HCM 2024–2025',
            q: 'Trong không gian $Oxyz$, góc giữa hai vectơ $\\vec{i}$ và $\\vec{u}=(-\\sqrt{3};0;1)$ là',
            options: ['$60^\\circ$', '$120^\\circ$', '$30^\\circ$', '$150^\\circ$'],
            answer: 3, cols2: true,
            sol: '$\\cos(\\vec{i},\\vec{u})=\\dfrac{-\\sqrt{3}}{1\\cdot\\sqrt{3+1}}=-\\dfrac{\\sqrt{3}}{2} \\Rightarrow (\\vec{i},\\vec{u})=150^\\circ$.'
        },
        {
            id: 'lhp_m2_2', ch: 2, src: 'Chuyên Lê Hồng Phong – TP.HCM 2024–2025',
            q: 'Trong không gian $Oxyz$, cho tam giác $ABC$ có $\\overrightarrow{AB}=(-3;0;4),\\; \\overrightarrow{AC}=(5;-2;4)$. Độ dài đường trung tuyến $AM$ là',
            options: ['$2\\sqrt{3}$', '$5\\sqrt{3}$', '$4\\sqrt{2}$', '$3\\sqrt{2}$'],
            answer: 3, cols2: true,
            sol: '$\\overrightarrow{AM}=\\dfrac{1}{2}(\\overrightarrow{AB}+\\overrightarrow{AC})=(1;-1;4) \\Rightarrow AM=\\sqrt{1+1+16}=3\\sqrt{2}$.'
        },
        {
            id: 'lhp_m2_3', ch: 2, src: 'Chuyên Lê Hồng Phong – TP.HCM 2024–2025',
            q: 'Trong không gian $Oxyz$, cho tam giác $ABC$ trọng tâm $G$. Biết $A(0;2;1),\\; B(1;-1;2),\\; G(1;1;1)$. Khi đó điểm $C$ có tọa độ là',
            options: ['$(2;2;0)$', '$(-2;0;2)$', '$(2;2;4)$', '$(-2;-3;-2)$'],
            answer: 0, cols2: true,
            sol: '$C=3G-A-B=(3-0-1;\\; 3-2+1;\\; 3-1-2)=(2;2;0)$.'
        },
        {
            id: 'lhp_m2_4', ch: 2, src: 'Chuyên Lê Hồng Phong – TP.HCM 2024–2025',
            q: 'Trong không gian $Oxyz$, cho tam giác $ABC$ với $A(1;2;1),\\; B(-3;0;3),\\; C(2;4;-1)$. Tìm tọa độ điểm $D$ sao cho tứ giác $ABCD$ là hình bình hành.',
            options: ['$D(6;6;-3)$', '$D(6;-6;-3)$', '$D(6;-6;3)$', '$D(6;6;3)$'],
            answer: 0, cols2: true,
            sol: '$D=A+C-B=(1+2-(-3);\\; 2+4-0;\\; 1+(-1)-3)=(6;6;-3)$.'
        },
        {
            id: 'lhp_m2_5', ch: 2, src: 'Chuyên Lê Hồng Phong – TP.HCM 2024–2025',
            q: 'Cho lăng trụ tam giác $ABC.A\'B\'C\'$. Đặt $\\overrightarrow{AA\'}=\\vec{a},\\; \\overrightarrow{AB}=\\vec{b},\\; \\overrightarrow{AC}=\\vec{c}$. Gọi $I$ thuộc $CC\'$ sao cho $\\overrightarrow{C\'I}=\\dfrac{1}{3}\\overrightarrow{C\'C}$, điểm $G$ thỏa $\\overrightarrow{GB}+\\overrightarrow{GA\'}+\\overrightarrow{GB\'}+\\overrightarrow{GC\'}=\\vec{0}$. Biểu diễn $\\overrightarrow{IG}$ theo $\\vec{a},\\vec{b},\\vec{c}$:',
            diagram: prismSVG(false),
            options: [
                '$\\overrightarrow{IG}=\\dfrac{1}{3}(\\vec{a}+\\vec{b}+2\\vec{c})$',
                '$\\overrightarrow{IG}=\\dfrac{1}{4}\\left(\\dfrac{1}{3}\\vec{a}+2\\vec{b}-3\\vec{c}\\right)$',
                '$\\overrightarrow{IG}=\\dfrac{1}{4}(\\vec{a}+\\vec{c}-2\\vec{b})$',
                '$\\overrightarrow{IG}=\\dfrac{1}{4}\\left(\\vec{b}+\\dfrac{1}{3}\\vec{c}-2\\vec{a}\\right)$'
            ],
            answer: 1, cols2: true,
            sol: 'Chọn gốc $A$: $\\overrightarrow{AI}=\\vec{c}+\\dfrac{2}{3}\\vec{a}$, $\\overrightarrow{AG}=\\dfrac{3\\vec{a}+2\\vec{b}+\\vec{c}}{4} \\Rightarrow \\overrightarrow{IG}=\\dfrac{1}{12}\\vec{a}+\\dfrac{1}{2}\\vec{b}-\\dfrac{3}{4}\\vec{c}=\\dfrac{1}{4}\\left(\\dfrac{1}{3}\\vec{a}+2\\vec{b}-3\\vec{c}\\right)$.'
        },

        // --- MẠC ĐĨNH CHI – TP.HCM 2025–2026 ---
        {
            id: 'mdc_m2_1', ch: 2, src: 'THPT Mạc Đĩnh Chi – TP.HCM 2025–2026',
            q: 'Trong không gian $Oxyz$, điểm nào thuộc mặt phẳng tọa độ $(Oxy)$ trong các điểm sau đây?',
            options: ['$(0;2;3)$', '$(1;2;0)$', '$(1;0;3)$', '$(0;0;3)$'],
            answer: 1, cols2: true,
            sol: 'Điểm thuộc mặt phẳng $(Oxy)$ có cao độ $z=0$, nên chọn $(1;2;0)$.'
        },
        {
            id: 'mdc_m2_2', ch: 2, src: 'THPT Mạc Đĩnh Chi – TP.HCM 2025–2026',
            q: 'Trong không gian $Oxyz$, biết $\\overrightarrow{OM}=\\vec{i}+3\\vec{j}-2\\vec{k}$. Tọa độ của điểm $M$ là',
            options: ['$(3;1;-2)$', '$(1;3;-2)$', '$(1;3;2)$', '$(3;1;2)$'],
            answer: 1, cols2: true,
            sol: 'Từ $\\overrightarrow{OM}=\\vec{i}+3\\vec{j}-2\\vec{k}$ suy ra $M(1;3;-2)$.'
        },
        {
            id: 'mdc_m2_3', ch: 2, src: 'THPT Mạc Đĩnh Chi – TP.HCM 2025–2026',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=(2;-3;1),\\; \\vec{b}=(0;4;-2)$. Tọa độ vectơ $\\vec{v}=\\vec{a}-\\vec{b}$ là',
            options: ['$(2;-7;3)$', '$(-2;7;-3)$', '$(2;1;-1)$', '$(-2;-1;1)$'],
            answer: 0, cols2: true,
            sol: '$\\vec{v}=(2-0;-3-4;1-(-2))=(2;-7;3)$.'
        },
        {
            id: 'mdc_m2_4', ch: 2, src: 'THPT Mạc Đĩnh Chi – TP.HCM 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(3;-2;1),\\; B(5;0;-1)$. Trung điểm $I$ của đoạn thẳng $AB$ có tọa độ là',
            options: ['$(2;2;-2)$', '$(-2;-2;2)$', '$(1;1;-1)$', '$(4;-1;0)$'],
            answer: 3, cols2: true,
            sol: '$I\\left(\\dfrac{3+5}{2};\\dfrac{-2+0}{2};\\dfrac{1-1}{2}\\right)=(4;-1;0)$.'
        },
        {
            id: 'mdc_m2_5', ch: 2, src: 'THPT Mạc Đĩnh Chi – TP.HCM 2025–2026',
            q: 'Cho hình hộp chữ nhật $ABCD.A\'B\'C\'D\'$ có $AB=1,\\; AD=2,\\; AA\'=3$. Độ dài của vectơ $\\vec{u}=\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AA\'}$ bằng',
            diagram: boxSVG(),
            options: ['$6$', '$14$', '$\\sqrt{14}$', '$\\sqrt{6}$'],
            answer: 2, cols2: true,
            sol: '$\\vec{u}=\\overrightarrow{AC\'} \\Rightarrow |\\vec{u}|=\\sqrt{1^2+2^2+3^2}=\\sqrt{14}$.'
        },

        // --- HÀ NỘI 2026–2027 ---
        {
            id: 'hn_m2_1', ch: 2, src: 'Sở GD&ĐT Hà Nội 2026–2027',
            q: 'Cho hình lăng trụ $ABC.A\'B\'C\'$ (tham khảo hình vẽ). Vectơ nào sau đây bằng vectơ $\\overrightarrow{BC}$?',
            diagram: prismSVG(false),
            options: ['$\\overrightarrow{B\'C}$', '$\\overrightarrow{B\'C\'}$', '$\\overrightarrow{A\'B\'}$', '$\\overrightarrow{AB\'}$'],
            answer: 1, cols2: true,
            sol: 'Mặt bên $BCC\'B\'$ là hình bình hành nên $\\overrightarrow{BC}=\\overrightarrow{B\'C\'}$.'
        },
        {
            id: 'hn_m2_2', ch: 2, src: 'Sở GD&ĐT Hà Nội 2026–2027',
            q: 'Trong không gian $Oxyz$, cho $\\overrightarrow{OM}=2\\vec{i}+3\\vec{j}-\\vec{k}$. Tọa độ của điểm $M$ là',
            options: ['$(2;3;1)$', '$(-2;3;1)$', '$(2;-3;-1)$', '$(2;3;-1)$'],
            answer: 3, cols2: true,
            sol: 'Tọa độ của $M$ chính là tọa độ của $\\overrightarrow{OM}$: $M(2;3;-1)$.'
        },
        {
            id: 'hn_m2_3', ch: 2, src: 'Sở GD&ĐT Hà Nội 2026–2027',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{a}=(2;3;1)$ và $\\vec{b}=(1;1;0)$. Tọa độ của vectơ $\\vec{a}-\\vec{b}$ là',
            options: ['$(3;4;1)$', '$(-3;-4;-1)$', '$(1;2;1)$', '$(-1;-2;-1)$'],
            answer: 2, cols2: true,
            sol: '$\\vec{a}-\\vec{b}=(2-1;3-1;1-0)=(1;2;1)$.'
        },
        {
            id: 'hn_m2_4', ch: 2, src: 'Sở GD&ĐT Hà Nội 2026–2027',
            q: 'Trong không gian $Oxyz$, cho hai điểm $M(1;-2;2)$ và $N(1;0;4)$. Tọa độ trung điểm $I$ của đoạn thẳng $MN$ là',
            options: ['$(0;2;2)$', '$(1;-1;3)$', '$(2;-2;6)$', '$(1;0;3)$'],
            answer: 1, cols2: true,
            sol: '$I\\left(\\dfrac{1+1}{2};\\dfrac{-2+0}{2};\\dfrac{2+4}{2}\\right)=(1;-1;3)$.'
        },

        // --- PT THỰC HÀNH SƯ PHẠM – ĐỒNG NAI 2024–2025 ---
        {
            id: 'dn_m2_1', ch: 2, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Trong không gian $Oxyz$, cho điểm $M(1;-2;3)$. Điểm $M\' \\in Ox$ sao cho độ dài đoạn thẳng $MM\'$ ngắn nhất là',
            options: ['$M\'(1;0;3)$', '$M\'(1;-2;0)$', '$M\'(1;0;0)$', '$M\'(-1;0;0)$'],
            answer: 2, cols2: true,
            sol: '$M\'$ là hình chiếu vuông góc của $M$ lên trục $Ox$, tức là $M\'(1;0;0)$.'
        },
        {
            id: 'dn_m2_2', ch: 2, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Cho hình lập phương $ABCD.A\'B\'C\'D\'$. Góc giữa hai vectơ $\\overrightarrow{BD}$ và $\\overrightarrow{B\'C}$ bằng',
            diagram: boxSVG(),
            options: ['$60^\\circ$', '$30^\\circ$', '$90^\\circ$', '$45^\\circ$'],
            answer: 0, cols2: true,
            sol: 'Vì $\\overrightarrow{BD}=\\overrightarrow{B\'D\'}$ nên góc cần tìm là $\\widehat{D\'B\'C}=60^\\circ$ (do $\\triangle B\'CD\'$ đều).'
        },
        {
            id: 'dn_m2_3', ch: 2, src: 'PT Thực hành Sư phạm – Đồng Nai 2024–2025',
            q: 'Trong không gian $Oxyz$, cho $\\overrightarrow{MO}=-\\vec{i}+2\\vec{j}-2\\vec{k}$ và $N(1;0;4)$. Tọa độ trung điểm của đoạn thẳng $MN$ là',
            options: ['$(1;-1;3)$', '$(2;-2;6)$', '$(0;1;1)$', '$(1;0;3)$'],
            answer: 0, cols2: true,
            sol: '$\\overrightarrow{OM}=-\\overrightarrow{MO}=(1;-2;2) \\Rightarrow M(1;-2;2)$. Trung điểm $MN$ là $(1;-1;3)$.'
        },

        // --- SỞ VĨNH LONG 2024–2025 ---
        {
            id: 'vl_m2_1', ch: 2, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Cho hình lập phương $ABCD.A\'B\'C\'D\'$. Vectơ có điểm đầu và điểm cuối là các đỉnh của hình lập phương và bằng $\\overrightarrow{AB}$ là',
            diagram: boxSVG(),
            options: ['$\\overrightarrow{D\'C\'}$', '$\\overrightarrow{BA}$', '$\\overrightarrow{CD}$', '$\\overrightarrow{B\'A\'}$'],
            answer: 0, cols2: true,
            sol: 'Cạnh $D\'C\'$ song song, cùng hướng và bằng độ dài $AB$ nên $\\overrightarrow{AB}=\\overrightarrow{D\'C\'}$.'
        },
        {
            id: 'vl_m2_2', ch: 2, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hình hộp $ABCD.A\'B\'C\'D\'$ có $A(1;0;1),\\; B(2;1;2),\\; D(1;-1;1),\\; C\'(4;5;-5)$. Tọa độ tâm $I$ của hình hộp là',
            options: [
                '$I\\left(\\dfrac{5}{2};\\dfrac{5}{2};-2\\right)$',
                '$I\\left(\\dfrac{3}{2};\\dfrac{5}{2};-3\\right)$',
                '$I\\left(-\\dfrac{5}{2};\\dfrac{5}{2};-2\\right)$',
                '$I\\left(-\\dfrac{3}{2};\\dfrac{5}{2};-3\\right)$'
            ],
            answer: 0, cols2: true,
            sol: 'Tâm $I$ là trung điểm của đường chéo $AC\'$: $I\\left(\\dfrac{1+4}{2};\\dfrac{0+5}{2};\\dfrac{1-5}{2}\\right)=\\left(\\dfrac{5}{2};\\dfrac{5}{2};-2\\right)$.'
        },
        {
            id: 'vl_m2_3', ch: 2, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Cho hình chóp $S.ABCD$ có đáy là hình bình hành tâm $O$. Tổng $\\overrightarrow{SA}+\\overrightarrow{SB}+\\overrightarrow{SC}+\\overrightarrow{SD}$ bằng',
            options: ['$\\vec{0}$', '$\\overrightarrow{SO}$', '$4\\overrightarrow{SO}$', '$2\\overrightarrow{SO}$'],
            answer: 2, cols2: true,
            sol: '$\\overrightarrow{SA}+\\overrightarrow{SC}=2\\overrightarrow{SO}$ và $\\overrightarrow{SB}+\\overrightarrow{SD}=2\\overrightarrow{SO}$ nên tổng bằng $4\\overrightarrow{SO}$.'
        },
        {
            id: 'vl_m2_4', ch: 2, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Trong không gian $Oxyz$, cho $\\overrightarrow{OM}=2\\vec{i}+5\\vec{j}-\\vec{k}$ và $\\overrightarrow{ON}=3\\vec{i}-2\\vec{j}$. Tọa độ của $\\overrightarrow{MN}$ là',
            options: ['$(1;-7;-1)$', '$(1;7;1)$', '$(1;-7;1)$', '$(-1;-7;1)$'],
            answer: 2, cols2: true,
            sol: '$M(2;5;-1),\\; N(3;-2;0) \\Rightarrow \\overrightarrow{MN}=(3-2;-2-5;0-(-1))=(1;-7;1)$.'
        },
        {
            id: 'vl_m2_5', ch: 2, src: 'Sở GD&ĐT Vĩnh Long 2024–2025',
            q: 'Trong không gian $Oxyz$, cho vectơ $\\vec{b}=-8\\vec{i}-10\\vec{j}-10\\vec{k}$. Tọa độ của vectơ $\\vec{b}$ là',
            options: ['$(8;10;-10)$', '$(-8;-10;-10)$', '$(-8;-10;0)$', '$(-8;10;10)$'],
            answer: 1, cols2: true,
            sol: 'Theo biểu diễn qua $\\vec{i},\\vec{j},\\vec{k}$: $\\vec{b}=(-8;-10;-10)$.'
        },

        // --- ÔN TẬP KTCK1 – TOÁN 12 (bỏ câu trùng ĐN C2, C8) ---
        {
            id: 'ot_m2_1', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho điểm $A(3;5;-7),\\; B(1;1;-1)$. Tọa độ trung điểm $I$ của đoạn thẳng $AB$ là',
            options: ['$I(-1;-2;3)$', '$I(4;6;-8)$', '$I(2;3;-4)$', '$I(-2;-4;6)$'],
            answer: 2, cols2: true,
            sol: '$I\\left(\\dfrac{3+1}{2};\\dfrac{5+1}{2};\\dfrac{-7-1}{2}\\right)=(2;3;-4)$.'
        },
        {
            id: 'ot_m2_2', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho $\\vec{u}=(-2;3;2),\\; \\vec{v}=(2;1;-1)$. Tọa độ vectơ $\\vec{u}+\\vec{v}$ là',
            options: ['$(-4;2;3)$', '$(1;2;3)$', '$(0;4;1)$', '$(4;-2;-3)$'],
            answer: 2, cols2: true,
            sol: '$\\vec{u}+\\vec{v}=(-2+2;3+1;2-1)=(0;4;1)$.'
        },
        {
            id: 'ot_m2_3', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$. Khi đó $\\overrightarrow{AA\'}+\\overrightarrow{AD}$ bằng',
            diagram: boxSVG(),
            options: ['$\\overrightarrow{AC}$', '$\\overrightarrow{AC\'}$', '$\\overrightarrow{BC\'}$', '$\\overrightarrow{AB\'}$'],
            answer: 2, cols2: true,
            sol: '$\\overrightarrow{AA\'}+\\overrightarrow{AD}=\\overrightarrow{AD\'}=\\overrightarrow{BC\'}$.'
        },
        {
            id: 'ot_m2_4', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Một chiếc khinh khí cầu bay lên từ gốc tọa độ $O$. Sau một thời gian, nó cách điểm xuất phát về phía Đông $10\\text{ km}$, về phía Nam $5\\text{ km}$ và cách mặt đất $4\\text{ km}$. Chọn $Ox$ hướng Nam, $Oy$ hướng Đông, $Oz$ hướng lên trời. Tọa độ khinh khí cầu là',
            options: ['$(4;10;5)$', '$(5;4;10)$', '$(10;4;5)$', '$(5;10;4)$'],
            answer: 3, cols2: true,
            sol: 'Vì $Ox$ hướng Nam ($5$), $Oy$ hướng Đông ($10$), $Oz$ hướng lên ($4$) nên tọa độ là $(5;10;4)$.'
        },
        {
            id: 'ot_m2_5', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho ba điểm $A(0;2;-1),\\; B(-5;4;2),\\; C(-1;0;5)$. Tọa độ trọng tâm $G$ của tam giác $ABC$ là',
            options: ['$(-2;2;2)$', '$(-1;1;1)$', '$(-6;6;6)$', '$(-3;3;3)$'],
            answer: 0, cols2: true,
            sol: '$G\\left(\\dfrac{0-5-1}{3};\\dfrac{2+4+0}{3};\\dfrac{-1+2+5}{3}\\right)=(-2;2;2)$.'
        },
        {
            id: 'ot_m2_6', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho điểm $A(2;2;1)$. Độ dài đoạn thẳng $OA$ bằng',
            options: ['$5$', '$3$', '$\\sqrt{5}$', '$9$'],
            answer: 1, cols2: true,
            sol: '$OA=\\sqrt{2^2+2^2+1^2}=\\sqrt{9}=3$.'
        },
        {
            id: 'ot_m2_7', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, hình chiếu vuông góc của điểm $M(2;1;-1)$ trên trục $Oz$ có tọa độ là',
            options: ['$(2;0;0)$', '$(0;0;-1)$', '$(0;1;0)$', '$(2;1;0)$'],
            answer: 1, cols2: true,
            sol: 'Chiếu lên trục $Oz$ thì giữ nguyên cao độ $z$, cho $x=y=0$: được $(0;0;-1)$.'
        },
        {
            id: 'ot_m2_8', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(2;0;1),\\; B(0;5;-1)$. Tích vô hướng $\\overrightarrow{OA}\\cdot\\overrightarrow{OB}$ bằng',
            options: ['$2$', '$-2$', '$1$', '$-1$'],
            answer: 3, cols2: true,
            sol: '$\\overrightarrow{OA}\\cdot\\overrightarrow{OB}=2\\cdot 0 + 0\\cdot 5 + 1\\cdot(-1)=-1$.'
        },
        {
            id: 'ot_m2_9', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=(-1;3;-2)$ và $\\vec{b}=(-2;0;3)$. Tọa độ vectơ $\\vec{b}-\\vec{a}$ là',
            options: ['$(-1;-3;5)$', '$(-1;-3;1)$', '$(1;3;-5)$', '$(-3;-3;1)$'],
            answer: 0, cols2: true,
            sol: '$\\vec{b}-\\vec{a}=(-2-(-1);0-3;3-(-2))=(-1;-3;5)$.'
        },
        {
            id: 'ot_m2_10', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho vectơ $\\vec{u}=\\vec{i}-2\\vec{j}-\\vec{k}$. Mệnh đề nào sau đây đúng?',
            options: ['$\\vec{u}=(-1;2;1)$', '$\\vec{u}=(1;2;1)$', '$\\vec{u}=(1;-2;1)$', '$\\vec{u}=(1;-2;-1)$'],
            answer: 3, cols2: true,
            sol: 'Theo biểu diễn qua $\\vec{i},\\vec{j},\\vec{k}$ suy ra $\\vec{u}=(1;-2;-1)$.'
        },
        {
            id: 'ot_m2_11', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho tứ diện $ABCD$. Mệnh đề nào sau đây đúng?',
            options: [
                '$\\overrightarrow{AB}-\\overrightarrow{AD}=\\overrightarrow{BD}$',
                '$\\overrightarrow{AC}-\\overrightarrow{CB}=\\overrightarrow{AB}$',
                '$\\overrightarrow{BC}+\\overrightarrow{AB}=\\overrightarrow{AC}$',
                '$\\overrightarrow{AB}+\\overrightarrow{BD}=\\overrightarrow{DA}$'
            ],
            answer: 2, cols2: true,
            sol: 'Theo quy tắc ba điểm: $\\overrightarrow{AB}+\\overrightarrow{BC}=\\overrightarrow{AC}$.'
        },
        {
            id: 'ot_m2_12', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$. Vectơ bằng vectơ $\\overrightarrow{B\'D\'}$ là',
            diagram: boxSVG(),
            options: ['$\\overrightarrow{BD}$', '$\\overrightarrow{A\'C\'}$', '$\\overrightarrow{D\'B\'}$', '$\\overrightarrow{DB}$'],
            answer: 0, cols2: true,
            sol: 'Hai đường chéo tương ứng của hai mặt đáy song song nên $\\overrightarrow{B\'D\'}=\\overrightarrow{BD}$.'
        },
        {
            id: 'ot_m2_13', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$. Vectơ $\\vec{u}=\\overrightarrow{A\'A}+\\overrightarrow{A\'B\'}+\\overrightarrow{A\'D\'}$ bằng',
            diagram: boxSVG(),
            options: ['$\\overrightarrow{CA\'}$', '$\\overrightarrow{A\'C}$', '$\\overrightarrow{C\'A}$', '$\\overrightarrow{AC\'}$'],
            answer: 1, cols2: true,
            sol: 'Áp dụng quy tắc hình hộp tại đỉnh $A\'$: $\\overrightarrow{A\'A}+\\overrightarrow{A\'B\'}+\\overrightarrow{A\'D\'}=\\overrightarrow{A\'C}$.'
        },
        {
            id: 'ot_m2_14', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$. Tổng $\\overrightarrow{BD}+\\overrightarrow{DC}+\\overrightarrow{AA\'}$ bằng',
            diagram: boxSVG(),
            options: ['$\\overrightarrow{BD\'}$', '$\\vec{0}$', '$\\overrightarrow{BA\'}$', '$\\overrightarrow{BC\'}$'],
            answer: 3, cols2: true,
            sol: '$\\overrightarrow{BD}+\\overrightarrow{DC}=\\overrightarrow{BC}$ và $\\overrightarrow{AA\'}=\\overrightarrow{CC\'}$, suy ra tổng bằng $\\overrightarrow{BC}+\\overrightarrow{CC\'}=\\overrightarrow{BC\'}$.'
        },
        {
            id: 'ot_m2_15', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho lăng trụ tam giác $ABC.A\'B\'C\'$. Gọi $M,N$ lần lượt là trung điểm của $AB,AC$. Khẳng định nào sau đây đúng?',
            diagram: prismSVG(false),
            options: [
                '$\\overrightarrow{AM}=\\overrightarrow{BM}$',
                '$\\overrightarrow{CB}=2\\overrightarrow{MN}$',
                '$\\overrightarrow{MN}=2\\overrightarrow{BC}$',
                '$\\overrightarrow{B\'C\'}=2\\overrightarrow{MN}$'
            ],
            answer: 3, cols2: true,
            sol: '$MN$ là đường trung bình của $\\triangle ABC$ nên $\\overrightarrow{BC}=2\\overrightarrow{MN}$, mà $\\overrightarrow{BC}=\\overrightarrow{B\'C\'}$ nên $\\overrightarrow{B\'C\'}=2\\overrightarrow{MN}$.'
        },
        {
            id: 'ot_m2_16', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho $A(3;2;-1),\\; B(1;-2;2),\\; C(-2;1;3)$. Tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{BC}$ bằng',
            options: ['$-3$', '$-2$', '$19$', '$-5$'],
            answer: 0, cols2: true,
            sol: '$\\overrightarrow{AB}=(-2;-4;3),\\; \\overrightarrow{BC}=(-3;3;1) \\Rightarrow \\overrightarrow{AB}\\cdot\\overrightarrow{BC}=6-12+3=-3$.'
        },
        {
            id: 'ot_m2_17', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Cho hình lăng trụ $ABC.A\'B\'C\'$ có đáy là các tam giác đều. Tìm mệnh đề SAI.',
            diagram: prismSVG(false),
            options: [
                '$|\\overrightarrow{AB}|=|\\overrightarrow{A\'C\'}|$',
                '$\\overrightarrow{AB}=\\overrightarrow{B\'A\'}$',
                '$\\overrightarrow{BB\'}=\\overrightarrow{CC\'}$',
                '$\\overrightarrow{AA\'},\\overrightarrow{C\'C}$ cùng phương'
            ],
            answer: 1, cols2: true,
            sol: '$\\overrightarrow{AB}=\\overrightarrow{A\'B\'}=-\\overrightarrow{B\'A\'}$ (ngược hướng) nên $\\overrightarrow{AB}=\\overrightarrow{B\'A\'}$ là sai.'
        },
        {
            id: 'ot_m2_18', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho $\\overrightarrow{OM}=2\\vec{i}-\\vec{j}+3\\vec{k}$. Tọa độ điểm $M$ là',
            options: ['$M(-3;2;1)$', '$M(2;-1;0)$', '$M(-2;1;-3)$', '$M(2;-1;3)$'],
            answer: 3, cols2: true,
            sol: 'Tọa độ của $M$ là $(2;-1;3)$.'
        },
        {
            id: 'ot_m2_19', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=(2;0;2)$ và $\\vec{b}=(0;1;-1)$. Góc giữa $\\vec{a}$ và $\\vec{b}$ là',
            options: ['$-60^\\circ$', '$150^\\circ$', '$120^\\circ$', '$60^\\circ$'],
            answer: 2, cols2: true,
            sol: '$\\cos(\\vec{a},\\vec{b})=\\dfrac{-2}{2\\sqrt{2}\\cdot\\sqrt{2}}=-\\dfrac{1}{2} \\Rightarrow (\\vec{a},\\vec{b})=120^\\circ$.'
        },
        {
            id: 'ot_m2_20', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(-2;2;-1)$ và $B(1;-2;3)$. Khoảng cách giữa hai điểm $A$ và $B$ bằng',
            options: ['$5$', '$3$', '$\\sqrt{5}$', '$\\sqrt{41}$'],
            answer: 3, cols2: true,
            sol: '$AB=\\sqrt{(1+2)^2+(-2-2)^2+(3+1)^2}=\\sqrt{9+16+16}=\\sqrt{41}$.'
        },
        {
            id: 'ot_m2_21', ch: 2, src: 'Đề ôn tập KTCK1 – Toán 12',
            q: 'Trong không gian $Oxyz$, cho $\\vec{u}=(3;0;1)$ và $\\vec{v}=(2;1;0)$. Tính $\\vec{u}\\cdot\\vec{v}$.',
            options: ['$-6$', '$8$', '$6$', '$0$'],
            answer: 2, cols2: true,
            sol: '$\\vec{u}\\cdot\\vec{v}=3\\cdot 2 + 0\\cdot 1 + 1\\cdot 0 = 6$.'
        }
    ];
})();
