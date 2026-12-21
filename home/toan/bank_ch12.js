/* Ngân hàng Toán 12 – Chương I & II (3 đề đầu: THPT Kon Tum 2024–2025, Sở GD&ĐT Cần Thơ 2025–2026 THPT+GDTX, THPT Bình Minh – Vĩnh Long 2025–2026) */
(function () {
    'use strict';

    let _svgSeq = 0;

    function escSvg(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function fmtMathSign(s) {
        return String(s).replace(/-/g, '\u2212');
    }

    function bbtSVG(cfg) {
        const arrId = 'bbtArr' + (++_svgSeq);
        const xLabel = cfg.xLabel || 'x';
        const ypLabel = cfg.ypLabel || "y'";
        const yLabel = cfg.yLabel || 'y';
        const cols = (cfg.cols || []).map(fmtMathSign);
        const n = cols.length;
        const labelW = cfg.labelW || 56;
        const padL = 30;
        const padR = 30;
        const colW = cfg.colW || (n >= 6 ? 68 : n === 5 ? 84 : n === 4 ? 96 : 112);
        const cx = cols.map((_, i) => labelW + padL + i * colW);
        const W = labelW + padL + (n - 1) * colW + padR;
        const hX = 36, hYp = 36, hY = cfg.signOnly ? 0 : 100;
        const H = hX + hYp + hY;
        const yLevel = { top: hX + hYp + 22, mid: hX + hYp + 51, bot: hX + hYp + 80 };
        const marks = (cfg.ypMarks || []).map(m => (m === 'dbar' || m === 'ypdbar' || m === 'sbar') ? m : fmtMathSign(m));
        const signs = (cfg.ypSigns || []).map(fmtMathSign);

        const strokeGrid = 'rgba(148,163,184,0.45)';
        const strokeBar = 'rgba(203,213,225,0.88)';
        const txtMain = '#f1f5f9', txtAccent = '#93c5fd', txtSign = '#e2e8f0';

        let out = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${Math.max(W, 420)}px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bảng biến thiên">`;
        out += `<defs><marker id="${arrId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#60a5fa"/></marker></defs>`;
        out += `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="8" fill="#060f1f" stroke="${strokeGrid}" stroke-width="1.2"/>`;
        out += `<path d="M 8 0.75 L ${labelW} 0.75 L ${labelW} ${H - 0.75} L 8 ${H - 0.75} Q 0.75 ${H - 0.75} 0.75 ${H - 8} L 0.75 8 Q 0.75 0.75 8 0.75 Z" fill="rgba(30,58,138,0.34)"/>`;
        out += `<line x1="0.75" y1="${hX}" x2="${W - 0.75}" y2="${hX}" stroke="${strokeGrid}" stroke-width="1.15"/>`;
        if (!cfg.signOnly) out += `<line x1="0.75" y1="${hX + hYp}" x2="${W - 0.75}" y2="${hX + hYp}" stroke="${strokeGrid}" stroke-width="1.15"/>`;
        out += `<line x1="${labelW}" y1="0.75" x2="${labelW}" y2="${H - 0.75}" stroke="${strokeGrid}" stroke-width="1.15"/>`;
        out += `<text x="${labelW / 2}" y="${hX / 2 + 5.5}" fill="${txtAccent}" font-size="16" font-style="italic" text-anchor="middle">${escSvg(xLabel)}</text>`;
        out += `<text x="${labelW / 2}" y="${hX + hYp / 2 + 5.5}" fill="${txtAccent}" font-size="15.5" font-style="italic" text-anchor="middle">${escSvg(ypLabel)}</text>`;
        if (!cfg.signOnly) out += `<text x="${labelW / 2}" y="${hX + hYp + hY / 2 + 5.5}" fill="${txtAccent}" font-size="15.5" font-style="italic" text-anchor="middle">${escSvg(yLabel)}</text>`;

        if (cfg.shade) {
            out += `<rect x="${cx[cfg.shade[0]]}" y="${hX}" width="${cx[cfg.shade[1]] - cx[cfg.shade[0]]}" height="${H - hX - 0.75}" fill="rgba(100,116,139,0.22)"/>`;
        }
        for (let i = 0; i < n; i++) {
            const x = cx[i];
            out += `<text x="${x}" y="${hX / 2 + 5.5}" fill="${txtMain}" font-size="15.5" text-anchor="middle">${escSvg(cols[i])}</text>`;
            const mk = marks[i] || '';
            if (mk === 'dbar') {
                out += `<line x1="${x - 2.6}" y1="${hX}" x2="${x - 2.6}" y2="${H - 0.75}" stroke="${strokeBar}" stroke-width="1.3"/>`;
                out += `<line x1="${x + 2.6}" y1="${hX}" x2="${x + 2.6}" y2="${H - 0.75}" stroke="${strokeBar}" stroke-width="1.3"/>`;
            } else if (mk === 'ypdbar') {
                out += `<line x1="${x - 2.6}" y1="${hX}" x2="${x - 2.6}" y2="${hX + hYp}" stroke="${strokeBar}" stroke-width="1.3"/>`;
                out += `<line x1="${x + 2.6}" y1="${hX}" x2="${x + 2.6}" y2="${hX + hYp}" stroke="${strokeBar}" stroke-width="1.3"/>`;
            } else if (mk === 'sbar') {
                out += `<line x1="${x}" y1="${hX}" x2="${x}" y2="${H - 0.75}" stroke="${strokeGrid}" stroke-width="1.1"/>`;
            } else if (mk) {
                out += `<text x="${x}" y="${hX + hYp / 2 + 5.5}" fill="${txtSign}" font-size="15.5" text-anchor="middle">${escSvg(mk)}</text>`;
            }
        }
        for (let i = 0; i < n - 1; i++) {
            if (!signs[i]) continue;
            out += `<text x="${(cx[i] + cx[i + 1]) / 2}" y="${hX + hYp / 2 + 6}" fill="${txtSign}" font-size="17" font-weight="600" text-anchor="middle">${escSvg(signs[i])}</text>`;
        }
        if (!cfg.signOnly && Array.isArray(cfg.yNodes)) {
            const coords = cfg.yNodes.map((nd) => {
                let x = cx[nd.col];
                if (nd.side === 'l') x -= (nd.dx || 22);
                if (nd.side === 'r') x += (nd.dx || 22);
                return { x, y: yLevel[nd.lv || 'mid'], v: fmtMathSign(nd.v) };
            });
            for (const [a, b] of (cfg.segs || [])) {
                const p = coords[a], q = coords[b];
                if (!p || !q) continue;
                const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
                const ux = dx / len, uy = dy / len;
                const padA = /∞/.test(p.v) ? 20 : (p.v.length > 2 ? 17 : 15);
                const padB = /∞/.test(q.v) ? 21 : (q.v.length > 2 ? 18 : 16);
                out += `<line x1="${(p.x + ux * padA).toFixed(1)}" y1="${(p.y + uy * padA).toFixed(1)}" x2="${(q.x - ux * padB).toFixed(1)}" y2="${(q.y - uy * padB).toFixed(1)}" stroke="#60a5fa" stroke-width="1.95" stroke-linecap="round" marker-end="url(#${arrId})"/>`;
            }
            for (const c of coords) {
                out += `<text x="${c.x.toFixed(1)}" y="${(c.y + 5.2).toFixed(1)}" fill="${txtMain}" font-size="15.5" font-weight="600" text-anchor="middle">${escSvg(c.v)}</text>`;
            }
        }
        return out + '</svg>';
    }

    function plotFnSVG(cfg) {
        const W = cfg.w || 310, H = cfg.h || 235;
        const padL = cfg.padL || 28, padR = cfg.padR || 26, padT = cfg.padT || 24, padB = cfg.padB || 20;
        const [xMin, xMax] = cfg.xDomain, [yMin, yMax] = cfg.yDomain;
        const tx = x => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR);
        const ty = y => padT + ((yMax - y) / (yMax - yMin)) * (H - padT - padB);
        const ox = tx(0), oy = ty(0);
        const lblBg = 'paint-order="stroke" stroke="#060f1f" stroke-width="3.2" stroke-linejoin="round"';

        let out = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escSvg(cfg.aria || 'Đồ thị hàm số')}">`;
        out += `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="8" fill="#060f1f" stroke="rgba(148,163,184,0.42)" stroke-width="1.2"/>`;
        if (cfg.grid) {
            for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
                out += `<line x1="${tx(gx).toFixed(1)}" y1="${padT - 6}" x2="${tx(gx).toFixed(1)}" y2="${H - padB + 6}" stroke="rgba(148,163,184,0.14)" stroke-width="0.8"/>`;
            }
            for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
                out += `<line x1="${padL - 6}" y1="${ty(gy).toFixed(1)}" x2="${W - padR + 6}" y2="${ty(gy).toFixed(1)}" stroke="rgba(148,163,184,0.14)" stroke-width="0.8"/>`;
            }
        }
        out += `<line x1="${padL - 10}" y1="${oy.toFixed(1)}" x2="${W - padR + 8}" y2="${oy.toFixed(1)}" stroke="#cbd5e1" stroke-width="1.35"/>`;
        out += `<polygon points="${W - padR + 12},${oy.toFixed(1)} ${W - padR + 5},${(oy - 3.6).toFixed(1)} ${W - padR + 5},${(oy + 3.6).toFixed(1)}" fill="#cbd5e1"/>`;
        out += `<text x="${W - padR + 13}" y="${(oy + 13).toFixed(1)}" fill="#e2e8f0" font-size="13" font-style="italic" text-anchor="middle">x</text>`;
        out += `<line x1="${ox.toFixed(1)}" y1="${H - padB + 10}" x2="${ox.toFixed(1)}" y2="${padT - 8}" stroke="#cbd5e1" stroke-width="1.35"/>`;
        out += `<polygon points="${ox.toFixed(1)},${padT - 12} ${(ox - 3.6).toFixed(1)},${padT - 5} ${(ox + 3.6).toFixed(1)},${padT - 5}" fill="#cbd5e1"/>`;
        out += `<text x="${(ox + 10).toFixed(1)}" y="${padT - 5}" fill="#e2e8f0" font-size="13" font-style="italic">y</text>`;
        out += `<text x="${(ox - 7).toFixed(1)}" y="${(oy + 13).toFixed(1)}" fill="#cbd5e1" font-size="12" font-style="italic" text-anchor="end" ${lblBg}>O</text>`;

        (cfg.asymV || []).forEach(xv => {
            const px = tx(xv).toFixed(1);
            out += `<line x1="${px}" y1="${padT - 6}" x2="${px}" y2="${H - padB + 6}" stroke="#fbbf24" stroke-width="1.25" stroke-dasharray="5,4"/>`;
        });
        (cfg.asymH || []).forEach(yv => {
            const py = ty(yv).toFixed(1);
            out += `<line x1="${padL - 6}" y1="${py}" x2="${W - padR + 6}" y2="${py}" stroke="#34d399" stroke-width="1.25" stroke-dasharray="5,4"/>`;
        });
        (cfg.asymLine || []).forEach(ln => {
            out += `<line x1="${tx(ln.x1).toFixed(1)}" y1="${ty(ln.y1).toFixed(1)}" x2="${tx(ln.x2).toFixed(1)}" y2="${ty(ln.y2).toFixed(1)}" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="5,4"/>`;
        });
        (cfg.guides || []).forEach(g => {
            const px = tx(g.x).toFixed(1), py = ty(g.y).toFixed(1);
            out += `<line x1="${px}" y1="${oy.toFixed(1)}" x2="${px}" y2="${py}" stroke="rgba(148,163,184,0.65)" stroke-width="1" stroke-dasharray="3,3"/>`;
            out += `<line x1="${ox.toFixed(1)}" y1="${py}" x2="${px}" y2="${py}" stroke="rgba(148,163,184,0.65)" stroke-width="1" stroke-dasharray="3,3"/>`;
        });

        if (cfg.polyline) {
            const d = cfg.polyline.map(([x, y], i) => `${i ? 'L' : 'M'}${tx(x).toFixed(1)},${ty(y).toFixed(1)}`).join(' ');
            out += `<path d="${d}" fill="none" stroke="${cfg.color || '#60a5fa'}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
        } else {
            const drawSeg = (xa, xb) => {
                const steps = 200, d = [];
                let pen = false;
                for (let i = 0; i <= steps; i++) {
                    const x = xa + ((xb - xa) * i) / steps;
                    const y = cfg.fn(x);
                    if (!Number.isFinite(y) || y < yMin - 0.15 || y > yMax + 0.15) { pen = false; continue; }
                    d.push(`${pen ? 'L' : 'M'}${tx(x).toFixed(1)},${ty(y).toFixed(1)}`);
                    pen = true;
                }
                if (d.length) out += `<path d="${d.join(' ')}" fill="none" stroke="${cfg.color || '#60a5fa'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
            };
            if (cfg.breaks && cfg.breaks.length) {
                const pts = [xMin, ...cfg.breaks, xMax];
                for (let i = 0; i < pts.length - 1; i++) drawSeg(pts[i] + (i > 0 ? 0.025 : 0), pts[i + 1] - (i < pts.length - 2 ? 0.025 : 0));
            } else {
                drawSeg(cfg.curveX ? cfg.curveX[0] : xMin, cfg.curveX ? cfg.curveX[1] : xMax);
            }
        }

        (cfg.xTicks || []).forEach(t => {
            const px = tx(t.v);
            out += `<line x1="${px.toFixed(1)}" y1="${(oy - 3).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(oy + 3).toFixed(1)}" stroke="#e2e8f0" stroke-width="1.15"/>`;
            out += `<text x="${(px + (t.dx || 0)).toFixed(1)}" y="${(oy + (t.dy || 15)).toFixed(1)}" fill="#f1f5f9" font-size="11.5" text-anchor="${t.anchor || 'middle'}" ${lblBg}>${escSvg(fmtMathSign(t.label ?? t.v))}</text>`;
        });
        (cfg.yTicks || []).forEach(t => {
            const py = ty(t.v);
            out += `<line x1="${(ox - 3).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(ox + 3).toFixed(1)}" y2="${py.toFixed(1)}" stroke="#e2e8f0" stroke-width="1.15"/>`;
            out += `<text x="${(ox + (t.dx || -7)).toFixed(1)}" y="${(py + (t.dy || 4)).toFixed(1)}" fill="#f1f5f9" font-size="11.5" text-anchor="${t.anchor || 'end'}" ${lblBg}>${escSvg(fmtMathSign(t.label ?? t.v))}</text>`;
        });
        (cfg.points || []).forEach(p => {
            out += `<circle cx="${tx(p.x).toFixed(1)}" cy="${ty(p.y).toFixed(1)}" r="3.4" fill="#fbbf24" stroke="#060f1f" stroke-width="1.1"/>`;
        });
        return out + '</svg>';
    }

    function boxSVG(labels) {
        const L = labels || ["A", "B", "C", "D", "A'", "B'", "C'", "D'"];
        const pts = { A:[64,120], B:[194,120], C:[226,156], D:[96,156], Ap:[64,36], Bp:[194,36], Cp:[226,72], Dp:[96,72] };
        const ln = (a,b,dash) => `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="#93c5fd" stroke-width="1.5"${dash?' stroke-dasharray="4,3"':''}/>`;
        return `<svg viewBox="0 0 280 176" style="width:100%;max-width:270px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hình hộp">`+
            `<rect x="0.75" y="0.75" width="278.5" height="174.5" rx="8" fill="#060f1f" stroke="rgba(148,163,184,0.4)" stroke-width="1.2"/>`+
            ln('A','B',1)+ln('A','D',1)+ln('A','Ap',1)+
            ln('B','C')+ln('C','D')+ln('Ap','Bp')+ln('Bp','Cp')+ln('Cp','Dp')+ln('Dp','Ap')+
            ln('B','Bp')+ln('C','Cp')+ln('D','Dp')+
            `<text x="50" y="124" fill="#e2e8f0" font-size="13" font-style="italic">${L[0]}</text>`+
            `<text x="200" y="122" fill="#e2e8f0" font-size="13" font-style="italic">${L[1]}</text>`+
            `<text x="232" y="160" fill="#e2e8f0" font-size="13" font-style="italic">${L[2]}</text>`+
            `<text x="80" y="162" fill="#e2e8f0" font-size="13" font-style="italic">${L[3]}</text>`+
            `<text x="46" y="34" fill="#e2e8f0" font-size="13" font-style="italic">${L[4]}</text>`+
            `<text x="200" y="34" fill="#e2e8f0" font-size="13" font-style="italic">${L[5]}</text>`+
            `<text x="232" y="75" fill="#e2e8f0" font-size="13" font-style="italic">${L[6]}</text>`+
            `<text x="77" y="77" fill="#e2e8f0" font-size="13" font-style="italic">${L[7]}</text></svg>`;
    }

    function pyramidOxyzSVG() {
        return `<svg viewBox="0 0 280 186" style="width:100%;max-width:270px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hình chóp S.ABCD trong hệ Oxyz">`+
            `<rect x="0.75" y="0.75" width="278.5" height="184.5" rx="8" fill="#060f1f" stroke="rgba(148,163,184,0.4)" stroke-width="1.2"/>`+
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
            `<text x="118" y="34" fill="#e2e8f0" font-size="12.5" font-style="italic">S</text>`+
            `<text x="118" y="121" fill="#e2e8f0" font-size="11.5" font-style="italic">A≡O</text>`+
            `<text x="58" y="154" fill="#e2e8f0" font-size="12.5" font-style="italic">B</text>`+
            `<text x="169" y="165" fill="#e2e8f0" font-size="12.5" font-style="italic">C</text>`+
            `<text x="210" y="121" fill="#e2e8f0" font-size="12.5" font-style="italic">D</text>`+
            `<text x="36" y="170" fill="#cbd5e1" font-size="12" font-style="italic">x</text>`+
            `<text x="256" y="130" fill="#cbd5e1" font-size="12" font-style="italic">y</text>`+
            `<text x="99" y="20" fill="#cbd5e1" font-size="12" font-style="italic">z</text></svg>`;
    }

    function tripodSVG() {
        return `<svg viewBox="0 0 264 180" style="width:100%;max-width:255px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Giá đỡ ba chân trong hệ Oxyz">`+
            `<rect x="0.75" y="0.75" width="262.5" height="178.5" rx="8" fill="#060f1f" stroke="rgba(148,163,184,0.4)" stroke-width="1.2"/>`+
            `<line x1="132" y1="130" x2="132" y2="16" stroke="#64748b" stroke-width="1.15"/>`+
            `<line x1="132" y1="130" x2="48" y2="166" stroke="#64748b" stroke-width="1.15"/>`+
            `<line x1="132" y1="130" x2="234" y2="130" stroke="#64748b" stroke-width="1.15"/>`+
            `<line x1="132" y1="42" x2="72" y2="148" stroke="#60a5fa" stroke-width="2"/>`+
            `<line x1="132" y1="42" x2="168" y2="150" stroke="#60a5fa" stroke-width="2"/>`+
            `<line x1="132" y1="42" x2="144" y2="108" stroke="#60a5fa" stroke-width="1.7" stroke-dasharray="3,3"/>`+
            `<line x1="132" y1="42" x2="112" y2="78" stroke="#f87171" stroke-width="2"/>`+
            `<line x1="132" y1="42" x2="145" y2="82" stroke="#f87171" stroke-width="2"/>`+
            `<line x1="132" y1="42" x2="136" y2="68" stroke="#f87171" stroke-width="2"/>`+
            `<circle cx="132" cy="42" r="3.6" fill="#fbbf24"/>`+
            `<text x="140" y="42" fill="#e2e8f0" font-size="11.5" font-style="italic">S(0;0;20)</text>`+
            `<text x="54" y="156" fill="#cbd5e1" font-size="11.5" font-style="italic">A</text>`+
            `<text x="174" y="154" fill="#cbd5e1" font-size="11.5" font-style="italic">B</text>`+
            `<text x="150" y="112" fill="#cbd5e1" font-size="11.5" font-style="italic">C</text>`+
            `<text x="137" y="126" fill="#94a3b8" font-size="11" font-style="italic">O</text>`+
            `<text x="119" y="21" fill="#cbd5e1" font-size="11.5" font-style="italic">z</text>`+
            `<text x="38" y="171" fill="#cbd5e1" font-size="11.5" font-style="italic">x</text>`+
            `<text x="239" y="134" fill="#cbd5e1" font-size="11.5" font-style="italic">y</text></svg>`;
    }

    function riverBridgeSVG(aLabel, bLabel, distLabel) {
        return `<svg viewBox="0 0 300 158" style="width:100%;max-width:295px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sơ đồ cầu qua sông">`+
            `<rect x="0.75" y="0.75" width="298.5" height="156.5" rx="8" fill="#060f1f" stroke="rgba(148,163,184,0.4)" stroke-width="1.2"/>`+
            `<rect x="12" y="62" width="276" height="32" fill="rgba(37,99,235,0.28)" stroke="rgba(96,165,250,0.45)"/>`+
            `<circle cx="62" cy="26" r="3.4" fill="#fbbf24"/><text x="50" y="20" fill="#e2e8f0" font-size="12" font-weight="700">A</text>`+
            `<circle cx="238" cy="134" r="3.4" fill="#fbbf24"/><text x="246" y="138" fill="#e2e8f0" font-size="12" font-weight="700">B</text>`+
            `<line x1="62" y1="26" x2="62" y2="62" stroke="#94a3b8" stroke-dasharray="3,2"/>`+
            `<line x1="238" y1="94" x2="238" y2="134" stroke="#94a3b8" stroke-dasharray="3,2"/>`+
            `<polyline points="62,26 126,62 126,94 238,134" fill="none" stroke="#60a5fa" stroke-width="2.2"/>`+
            `<text x="68" y="48" fill="#cbd5e1" font-size="10.5">${escSvg(aLabel)}</text>`+
            `<text x="243" y="118" fill="#cbd5e1" font-size="10.5">${escSvg(bLabel)}</text>`+
            `<text x="190" y="82" fill="#93c5fd" font-size="10.5" text-anchor="middle">${escSvg(distLabel)}</text>`+
            `<text x="126" y="56" fill="#fbbf24" font-size="11" text-anchor="middle">E</text>`+
            `<text x="126" y="108" fill="#fbbf24" font-size="11" text-anchor="middle">F</text>`+
            `<text x="56" y="56" fill="#cbd5e1" font-size="10.5" text-anchor="end">H</text>`+
            `<text x="246" y="105" fill="#cbd5e1" font-size="10.5">K</text></svg>`;
    }

    function warehouseSVG() {
        return `<svg viewBox="0 0 290 192" style="width:100%;max-width:280px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mô hình nhà kho trong hệ Oxyz">`+
            `<rect x="0.75" y="0.75" width="288.5" height="190.5" rx="8" fill="#060f1f" stroke="rgba(148,163,184,0.4)" stroke-width="1.2"/>`+
            // Axes from A(135,112)
            `<line x1="135" y1="112" x2="72" y2="168" stroke="#64748b" stroke-width="1.15"/>`+
            `<line x1="135" y1="112" x2="236" y2="112" stroke="#64748b" stroke-width="1.15"/>`+
            `<line x1="135" y1="112" x2="135" y2="16" stroke="#64748b" stroke-width="1.15"/>`+
            // Base ABFE: A(135,112), B(180,112), F(130,156), E(85,156)
            `<line x1="135" y1="112" x2="85" y2="156" stroke="#93c5fd" stroke-width="1.35" stroke-dasharray="4,3"/>`+
            `<line x1="135" y1="112" x2="180" y2="112" stroke="#93c5fd" stroke-width="1.35" stroke-dasharray="4,3"/>`+
            `<line x1="85" y1="156" x2="130" y2="156" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="130" y1="156" x2="180" y2="112" stroke="#93c5fd" stroke-width="1.5"/>`+
            // Roof DHGC: D(135,44), C(180,58), G(130,102), H(85,88)
            `<line x1="135" y1="44" x2="135" y2="112" stroke="#93c5fd" stroke-width="1.35" stroke-dasharray="4,3"/>`+
            `<line x1="85" y1="88" x2="85" y2="156" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="130" y1="102" x2="130" y2="156" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<line x1="180" y1="58" x2="180" y2="112" stroke="#93c5fd" stroke-width="1.5"/>`+
            `<polygon points="135,44 180,58 130,102 85,88" fill="rgba(96,165,250,0.16)" stroke="#93c5fd" stroke-width="1.5"/>`+
            // Antenna Q(222,124) -> S(222,30)
            `<line x1="222" y1="124" x2="222" y2="30" stroke="#fbbf24" stroke-width="2"/>`+
            `<circle cx="222" cy="30" r="2.8" fill="#fbbf24"/>`+
            `<circle cx="222" cy="124" r="2.4" fill="#fbbf24"/>`+
            `<text x="140" y="109" fill="#e2e8f0" font-size="11.5" font-style="italic">A</text>`+
            `<text x="184" y="109" fill="#e2e8f0" font-size="11.5" font-style="italic">B</text>`+
            `<text x="73" y="156" fill="#e2e8f0" font-size="11.5" font-style="italic">E</text>`+
            `<text x="134" y="167" fill="#e2e8f0" font-size="11.5" font-style="italic">F</text>`+
            `<text x="122" y="42" fill="#e2e8f0" font-size="11.5" font-style="italic">D</text>`+
            `<text x="185" y="59" fill="#e2e8f0" font-size="11.5" font-style="italic">C</text>`+
            `<text x="72" y="88" fill="#e2e8f0" font-size="11.5" font-style="italic">H</text>`+
            `<text x="117" y="104" fill="#e2e8f0" font-size="11.5" font-style="italic">G</text>`+
            `<text x="228" y="34" fill="#fbbf24" font-size="11.5" font-style="italic">S</text>`+
            `<text x="228" y="128" fill="#fbbf24" font-size="11.5" font-style="italic">Q</text>`+
            `<text x="64" y="176" fill="#cbd5e1" font-size="11.5" font-style="italic">x</text>`+
            `<text x="242" y="116" fill="#cbd5e1" font-size="11.5" font-style="italic">y</text>`+
            `<text x="122" y="20" fill="#cbd5e1" font-size="11.5" font-style="italic">z</text></svg>`;
    }

    function openBoxNetSVG() {
        return `<svg viewBox="0 0 300 128" style="width:100%;max-width:290px;height:auto;display:block;margin:0 auto;font-family:'Times New Roman',Georgia,serif;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tấm bìa cắt 4 góc vuông">`+
            `<rect x="0.75" y="0.75" width="298.5" height="126.5" rx="8" fill="#060f1f" stroke="rgba(148,163,184,0.4)" stroke-width="1.2"/>`+
            `<rect x="44" y="22" width="144" height="72" fill="rgba(56,189,248,0.12)" stroke="#93c5fd" stroke-width="1.4"/>`+
            `<rect x="44" y="22" width="18" height="18" fill="rgba(251,191,36,0.28)" stroke="#fbbf24" stroke-width="1.1"/>`+
            `<rect x="170" y="22" width="18" height="18" fill="rgba(251,191,36,0.28)" stroke="#fbbf24" stroke-width="1.1"/>`+
            `<rect x="44" y="76" width="18" height="18" fill="rgba(251,191,36,0.28)" stroke="#fbbf24" stroke-width="1.1"/>`+
            `<rect x="170" y="76" width="18" height="18" fill="rgba(251,191,36,0.28)" stroke="#fbbf24" stroke-width="1.1"/>`+
            `<line x1="62" y1="40" x2="170" y2="40" stroke="#94a3b8" stroke-dasharray="3,2"/>`+
            `<line x1="62" y1="76" x2="170" y2="76" stroke="#94a3b8" stroke-dasharray="3,2"/>`+
            `<line x1="62" y1="40" x2="62" y2="76" stroke="#94a3b8" stroke-dasharray="3,2"/>`+
            `<line x1="170" y1="40" x2="170" y2="76" stroke="#94a3b8" stroke-dasharray="3,2"/>`+
            `<text x="116" y="111" fill="#e2e8f0" font-size="11" text-anchor="middle">60 cm</text>`+
            `<text x="26" y="61" fill="#e2e8f0" font-size="10.5" text-anchor="middle">30cm</text>`+
            `<text x="53" y="34" fill="#fbbf24" font-size="9.5" text-anchor="middle">x</text>`+
            `<text x="179" y="34" fill="#fbbf24" font-size="9.5" text-anchor="middle">x</text>`+
            `<polygon points="212,68 258,68 272,56 226,56" fill="rgba(56,189,248,0.18)" stroke="#60a5fa" stroke-width="1.2"/>`+
            `<polygon points="212,68 258,68 258,84 212,84" fill="rgba(56,189,248,0.12)" stroke="#60a5fa" stroke-width="1.2"/>`+
            `<polygon points="258,68 272,56 272,72 258,84" fill="rgba(56,189,248,0.2)" stroke="#60a5fa" stroke-width="1.2"/>`+
            `<line x1="226" y1="56" x2="226" y2="72" stroke="#60a5fa" stroke-width="1" stroke-dasharray="2,2"/>`+
            `<line x1="212" y1="84" x2="226" y2="72" stroke="#60a5fa" stroke-width="1" stroke-dasharray="2,2"/>`+
            `<line x1="226" y1="72" x2="272" y2="72" stroke="#60a5fa" stroke-width="1" stroke-dasharray="2,2"/></svg>`;
    }

    const SVG_BOX = boxSVG();
    const SVG_PYRAMID_OXYZ = pyramidOxyzSVG();

    const BBT_KT_C5 = bbtSVG({
        xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
        cols: ['-∞', '-1', '0', '1', '+∞'],
        ypMarks: ['', '0', '0', '0', ''],
        ypSigns: ['-', '+', '-', '+'],
        yNodes: [
            { col: 0, v: '+∞', lv: 'top' }, { col: 1, v: '-1', lv: 'bot' },
            { col: 2, v: '4', lv: 'top' }, { col: 3, v: '-1', lv: 'bot' },
            { col: 4, v: '+∞', lv: 'top' }
        ],
        segs: [[0,1],[1,2],[2,3],[3,4]]
    });

    const BBT_KT_121_C9 = bbtSVG({
        xLabel: 'x', ypLabel: "y'", yLabel: 'y',
        cols: ['-∞', '1', '+∞'],
        ypMarks: ['', 'dbar', ''],
        ypSigns: ['-', '-'],
        yNodes: [
            { col: 0, v: '1', lv: 'top' }, { col: 1, side: 'l', v: '-∞', lv: 'bot' },
            { col: 1, side: 'r', v: '+∞', lv: 'top' }, { col: 2, v: '1', lv: 'bot' }
        ],
        segs: [[0,1],[2,3]]
    });

    const BBT_KT_122_C3 = bbtSVG({
        xLabel: 'x', ypLabel: "y'", yLabel: 'y',
        cols: ['-∞', '-1', '+∞'],
        ypMarks: ['', 'dbar', ''],
        ypSigns: ['+', '+'],
        yNodes: [
            { col: 0, v: '2', lv: 'bot' }, { col: 1, side: 'l', v: '+∞', lv: 'top' },
            { col: 1, side: 'r', v: '-∞', lv: 'bot' }, { col: 2, v: '2', lv: 'top' }
        ],
        segs: [[0,1],[2,3]]
    });

    const GRAPH_KT_121_C1 = plotFnSVG({
        aria: 'Đồ thị hàm số bậc ba Kon Tum 121 C1',
        xDomain: [-1.4, 3.2], yDomain: [-3.4, 3.4],
        fn: x => -x*x*x + 3*x*x - 2,
        guides: [{ x: 2, y: 2 }],
        xTicks: [{ v: 1 }, { v: 2 }], yTicks: [{ v: 2 }, { v: -2, dy: 4 }],
        points: [{ x: 0, y: -2 }, { x: 2, y: 2 }]
    });

    const GRAPH_KT_121_C11 = plotFnSVG({
        aria: 'Đồ thị hàm số bậc ba Kon Tum 121 C11',
        xDomain: [-2.6, 2.1], yDomain: [-4.9, 2.2],
        fn: x => -x*x*x + 3*x - 2,
        guides: [{ x: -1, y: -4 }],
        xTicks: [{ v: -2 }, { v: -1, dx: -5 }, { v: 1, dx: 6 }],
        yTicks: [{ v: 1 }, { v: -2 }, { v: -4 }],
        points: [{ x: -1, y: -4 }, { x: 1, y: 0 }]
    });

    const GRAPH_KT_121_C6_SA = plotFnSVG({
        aria: 'Đồ thị hàm số trên [0;2]',
        xDomain: [-1.3, 2.9], yDomain: [-3.2, 3.1],
        fn: x => x*x*x - 3*x*x + 2,
        guides: [{ x: 2, y: -2 }],
        xTicks: [{ v: -1 }, { v: 1 }, { v: 2, dy: -7 }],
        yTicks: [{ v: 2, dx: 8, anchor: 'start' }, { v: -2 }],
        points: [{ x: 0, y: 2 }, { x: 2, y: -2 }]
    });

    const BBT_CT_C3 = bbtSVG({
        xLabel: 'x', ypLabel: "y'", yLabel: 'y',
        cols: ['-1', '0', '2', '3'],
        ypMarks: ['', '0', '0', ''],
        ypSigns: ['+', '-', '+'],
        yNodes: [
            { col: 0, v: '0', lv: 'bot' }, { col: 1, v: '5', lv: 'top' },
            { col: 2, v: '1', lv: 'bot' }, { col: 3, v: '4', lv: 'top' }
        ],
        segs: [[0,1],[1,2],[2,3]]
    });

    const BBT_CT_C5 = bbtSVG({
        xLabel: 'x', ypLabel: "y'", yLabel: 'y',
        cols: ['-∞', '1', '3', '+∞'],
        ypMarks: ['', 'dbar', '0', ''],
        ypSigns: ['+', '+', '-'],
        yNodes: [
            { col: 0, v: '-1', lv: 'bot' }, { col: 1, side: 'l', v: '+∞', lv: 'top' },
            { col: 1, side: 'r', v: '-∞', lv: 'bot' }, { col: 2, v: '2', lv: 'top' },
            { col: 3, v: '-∞', lv: 'bot' }
        ],
        segs: [[0,1],[2,3],[3,4]]
    });

    const BBT_CT_C11 = bbtSVG({
        xLabel: 'x', ypLabel: "y'", yLabel: 'y',
        cols: ['-∞', '-2', '1', '+∞'],
        ypMarks: ['', '0', '0', ''],
        ypSigns: ['+', '-', '+'],
        yNodes: [
            { col: 0, v: '-∞', lv: 'bot' }, { col: 1, v: '8', lv: 'top' },
            { col: 2, v: '4', lv: 'bot' }, { col: 3, v: '+∞', lv: 'top' }
        ],
        segs: [[0,1],[1,2],[2,3]]
    });

    const GRAPH_CT_C2 = plotFnSVG({
        aria: 'Đồ thị hàm nhất biến Cần Thơ C2',
        xDomain: [-2.4, 4.4], yDomain: [-2.8, 4.8],
        fn: x => (x - 2) / (x - 1),
        breaks: [1], asymV: [1], asymH: [1],
        xTicks: [{ v: 1, dx: -5 }, { v: 2, dx: 6 }],
        yTicks: [{ v: 1, dy: -4 }, { v: 2 }]
    });

    const GRAPH_CT_C6 = plotFnSVG({
        aria: 'Đồ thị hàm số bậc ba Cần Thơ C6',
        xDomain: [-2.2, 2.2], yDomain: [-2.2, 4.2],
        fn: x => x*x*x - 3*x + 1,
        guides: [{ x: -1, y: 3 }, { x: 1, y: -1 }],
        xTicks: [{ v: -1 }, { v: 1, dy: -7 }],
        yTicks: [{ v: 3, dx: 7, anchor: 'start' }, { v: 1, dx: 7, anchor: 'start' }, { v: -1 }],
        points: [{ x: -1, y: 3 }, { x: 1, y: -1 }]
    });

    const GRAPH_CT_TF2 = plotFnSVG({
        aria: 'Đồ thị hàm hữu tỉ Cần Thơ Đ/S C2',
        xDomain: [-4.5, 2.5], yDomain: [-6.5, 3.8],
        fn: x => -x - 2 - 1 / (x + 1),
        breaks: [-1], asymV: [-1],
        asymLine: [{ x1: -4.5, y1: 2.5, x2: 2.5, y2: -4.5 }],
        guides: [{ x: -2, y: 1 }],
        xTicks: [{ v: -2 }, { v: -1, dx: -7 }],
        yTicks: [{ v: 1, dx: 6, anchor: 'start' }, { v: -1, dx: 6, anchor: 'start' }, { v: -3 }],
        points: [{ x: -2, y: 1 }, { x: 0, y: -3 }]
    });

    const BBT_CT_TF2 = bbtSVG({
        xLabel: 'x', ypLabel: "y'", yLabel: 'y',
        cols: ['-∞', '-2', '-1', '0', '+∞'],
        ypMarks: ['', '0', 'dbar', '0', ''],
        ypSigns: ['-', '+', '+', '-'],
        yNodes: [
            { col: 0, v: '+∞', lv: 'top' }, { col: 1, v: '1', lv: 'bot' },
            { col: 2, side: 'l', v: '+∞', lv: 'top' }, { col: 2, side: 'r', v: '-∞', lv: 'bot' },
            { col: 3, v: '-3', lv: 'top' }, { col: 4, v: '-∞', lv: 'bot' }
        ],
        segs: [[0,1],[1,2],[3,4],[4,5]]
    });

    const GRAPH_CT_SA6 = plotFnSVG({
        aria: 'Đồ thị hàm số bậc ba Cần Thơ TLN C6',
        xDomain: [-1.4, 3.6], yDomain: [-4.9, 1.4],
        fn: x => -x*x*x + 3*x*x - 4,
        guides: [{ x: 1, y: -2 }],
        xTicks: [{ v: -1 }, { v: 1, dy: -7 }, { v: 2, dy: 14 }, { v: 3, dy: 14 }],
        yTicks: [{ v: -2 }, { v: -4 }],
        points: [{ x: 0, y: -4 }, { x: 2, y: 0 }]
    });

    const GRAPH_BM_C5 = plotFnSVG({
        aria: 'Đồ thị hàm số liên tục trên [-1;3]',
        xDomain: [-1.5, 3.6], yDomain: [-4.6, 2.8],
        grid: true,
        polyline: [[-1, 2], [0, -3], [1, -2], [2, -4], [3, 1]],
        guides: [[-1, 2], [1, -2], [2, -4], [3, 1]].map(([x, y]) => ({ x, y })),
        xTicks: [{ v: -1 }, { v: 1, dy: -6 }, { v: 2, dy: -6 }, { v: 3 }],
        yTicks: [{ v: 2 }, { v: 1, dx: -6 }, { v: -2 }, { v: -3 }, { v: -4 }],
        points: [{ x: -1, y: 2 }, { x: 2, y: -4 }]
    });

    const BBT_BM_C6 = bbtSVG({
        xLabel: 'x', ypLabel: "f'(x)", yLabel: 'f(x)',
        cols: ['-∞', '-1', '0', '1', '+∞'],
        ypMarks: ['', '0', '0', '0', ''],
        ypSigns: ['+', '-', '+', '-'],
        yNodes: [
            { col: 0, v: '-∞', lv: 'bot' }, { col: 1, v: '-1', lv: 'top' },
            { col: 2, v: '-2', lv: 'bot' }, { col: 3, v: '-1', lv: 'top' },
            { col: 4, v: '-∞', lv: 'bot' }
        ],
        segs: [[0,1],[1,2],[2,3],[3,4]]
    });

    window.TOAN_SVG = {
        bbtSVG, plotFnSVG, boxSVG, pyramidOxyzSVG,
        tripodSVG, riverBridgeSVG, warehouseSVG, openBoxNetSVG
    };

    window.BANK_MCQ_CH1 = [
        // ===== THPT KON TUM 2024–2025 (Mã đề 121 & 122) =====
        {
            id: 'toan_kt121_tn1', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Đường cong trong hình vẽ dưới đây là đồ thị của hàm số nào trong các hàm số sau?',
            diagram: GRAPH_KT_121_C1,
            options: ['$y = x^3 - 3x - 2$', '$y = -x^3 + 3x^2 - 2$', '$y = -2x^3 + 6x^2 - 2$', '$y = -x^3 + 3x^2 + 1$'],
            answer: 1, cols2: true,
            sol: 'Nhánh phải đi xuống $\\Rightarrow a < 0$, qua $(0;-2)$ nên $d=-2$, đạt cực đại tại $(2;2)$: $y=-x^3+3x^2-2$.'
        },
        {
            id: 'toan_kt121_tn3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Đường tiệm cận xiên của đồ thị hàm số $y = x - 5 + \\dfrac{1}{x+2}$ là đường thẳng có phương trình',
            options: ['$y = x + 2$', '$y = x + 5$', '$y = x - 2$', '$y = x - 5$'],
            answer: 3, cols2: true,
            sol: 'Vì $\\lim_{x\\to\\pm\\infty} [y - (x - 5)] = \\lim_{x\\to\\pm\\infty} \\dfrac{1}{x+2} = 0$ nên tiệm cận xiên là $y = x - 5$.'
        },
        {
            id: 'toan_kt121_tn4', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Giá trị lớn nhất của hàm số $y = x^3 - 3x^2 + 2$ trên đoạn $[1;4]$ bằng',
            options: ['$18$', '$2$', '$24$', '$16$'],
            answer: 0, cols2: true,
            sol: '$y\'=3x^2-6x=0\\Rightarrow x=2\\in[1;4]$. Tính $y(1)=0,\\; y(2)=-2,\\; y(4)=18$. Vậy GTLN là $18$.'
        },
        {
            id: 'toan_kt121_tn5', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số đã cho đồng biến trên khoảng nào dưới đây?',
            diagram: BBT_KT_C5,
            options: ['$(-\\infty;-1)$', '$(-1;0)$', '$(-1;1)$', '$(0;1)$'],
            answer: 1, cols2: true,
            sol: 'Dựa vào bảng biến thiên, $f\'(x) > 0$ trên các khoảng $(-1;0)$ và $(1;+\\infty)$.'
        },
        {
            id: 'toan_kt121_tn6', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Tâm đối xứng của đồ thị hàm số $y = \\dfrac{x-2}{x+1}$ có tọa độ là',
            options: ['$(-1;1)$', '$(1;2)$', '$(1;-1)$', '$(-2;1)$'],
            answer: 0, cols2: true,
            sol: 'Tiệm cận đứng $x=-1$, tiệm cận ngang $y=1$ nên tâm đối xứng là $I(-1;1)$.'
        },
        {
            id: 'toan_kt121_tn9', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Hàm số nào trong các hàm số sau có bảng biến thiên được cho như hình vẽ bên dưới?',
            diagram: BBT_KT_121_C9,
            options: ['$y = \\dfrac{2x+5}{2x-2}$', '$y = \\dfrac{2x+5}{2x+2}$', '$y = \\dfrac{2x-3}{2x-2}$', '$y = \\dfrac{2x-1}{x+1}$'],
            answer: 0, cols2: true,
            sol: 'TCĐ $x=1$, TCN $y=1$ (loại B, D). Xét $y=\\dfrac{2x+5}{2x-2}$ có $y\'=\\dfrac{-14}{(2x-2)^2}<0$ (nghịch biến), chọn A.'
        },
        {
            id: 'toan_kt121_tn11', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = ax^3 + bx^2 + cx + d$ $(a,b,c,d\\in\\mathbb{R},\\, a\\neq 0)$ có đồ thị là đường cong như hình vẽ. Giá trị cực đại của hàm số đã cho bằng',
            diagram: GRAPH_KT_121_C11,
            options: ['$-1$', '$-4$', '$0$', '$1$'],
            answer: 2, cols2: true,
            sol: 'Từ đồ thị, hàm số đạt cực đại tại $x=1$ và giá trị cực đại là $y_{\\text{CĐ}} = 0$.'
        },
        {
            id: 'toan_kt122_tn1', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Đường cong trong hình vẽ dưới đây là đồ thị của hàm số nào sau đây?',
            diagram: GRAPH_KT_121_C11,
            options: ['$y = -x^3 + 3x - 1$', '$y = x^3 - 3x - 2$', '$y = -x^3 + 3x - 2$', '$y = -x^3 + 3x + 2$'],
            answer: 2, cols2: true,
            sol: 'Nhánh phải đi xuống $\\Rightarrow a<0$, cắt $Oy$ tại $(0;-2)$ và đạt cực tiểu tại $(-1;-4)$, chọn $y=-x^3+3x-2$.'
        },
        {
            id: 'toan_kt122_tn2', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Giá trị nhỏ nhất của hàm số $y = x^3 - 3x^2 + 2$ trên đoạn $[1;4]$ là',
            options: ['$-4$', '$0$', '$18$', '$-2$'],
            answer: 3, cols2: true,
            sol: '$y\'=3x^2-6x=0\\Rightarrow x=2\\in[1;4]$. Tính $y(1)=0,\\; y(2)=-2,\\; y(4)=18$. Vậy GTNN là $-2$.'
        },
        {
            id: 'toan_kt122_tn3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Hàm số nào trong các hàm số sau có bảng biến thiên được cho như hình vẽ bên dưới?',
            diagram: BBT_KT_122_C3,
            options: ['$y = \\dfrac{2x+1}{x+1}$', '$y = \\dfrac{2x+1}{x-1}$', '$y = \\dfrac{-2x+1}{x+1}$', '$y = \\dfrac{x+1}{2x+1}$'],
            answer: 0, cols2: true,
            sol: 'TCĐ $x=-1$, TCN $y=2$ (loại B, D). Hàm $y=\\dfrac{2x+1}{x+1}$ có $y\'=\\dfrac{1}{(x+1)^2}>0$ (đồng biến), chọn A.'
        },
        {
            id: 'toan_kt122_tn7', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số đã cho nghịch biến trên khoảng nào dưới đây?',
            diagram: BBT_KT_C5,
            options: ['$(-1;1)$', '$(0;1)$', '$(1;+\\infty)$', '$(-1;0)$'],
            answer: 1, cols2: true,
            sol: 'Từ bảng biến thiên, $f\'(x) < 0$ trên các khoảng $(-\\infty;-1)$ và $(0;1)$.'
        },
        {
            id: 'toan_kt122_tn8', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = ax^3 + bx^2 + cx + d$ $(a,b,c,d\\in\\mathbb{R},\\, a\\neq 0)$ có đồ thị như hình vẽ. Điểm cực đại của hàm số đã cho là',
            diagram: GRAPH_KT_121_C11,
            options: ['$y = -4$', '$x = -1$', '$y = 0$', '$x = 1$'],
            answer: 3, cols2: true,
            sol: 'Đồ thị đổi chiều từ đi lên sang đi xuống tại $x=1$ nên điểm cực đại của hàm số là $x = 1$.'
        },
        {
            id: 'toan_kt122_tn11', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Tâm đối xứng của đồ thị hàm số $y = \\dfrac{x+2}{x-1}$ là điểm có tọa độ bằng',
            options: ['$(1;2)$', '$(-2;1)$', '$(1;1)$', '$(-1;1)$'],
            answer: 2, cols2: true,
            sol: 'TCĐ $x=1$, TCN $y=1$ nên tâm đối xứng là $I(1;1)$.'
        },
        {
            id: 'toan_kt122_tn12', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Đường tiệm cận xiên của đồ thị hàm số $y = x + 5 + \\dfrac{1}{x+2}$ là đường thẳng có phương trình',
            options: ['$y = x - 2$', '$y = x + 5$', '$y = x - 5$', '$y = x + 2$'],
            answer: 1, cols2: true,
            sol: 'Vì $\\lim_{x\\to\\pm\\infty} [y - (x+5)] = 0$ nên tiệm cận xiên là $y = x + 5$.'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT 2101 & GDTX 2101) =====
        {
            id: 'toan_ct2101_tn2', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên dưới. Tọa độ tâm đối xứng của đồ thị hàm số đã cho là',
            diagram: GRAPH_CT_C2,
            options: ['$(1;1)$', '$(2;2)$', '$(1;2)$', '$(2;1)$'],
            answer: 0, cols2: true,
            sol: 'Đồ thị có TCĐ $x=1$, TCN $y=1$ nên tâm đối xứng là $(1;1)$.'
        },
        {
            id: 'toan_ct2101_tn3', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ liên tục trên đoạn $[-1;3]$ có bảng biến thiên như sau. Gọi $M, m$ lần lượt là giá trị lớn nhất và nhỏ nhất của hàm số trên $[-1;3]$. Giá trị của $M \\cdot m$ bằng',
            diagram: BBT_CT_C3,
            options: ['$0$', '$4$', '$5$', '$-3$'],
            answer: 0, cols2: true,
            sol: 'Từ bảng biến thiên: $M = 5,\\; m = 0 \\Rightarrow M \\cdot m = 0$.'
        },
        {
            id: 'toan_ct2101_tn5', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Đường tiệm cận ngang của đồ thị hàm số đã cho có phương trình là',
            diagram: BBT_CT_C5,
            options: ['$x = 3$', '$y = 2$', '$x = 1$', '$y = -1$'],
            answer: 3, cols2: true,
            sol: 'Vì $\\lim_{x\\to -\\infty} f(x) = -1$ nên tiệm cận ngang là $y = -1$.'
        },
        {
            id: 'toan_ct2101_tn6', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên dưới. Hàm số $y = f(x)$ đạt cực đại tại điểm',
            diagram: GRAPH_CT_C6,
            options: ['$x = 0$', '$x = 1$', '$x = 3$', '$x = -1$'],
            answer: 3, cols2: true,
            sol: 'Từ đồ thị, hàm số đạt cực đại tại điểm $x = -1$.'
        },
        {
            id: 'toan_ct2101_tn9', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Giá trị nhỏ nhất của hàm số $y = x^3 + 3x^2 - 1$ trên đoạn $[-1;2]$ bằng',
            options: ['$1$', '$-1$', '$3$', '$-3$'],
            answer: 1, cols2: true,
            sol: '$y\'=3x^2+6x=0\\Rightarrow x=0\\in[-1;2]$. Tính $y(-1)=1,\\; y(0)=-1,\\; y(2)=19$. Vậy GTNN là $-1$.'
        },
        {
            id: 'toan_ct2101_tn11', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số $y = f(x)$ nghịch biến trên khoảng',
            diagram: BBT_CT_C11,
            options: ['$(2;+\\infty)$', '$(-\\infty;1)$', '$(-2;1)$', '$(4;8)$'],
            answer: 2, cols2: true,
            sol: 'Từ bảng biến thiên, $f\'(x) < 0$ trên khoảng $(-2;1)$.'
        },
        {
            id: 'toan_ctgdtx2101_tn2', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Đường tiệm cận đứng của đồ thị hàm số đã cho có phương trình là',
            diagram: BBT_CT_C5,
            options: ['$y = 2$', '$y = -1$', '$x = 3$', '$x = 1$'],
            answer: 3, cols2: true,
            sol: 'Vì $\\lim_{x\\to 1^-} f(x) = +\\infty$ và $\\lim_{x\\to 1^+} f(x) = -\\infty$ nên TCĐ là $x = 1$.'
        },
        {
            id: 'toan_ctgdtx2101_tn3', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hàm số $y = f(x)$ liên tục trên đoạn $[-1;3]$ có bảng biến thiên như sau. Giá trị lớn nhất của hàm số $y = f(x)$ trên đoạn $[-1;3]$ là',
            diagram: BBT_CT_C3,
            options: ['$-3$', '$5$', '$0$', '$4$'],
            answer: 1, cols2: true,
            sol: 'Dựa vào bảng biến thiên trên $[-1;3]$, giá trị lớn nhất là $5$ (tại $x=0$).'
        },
        {
            id: 'toan_ctgdtx2101_tn5', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên dưới. Đường tiệm cận ngang của đồ thị hàm số đã cho có phương trình là',
            diagram: GRAPH_CT_C2,
            options: ['$x = 2$', '$y = 1$', '$x = 1$', '$y = 2$'],
            answer: 1, cols2: true,
            sol: 'Đồ thị có đường tiệm cận ngang là $y = 1$.'
        },
        {
            id: 'toan_ctgdtx2101_tn6', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên dưới. Hàm số $y = f(x)$ đạt cực tiểu tại điểm',
            diagram: GRAPH_CT_C6,
            options: ['$x = 3$', '$x = -1$', '$x = 1$', '$x = 0$'],
            answer: 2, cols2: true,
            sol: 'Từ đồ thị, hàm số đạt cực tiểu tại điểm $x = 1$.'
        },
        {
            id: 'toan_ctgdtx2101_tn9', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Giá trị lớn nhất của hàm số $y = \\dfrac{x-1}{x+1}$ trên đoạn $[1;2]$ bằng',
            options: ['$\\dfrac{1}{3}$', '$3$', '$\\dfrac{1}{2}$', '$-1$'],
            answer: 0, cols2: true,
            sol: '$y\'=\\dfrac{2}{(x+1)^2}>0$ trên $[1;2]$ nên $\\max_{[1;2]} y = y(2) = \\dfrac{1}{3}$.'
        },
        {
            id: 'toan_ctgdtx2101_tn11', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số $y = f(x)$ đồng biến trên khoảng',
            diagram: BBT_CT_C11,
            options: ['$(-\\infty;8)$', '$(-2;1)$', '$(1;+\\infty)$', '$(-\\infty;1)$'],
            answer: 2, cols2: true,
            sol: 'Từ bảng biến thiên, $f\'(x)>0$ trên $(-\\infty;-2)$ và $(1;+\\infty)$.'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 (Mã đề 1101) =====
        {
            id: 'toan_bm1101_tn2', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Đồ thị hàm số $y = \\dfrac{2x+1}{x}$ có tiệm cận ngang là đường thẳng',
            options: ['$y = 1$', '$y = 0$', '$y = 3$', '$y = 2$'],
            answer: 3, cols2: true,
            sol: '$\\lim_{x\\to\\pm\\infty} \\dfrac{2x+1}{x} = 2$ nên tiệm cận ngang là $y = 2$.'
        },
        {
            id: 'toan_bm1101_tn3', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Giả sử chi phí (tính bằng trăm nghìn đồng) để sản xuất $x$ đơn vị hàng hóa là $C(x)=23000+50x-0{,}5x^2+0{,}00175x^3$. Chi phí sản xuất đơn vị hàng hóa thứ $101$ gần bằng',
            options: ['$1$', '$3$', '$2{,}5$', '$2$'],
            answer: 2, cols2: true,
            sol: 'Chi phí cận biên $C\'(x)=50-x+0{,}00525x^2 \\Rightarrow C\'(100)=50-100+52{,}5=2{,}5$.'
        },
        {
            id: 'toan_bm1101_tn4', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Một vật chuyển động theo quy luật $s=-2t^3+24t^2+9t-3$. Hỏi trong khoảng thời gian $10$ giây kể từ lúc bắt đầu chuyển động, vận tốc lớn nhất của vật đạt được bằng bao nhiêu?',
            options: ['$111\\ (\\text{m/s})$', '$105\\ (\\text{m/s})$', '$487\\ (\\text{m/s})$', '$289\\ (\\text{m/s})$'],
            answer: 1, cols2: true,
            sol: '$v(t)=s\'(t)=-6t^2+48t+9=-6(t-4)^2+105 \\le 105$ (đạt tại $t=4\\in[0;10]$).'
        },
        {
            id: 'toan_bm1101_tn5', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Cho hàm số $y=f(x)$ liên tục trên $[-1;3]$ và có đồ thị như hình vẽ. Gọi $M, m$ lần lượt là giá trị lớn nhất và nhỏ nhất của hàm số trên $[-1;3]$. Giá trị của $M+m$ là',
            diagram: GRAPH_BM_C5,
            options: ['$-6$', '$-5$', '$-2$', '$2$'],
            answer: 2, cols2: true,
            sol: 'Từ đồ thị: $M = 2$ (tại $x=-1$), $m = -4$ (tại $x=2$) $\\Rightarrow M+m = -2$.'
        },
        {
            id: 'toan_bm1101_tn6', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có bảng biến thiên như sau. Hàm số đã cho đồng biến trên khoảng nào dưới đây?',
            diagram: BBT_BM_C6,
            options: ['$(-\\infty;1)$', '$(0;1)$', '$(1;+\\infty)$', '$(-1;0)$'],
            answer: 1, cols2: true,
            sol: 'Từ bảng biến thiên, $f\'(x) > 0$ trên các khoảng $(-\\infty;-1)$ và $(0;1)$.'
        },
        {
            id: 'toan_bm1101_tn7', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Đường cong trong hình vẽ là đồ thị của hàm số nào sau đây?',
            diagram: GRAPH_CT_C6,
            options: ['$y = x^3 - 3x + 1$', '$y = x^3 - 3x + 3$', '$y = -x^3 + 3x + 1$', '$y = x^3 - 3x$'],
            answer: 0, cols2: true,
            sol: 'Nhánh phải đi lên ($a>0$), qua $(0;1)$ nên chọn $y = x^3 - 3x + 1$.'
        }
    ];

    window.BANK_MCQ_CH2 = [
        // ===== THPT KON TUM 2024–2025 (Mã đề 121 & 122) =====
        {
            id: 'toan_kt121_tn2', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{a}=(2;-3;3)$ và $\\vec{b}=(0;2;-1)$. Tọa độ của vectơ $\\vec{u}=2\\vec{a}+3\\vec{b}$ bằng',
            options: ['$(4;1;3)$', '$(4;0;3)$', '$(4;3;3)$', '$(4;0;-3)$'],
            answer: 1, cols2: true,
            sol: '$2\\vec{a}=(4;-6;6),\\; 3\\vec{b}=(0;6;-3) \\Rightarrow \\vec{u}=(4;0;3)$.'
        },
        {
            id: 'toan_kt121_tn8', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(2;-1;-3)$ và $\\vec{v}=(1;3;-2)$. Tích vô hướng $\\vec{u}\\cdot\\vec{v}$ bằng',
            options: ['$7$', '$-5$', '$5$', '$-7$'],
            answer: 2, cols2: true,
            sol: '$\\vec{u}\\cdot\\vec{v}=2\\cdot 1+(-1)\\cdot 3+(-3)\\cdot(-2)=5$.'
        },
        {
            id: 'toan_kt121_tn10', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(3;1;-1)$ và $B(-1;5;7)$. Tọa độ trung điểm của đoạn thẳng $AB$ bằng',
            options: ['$(2;6;6)$', '$(-4;4;8)$', '$(-1;3;-3)$', '$(1;3;3)$'],
            answer: 3, cols2: true,
            sol: '$M\\left(\\dfrac{3-1}{2};\\dfrac{1+5}{2};\\dfrac{-1+7}{2}\\right)=(1;3;3)$.'
        },
        {
            id: 'toan_kt121_tn12', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$ (tham khảo hình vẽ). Khẳng định nào sau đây là đúng?',
            diagram: SVG_BOX,
            options: [
                '$\\overrightarrow{BA}+\\overrightarrow{BD}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$',
                '$\\overrightarrow{BA\'}+\\overrightarrow{BC}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$',
                '$\\overrightarrow{AB}+\\overrightarrow{CB}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$',
                '$\\overrightarrow{BA}+\\overrightarrow{BC}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$'
            ],
            answer: 3, cols2: false,
            sol: 'Theo quy tắc hình hộp tại đỉnh $B$: $\\overrightarrow{BA}+\\overrightarrow{BC}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}$.'
        },
        {
            id: 'toan_kt122_tn5', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(-1;0;3)$ và $B(1;4;5)$. Tọa độ trung điểm của đoạn thẳng $AB$ bằng',
            options: ['$(0;2;4)$', '$(0;4;8)$', '$(2;4;2)$', '$(-2;-4;-2)$'],
            answer: 0, cols2: true,
            sol: '$M\\left(\\dfrac{-1+1}{2};\\dfrac{0+4}{2};\\dfrac{3+5}{2}\\right)=(0;2;4)$.'
        },
        {
            id: 'toan_kt122_tn6', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(1;-2;-3)$ và $\\vec{v}=(1;3;-2)$. Tích vô hướng $\\vec{u}\\cdot\\vec{v}$ bằng',
            options: ['$-1$', '$5$', '$1$', '$-5$'],
            answer: 2, cols2: true,
            sol: '$\\vec{u}\\cdot\\vec{v}=1\\cdot 1+(-2)\\cdot 3+(-3)\\cdot(-2)=1$.'
        },
        {
            id: 'toan_kt122_tn9', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{a}=(2;-3;3)$ và $\\vec{b}=(0;2;-1)$. Tọa độ của vectơ $\\vec{u}=3\\vec{a}+2\\vec{b}$ bằng',
            options: ['$(6;-5;-7)$', '$(6;-4;7)$', '$(6;-5;7)$', '$(6;5;7)$'],
            answer: 2, cols2: true,
            sol: '$3\\vec{a}=(6;-9;9),\\; 2\\vec{b}=(0;4;-2) \\Rightarrow \\vec{u}=(6;-5;7)$.'
        },
        {
            id: 'toan_kt122_tn10', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$ (tham khảo hình vẽ). Khẳng định nào sau đây là đúng?',
            diagram: SVG_BOX,
            options: [
                '$\\overrightarrow{CB}+\\overrightarrow{CD\'}+\\overrightarrow{CC\'}=\\overrightarrow{CA\'}$',
                '$\\overrightarrow{CA}+\\overrightarrow{CD}+\\overrightarrow{CC\'}=\\overrightarrow{CA\'}$',
                '$\\overrightarrow{CB}+\\overrightarrow{CD}+\\overrightarrow{CB\'}=\\overrightarrow{CA\'}$',
                '$\\overrightarrow{CB}+\\overrightarrow{CD}+\\overrightarrow{CC\'}=\\overrightarrow{CA\'}$'
            ],
            answer: 3, cols2: false,
            sol: 'Theo quy tắc hình hộp tại đỉnh $C$: $\\overrightarrow{CB}+\\overrightarrow{CD}+\\overrightarrow{CC\'}=\\overrightarrow{CA\'}$.'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT 2101 & GDTX 2101) =====
        {
            id: 'toan_ct2101_tn1', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hình hộp $ABCD.A\'B\'C\'D\'$. Vectơ $\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AA\'}$ bằng',
            diagram: SVG_BOX,
            options: ['$\\overrightarrow{AC}$', '$\\overrightarrow{AD\'}$', '$\\overrightarrow{AC\'}$', '$\\overrightarrow{AB\'}$'],
            answer: 2, cols2: true,
            sol: 'Theo quy tắc hình hộp: $\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AA\'}=\\overrightarrow{AC\'}$.'
        },
        {
            id: 'toan_ct2101_tn4', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=-2\\vec{i}+\\vec{j}+3\\vec{k}$. Tọa độ của vectơ $\\vec{a}$ là',
            options: ['$(0;-2;3)$', '$(2;1;3)$', '$(-2;1;3)$', '$(-2;3;0)$'],
            answer: 2, cols2: true,
            sol: 'Từ biểu diễn theo các vectơ đơn vị suy ra $\\vec{a}=(-2;1;3)$.'
        },
        {
            id: 'toan_ct2101_tn7', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=(2;-1;3)$ và $\\vec{b}=(1;0;-2)$. Tọa độ của vectơ $\\vec{a}-2\\vec{b}$ là',
            options: ['$(1;-1;5)$', '$(4;-1;-1)$', '$(3;-1;1)$', '$(0;-1;7)$'],
            answer: 3, cols2: true,
            sol: '$2\\vec{b}=(2;0;-4) \\Rightarrow \\vec{a}-2\\vec{b}=(0;-1;7)$.'
        },
        {
            id: 'toan_ct2101_tn8', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hình bình hành $ABCD$ với $A(1;-1;2),\\; B(3;3;3),\\; C(-1;-2;2)$. Tọa độ điểm $D$ là',
            options: ['$(3;-6;1)$', '$(3;-6;-1)$', '$(-3;-6;1)$', '$(-3;-6;-1)$'],
            answer: 2, cols2: true,
            sol: '$\\overrightarrow{AD}=\\overrightarrow{BC}=(-4;-5;-1) \\Rightarrow D=(-3;-6;1)$.'
        },
        {
            id: 'toan_ct2101_tn10', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho tứ diện đều $ABCD$ có cạnh bằng $a$. Tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{AC}$ bằng',
            options: ['$\\dfrac{\\sqrt{3}a^2}{2}$', '$\\dfrac{a^2}{2}$', '$-\\dfrac{\\sqrt{3}a^2}{2}$', '$-\\dfrac{a^2}{2}$'],
            answer: 1, cols2: true,
            sol: '$\\triangle ABC$ đều cạnh $a \\Rightarrow \\overrightarrow{AB}\\cdot\\overrightarrow{AC}=a^2\\cos 60^\\circ=\\dfrac{a^2}{2}$.'
        },
        {
            id: 'toan_ct2101_tn12', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trên phần mềm mô phỏng điều khiển drone giao hàng trong $Oxyz$, một đội ba drone đang có tọa độ $A(1;1;1),\\; B(5;7;9),\\; C(9;11;14)$. Gọi $d_1,d_2,d_3$ là khoảng cách giữa mỗi cặp drone. Giá trị $d_1+d_2+d_3$ bằng (làm tròn hàng phần chục)',
            options: ['$40{,}5$', '$37{,}1$', '$36{,}6$', '$30{,}1$'],
            answer: 2, cols2: true,
            sol: '$AB=2\\sqrt{29},\\; BC=\\sqrt{57},\\; CA=3\\sqrt{37} \\Rightarrow AB+BC+CA \\approx 36{,}6$.'
        },
        {
            id: 'toan_ctgdtx2101_tn7', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trong không gian $Oxyz$, cho $\\vec{a}=(2;-1;3)$ và $\\vec{b}=(1;0;-2)$. Tọa độ của vectơ $\\vec{a}+\\vec{b}$ là',
            options: ['$(4;-1;-1)$', '$(1;-1;5)$', '$(3;-1;1)$', '$(0;-1;7)$'],
            answer: 2, cols2: true,
            sol: '$\\vec{a}+\\vec{b}=(2+1;-1+0;3-2)=(3;-1;1)$.'
        },
        {
            id: 'toan_ctgdtx2101_tn10', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hai vectơ $\\vec{a},\\vec{b}$ thỏa mãn $|\\vec{a}|=|\\vec{b}|=4$ và $(\\vec{a},\\vec{b})=60^\\circ$. Tích vô hướng $\\vec{a}\\cdot\\vec{b}$ bằng',
            options: ['$-8\\sqrt{3}$', '$8$', '$-8$', '$8\\sqrt{3}$'],
            answer: 1, cols2: true,
            sol: '$\\vec{a}\\cdot\\vec{b}=4\\cdot 4\\cdot\\cos 60^\\circ=8$.'
        },
        {
            id: 'toan_ctgdtx2101_tn12', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trên phần mềm mô phỏng điều khiển drone giao hàng trong $Oxyz$, ba drone đang ở tọa độ $A(1;1;2),\\; B(6;7;9),\\; C(8;11;14)$. Gọi $d_1=AB,\\, d_2=AC,\\, d_3=BC$. Giá trị $d_1+d_2+d_3$ bằng (làm tròn hàng phần chục)',
            options: ['$34{,}3$', '$37{,}1$', '$36{,}6$', '$35{,}4$'],
            answer: 0, cols2: true,
            sol: '$AB=\\sqrt{110},\\; AC=\\sqrt{293},\\; BC=\\sqrt{45} \\Rightarrow d_1+d_2+d_3 \\approx 34{,}3$.'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 (Mã đề 1101) =====
        {
            id: 'toan_bm1101_tn1', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Trong không gian $Oxyz$, cho vectơ $\\vec{u}=\\vec{j}-4\\vec{k}$. Tọa độ của vectơ $\\vec{u}$ là',
            options: ['$(0;-1;4)$', '$(0;1;-4)$', '$(1;-4)$', '$(1;0;-4)$'],
            answer: 1, cols2: true,
            sol: '$\\vec{u}=0\\vec{i}+1\\vec{j}-4\\vec{k} \\Rightarrow \\vec{u}=(0;1;-4)$.'
        },
        {
            id: 'toan_bm1101_tn9', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Chọn mệnh đề sai. Trong không gian, cho hình hộp $ABCD.A\'B\'C\'D\'$.',
            diagram: SVG_BOX,
            options: [
                '$\\overrightarrow{CA\'}=\\overrightarrow{CB}+\\overrightarrow{CD}+\\overrightarrow{CC\'}$',
                '$\\overrightarrow{AC\'}=\\overrightarrow{AB}+\\overrightarrow{AD}+\\overrightarrow{AA\'}$',
                '$\\overrightarrow{BD}=\\overrightarrow{BA}+\\overrightarrow{BC}+\\overrightarrow{BB\'}$',
                '$\\overrightarrow{C\'A}=\\overrightarrow{C\'B\'}+\\overrightarrow{C\'D\'}+\\overrightarrow{C\'C}$'
            ],
            answer: 2, cols2: false,
            sol: 'Theo quy tắc hình hộp tại $B$: $\\overrightarrow{BA}+\\overrightarrow{BC}+\\overrightarrow{BB\'}=\\overrightarrow{BD\'}\\neq\\overrightarrow{BD}$.'
        },
        {
            id: 'toan_bm1101_tn12', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Cho hình lập phương $ABCD.A\'B\'C\'D\'$. Khẳng định nào sau đây là sai?',
            diagram: SVG_BOX,
            options: [
                '$(\\overrightarrow{AB};\\overrightarrow{A\'D\'})=90^\\circ$',
                '$(\\overrightarrow{AC};\\overrightarrow{B\'D\'})=90^\\circ$',
                '$(\\overrightarrow{A\'A};\\overrightarrow{CB\'})=45^\\circ$',
                '$(\\overrightarrow{AB};\\overrightarrow{A\'C\'})=45^\\circ$'
            ],
            answer: 2, cols2: true,
            sol: '$\\overrightarrow{A\'A}=\\overrightarrow{B\'B}$ ngược hướng lên trên nên $(\\overrightarrow{A\'A};\\overrightarrow{CB\'})=(\\overrightarrow{B\'B};\\overrightarrow{CB\'})=135^\\circ\\neq 45^\\circ$.'
        }
    ];

    window.BANK_TF_CH1 = [
        // ===== THPT KON TUM 2024–2025 =====
        {
            id: 'toan_kt121_ds2', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $f(x) = x^3 - 3x$.',
            statements: [
                'Giá trị cực đại của hàm số bằng $4$.',
                'Hàm số $f(x)$ nghịch biến trên khoảng $(-1;1)$.',
                'Có $6$ giá trị nguyên dương của tham số $m$ để giá trị nhỏ nhất của hàm số $g(x)=x^3-3x+m$ trên đoạn $[0;2]$ không lớn hơn $3$.',
                'Có $3$ giá trị nguyên của tham số $n$ để phương trình $x^3-3x+2-n=0$ có ba nghiệm phân biệt.'
            ],
            answers: [false, true, false, true],
            sol: '$f\'(x)=3x^2-3=0\\Rightarrow x=\\pm 1$. a) $f_{\\text{CĐ}}=f(-1)=2\\neq 4$ (S). b) $f\'(x)<0$ trên $(-1;1)$ (Đ). c) $\\min_{[0;2]} f=-2\\Rightarrow m\\le 5$, có $5$ số nguyên dương (S). d) $-2<n-2<2\\Leftrightarrow 0<n<4\\Rightarrow n\\in\\{1;2;3\\}$ (Đ).'
        },
        {
            id: 'toan_kt121_ds3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = 2x - 1 + \\dfrac{1}{x+1}\\ (1)$.',
            statements: [
                'Tâm đối xứng của đồ thị hàm số là điểm $I(-1;-1)$.',
                'Đồ thị hàm số có $2$ giao điểm với trục $Ox$.',
                'Tiệm cận xiên của đồ thị hàm số $(1)$ có phương trình $y = 2x + 1$.',
                'Biết đường tiệm cận xiên của đồ thị hàm số $(1)$ cắt trục hoành và trục tung thứ tự tại hai điểm $A, B$. Khi đó diện tích tam giác $OAB$ (với $O$ là gốc tọa độ) bằng $\\dfrac{1}{4}$.'
            ],
            answers: [false, true, false, true],
            sol: 'TCĐ $x=-1$, TCX $y=2x-1$. a) $I(-1;-3)$ (S). b) $2x^2+x=0$ có $2$ nghiệm $0; -\\frac{1}{2}$ (Đ). c) TCX là $y=2x-1$ (S). d) $A(\\frac{1}{2};0), B(0;-1)\\Rightarrow S_{OAB}=\\frac{1}{2}\\cdot\\frac{1}{2}\\cdot 1=\\frac{1}{4}$ (Đ).'
        },
        {
            id: 'toan_kt122_ds3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = 2x + 1 + \\dfrac{1}{x+1}\\ (1)$.',
            statements: [
                'Tiệm cận xiên của đồ thị hàm số $(1)$ có phương trình $y = 2x + 1$.',
                'Biết đường tiệm cận xiên của đồ thị hàm số $(1)$ cắt trục hoành và trục tung thứ tự tại hai điểm $A, B$. Khi đó diện tích tam giác $OAB$ (với $O$ là gốc tọa độ) bằng $\\dfrac{1}{4}$.',
                'Tâm đối xứng của đồ thị hàm số là điểm $I(-1;-1)$.',
                'Đồ thị hàm số có $2$ giao điểm với trục $Ox$.'
            ],
            answers: [true, true, true, false],
            sol: 'a) TCX $y=2x+1$ (Đ). b) $A(-\\frac{1}{2};0), B(0;1)\\Rightarrow S_{OAB}=\\frac{1}{4}$ (Đ). c) Giao TCĐ và TCX là $I(-1;-1)$ (Đ). d) $2x^2+3x+2=0$ vô nghiệm ($\\Delta=-7<0$) (S).'
        },
        {
            id: 'toan_kt122_ds4', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $f(x) = x^3 - 3x - 2$.',
            statements: [
                'Giá trị cực tiểu của hàm số $f(x)$ bằng $-4$.',
                'Hàm số $f(x)$ đồng biến trên khoảng $(-\\infty;0)$.',
                'Có $3$ giá trị nguyên của tham số $n$ để phương trình $x^3-3x-2-n=0$ có ba nghiệm phân biệt.',
                'Có $7$ giá trị nguyên dương của tham số $m$ để giá trị nhỏ nhất của hàm số $g(x)=x^3-3x-2+m$ trên đoạn $[0;2]$ không lớn hơn $3$.'
            ],
            answers: [true, false, true, true],
            sol: 'a) $f_{\\text{CT}}=f(1)=-4$ (Đ). b) Nghịch biến trên $(-1;1)$ (S). c) $-4<n<0\\Rightarrow n\\in\\{-3;-2;-1\\}$ (Đ). d) $\\min_{[0;2]} f=-4\\Rightarrow -4+m\\le 3\\Rightarrow m\\le 7$, có $7$ số nguyên dương (Đ).'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT & GDTX) =====
        {
            id: 'toan_ct2101_ds2', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên.',
            diagram: GRAPH_CT_TF2,
            statements: [
                'Bảng biến thiên của hàm số $y = f(x)$ là:' + BBT_CT_TF2,
                'Đồ thị hàm số có đường tiệm cận đứng là $x = -1$.',
                'Hàm số đồng biến trên khoảng $(-2;0)$.',
                'Đồ thị hàm số có tâm đối xứng là $I(-1;1)$.'
            ],
            answers: [true, true, false, false],
            sol: 'a) Đúng theo đồ thị. b) TCĐ $x=-1$ (Đ). c) Gián đoạn tại $x=-1$ nên đồng biến trên $(-2;-1)$ và $(-1;0)$ (S). d) Tâm đối xứng là trung điểm của $(-2;1)$ và $(0;-3)$, tức $I(-1;-1)\\neq I(-1;1)$ (S).'
        },
        {
            id: 'toan_ct2101_ds3', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Một cơ sở đóng giày sản xuất mỗi ngày được $x$ đôi giày với $1\\le x\\le 50$. Tổng chi phí sản xuất $x$ đôi giày (đơn vị nghìn đồng) là $C(x)=x^3-90x^2+2400x+900$. Giả sử cơ sở bán hết sản phẩm mỗi ngày với giá $600$ nghìn đồng/đôi.',
            statements: [
                'Doanh thu của cơ sở khi bán hết $45$ đôi giày là $27$ triệu đồng.',
                'Lợi nhuận thu được trong một ngày lớn nhất khi sản xuất và bán hết $47$ đôi giày.',
                'Tổng chi phí sản xuất $25$ đôi giày là $20$ triệu đồng.',
                'Tổng chi phí cao nhất trong một ngày là $30$ triệu đồng.'
            ],
            answers: [true, true, false, false],
            sol: 'a) $45\\cdot 600 = 27\\,000$ nghìn $= 27$ triệu (Đ). b) $L(x)=-x^3+90x^2-1800x-900$, đạt cực đại tại $30+10\\sqrt{3}\\approx 47{,}32$; $L(47)>L(48)$ (Đ). c) $C(25)=20{,}275$ triệu (S). d) $\\max_{[1;50]} C(x)=20{,}9$ triệu (S).'
        },
        {
            id: 'toan_ctgdtx2101_ds2', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên.',
            diagram: GRAPH_CT_TF2,
            statements: [
                'Bảng biến thiên của hàm số $y = f(x)$ là:' + BBT_CT_TF2,
                'Hàm số nghịch biến trên khoảng $(-2;-1)$.',
                'Đồ thị hàm số có đường tiệm cận đứng là $x = -1$.',
                'Đồ thị hàm số có tâm đối xứng là $I(-1;-1)$.'
            ],
            answers: [true, false, true, true],
            sol: 'a) Đúng theo đồ thị. b) Trên $(-2;-1)$ đồ thị đi lên nên đồng biến (S). c) TCĐ $x=-1$ (Đ). d) Tâm đối xứng $I(-1;-1)$ (Đ).'
        },
        {
            id: 'toan_ctgdtx2101_ds3', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Một chất điểm đi được quãng đường $S(t)$ (đơn vị mét) phụ thuộc thời gian $t$ (giây) theo phương trình $S(t)=-t^3+9t^2+t+10$.',
            statements: [
                'Vận tốc của chuyển động tại thời điểm $t = 2$ giây bằng $15\\text{ m/s}$.',
                'Quãng đường đi được sau khi xuất phát $1$ giây bằng $18\\text{ m}$.',
                'Gia tốc của chuyển động tại thời điểm $t = 2$ giây lớn hơn gia tốc tại thời điểm $t = 4$ giây.',
                'Vận tốc của chuyển động đạt giá trị lớn nhất là $28\\text{ m/s}$.'
            ],
            answers: [false, false, true, true],
            sol: '$v(t)=-3t^2+18t+1$, $a(t)=-6t+18$. a) $v(2)=25\\neq 15$ (S). b) $S(1)=19\\neq 18$ (S). c) $a(2)=6>a(4)=-6$ (Đ). d) $\\max v(t)=v(3)=28\\text{ m/s}$ (Đ).'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 =====
        {
            id: 'toan_bm1101_ds2', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Cho hàm số $y = \\dfrac{2x^2 - 10x + 5000}{x}$.',
            statements: [
                'Tiệm cận xiên của đồ thị hàm số là đường thẳng $y = 2x - 10$.',
                'Gọi $x$ là số phần ăn nhà hàng phải chế biến trong ngày ($x>0$), chi phí trung bình (nghìn đồng) là $f(x)=2x-10+\\dfrac{5000}{x}$. Để chi phí trung bình thấp nhất nhà hàng phải chế biến $45$ phần thức ăn.',
                'Hàm số trên không có điểm cực trị.',
                'Giá trị lớn nhất của hàm số là $5000$.'
            ],
            answers: [true, false, false, false],
            sol: '$y=2x-10+\\dfrac{5000}{x}$, $y\'=2-\\dfrac{5000}{x^2}=0\\Leftrightarrow x=\\pm 50$. a) Đúng. b) Nhỏ nhất tại $x=50\\neq 45$ (S). c) Có $2$ điểm cực trị $x=\\pm 50$ (S). d) Không có GTLN (S).'
        }
    ];

    window.BANK_TF_CH2 = [
        // ===== THPT KON TUM 2024–2025 =====
        {
            id: 'toan_kt121_ds1', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho tam giác $ABC$ có $A(-3;4;2),\\; B(-5;6;2),\\; C(-1;2;-4)$ và $M$ là trung điểm đoạn thẳng $BC$.',
            statements: [
                'Tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{CB} = -16$.',
                'Tọa độ vectơ $\\overrightarrow{CB} = (4;-4;-6)$.',
                'Tọa độ trọng tâm của tam giác $ABC$ bằng $(-3;4;0)$.',
                'Tọa độ vectơ $\\overrightarrow{AM} = (0;0;-3)$.'
            ],
            answers: [false, false, true, true],
            sol: '$\\overrightarrow{AB}=(-2;2;0),\\; \\overrightarrow{CB}=(-4;4;6)$. a) Tích vô hướng $=8+8+0=16$ (S). b) $\\overrightarrow{CB}=(-4;4;6)$ (S). c) $G(-3;4;0)$ (Đ). d) $M(-3;4;-1)\\Rightarrow \\overrightarrow{AM}=(0;0;-3)$ (Đ).'
        },
        {
            id: 'toan_kt122_ds2', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho tam giác $ABC$ có $A(3;4;2),\\; B(-5;6;2),\\; C(-1;2;-4)$ và $M$ là trung điểm đoạn thẳng $BC$.',
            statements: [
                'Tọa độ vectơ $\\overrightarrow{AM} = (-6;0;-3)$.',
                'Tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{CB} = 40$.',
                'Tọa độ trọng tâm của tam giác $ABC$ bằng $\\left(-\\dfrac{3}{2};6;0\\right)$.',
                'Tọa độ vectơ $\\overrightarrow{CB} = (-4;4;6)$.'
            ],
            answers: [true, true, false, true],
            sol: '$M(-3;4;-1),\\; \\overrightarrow{AB}=(-8;2;0),\\; \\overrightarrow{CB}=(-4;4;6)$. a) $\\overrightarrow{AM}=(-6;0;-3)$ (Đ). b) $32+8+0=40$ (Đ). c) $G(-1;4;0)$ (S). d) $\\overrightarrow{CB}=(-4;4;6)$ (Đ).'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT & GDTX) =====
        {
            id: 'toan_ct2101_ds4', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hình chóp $S.ABCD$ đáy chữ nhật có $A\\equiv O$, các điểm $B, D, S$ lần lượt thuộc $Ox, Oy, Oz$ như hình vẽ. Biết $AB=2,\\; AD=4,\\; SA=6$.',
            diagram: SVG_PYRAMID_OXYZ,
            statements: [
                'Tích vô hướng $\\overrightarrow{SB}\\cdot\\overrightarrow{CD}$ bằng $-4$.',
                'Tọa độ điểm $S$ là $(0;0;6)$.',
                'Góc giữa hai vectơ $\\overrightarrow{SC}$ và $\\overrightarrow{BD}$ lớn hơn $70^\\circ$.',
                'Tọa độ trung điểm của đoạn thẳng $BD$ là $(1;2;3)$.'
            ],
            answers: [true, true, false, false],
            sol: '$B(2;0;0), C(2;4;0), D(0;4;0), S(0;0;6)$. a) $\\overrightarrow{SB}\\cdot\\overrightarrow{CD}=(2;0;-6)\\cdot(-2;0;0)=-4$ (Đ). b) $S(0;0;6)$ (Đ). c) $\\cos(\\overrightarrow{SC},\\overrightarrow{BD})=\\frac{3\\sqrt{70}}{70}\\Rightarrow \\approx 68{,}99^\\circ<70^\\circ$ (S). d) Trung điểm $BD$ là $(1;2;0)$ (S).'
        },
        {
            id: 'toan_ctgdtx2101_ds4', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hình chóp $S.ABCD$ đáy chữ nhật có $A\\equiv O$, các điểm $B, D, S$ lần lượt thuộc $Ox, Oy, Oz$ như hình vẽ. Biết $AB=2,\\; AD=6,\\; SA=7$.',
            diagram: SVG_PYRAMID_OXYZ,
            statements: [
                'Tọa độ trung điểm của đoạn thẳng $BD$ là $(1;3;7)$.',
                'Tích vô hướng $\\overrightarrow{SB}\\cdot\\overrightarrow{CD}$ bằng $-4$.',
                'Tọa độ điểm $S$ là $(0;0;7)$.',
                'Góc giữa hai vectơ $\\overrightarrow{SC}$ và $\\overrightarrow{BD}$ lớn hơn $60^\\circ$.'
            ],
            answers: [false, true, true, false],
            sol: '$B(2;0;0), C(2;6;0), D(0;6;0), S(0;0;7)$. a) Trung điểm $BD$ là $(1;3;0)$ (S). b) $(2;0;-7)\\cdot(-2;0;0)=-4$ (Đ). c) $S(0;0;7)$ (Đ). d) $\\cos(\\overrightarrow{SC},\\overrightarrow{BD})=\\frac{32}{\\sqrt{89}\\sqrt{40}}\\approx 0{,}536\\Rightarrow \\approx 57{,}6^\\circ<60^\\circ$ (S).'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 =====
        {
            id: 'toan_bm1101_ds3', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Một nhà kho có nền $ABFE$ hình chữ nhật với mái nghiêng, chiều dài $AE=30\\text{ m}$, chiều rộng $AB=10\\text{ m}$, chiều cao $BC=15\\text{ m}$ và $AD=20\\text{ m}$. Chọn hệ trục $Oxyz$ với $(Oxy)$ là mặt đất: $A(0;0;0),\\; E(30;0;0),\\; B(0;10;0),\\; D(0;0;20)$ và $Q(10;30;0)$ (như hình vẽ).',
            diagram: warehouseSVG(),
            statements: [
                'Gọi $K$ là điểm thỏa $\\overrightarrow{KA}+2\\overrightarrow{KB}+3\\overrightarrow{KC}=\\vec{0}$. Khi đó $\\overrightarrow{KD}\\cdot\\overrightarrow{KH}$ có giá trị âm.',
                'Tại điểm $Q$ dựng một ăng ten cao $32\\text{ m}$ vuông góc mặt đất (đỉnh $S$). Nếu một người leo lên mái nhà thì khoảng cách xa nhất từ người đó đến đỉnh ăng ten $S$ bằng $38\\text{ m}$.',
                'Tọa độ điểm $C(0;10;15)$.',
                'Tọa độ điểm $G(30;10;20)$.'
            ],
            answers: [false, true, true, false],
            sol: '$C(0;10;15),\\; G(30;10;15),\\; H(30;0;20),\\; S(10;30;32)$. a) $K(0;\\frac{25}{3};\\frac{15}{2})\\Rightarrow \\overrightarrow{KD}\\cdot\\overrightarrow{KH}=0+\\frac{625}{9}+\\frac{625}{4}>0$ (S). b) Khoảng cách lớn nhất trên mái là $HS=\\sqrt{20^2+30^2+12^2}=38\\text{ m}$ (Đ). c) $C(0;10;15)$ (Đ). d) $G(30;10;15)$ (S).'
        }
    ];

    window.BANK_SA_CH1 = [
        // ===== THPT KON TUM 2024–2025 =====
        {
            id: 'toan_kt121_tln1', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Một nhà máy sản xuất $x$ sản phẩm mỗi tháng. Chi phí sản xuất là $C(x)=16000+500x-1{,}6x^2+0{,}004x^3$ (nghìn đồng), giá bán mỗi sản phẩm là $p(x)=1700-7x$ (nghìn đồng). Hỏi mỗi tháng nên sản xuất bao nhiêu sản phẩm để lợi nhuận thu được lớn nhất? (Sản phẩm sản xuất ra đều tiêu thụ hết.)',
            answer: 100, displayAnswer: '100',
            sol: '$L(x)=xp(x)-C(x)=-0{,}004x^3-5{,}4x^2+1200x-16000$. $L\'(x)=-0{,}012x^2-10{,}8x+1200=0\\Rightarrow x=100$.'
        },
        {
            id: 'toan_kt121_tln3', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Một nhà xưởng cần sản xuất $31\\,250$ bo mạch chủ. Mỗi máy phay sản xuất $10$ bo mạch/giờ. Chi phí thiết lập mỗi máy là $3$ triệu đồng, chi phí trả cho người giám sát là $600$ nghìn đồng/giờ. Cần sử dụng bao nhiêu máy phay để chi phí hoạt động thấp nhất?',
            answer: 25, displayAnswer: '25',
            sol: '$f(x)=3x+0{,}6\\cdot\\dfrac{3125}{x}=3x+\\dfrac{1875}{x}\\ge 150$, dấu bằng khi $x^2=625\\Rightarrow x=25$.'
        },
        {
            id: 'toan_kt121_tln6', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên dưới. Gọi $M, m$ lần lượt là giá trị lớn nhất và giá trị nhỏ nhất của hàm số $y = f(x)$ trên đoạn $[0;2]$. Giá trị $M - m$ bằng bao nhiêu?',
            diagram: GRAPH_KT_121_C6_SA,
            answer: 4, displayAnswer: '4',
            sol: 'Từ đồ thị trên $[0;2]$: $M = 2$ (tại $x=0$), $m = -2$ (tại $x=2$) $\\Rightarrow M - m = 4$.'
        },
        {
            id: 'toan_kt122_tln2', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Một nhà máy sản xuất $x$ sản phẩm mỗi tháng. Chi phí sản xuất là $C(x)=16000+500x-1{,}6x^2+0{,}004x^3$ (nghìn đồng), giá bán mỗi sản phẩm là $p(x)=1700-7x$ (nghìn đồng). Hỏi mỗi tháng nhà máy thu được lợi nhuận lớn nhất bằng bao nhiêu triệu đồng?',
            answer: 46, displayAnswer: '46',
            sol: 'Lợi nhuận đạt cực đại tại $x=100$: $L(100)=46\\,000$ nghìn đồng $= 46$ triệu đồng.'
        },
        {
            id: 'toan_kt122_tln4', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Một nhà xưởng cần sản xuất $54\\,080$ bo mạch chủ. Mỗi máy phay sản xuất $10$ bo mạch/giờ. Chi phí thiết lập mỗi máy là $4$ triệu đồng, chi phí trả cho người giám sát là $500$ nghìn đồng/giờ. Cần sử dụng bao nhiêu máy phay để chi phí hoạt động thấp nhất?',
            answer: 26, displayAnswer: '26',
            sol: '$f(x)=4x+0{,}5\\cdot\\dfrac{5408}{x}=4x+\\dfrac{2704}{x}$ đạt GTNN khi $4x^2=2704\\Rightarrow x^2=676\\Rightarrow x=26$.'
        },
        {
            id: 'toan_kt122_tln5', ch: 1, src: 'THPT Kon Tum 2024–2025',
            q: 'Cho hàm số $y = f(x)$ có đồ thị như hình vẽ bên dưới. Gọi $M, m$ lần lượt là giá trị lớn nhất và giá trị nhỏ nhất của hàm số $y = f(x)$ trên đoạn $[0;2]$. Giá trị $M + m$ bằng bao nhiêu?',
            diagram: GRAPH_KT_121_C6_SA,
            answer: 0, displayAnswer: '0',
            sol: 'Từ đồ thị trên $[0;2]$: $M = 2,\\; m = -2 \\Rightarrow M + m = 0$.'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT & GDTX) =====
        {
            id: 'toan_ct2101_tln2', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Hai con tàu $A$ và $B$ đang ở cùng một vĩ tuyến và cách nhau $10$ hải lí. Cả hai đồng thời khởi hành: tàu $A$ chạy về hướng Nam với vận tốc $7$ hải lí/giờ; tàu $B$ chạy về vị trí hiện tại của tàu $A$ với vận tốc $8$ hải lí/giờ. Hỏi sau bao nhiêu giờ khoảng cách giữa hai tàu là ngắn nhất? (Làm tròn kết quả đến hàng phần trăm.)',
            answer: 0.71, displayAnswer: '0,71',
            sol: '$d(t)=\\sqrt{(7t)^2+(10-8t)^2}=\\sqrt{113t^2-160t+100}$ đạt GTNN tại $t=\\dfrac{160}{226}\\approx 0{,}71$ giờ.'
        },
        {
            id: 'toan_ct2101_tln4', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Gọi $M, m$ lần lượt là giá trị lớn nhất và giá trị nhỏ nhất của hàm số $y = x^2\\ln x$ trên đoạn $\\left[\\dfrac{1}{e}; e\\right]$. Tính $2M + m$ (làm tròn đến hàng phần chục).',
            answer: 14.6, displayAnswer: '14,6',
            sol: '$y\'=2x\\ln x+x=0\\Rightarrow x=\\frac{1}{\\sqrt{e}}$. $M=y(e)=e^2,\\; m=y(\\frac{1}{\\sqrt{e}})=-\\frac{1}{2e}\\Rightarrow 2M+m\\approx 14{,}6$.'
        },
        {
            id: 'toan_ct2101_tln6', ch: 1, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Cho hàm số bậc ba $y = f(x)$ có đồ thị như hình vẽ bên dưới. Tính tổng giá trị cực đại và cực tiểu của hàm số $y = f(x)$.',
            diagram: GRAPH_CT_SA6,
            answer: -4, displayAnswer: '-4',
            sol: 'Từ đồ thị: $y_{\\text{CĐ}} = 0$ (tại $x=2$), $y_{\\text{CT}} = -4$ (tại $x=0$). Tổng bằng $0 + (-4) = -4$.'
        },
        {
            id: 'toan_ctgdtx2101_tln3', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Tìm giá trị lớn nhất của hàm số $y = x\\ln x$ trên đoạn $[1;e]$ (làm tròn kết quả đến hàng phần trăm).',
            answer: 2.72, displayAnswer: '2,72',
            sol: '$y\'=\\ln x + 1 > 0$ trên $[1;e]$ nên $\\max_{[1;e]} y = y(e) = e \\approx 2{,}72$.'
        },
        {
            id: 'toan_ctgdtx2101_tln4', ch: 1, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Từ một tấm bìa hình chữ nhật chiều rộng $30\\text{ cm}$, chiều dài $60\\text{ cm}$, người ta cắt ở bốn góc bốn hình vuông cạnh $x\\text{ (cm)}$ và gấp lại thành hộp chữ nhật không nắp. Tìm $x$ để thể tích hộp lớn nhất (làm tròn đến hàng phần trăm).',
            diagram: openBoxNetSVG(),
            answer: 6.34, displayAnswer: '6,34',
            sol: '$V(x)=x(30-2x)(60-2x)=4x^3-180x^2+1800x$ ($0<x<15$). $V\'(x)=0\\Rightarrow x=15-5\\sqrt{3}\\approx 6{,}34$.'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 =====
        {
            id: 'toan_bm1101_tln2', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Người ta xây đường nối hai thành phố $A, B$ cách nhau một con sông có cây cầu $EF$ dài $2\\text{ km}$. Biết $A$ cách sông $4\\text{ km}$, $B$ cách sông $22\\text{ km}$ và $HE+KF=6\\text{ km}$ (hình vẽ). Xây cầu tốn $50$ tỷ đồng/km, đường đất liền tốn $1$ tỷ đồng/km. Hỏi chi phí thấp nhất để xây đường theo tuyến $AEFB$ là bao nhiêu tỷ đồng? (Làm tròn đến hàng đơn vị.)',
            diagram: riverBridgeSVG('4 km', '22 km', 'Cầu EF = 2 km'),
            answer: 127, displayAnswer: '127',
            sol: 'Đặt $HE=x,\\; KF=6-x$. $T(x)=100+\\sqrt{16+x^2}+\\sqrt{484+(6-x)^2}\\ge 100+\\sqrt{(4+22)^2+6^2}=100+\\sqrt{712}\\approx 127$ tỷ đồng.'
        },
        {
            id: 'toan_bm1101_tln4', ch: 1, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Nhà máy $A$ cung cấp cho $B$ tối đa $100$ tấn sản phẩm mỗi tháng. Nếu đặt hàng $x$ tấn thì giá bán mỗi tấn là $P(x)=45-0{,}001x^2$ (triệu đồng), chi phí sản xuất mỗi tấn là $C(x)=\\dfrac{100}{x}+33$ (triệu đồng). Lợi nhuận cao nhất mà bên $A$ thu được là bao nhiêu triệu đồng? (Làm tròn đến hàng đơn vị.)',
            answer: 406, displayAnswer: '406',
            sol: '$L(x)=xP(x)-xC(x)=-0{,}001x^3+12x-100$. $L\'(x)=0\\Rightarrow x=20\\sqrt{10}\\approx 63{,}25\\Rightarrow L_{\\max}=160\\sqrt{10}-100\\approx 406$ triệu.'
        }
    ];

    window.BANK_SA_CH2 = [
        // ===== THPT KON TUM 2024–2025 =====
        {
            id: 'toan_kt121_tln2', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(4;2;-1)$ và $B(1;-1;2)$. Điểm $N(a;b;0)$ thuộc mặt phẳng $(Oxy)$ sao cho $A, B, N$ thẳng hàng. Khi đó giá trị $P = a + 2b$ bằng bao nhiêu?',
            answer: 5, displayAnswer: '5',
            sol: '$\\overrightarrow{AB}=(-3;-3;3),\\; \\overrightarrow{AN}=(a-4;b-2;1)=\\frac{1}{3}\\overrightarrow{AB}\\Rightarrow a=3,\\; b=1\\Rightarrow P=5$.'
        },
        {
            id: 'toan_kt121_tln4', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Một chiếc điện thoại đặt trên giá đỡ ba chân có đỉnh $S(0;0;20)$, các chân chạm đất tại $A(0;-6;0),\\; B(3\\sqrt{3};3;0),\\; C(-3\\sqrt{3};3;0)$ (cm). Điện thoại có trọng lượng $2\\text{ N}$, ba lực tác dụng $\\vec{F}_1,\\vec{F}_2,\\vec{F}_3$ dọc theo ba chân có độ lớn bằng nhau. Biết $\\vec{F}_1=(a;b;c)$ (theo $SA$). Giá trị $T = 2a + 5b + 6c$ bằng bao nhiêu?',
            diagram: tripodSVG(),
            answer: -5, displayAnswer: '-5',
            sol: 'Do đối xứng, thành phần $z$ của mỗi lực bằng $-\\frac{2}{3}$. Vì $\\overrightarrow{SA}=(0;-6;-20)$ nên $\\vec{F}_1=\\frac{1}{30}\\overrightarrow{SA}=(0;-\\frac{1}{5};-\\frac{2}{3})\\Rightarrow T=-1-4=-5$.'
        },
        {
            id: 'toan_kt121_tln5', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(1;2;-2)$ và $\\vec{v}=(1;0;m)$. Giá trị của $m$ (làm tròn đến hàng phần chục) để góc giữa $\\vec{u}$ và $\\vec{v}$ bằng $60^\\circ$ là bao nhiêu?',
            answer: -0.3, displayAnswer: '-0,3',
            sol: '$\\dfrac{1-2m}{3\\sqrt{1+m^2}}=\\dfrac{1}{2}\\Rightarrow 7m^2-16m-5=0\\ (m\\le 0{,}5)\\Rightarrow m=\\dfrac{16-\\sqrt{396}}{14}\\approx -0{,}3$.'
        },
        {
            id: 'toan_kt122_tln1', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai vectơ $\\vec{u}=(2;1;1)$ và $\\vec{v}=(1;0;m)$. Giá trị dương của tham số $m$ (làm tròn đến hàng phần trăm) để góc giữa $\\vec{u}$ và $\\vec{v}$ bằng $60^\\circ$ là bao nhiêu?',
            answer: 8.58, displayAnswer: '8,58',
            sol: '$\\dfrac{2+m}{\\sqrt{6}\\sqrt{1+m^2}}=\\dfrac{1}{2}\\Rightarrow m^2-8m-5=0\\ (m>0)\\Rightarrow m=4+\\sqrt{21}\\approx 8{,}58$.'
        },
        {
            id: 'toan_kt122_tln3', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Một chiếc điện thoại đặt trên giá đỡ ba chân có đỉnh $S(0;0;20)$, các chân chạm đất tại $A(0;-6;0),\\; B(3\\sqrt{3};3;0),\\; C(-3\\sqrt{3};3;0)$ (cm). Điện thoại nặng $2\\text{ N}$, ba lực tác dụng dọc ba chân bằng nhau. Biết $\\vec{F}_1=(a;b;c)$ (theo $SA$). Giá trị $T = 3a - 5b - 3c$ bằng bao nhiêu?',
            diagram: tripodSVG(),
            answer: 3, displayAnswer: '3',
            sol: '$\\vec{F}_1=\\frac{1}{30}\\overrightarrow{SA}=(0;-\\frac{1}{5};-\\frac{2}{3})\\Rightarrow T=0-5(-\\frac{1}{5})-3(-\\frac{2}{3})=1+2=3$.'
        },
        {
            id: 'toan_kt122_tln6', ch: 2, src: 'THPT Kon Tum 2024–2025',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(4;2;1)$ và $B(1;-1;2)$. Điểm $N(a;b;0)$ thuộc mặt phẳng $(Oxy)$ sao cho $A, B, N$ thẳng hàng. Khi đó giá trị $P = a + 2b$ bằng bao nhiêu?',
            answer: 17, displayAnswer: '17',
            sol: '$\\overrightarrow{AB}=(-3;-3;1),\\; \\overrightarrow{AN}=(a-4;b-2;-1)=-\\overrightarrow{AB}=(3;3;-1)\\Rightarrow N(7;5;0)\\Rightarrow P=7+10=17$.'
        },

        // ===== SỞ GD&ĐT CẦN THƠ 2025–2026 (THPT & GDTX) =====
        {
            id: 'toan_ct2101_tln3', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Một máy bay đang cất cánh tại vị trí $M$ trong hệ trục $Oxyz$ (đơn vị: km). Biết $OM=12$, góc giữa hình chiếu $ON$ của $OM$ lên $(Oxy)$ với $Oy$ là $\\widehat{NOB}=30^\\circ$ và $\\widehat{MOC}=60^\\circ$ (với $C$ là hình chiếu của $M$ lên $Oz$). Khi đó $\\overrightarrow{OM}=(\\sqrt{3}m;\\, 3n;\\, p)$ với $m,n,p\\in\\mathbb{Z}$. Tính $m+n+p$.',
            answer: 12, displayAnswer: '12',
            sol: '$z=12\\cos 60^\\circ=6=p$, $ON=12\\sin 60^\\circ=6\\sqrt{3}$. $y=ON\\cos 30^\\circ=9=3n\\Rightarrow n=3$, $x=ON\\sin 30^\\circ=3\\sqrt{3}=\\sqrt{3}m\\Rightarrow m=3$. Tổng $3+3+6=12$.'
        },
        {
            id: 'toan_ct2101_tln5', ch: 2, src: 'Sở GD&ĐT Cần Thơ 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(1;2;-1)$ và $B(-1;4;-5)$. Gọi $G(a;b;c)$ là trọng tâm tam giác $OAB$. Tính giá trị biểu thức $a - b^2 + c$.',
            answer: -6, displayAnswer: '-6',
            sol: '$G(0;2;-2)\\Rightarrow a-b^2+c=0-4-2=-6$.'
        },
        {
            id: 'toan_ctgdtx2101_tln2', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trong không gian $Oxyz$ (đơn vị: km), radar phát hiện máy bay bay thẳng đều từ $A(800;500;7)$ đến $B(940;550;8)$ trong $10$ phút. Nếu giữ nguyên tốc độ và hướng bay thì sau $10$ phút tiếp theo máy bay ở vị trí $D(x;y;z)$. Tính giá trị biểu thức $x - y + z$.',
            answer: 489, displayAnswer: '489',
            sol: '$\\overrightarrow{BD}=\\overrightarrow{AB}=(140;50;1)\\Rightarrow D(1080;600;9)\\Rightarrow x-y+z=1080-600+9=489$.'
        },
        {
            id: 'toan_ctgdtx2101_tln6', ch: 2, src: 'Sở GD&ĐT Cần Thơ (GDTX) 2025–2026',
            q: 'Trong không gian $Oxyz$, cho hai điểm $A(1;2;-1)$ và $B(-1;4;-5)$. Gọi $G(a;b;c)$ là trọng tâm tam giác $OAB$. Tính giá trị biểu thức $a + b - c$.',
            answer: 4, displayAnswer: '4',
            sol: '$G(0;2;-2)\\Rightarrow a+b-c=0+2-(-2)=4$.'
        },

        // ===== THPT BÌNH MINH – VĨNH LONG 2025–2026 =====
        {
            id: 'toan_bm1101_tln1', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Trong hệ $Oxyz$ (đơn vị: m, mặt đất là $(Oxy)$), chim mẹ đậu trên $(Oyz)$ cách $Oy$ và $Oz$ lần lượt $10\\text{ m}$ và $3\\text{ m}$; chim con ở $C(-1;-2;4)$. Trên mặt đất có hai con giun có hoành độ đều bằng $3$ và tung độ lần lượt là $-1$ và $6$. Chim mẹ cần bắt một con giun mang cho chim con, hỏi quãng đường ngắn nhất chim mẹ có thể đi là bao nhiêu mét? (Làm tròn đến chữ số thập phân thứ nhất.)',
            answer: 16.9, displayAnswer: '16,9',
            sol: 'Chim mẹ $M(0;3;10)$, hai giun $W_1(3;-1;0),\\; W_2(3;6;0)$. $MW_1+W_1C=\\sqrt{125}+\\sqrt{33}\\approx 16{,}9\\text{ m}$; $MW_2+W_2C=\\sqrt{118}+\\sqrt{96}\\approx 20{,}7\\text{ m}$. Chọn $16{,}9$.'
        },
        {
            id: 'toan_bm1101_tln3', ch: 2, src: 'THPT Bình Minh – Vĩnh Long 2025–2026',
            q: 'Hai drone xuất phát từ $O$: chiếc thứ nhất đến điểm cách $O$ $2{,}5\\text{ km}$ về phía Nam, $1{,}5\\text{ km}$ về phía Đông, cao $60\\text{ m}$; chiếc thứ hai đến điểm cách $O$ $3\\text{ km}$ về phía Bắc, $2{,}5\\text{ km}$ về phía Tây, cao $40\\text{ m}$. Tìm vị trí trên mặt đất để tổng khoảng cách tới hai drone nhỏ nhất. Vị trí cách $O$ $a\\text{ km}$ hướng Bắc và $b\\text{ km}$ hướng Tây. Tính $a + b$.',
            answer: 1.7, displayAnswer: '1,7',
            sol: 'Đặt $Ox$ hướng Bắc, $Oy$ hướng Đông, $Oz$ thẳng đứng: $A(-2{,}5;1{,}5;0{,}06),\\; B(3;-2{,}5;0{,}04)$. Phản xạ $B\'(3;-2{,}5;-0{,}04)$: đoạn $AB\'$ cắt $(Oxy)$ tại $M(0{,}8;-0{,}9;0)\\Rightarrow a=0{,}8,\\; b=0{,}9\\Rightarrow a+b=1{,}7$.'
        }
    ];
})();
