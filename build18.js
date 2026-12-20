// Eighteenth build step: carried-forward amounts move semester by semester (December 2026).
// The 25% deferred in Sem 1 is added to Sem 5, Sem 2 to Sem 6, Sem 3 to Sem 7, Sem 4 to Sem 8
// (for a student on Flexi Pay up to Sem F: Sem k goes to Sem k+F), instead of being spread equally.
// Hostel balance already recovered or waived (Adjustments with "settles") is taken off the earliest
// semesters first, so it is never charged twice.
const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');
const rep = (a, b) => { const n = h.split(a).length - 1; if (n !== 1) throw new Error('build18: anchor found ' + n + ' times: ' + a.slice(0, 70)); h = h.replace(a, () => b); };

// engine comment
rep(`semesters is carried forward and recovered equally across Sem 5-8. */`, `semesters is carried forward: Sem 1's balance is added to Sem 5, Sem 2's to Sem 6, and so on. */`);

// engine: per-semester hostel balance, net of anything already recovered or waived (earliest first)
rep(`const rows = [];\nfor (let n = 1; n <= 8; n++) {\nconst c = sems[n] || {};\nconst flexi = n <= F,`,
`const hNet = [];
{ let left = settledH; for (let k = 1; k <= F; k++) { const ck = sems[k] || {}; const d = ck.hostel !== false ? (ck.hostelDefer != null ? Number(ck.hostelDefer) : FEE.H - FEE.FLEXI_H) : 0; const u = Math.min(left, d); hNet[k] = d - u; left -= u; } }
const rows = [];
for (let n = 1; n <= 8; n++) {
const c = sems[n] || {};
const flexi = n <= F,`);
rep(`const courseCF = recov ? defC * F / rn : 0;\nconst hostelCF = recov ? poolH / rn : 0;`,
`const cfFrom = recov && !skip5 ? n - F : 0;
const courseCF = recov ? (skip5 ? defC * F / rn : defC) : 0;
const hostelCF = recov ? (skip5 ? poolH / rn : (hNet[n - F] || 0)) : 0;`);
rep(`n, flexi, recov, hostelIn: inH,`, `n, flexi, recov, cfFrom, hostelIn: inH,`);
rep(`return { rn, laptopLeft, rows, F,`, `return { rn, laptopLeft, hNet: hNet.map(v => R(v || 0)), rows, F,`);

// Sem 1-4 summary: show where each semester's balance goes
rep(`'<th class="r">Fee as per Flexi Pay structure</th><th class="r">Carried forward to ' + recRange(F) + '</th></tr></thead><tbody>';`,
`'<th class="r">Fee as per Flexi Pay structure</th><th class="r">Deferred (25%)</th><th class="r">Added to</th></tr></thead><tbody>';
const movedOf = x => { const r = x.flexi ? C.rows[x.n + F - 1] : null; return r && r.cfFrom === x.n ? { n: r.n, amt: r.courseCF + r.hostelCF } : null; };
let movedTot = 0;`);
rep(`'<td class="r"><b>' + inr(x.total) + '</b></td><td class="r">' + (def ? inr(def) : '&mdash;') + '</td></tr>'; });`,
`'<td class="r"><b>' + inr(x.total) + '</b></td><td class="r">' + (def ? inr(def) : '&mdash;') + '</td><td class="r">' + (function(){ const m = movedOf(x); if (!m) return '&mdash;'; movedTot += m.amt; return 'Sem ' + m.n + ': ' + inr(m.amt); })() + '</td></tr>'; });`);
rep(`'<td class="r"><b>' + inr(tot.t) + '</b></td><td class="r"><b>' + inr(tot.f) + '</b></td></tr>';`,
`'<td class="r"><b>' + inr(tot.t) + '</b></td><td class="r"><b>' + inr(tot.f) + '</b></td><td class="r"><b>' + (movedTot ? inr(movedTot) : '&mdash;') + '</b></td></tr>';`);
rep(`if (settled) t += '<tr><td colspan="' + span + '">Hostel balance already recovered or waived in Sem 1&ndash;4</td><td class="r">' + inr(-settled) + '</td></tr><tr class="sub"><td colspan="' + span + '"><b>Carried forward to ' + recRange(F) + '</b></td><td class="r"><b>' + inr(C.defC * F + C.poolH) + '</b></td></tr>';`,
`if (settled && movedTot) t += '<tr><td colspan="' + (span + 2) + '" class="small">Hostel balance of ' + inr(settled) + ' was already recovered or waived in Sem 1&ndash;4 (see the adjustments below), so it is not added again. That is why &ldquo;Added to&rdquo; is lower than &ldquo;Deferred&rdquo; for the semester it belonged to.</td></tr>';`);
rep(`'</b><span>Carried forward to ' + sems + ', ' + inr(C.defC + C.poolH / F) + ' in each semester</span></div>'`,
`'</b><span>Carried forward to ' + sems + ': each Sem 1&ndash;' + F + ' balance is added to the matching semester (Sem 1 &rarr; Sem ' + (F + 1) + ', Sem 2 &rarr; Sem ' + (F + 2) + '&hellip;)</span></div>'`);
rep(`') is not a new charge: it is the balance of Sem 1&ndash;4 and is added equally to ' + sems + '.</p>';`,
`') is not a new charge: it is the balance of Sem 1&ndash;4. Each semester&rsquo;s balance is added to the matching later semester: Sem 1 to Sem ' + (F + 1) + ', Sem 2 to Sem ' + (F + 2) + ', and so on.</p>';`);

