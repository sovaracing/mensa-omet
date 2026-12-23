/* Omet – Mensa · Excel del report mensile (ExcelJS incluso in /vendor, caricato solo quando serve).
   Fogli: Per persona, Scheda persona (menu a tendina), Dettaglio (il totale segue i filtri), Per giorno, Variazioni e approvazioni.
   Filtri attivi, intestazione bloccata e stampa già impostata: A4 orizzontale, una pagina in larghezza,
   righe di intestazione ripetute, piè con pagina e data. Si usa con File → Stampa, senza macro. */
(function (root) {
  "use strict";
  var BLU = "FF093E83", BAND = "FFEEF3F9", LINEA = "FFD7DEE8", ROSSO = "FFC62828";
  var MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  function it(s) { var a = s.split("-"); return a[2] + "/" + a[1] + "/" + a[0]; }
  function data(s) { var a = s.split("-"); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2])); }
  function quando(ts) { return ts ? it(ts.slice(0, 10)) + " " + ts.slice(11, 16) : ""; }
  function meseL(m) { var a = m.split("-"); return MESI[+a[1] - 1] + " " + a[0]; }

  function foglio(wb, nome, titolo, sottotitolo, colonne, righe, opz) {
    opz = opz || {};
    var ws = wb.addWorksheet(nome, {
      views: [{ state: "frozen", ySplit: 3 }],
      pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true,
        margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.25, footer: 0.25 }, printTitlesRow: "3:3" },
      headerFooter: { oddFooter: "&L&8Omet Foodtech · Mensa&C&8Pagina &P di &N&R&8Stampa del &D ore &T", oddHeader: "&L&9&B" + titolo }
    });
    ws.columns = colonne.map(function (c) { return { key: c.k, width: c.w }; });
    var nT = opz.filtrato ? opz.filtrato.col - 1 : colonne.length;   // a destra del titolo: totale che segue i filtri
    ws.mergeCells(1, 1, 1, nT);
    var t = ws.getCell(1, 1); t.value = titolo; t.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
    t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BLU } }; t.alignment = { vertical: "middle" }; ws.getRow(1).height = 24;
    if (opz.filtrato) {
      var F = opz.filtrato, L = ws.getColumn(F.col).letter, fine = 3 + Math.max(righe.length, 1);
      for (var q = nT + 1; q <= colonne.length; q++) ws.getCell(1, q).fill = { type: "pattern", pattern: "solid", fgColor: { argb: BLU } };
      ws.mergeCells(1, F.col + 1, 1, F.col + 3); var e = ws.getCell(1, F.col + 1); e.value = F.testo; e.font = { bold: true, size: 9, color: { argb: "FFFFFFFF" } }; e.alignment = { horizontal: "left", vertical: "middle" };
      var v = ws.getCell(1, F.col); v.value = { formula: "SUBTOTAL(109," + L + "4:" + L + fine + ")", result: F.totale };
      v.font = { bold: true, size: 14, color: { argb: BLU } }; v.alignment = { horizontal: "center", vertical: "middle" }; v.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } };
      v.border = { top: { style: "medium", color: { argb: BLU } }, bottom: { style: "medium", color: { argb: BLU } }, left: { style: "medium", color: { argb: BLU } }, right: { style: "medium", color: { argb: BLU } } };
    }
    ws.mergeCells(2, 1, 2, colonne.length);
    ws.getCell(2, 1).value = sottotitolo; ws.getCell(2, 1).font = { italic: true, size: 9, color: { argb: "FF5D6B7C" } };
    var h = ws.getRow(3);
    colonne.forEach(function (c, i) {
      var cell = h.getCell(i + 1); cell.value = c.t;
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } }; cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BLU } };
      cell.alignment = { vertical: "middle", wrapText: true, horizontal: c.n ? "center" : "left" };
    });
    h.height = 30;
    righe.forEach(function (r, i) {
      var row = ws.addRow(r);
      row.eachCell({ includeEmpty: true }, function (cell, col) {
        var c = colonne[col - 1]; if (!c) return;
        cell.border = { bottom: { style: "thin", color: { argb: LINEA } } };
        cell.alignment = { vertical: "top", horizontal: c.n ? "center" : undefined };
        if (c.d) cell.numFmt = "dd/mm/yyyy";
        if (c.wrap) cell.alignment = { wrapText: true, vertical: "top" };
        if (i % 2) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BAND } };
      });
      if (opz.evidenzia) opz.evidenzia(row, r);
    });
    ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3 + Math.max(righe.length, 1), column: colonne.length } };
    if (opz.totale) {   // una o più righe di totale sotto l'elenco (fuori dal filtro)
      [].concat(opz.totale).forEach(function (tot, i, l) {
        var tr = ws.addRow(tot); tr.font = { bold: i === l.length - 1, italic: i < l.length - 1 };
        tr.eachCell({ includeEmpty: true }, function (cell, col) { if (colonne[col - 1] && colonne[col - 1].n) cell.alignment = { horizontal: "center" }; if (!i) cell.border = { top: { style: "medium", color: { argb: BLU } } }; });
      });
    }
    return ws;
  }

  /* Scheda persona: si sceglie il nome dal menu a tendina e si aggiornano totali ed elenco (solo formule, vale per ogni versione di Excel).
     Ogni riga del Dettaglio ha una chiave nascosta "nome|numero progressivo"; qui la riga n cerca "nome|n". */
  function schedaPersona(wb, R, nomi, righeDett, chiaveCol) {
    var ws = wb.addWorksheet("Scheda persona", {
      views: [{ state: "frozen", ySplit: 7, showGridLines: false }],
      pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 1, horizontalCentered: true, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.25, footer: 0.25 } },
      headerFooter: { oddFooter: "&L&8Omet Foodtech · Mensa&R&8Stampa del &D ore &T" }
    });
    [18, 18, 15, 41, 43].forEach(function (w, i) { ws.getColumn(i + 1).width = w; });
    var pieno = { type: "pattern", pattern: "solid", fgColor: { argb: BLU } };
    ws.mergeCells("A1:E1"); var t = ws.getCell("A1"); t.value = "Mensa Omet – " + meseL(R.mese) + " · scheda persona"; t.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } }; t.fill = pieno; t.alignment = { vertical: "middle" }; ws.getRow(1).height = 24;
    ws.getCell("A2").value = "Persona"; ws.getCell("A2").font = { bold: true, color: { argb: BLU } }; ws.getCell("A2").alignment = { vertical: "middle" };
    ws.mergeCells("B2:D2"); var sel = ws.getCell("B2"); sel.value = nomi[0]; sel.font = { bold: true, size: 14 }; sel.alignment = { vertical: "middle" };
    sel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF3C4" } };
    ["B2", "C2", "D2"].forEach(function (c) { ws.getCell(c).border = { top: { style: "medium", color: { argb: BLU } }, bottom: { style: "medium", color: { argb: BLU } } }; });
    sel.dataValidation = { type: "list", allowBlank: false, formulae: ["'Per persona'!$B$4:$B$" + (3 + nomi.length)], showErrorMessage: true, errorTitle: "Nome non trovato", error: "Scegli un nome dal menu a tendina." };
    ws.getCell("E2").value = "◄ scegli il nome dal menu a tendina"; ws.getCell("E2").font = { italic: true, size: 9, color: { argb: "FF5D6B7C" } }; ws.getCell("E2").alignment = { vertical: "middle" }; ws.getRow(2).height = 26;
    var fine = 3 + Math.max(righeDett.length, 1), D = function (c) { return "Dettaglio!$" + c + "$4:$" + c + "$" + fine; };
    var mie = righeDett.filter(function (r) { return r.u === nomi[0]; });
    var conta = function (stato) { return { formula: 'SUMPRODUCT((' + D("C") + '=$B$2)*(' + D("E") + '="' + stato + '"))', result: mie.filter(function (r) { return r.s === stato; }).length }; };
    // da addebitare = consumati + non consumati (colonna "Da addebitare" del Dettaglio)
    var addebiti = { formula: "SUMIF(" + D("C") + ",$B$2," + D("F") + ")", result: mie.reduce(function (s, r) { return s + r.pr; }, 0) };
    [["A", "Pasti da addebitare", null], ["B", "Di cui non consumati", "Non consumato"], ["C", "Annullati", "Annullato"], ["D", "Ancora da fare", "Prenotato"]].forEach(function (x) {
      var a = ws.getCell(x[0] + "4"), b = ws.getCell(x[0] + "5");
      a.value = x[1]; a.font = { size: 9, color: { argb: "FF5D6B7C" } }; a.border = { top: { style: "medium", color: { argb: BLU } } };
      b.value = x[2] ? conta(x[2]) : addebiti; b.font = { bold: true, size: x[0] === "A" ? 20 : 14, color: { argb: x[0] === "A" ? BLU : "FF1B2430" } }; b.alignment = { horizontal: "left", vertical: "middle" };
    });
    ws.getRow(5).height = 28;
    ["Data", "Giorno", "Stato", "Piatti", "Note"].forEach(function (x, i) { var c = ws.getCell(7, i + 1); c.value = x; c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = pieno; c.alignment = { vertical: "middle" }; });
    ws.getRow(7).height = 20;
    var RIGHE = 31, N = 'COUNTIF(' + D("C") + ',$B$2)', campi = [["A", "d"], ["B", "g"], ["E", "s"], [chiaveCol.piatti, "pi"], [chiaveCol.note, "no"]];
    for (var i = 1; i <= RIGHE; i++) {
      var row = ws.getRow(7 + i), me = mie[i - 1];
      campi.forEach(function (f, k) {
        var c = row.getCell(k + 1), cerca = "INDEX(" + D(f[0]) + ',MATCH($B$2&"|"&' + i + "," + D(chiaveCol.chiave) + ",0))";
        c.value = { formula: "IFERROR(" + cerca + (k > 2 ? '&""' : "") + ',"")', result: me ? me[f[1]] : "" };
        if (!k) c.numFmt = "dd/mm/yyyy";
        c.font = { size: k > 2 ? 9 : 10 }; c.alignment = { vertical: "middle", horizontal: "left", wrapText: k > 2 };
      });
      row.height = 25;
    }
    var ult = 7 + RIGHE, tr = ws.getRow(ult + 1); tr.getCell(1).value = "Totale pasti da addebitare"; tr.getCell(3).value = { formula: "A5", result: addebiti.result };
    tr.font = { bold: true, size: 12 }; tr.height = 22; for (var z = 1; z <= 5; z++) tr.getCell(z).border = { top: { style: "medium", color: { argb: BLU } } }; tr.getCell(3).alignment = { horizontal: "left" };
    ws.addConditionalFormatting({ ref: "A8:E" + ult, rules: [
      { type: "expression", priority: 1, formulae: ['AND($A8<>"",OR($C8="Annullato",$C8="Non consumato"))'], style: { font: { color: { argb: ROSSO } }, border: { bottom: { style: "thin", color: { argb: LINEA } } } } },
      { type: "expression", priority: 2, formulae: ['$A8<>""'], style: { border: { bottom: { style: "thin", color: { argb: LINEA } } } } }] });
    ws.pageSetup.printArea = "A1:E" + (ult + 1);
    return ws;
  }

  // R = risultato di calcReport (core.js)
  function costruisci(ExcelJS, R, chi) {
    var wb = new ExcelJS.Workbook();
    wb.creator = "Mensa Omet"; wb.created = new Date();
    var sub = "Generato il " + new Date().toLocaleString("it-IT") + (chi ? " da " + chi : "") + " · Filtri attivi sulla riga blu · Stampa: File → Stampa (già impostata A4 orizzontale)";
    wb.calcProperties.fullCalcOnLoad = true;
    // nome mostrato per ogni persona: unico (due ospiti con lo stesso nome diventano "nome" e "nome (2)")
    var nome = {}, usati = {};
    R.righe.forEach(function (r) { var n = r.username, k = 2; while (usati[n.toLowerCase()]) n = r.username + " (" + (k++) + ")"; usati[n.toLowerCase()] = 1; nome[r.uid] = n; });
    // 1) per persona
    // prima i dipendenti, poi gli interinali (e gli ospiti); subtotali per tipo sotto l'elenco
    var PT = R.totali.perTipo || {}, subt = ["Dipendente", "Interinale", "Ospite"].filter(function (t) { return PT[t]; }).map(function (t) {
      return { t: "", u: "Totale " + { Dipendente: "dipendenti", Interinale: "interinali", Ospite: "ospiti" }[t] + " (" + PT[t].persone + ")", pr: PT[t].addebiti, p: PT[t].prenotati || "", nc: PT[t].nonConsumati, a: PT[t].annullati }; });
    foglio(wb, "Per persona", "Mensa Omet – " + meseL(R.mese) + " · riepilogo per persona", sub, [
      { k: "t", t: "Tipo", w: 12 }, { k: "u", t: "Utente", w: 26 }, { k: "pr", t: "Pasti da addebitare", w: 13, n: 1 }, { k: "nc", t: "Di cui non consumati", w: 13, n: 1 }, { k: "p", t: "Ancora da fare", w: 12, n: 1 },
      { k: "a", t: "Annullamenti dopo l'invio", w: 15, n: 1 }, { k: "v", t: "Variazioni dopo l'invio", w: 14, n: 1 }, { k: "c", t: "Inseriti da gestori", w: 12, n: 1 }, { k: "o", t: "Ospite", w: 9, n: 1 }
    ], R.righe.map(function (r) { return { t: r.tipo || "", u: nome[r.uid], pr: r.addebiti, p: r.prenotati || "", nc: r.nonConsumati || "", a: r.annullati || "", v: r.variazioni || "", c: r.perConto || "", o: r.ospite ? "Sì" : "" }; }), {
      totale: subt.concat([{ t: "", u: "TOTALE", pr: R.totali.addebiti, p: R.totali.prenotati || "", nc: R.totali.nonConsumati || 0, a: R.totali.annullati, v: R.totali.variazioni }]),
      evidenzia: function (row, r) { row.getCell(3).font = { bold: true }; if (r.nc) row.getCell(4).font = { bold: true, color: { argb: ROSSO } }; if (r.a >= 2) row.getCell(6).font = { bold: true, color: { argb: ROSSO } }; }
    });
    // 2) scheda di una persona (menu a tendina) e 3) dettaglio pasti
    var prog = {}, dett = R.dettaglio.map(function (r) {
      var g = r.gruppi || {}, n = nome[r.uid] || r.username; prog[n] = (prog[n] || 0) + 1;
      return { d: data(r.data), g: r.giorno, u: n, t: r.tipo || "", s: r.stato, pr: r.addebito ? 1 : 0, p1: g.primo || "", p2: g.secondo || "", p3: g.contorno || "", a: r.acqua,
        no: r.note || "", x: quando(r.annullatoIl), y: r.stato === "Annullato" ? (r.dopoChiusura ? "Sì" : "No") : "", z: r.annullatoDa || "", i: r.inseritoDa, pi: r.piatti || "", ch: n + "|" + prog[n] };
    });
    if (R.righe.length) schedaPersona(wb, R, R.righe.map(function (r) { return nome[r.uid]; }), dett, { piatti: "P", note: "K", chiave: "Q" });
    var wd = foglio(wb, "Dettaglio", "Mensa Omet – " + meseL(R.mese) + " · dettaglio pasti", sub, [
      { k: "d", t: "Data", w: 11, d: 1 }, { k: "g", t: "Giorno", w: 11 }, { k: "u", t: "Utente", w: 22 }, { k: "t", t: "Tipo", w: 11 }, { k: "s", t: "Stato", w: 14 }, { k: "pr", t: "Da addebitare", w: 11, n: 1 },
      { k: "p1", t: "Primo", w: 24, wrap: 1 }, { k: "p2", t: "Secondo", w: 22, wrap: 1 }, { k: "p3", t: "Contorno, frutta o dolce", w: 22, wrap: 1 }, { k: "a", t: "Acqua", w: 10 }, { k: "no", t: "Note", w: 40, wrap: 1 },
      { k: "x", t: "Annullato il", w: 16 }, { k: "y", t: "Dopo l'invio", w: 9, n: 1 }, { k: "z", t: "Annullato da", w: 14 }, { k: "i", t: "Inserito da", w: 15 }, { k: "pi", t: "Piatti", w: 10 }, { k: "ch", t: "Chiave", w: 10 }
    ], dett, { filtrato: { col: 6, testo: "◄ pasti da addebitare nelle righe filtrate", totale: R.totali.addebiti },
      evidenzia: function (row, r) { if (r.y === "Sì" || r.s === "Non consumato") row.getCell(5).font = { bold: true, color: { argb: ROSSO } }; } });
    ["pi", "ch"].forEach(function (k) { wd.getColumn(k).hidden = true; });   // servono solo alla Scheda persona
    wd.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3 + Math.max(dett.length, 1), column: 15 } };
    // 4) pasti per giorno
    foglio(wb, "Per giorno", "Mensa Omet – " + meseL(R.mese) + " · pasti per giorno", sub, [
      { k: "d", t: "Data", w: 12, d: 1 }, { k: "g", t: "Giorno", w: 14 }, { k: "p", t: "Pasti ordinati", w: 12, n: 1 }, { k: "nc", t: "Non consumati", w: 12, n: 1 }
    ], R.perGiorno.map(function (r) { return { d: data(r.data), g: r.giorno, p: r.pasti, nc: r.nonConsumati || "" }; }), { totale: { d: "TOTALE", p: R.totali.pasti, nc: R.totali.nonConsumati || 0 } });
    // 5) variazioni e approvazioni (tracciabilità: richieste, esiti, annullamenti, invii alla mensa)
    foglio(wb, "Variazioni e approvazioni", "Mensa Omet – " + meseL(R.mese) + " · variazioni, approvazioni e invii", sub + " · Richieste: " + (R.totali.richieste || 0) +
      " (approvate " + (R.totali.rich_approvata || 0) + ", rifiutate " + (R.totali.rich_rifiutata || 0) + ", scadute " + (R.totali.rich_scaduta || 0) + ", ritirate " + (R.totali.rich_ritirata || 0) + ")", [
      { k: "d", t: "Giorno pasto", w: 12, d: 1 }, { k: "g", t: "Giorno", w: 11 }, { k: "q", t: "Data e ora", w: 16 }, { k: "e", t: "Evento", w: 30, wrap: 1 }, { k: "c", t: "Da", w: 16 }, { k: "x", t: "Dettaglio", w: 48, wrap: 1 }
    ], (R.eventi || []).map(function (e) { return { d: data(e.data), g: e.giorno, q: quando(e.ts), e: e.cosa, c: e.chi, x: e.det }; }), {
      evidenzia: function (row, r) { if (/RIFIUTATA|SCADUTA/.test(r.e)) row.getCell(4).font = { bold: true, color: { argb: ROSSO } }; }
    });
    wb.eachSheet(function (ws) { ws.eachRow({ includeEmpty: true }, function (row) { row.eachCell({ includeEmpty: true }, function (cell) {   // stesso carattere ovunque
      cell.font = Object.assign({ size: 11 }, cell.font || {}, { name: "Calibri", family: 2 }); }); }); });
    return wb;
  }

  var api = { costruisci: costruisci, nomeFile: function (R) { return "mensa_report_" + R.mese + ".xlsx"; } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MensaExcel = api;
})(typeof self !== "undefined" ? self : this);
