import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rules = require('../src/regSpRules.js');
const ROOT = path.resolve(import.meta.dirname, '..');

test('catches >30d notice, >72h vendor SLA, unauthorized delay, missing disposal', () => {
  const bad = {
    writtenIncidentResponseProgram: false,
    customerNoticeMaxDays: 45,
    discoveredAt: '2026-12-01T00:00:00Z',
    noticeDueAt: '2027-01-15T00:00:00Z',
    serviceProviderNoticeMaxHours: 96,
    customerNoticeDelayAllowedWithoutAg: true,
    disposalControlsDocumented: false,
    recordkeepingRetentionYears: 3,
    annualProgramReview: false
  };
  const ids = rules.lintRegSpObject(bad, 'bad.json').map((f) => f.ruleId);
  for (const id of ['REGSP-001', 'REGSP-002', 'REGSP-003', 'REGSP-004', 'REGSP-005', 'REGSP-006', 'REGSP-007', 'REGSP-008', 'REGSP-009']) {
    assert.ok(ids.includes(id), `Expected ${id} in ${ids.join(',')}`);
  }
});

test('passes compliant Reg S-P config and enforces redlines', () => {
  const ok = {
    writtenIncidentResponseProgram: true,
    customerNoticeMaxDays: 30,
    discoveredAt: '2026-12-01T00:00:00Z',
    noticeDueAt: '2026-12-28T00:00:00Z',
    serviceProviderNoticeMaxHours: 72,
    noticeRequiredFields: ['incidentDescription', 'sensitiveInfoTypes', 'contactChannel', 'remediationSteps'],
    disposalControlsDocumented: true,
    recordkeepingRetentionYears: 6,
    annualProgramReview: true
  };
  assert.equal(rules.lintRegSpObject(ok, 'ok.json').length, 0);
  const sarif = rules.toSarif([]);
  assert.equal(sarif.version, '2.1.0');

  const forbidden = /\b(Permanent|Lifetime|Forever|Perpetual|PayPal|useaitools\.me|workers\.dev|prod_4jslo|prod_6NCT|prod_3jJI|prod_7O6F|Zero-PII|RAM-only)\b|\u2014|49\/yr|19\/mo|3 free|5 free/i;
  for (const rel of ['package.json', 'README.md', 'CHANGELOG.md', 'src/extension.js', 'src/cli.js', 'src/regSpRules.js']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!forbidden.test(content), `Redline hit in ${rel}`);
  }
});