// semester statement: name the semester the balance comes from
rep(`t += '<tr><td>Course fee balance<small>' + inr(C.defC) + ' deferred in each of ' + flexRange(F) + ', recovered equally over ' + recRange(F) + '</small></td><td class="r">' + inr(r.courseCF) + '</td></tr>';`,
`t += '<tr><td>Course fee balance<small>' + (r.cfFrom ? '25% of the Semester ' + r.cfFrom + ' course fee, deferred under Flexi Pay' : inr(C.defC) + ' deferred in each of ' + flexRange(F) + ', recovered over ' + recRange(F)) + '</small></td><td class="r">' + inr(r.courseCF) + '</td></tr>';`);
rep(`t += '<tr><td>Hostel fee balance<small>' + (C.poolH ? inr(C.poolH) + ' pending from earlier hostel stay, recovered equally over ' + recRange(F) + (r.hostelIn ? '' : '. This stays payable after opting out of the hostel.') : (C.poolHGross ? 'Already settled' : 'No hostel stay in ' + flexRange(F))) + '</small></td><td class="r">' + inr(r.hostelCF) + '</td></tr>';`,
`t += '<tr><td>Hostel fee balance<small>' + (r.cfFrom ? (function(){ const k = r.cfFrom, kr = C.rows[k - 1]; if (!kr.hostelIn || !kr.hostelDef) return 'No hostel stay in Semester ' + k; if (!r.hostelCF) return 'Semester ' + k + ' hostel balance already recovered or waived'; return '25% of the Semester ' + k + ' hostel fee' + (r.hostelCF < kr.hostelDef ? ' (part already recovered or waived)' : '') + (r.hostelIn ? '' : '. This stays payable after opting out of the hostel.'); })() : (C.poolH ? inr(C.poolH) + ' pending from earlier hostel stay, recovered over ' + recRange(F) : (C.poolHGross ? 'Already settled' : 'No hostel stay in ' + flexRange(F)))) + '</small></td><td class="r">' + inr(r.hostelCF) + '</td></tr>';`);
rep(`t += '<tr class="sec cf"><td>Carried forward from ' + flexRange(F) + '</td><td class="r"></td></tr>';`,
`t += '<tr class="sec cf"><td>Carried forward from ' + (r.cfFrom ? 'Semester ' + r.cfFrom : flexRange(F)) + '</td><td class="r"></td></tr>';`);

// how the carry-forward was built: one line per semester instead of an equal split
rep(`'. The remaining 25% of each is added to ' + recRange(F) + '.</p>`, `'. The remaining 25% of each is added to the matching later semester: Sem 1 to Sem ' + (F + 1) + ', Sem 2 to Sem ' + (F + 2) + ', and so on.</p>`);
rep(`b += '<tr><td colspan="3">Recovered in each of ' + recRange(F) + '</td><td class="r"><span class="pill cf">' + inr(C.defC * F / C.rn) + '</span></td><td colspan="2"></td><td class="r"><span class="pill cf">' + inr(C.poolH / C.rn) + '</span></td></tr>';`,
`C.rows.filter(x => x.recov).forEach(x => { b += '<tr><td colspan="3">Added to Semester ' + x.n + (x.cfFrom ? ' (from Semester ' + x.cfFrom + ')' : '') + '</td><td class="r"><span class="pill cf">' + inr(x.courseCF) + '</span></td><td colspan="2"></td><td class="r"><span class="pill cf">' + inr(x.hostelCF) + '</span></td></tr>'; });`);

fs.writeFileSync('public/index.html', h);
console.log('built step 18');
