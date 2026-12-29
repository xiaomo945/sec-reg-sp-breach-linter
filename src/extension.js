'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');
const rules = require('./regSpRules');

const SOLO_PASS_9_URL = 'https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx';
const TEAM_PASS_49_URL = 'https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce';
const CLAIM_URL = 'https://us-compliance-api.tryouraitools.com/claim';
const WEB_TOOL_URL = 'https://tryouraitools.com/tools/sec-reg-sp-ria-30-day-breach-notice-generator/?utm_source=vscode&utm_medium=ext&utm_campaign=sec_reg_sp_2027';

const EXPENSE_NOTE = [
  'Quick compliance ops request: I am using SEC Reg S-P 30-Day Breach Notice Linter locally to check our amended 17 CFR 248.30 incident-response configs (30-day customer notice SLA, 72h service-provider notification clause, disposal & recordkeeping controls).',
  'Both large entity (Dec 3, 2025) and smaller entity (June 3, 2026) compliance dates are now in effect.',
  `30-Day Solo Pass ($9 one-time, zero auto-renew): ${SOLO_PASS_9_URL}`,
  `90-Day Team Pass ($49 one-time, up to 5 devs, 15,000 API calls across 5 gateways, zero auto-renew): ${TEAM_PASS_49_URL}`,
  `Key Claim & mcp.json: ${CLAIM_URL}`,
  'Creem issues an instant PDF tax/VAT receipt at checkout for accounting.'
].join('\n');

let lastFindings = [];
let diagnostics = null;
let treeProvider = null;

function isCandidateFile(filePath) {
  const base = path.basename(filePath).toLowerCase();
  return base.endsWith('.json') && /reg[-_]?sp|incident[-_]?response|breach[-_]?notice|248\.30/.test(base);
}

function collectFiles(rootDir, acc = []) {
  if (!fs.existsSync(rootDir)) return acc;
  for (const ent of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === '.reg-sp-audit') continue;
    const full = path.join(rootDir, ent.name);
    if (ent.isDirectory()) collectFiles(full, acc);
    else if (isCandidateFile(full)) acc.push(full);
  }
  return acc;
}

class RegSpTreeProvider {
  constructor() {
    this._onDidChange = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChange.event;
  }
  refresh() { this._onDidChange.fire(); }
  getTreeItem(el) { return el; }
  getChildren() {
    if (!lastFindings.length) {
      const scanItem = new vscode.TreeItem('Run "Scan Configs Locally (Zero Upload)"');
      scanItem.command = { command: 'secRegSp.scanWorkspace', title: 'Scan' };
      const webItem = new vscode.TreeItem('Open 30-Day Breach Notice Web Generator');
      webItem.command = { command: 'secRegSp.openWebTool', title: 'Web Generator' };
      return [scanItem, webItem];
    }
    return lastFindings.slice(0, 100).map((f) => new vscode.TreeItem(`[${f.severity}] ${f.ruleId}: ${f.file} - ${f.message}`));
  }
}

function activate(context) {
  diagnostics = vscode.languages.createDiagnosticCollection('secRegSp');
  treeProvider = new RegSpTreeProvider();
  context.subscriptions.push(
    diagnostics,
    vscode.window.registerTreeDataProvider('secRegSpView', treeProvider),
    vscode.commands.registerCommand('secRegSp.scanWorkspace', () => {
      diagnostics.clear();
      const ws = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
      let files = ws ? collectFiles(ws.uri.fsPath) : [];
      const active = vscode.window.activeTextEditor;
      if (!files.length && active && active.document.uri.fsPath.toLowerCase().endsWith('.json')) {
        files = [active.document.uri.fsPath];
      }
      lastFindings = [];
      for (const fp of files) {
        const txt = fs.readFileSync(fp, 'utf8');
        const list = rules.lintRegSpJson(txt, path.basename(fp));
        lastFindings.push(...list);
        if (list.length) {
          diagnostics.set(vscode.Uri.file(fp), list.map((f) => {
            const sev = f.severity === 'MEDIUM' ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error;
            const d = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), `[${f.ruleId}] ${f.message}`, sev);
            d.source = 'SEC Reg S-P Linter';
            return d;
          }));
        }
      }
      treeProvider.refresh();
      vscode.window.showInformationMessage(`SEC Reg S-P Linter: scanned ${files.length} file(s), ${lastFindings.length} finding(s). Technical preflight only; not legal advice.`);
    }),
    vscode.commands.registerCommand('secRegSp.exportSarif', () => {
      const ws = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
      if (!ws) {
        vscode.window.showWarningMessage('Open a workspace folder before exporting SARIF.');
        return;
      }
      const outDir = path.join(ws.uri.fsPath, '.reg-sp-audit');
      fs.mkdirSync(outDir, { recursive: true });
      const outPath = path.join(outDir, 'report.sarif.json');
      const pkg = JSON.parse(fs.readFileSync(path.join(context.extensionPath, 'package.json'), 'utf8'));
      fs.writeFileSync(outPath, JSON.stringify(rules.toSarif(lastFindings, pkg.version), null, 2), 'utf8');
      vscode.window.showInformationMessage(`Wrote SARIF 2.1.0 report to ${outPath}.`);
    }),
    vscode.commands.registerCommand('secRegSp.openWebTool', () => {
      vscode.env.openExternal(vscode.Uri.parse(WEB_TOOL_URL));
    }),
    vscode.commands.registerCommand('secRegSp.openUpgrade', async () => {
      const choice = await vscode.window.showQuickPick([
        { label: '$9 One-Time 30d Solo Pass (zero auto-renew)', url: SOLO_PASS_9_URL },
        { label: '$49 One-Time 90d Team Pass (5 devs, 15,000 calls, zero auto-renew)', url: TEAM_PASS_49_URL },
        { label: 'Claim Key & Copy mcp.json', url: CLAIM_URL }
      ], { placeHolder: 'Select Hosted Compliance Pass (Creem PDF/VAT receipt)' });
      if (choice) vscode.env.openExternal(vscode.Uri.parse(choice.url));
    }),
    vscode.commands.registerCommand('secRegSp.copyExpenseNote', async () => {
      await vscode.env.clipboard.writeText(EXPENSE_NOTE);
      vscode.window.showInformationMessage('Copied 60s Manager Expense Note (instant PDF/VAT receipt via Creem).');
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
